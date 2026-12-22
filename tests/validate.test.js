const test = require('node:test');
const assert = require('node:assert/strict');

const { validateCheckout, validatePhone } = require('../utils/validate');

const validForm = {
  name: '林岚',
  phone: '13800138000',
  address: '昆明市五华区文林街 12 号',
};

test('accepts a complete express address', () => {
  const result = validateCheckout(validForm, 'express');
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.firstError, '');
});

test('trims values before validating', () => {
  const result = validateCheckout(
    { name: '  林岚  ', phone: ' 13800138000 ', address: '  昆明市五华区文林街 12 号  ' },
    'express'
  );
  assert.equal(result.valid, true);
});

test('rejects missing or too-short names', () => {
  assert.equal(validateCheckout({ ...validForm, name: '' }, 'express').valid, false);
  assert.equal(validateCheckout({ ...validForm, name: '   ' }, 'express').valid, false);
  assert.equal(validateCheckout({ ...validForm, name: '林' }, 'express').valid, false);
});

test('validates mainland mobile formats', () => {
  assert.equal(validatePhone('13800138000'), true);
  assert.equal(validatePhone('19912345678'), true);
  assert.equal(validatePhone('12800138000'), false);
  assert.equal(validatePhone('1380013800'), false);
  assert.equal(validatePhone('138 0013 8000'), false);
  assert.equal(validatePhone('+8613800138000'), false);
});

test('requires an address only for express delivery', () => {
  const form = { ...validForm, address: '' };
  const express = validateCheckout(form, 'express');
  assert.equal(express.valid, false);
  assert.ok(express.errors.address);
  assert.ok(express.firstError);

  const pickup = validateCheckout(form, 'pickup');
  assert.equal(pickup.valid, true);
  assert.equal(pickup.errors.address, undefined);
});

test('handles missing form objects without throwing', () => {
  const result = validateCheckout(null, 'express');
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.phone);
});
