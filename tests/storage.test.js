const test = require('node:test');
const assert = require('node:assert/strict');

const memory = new Map();
global.wx = {
  getStorageSync(key) {
    return memory.has(key) ? memory.get(key) : '';
  },
  setStorageSync(key, value) {
    memory.set(key, value);
  },
  removeStorageSync(key) {
    memory.delete(key);
  },
  getStorageInfoSync() {
    return { keys: Array.from(memory.keys()) };
  },
};

const storage = require('../utils/storage');
const { PRODUCT_IDS } = require('../data/products');

function reset() {
  memory.clear();
}

test('persists cart data and filters deleted products', () => {
  reset();
  assert.deepEqual(storage.loadCart(PRODUCT_IDS), []);

  storage.saveCart([
    { productId: 'mini-apple', qty: 2, selected: true },
    { productId: 'reactivated-legacy', qty: 1, selected: true },
  ]);
  assert.deepEqual(storage.loadCart(PRODUCT_IDS), [
    { productId: 'mini-apple', qty: 2, selected: true },
  ]);
  assert.equal(storage.cartBadgeCount(PRODUCT_IDS), 2);
});

test('handles corrupt cart and address values without throwing', () => {
  reset();
  memory.set(storage.KEYS.CART, 'not-an-array');
  memory.set(storage.KEYS.ADDRESS, 'not-an-address');
  assert.deepEqual(storage.loadCart(PRODUCT_IDS), []);
  assert.deepEqual(storage.loadAddress(), { name: '', phone: '', address: '' });
});

test('saves and trims address fields', () => {
  reset();
  assert.equal(storage.saveAddress({ name: ' 林岚 ', phone: ' 13800138000 ', address: ' 昆明市五华区文林街 12 号 ' }), true);
  assert.deepEqual(storage.loadAddress(), {
    name: '林岚',
    phone: '13800138000',
    address: '昆明市五华区文林街 12 号',
  });
});

test('saves, loads and clears the local member', () => {
  reset();
  assert.equal(storage.loadMember(), null);
  assert.equal(storage.saveMember({ phone: '' }), false);
  assert.equal(storage.saveMember({ nickname: '鲜野会员', phone: '13800000000', joinedAt: 123 }), true);

  const member = storage.loadMember();
  assert.equal(member.nickname, '鲜野会员');
  assert.equal(member.phone, '13800000000');
  assert.equal(member.joinedAt, 123);

  memory.set(storage.KEYS.MEMBER, { phone: 123 });
  assert.equal(storage.loadMember(), null);
  assert.equal(storage.clearMember(), true);
  assert.equal(storage.loadMember(), null);
});

test('sanitizes stored orders and supports adding an order', () => {
  reset();
  memory.set(storage.KEYS.ORDERS, [
    { id: 'SW1', items: [null, { productId: 'mini-apple' }] },
    null,
    { id: 42, items: [] },
  ]);
  assert.deepEqual(storage.loadOrders(), [{ id: 'SW1', items: [{ productId: 'mini-apple' }] }]);

  const added = storage.addOrder({ id: 'SW2', items: [] });
  assert.equal(added.length, 2);
  assert.equal(added[0].id, 'SW2');
});

test('clears every xy-prefixed key and leaves unrelated local data alone', () => {
  reset();
  storage.saveCart([{ productId: 'mini-apple', qty: 1, selected: true }]);
  storage.saveAddress({ name: '林岚', phone: '13800138000', address: '昆明' });
  storage.saveMember({ phone: '13800000000' });
  memory.set('xy:v0:legacy', 'old');
  memory.set('other-app:key', 'keep');

  assert.equal(storage.clearLocalData(), true);
  assert.equal(memory.has(storage.KEYS.CART), false);
  assert.equal(memory.has(storage.KEYS.ORDERS), false);
  assert.equal(memory.has(storage.KEYS.ADDRESS), false);
  assert.equal(memory.has(storage.KEYS.MEMBER), false);
  assert.equal(memory.has('xy:v0:legacy'), false);
  assert.equal(memory.get('other-app:key'), 'keep');
});
