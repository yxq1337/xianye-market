const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  PRODUCTS,
  CATEGORIES,
  getProductById,
  filterProducts,
  getFeatured,
  getGiftProducts,
  getFarmProducts,
  getFlashProducts,
  searchProducts,
} = require('../data/products');

const ROOT = path.resolve(__dirname, '..');
const PRODUCT_KEYS = [
  'id',
  'name',
  'category',
  'priceCents',
  'unit',
  'spec',
  'origin',
  'badge',
  'sales',
  'stock',
  'image',
  'tags',
  'description',
  'storage',
];

test('ships a complete, unique fruit catalog', () => {
  assert.equal(PRODUCTS.length, 24);
  assert.equal(new Set(PRODUCTS.map((product) => product.id)).size, 24);

  for (const product of PRODUCTS) {
    for (const key of PRODUCT_KEYS) {
      assert.notEqual(product[key], undefined, `${product.id} is missing ${key}`);
    }
    assert.ok(product.name);
    assert.ok(product.description.length > 12);
    assert.ok(product.storage.length > 6);
    assert.ok(Array.isArray(product.tags) && product.tags.length >= 2);
    assert.ok(Number.isInteger(product.priceCents) && product.priceCents > 0);
    assert.ok(product.priceMain);
    assert.ok(product.priceDec);
    assert.ok(product.unitLabel.startsWith('/'));
    assert.ok(product.categoryName);
    assert.ok(product.searchText.includes(product.name));
    if (product.hasOriginalPrice) {
      assert.ok(product.originalPriceCents > product.priceCents);
    }
  }
});

test('every category is used and every image exists', () => {
  const categoryIds = new Set(CATEGORIES.filter((item) => item.id !== 'all').map((item) => item.id));
  for (const product of PRODUCTS) {
    assert.ok(categoryIds.has(product.category), `unknown category ${product.category}`);
    const imagePath = path.join(ROOT, product.image.replace(/^\//, ''));
    assert.ok(fs.existsSync(imagePath), `missing artwork ${product.image}`);
  }
});

test('looks up, filters, features, gifts, farm and flash products', () => {
  assert.equal(getProductById('mini-apple').name, '脆甜小苹果');
  assert.equal(getProductById('missing'), null);
  assert.equal(filterProducts('all').length, PRODUCTS.length);
  assert.ok(filterProducts('seasonal').length >= 6);
  assert.equal(filterProducts('missing').length, 0);
  assert.equal(getFeatured().length, 6);
  assert.equal(getGiftProducts().length, 6);
  assert.equal(getFarmProducts().length, 3);
  assert.equal(getFlashProducts().length, 3);
  assert.ok(getFeatured().every((product) => product.featured === true));
  assert.ok(getGiftProducts().every((product) => product.gift === true));
  assert.ok(getFlashProducts().every((product) => product.flash === true));
});

test('searches names, tags, origins and categories', () => {
  assert.ok(searchProducts('草莓').some((product) => product.id === 'strawberry'));
  assert.ok(searchProducts('阳光玫瑰').some((product) => product.id === 'shine-muscat'));
  assert.ok(searchProducts('礼盒').length >= 3);
  assert.ok(searchProducts('昆明').length === 0);
  assert.deepEqual(searchProducts(''), []);
  assert.deepEqual(searchProducts('   '), []);
});
