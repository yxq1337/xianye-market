const test = require('node:test');
const assert = require('node:assert/strict');

const { moneyParts, moneyText, maskPhone, formatOrderTime } = require('../utils/format');

test('splits whole yuan into integer and decimal parts', () => {
  assert.deepEqual(moneyParts(8800), { integer: '88', decimal: '00', text: '88.00' });
});

test('splits cents without floating point artifacts', () => {
  assert.deepEqual(moneyParts(12345), { integer: '123', decimal: '45', text: '123.45' });
  assert.equal(moneyText(1), '0.01');
  assert.equal(moneyText(999), '9.99');
});

test('coerces invalid or negative amounts to zero', () => {
  assert.equal(moneyText('8800'), '88.00');
  assert.equal(moneyText(Number.NaN), '0.00');
  assert.equal(moneyText(-500), '0.00');
  assert.equal(moneyText(Infinity), '0.00');
});

test('masks mainland phones for low-risk profile display', () => {
  assert.equal(maskPhone('13800138000'), '138****8000');
  assert.equal(maskPhone('138 0013 8000'), '138****8000');
  assert.equal(maskPhone('12345'), '12345');
  assert.equal(maskPhone(undefined), '');
});

test('formats order time with local date and padded minutes', () => {
  const timestamp = new Date(2026, 11, 22, 9, 5).getTime();
  assert.equal(formatOrderTime(timestamp), '2026.12.22 09:05');
});
