const test = require('node:test');
const assert = require('node:assert/strict');

const {
  snapshotItems,
  createOrder,
  completeOrder,
  prependOrder,
  sanitizeOrders,
  statusText,
} = require('../utils/orders');

const lines = [
  {
    productId: 'mini-apple',
    qty: 2,
    product: {
      id: 'mini-apple',
      name: '脆甜小苹果',
      origin: '山东 · 烟台',
      spec: '500g / 筒',
      image: '/assets/products/mini-apple.jpg',
      priceCents: 1880,
    },
  },
];

test('snapshots product facts into flat order items', () => {
  assert.deepEqual(snapshotItems(lines), [
    {
      productId: 'mini-apple',
      name: '脆甜小苹果',
      spec: '山东 · 烟台 / 500g / 筒',
      image: '/assets/products/mini-apple.jpg',
      priceCents: 1880,
      qty: 2,
    },
  ]);
});

test('creates a pending order with a stable id and copied items', () => {
  const payload = {
    items: snapshotItems(lines),
    subtotalCents: 3760,
    shippingCents: 500,
    totalCents: 4260,
    delivery: 'express',
    address: { name: '林岚', phone: '13800138000', address: '昆明市五华区文林街 12 号' },
    note: '凤梨帮忙切好',
  };
  const now = new Date(2026, 11, 22, 20, 15).getTime();
  const order = createOrder(payload, { now, random: () => 0.123456 });

  assert.equal(order.id, 'SW20261222123456');
  assert.equal(order.createdAt, now);
  assert.equal(order.status, 'PENDING');
  assert.equal(order.statusText, '待配送');
  assert.equal(order.delivery, 'express');
  assert.equal(order.deliveryText, '同城配送');
  assert.equal(order.totalCents, 4260);
  assert.equal(order.note, '凤梨帮忙切好');
  assert.deepEqual(order.items, payload.items);
  assert.notEqual(order.items, payload.items);
  assert.notEqual(order.items[0], payload.items[0]);
});

test('marks pickup orders and generates six-digit suffixes at both ends', () => {
  const base = {
    items: snapshotItems(lines),
    subtotalCents: 3760,
    shippingCents: 0,
    totalCents: 3760,
    delivery: 'pickup',
    address: { name: '林岚', phone: '13800138000' },
    note: '',
  };
  const now = new Date(2026, 0, 2, 3, 4).getTime();
  assert.equal(createOrder(base, { now, random: () => 0.00001 }).id, 'SW20260102000010');
  const last = createOrder(base, { now, random: () => 0.99999 });
  assert.equal(last.id, 'SW20260102999990');
  assert.equal(last.deliveryText, '到店自取');
});

test('completes an order without mutating it', () => {
  const order = createOrder(
    {
      items: snapshotItems(lines),
      subtotalCents: 3760,
      shippingCents: 500,
      totalCents: 4260,
      delivery: 'express',
      address: { name: '林岚', phone: '13800138000', address: '昆明市五华区' },
      note: '',
    },
    { now: new Date(2026, 11, 22).getTime(), random: () => 0.42 }
  );
  const completed = completeOrder(order, new Date(2026, 11, 23, 10, 0).getTime());
  assert.equal(order.status, 'PENDING');
  assert.equal(completed.status, 'COMPLETED');
  assert.equal(completed.statusText, '已完成');
  assert.ok(completed.completedAt > order.createdAt);
});

test('prepends orders, keeps newest first, and caps the history', () => {
  const base = { items: [], subtotalCents: 0, shippingCents: 0, totalCents: 0, address: {}, note: '' };
  const first = createOrder({ ...base, delivery: 'pickup' }, { now: 1, random: () => 0.1 });
  const second = createOrder({ ...base, delivery: 'pickup' }, { now: 2, random: () => 0.2 });
  const third = createOrder({ ...base, delivery: 'pickup' }, { now: 3, random: () => 0.3 });

  const list = prependOrder(prependOrder([first], second), third, 2);
  assert.equal(list.length, 2);
  assert.equal(list[0], third);
  assert.equal(list[1], second);
});

test('sanitizes corrupt stored orders and item entries', () => {
  const safe = sanitizeOrders([
    null,
    { id: 'SW1', items: [null, { productId: 'mini-apple', name: '脆甜小苹果' }] },
    { id: 42, items: [] },
    { id: 'SW2', items: 'not-an-array' },
  ]);
  assert.equal(safe.length, 2);
  assert.deepEqual(safe[0].items, [{ productId: 'mini-apple', name: '脆甜小苹果' }]);
  assert.deepEqual(safe[1].items, []);
});

test('caps sanitized order history', () => {
  const raw = Array.from({ length: 5 }, (_, index) => ({ id: `SW${index}`, items: [] }));
  assert.equal(sanitizeOrders(raw, 2).length, 2);
  assert.equal(sanitizeOrders(raw, 2)[0].id, 'SW0');
});

test('maps known statuses and falls back safely', () => {
  assert.equal(statusText('PENDING'), '待配送');
  assert.equal(statusText('COMPLETED'), '已完成');
  assert.equal(statusText('SOMETHING_ELSE'), '处理中');
});
