const test = require('node:test');
const assert = require('node:assert/strict');

const {
  addItem,
  setQty,
  removeItem,
  toggleSelected,
  setSelected,
  setAllSelected,
  removeSelected,
  normalizeCart,
  countUnits,
  selectedUnits,
  isAllSelected,
} = require('../utils/cart');

test('normalizes corrupt storage into a safe cart', () => {
  assert.deepEqual(normalizeCart(null), []);
  assert.deepEqual(normalizeCart('not-an-array'), []);
  assert.deepEqual(
    normalizeCart([
      { productId: 'fog-top', qty: 2, selected: true },
      { productId: 'fog-top', qty: 3, selected: false },
      { productId: '', qty: 1 },
      { qty: 4 },
      null,
    ]),
    [{ productId: 'fog-top', qty: 5, selected: true }]
  );
});

test('normalization filters deleted products and clamps quantities', () => {
  const cart = normalizeCart(
    [
      { productId: 'fog-top', qty: 300, selected: true },
      { productId: 'gone', qty: 2, selected: true },
      { productId: 'red-earth', qty: 0, selected: false },
    ],
    ['fog-top', 'red-earth']
  );
  assert.deepEqual(cart, [
    { productId: 'fog-top', qty: 99, selected: true },
    { productId: 'red-earth', qty: 1, selected: false },
  ]);
});

test('adds a new item selected, without mutating the previous cart', () => {
  const original = [];
  const next = addItem(original, 'fog-top', 2);
  assert.deepEqual(original, []);
  assert.deepEqual(next, [{ productId: 'fog-top', qty: 2, selected: true }]);
});

test('adds quantity to an existing line and caps at 99', () => {
  const cart = [{ productId: 'fog-top', qty: 98, selected: false }];
  const next = addItem(cart, 'fog-top', 5);
  assert.equal(next[0].qty, 99);
  assert.equal(next[0].selected, true);
  assert.equal(cart[0].qty, 98);
});

test('treats invalid add quantities as one and ignores empty ids', () => {
  assert.deepEqual(addItem([], 'fog-top', 0), [{ productId: 'fog-top', qty: 1, selected: true }]);
  assert.deepEqual(addItem([], 'fog-top', Number.NaN), [{ productId: 'fog-top', qty: 1, selected: true }]);
  assert.deepEqual(addItem([], '', 2), []);
});

test('sets quantity within 1..99 and ignores unknown products', () => {
  const cart = [{ productId: 'fog-top', qty: 1, selected: true }];
  assert.equal(setQty(cart, 'fog-top', 0)[0].qty, 1);
  assert.equal(setQty(cart, 'fog-top', 12.6)[0].qty, 13);
  assert.equal(setQty(cart, 'fog-top', 150)[0].qty, 99);
  assert.deepEqual(setQty(cart, 'missing', 2), cart);
});

test('removes and toggles lines immutably', () => {
  const cart = [
    { productId: 'a', qty: 1, selected: true },
    { productId: 'b', qty: 2, selected: true },
  ];
  assert.deepEqual(removeItem(cart, 'a'), [{ productId: 'b', qty: 2, selected: true }]);
  assert.deepEqual(toggleSelected(cart, 'a'), [
    { productId: 'a', qty: 1, selected: false },
    { productId: 'b', qty: 2, selected: true },
  ]);
  assert.deepEqual(setSelected(cart, 'b', false), [
    { productId: 'a', qty: 1, selected: true },
    { productId: 'b', qty: 2, selected: false },
  ]);
  assert.deepEqual(setAllSelected(cart, false), [
    { productId: 'a', qty: 1, selected: false },
    { productId: 'b', qty: 2, selected: false },
  ]);
});

test('counts units rather than lines and reports selection', () => {
  const cart = [
    { productId: 'a', qty: 2, selected: true },
    { productId: 'b', qty: 3, selected: false },
  ];
  assert.equal(countUnits(cart), 5);
  assert.equal(selectedUnits(cart), 2);
  assert.equal(isAllSelected(cart), false);
  assert.equal(isAllSelected([]), false);
  assert.equal(isAllSelected([{ productId: 'a', qty: 2, selected: true }]), true);
});

test('removes only selected lines', () => {
  const cart = [
    { productId: 'a', qty: 2, selected: true },
    { productId: 'b', qty: 3, selected: false },
  ];
  assert.deepEqual(removeSelected(cart), [{ productId: 'b', qty: 3, selected: false }]);
});
