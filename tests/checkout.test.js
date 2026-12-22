const test = require('node:test');
const assert = require('node:assert/strict');

const {
  FREE_SHIPPING_CENTS,
  SHIPPING_FEE_CENTS,
  linesForCart,
  buildBuyNowCart,
  shippingFeeFor,
  buildTotals,
} = require('../utils/checkout');

const catalog = {
  'mini-apple': { id: 'mini-apple', priceCents: 1880, name: '脆甜小苹果' },
  'ruby-pomelo': { id: 'ruby-pomelo', priceCents: 2990, name: '泰国红宝石柚' },
  strawberry: { id: 'strawberry', priceCents: 1580, name: '丹东红颜草莓' },
};
const getProduct = (id) => catalog[id] || null;

test('builds selected, known lines with line totals in cents', () => {
  const cart = [
    { productId: 'mini-apple', qty: 2, selected: true },
    { productId: 'strawberry', qty: 1, selected: false },
    { productId: 'gone', qty: 1, selected: true },
  ];
  const lines = linesForCart(cart, getProduct);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].productId, 'mini-apple');
  assert.equal(lines[0].qty, 2);
  assert.equal(lines[0].lineTotalCents, 3760);
});

test('buy-now uses exactly the chosen quantity and ignores the saved cart', () => {
  const cart = buildBuyNowCart({ productId: 'mini-apple', qty: 2 }, getProduct);
  assert.deepEqual(cart, [{ productId: 'mini-apple', qty: 2, selected: true }]);

  const totals = buildTotals(cart, getProduct, 'express');
  assert.equal(totals.count, 2);
  assert.equal(totals.subtotalCents, 3760);
  assert.equal(totals.shippingCents, SHIPPING_FEE_CENTS);
  assert.equal(totals.totalCents, 4260);
});

test('buy-now clamps quantity and rejects missing drafts or products', () => {
  assert.equal(buildBuyNowCart({ productId: 'mini-apple', qty: 150 }, getProduct)[0].qty, 99);
  assert.equal(buildBuyNowCart({ productId: 'mini-apple', qty: 0 }, getProduct)[0].qty, 1);
  assert.equal(buildBuyNowCart({ productId: 'mini-apple', qty: '3' }, getProduct)[0].qty, 3);
  assert.deepEqual(buildBuyNowCart(null, getProduct), []);
  assert.deepEqual(buildBuyNowCart({ productId: 'gone', qty: 2 }, getProduct), []);
});

test('charges shipping only below the free threshold on express orders', () => {
  assert.equal(shippingFeeFor(FREE_SHIPPING_CENTS, 'express'), 0);
  assert.equal(shippingFeeFor(FREE_SHIPPING_CENTS - 1, 'express'), SHIPPING_FEE_CENTS);
  assert.equal(shippingFeeFor(5000, 'pickup'), 0);
  assert.equal(shippingFeeFor(0, 'express'), 0);
});

test('builds totals from selected lines only', () => {
  const cart = [
    { productId: 'mini-apple', qty: 2, selected: true },
    { productId: 'strawberry', qty: 1, selected: false },
  ];
  const totals = buildTotals(cart, getProduct, 'express');
  assert.equal(totals.count, 2);
  assert.equal(totals.subtotalCents, 3760);
  assert.equal(totals.shippingCents, 500);
  assert.equal(totals.totalCents, 4260);
  assert.equal(totals.lines.length, 1);
});

test('adds shipping below the threshold and waives it for pickup', () => {
  const cart = [{ productId: 'strawberry', qty: 1, selected: true }];
  const express = buildTotals(cart, getProduct, 'express');
  assert.equal(express.shippingCents, 500);
  assert.equal(express.totalCents, 2080);

  const pickup = buildTotals(cart, getProduct, 'pickup');
  assert.equal(pickup.shippingCents, 0);
  assert.equal(pickup.totalCents, 1580);
});

test('returns zeroed totals for an empty selection', () => {
  const totals = buildTotals([], getProduct, 'express');
  assert.deepEqual(totals, {
    lines: [],
    count: 0,
    subtotalCents: 0,
    shippingCents: 0,
    totalCents: 0,
  });
});
