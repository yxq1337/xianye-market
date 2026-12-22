/**
 * Money is stored in integer cents everywhere to avoid floating point drift.
 * UI helpers return strings so WXML never has to format numbers.
 */

function safeCents(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.round(numeric);
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

/**
 * @param {number|string} value amount in cents
 * @returns {{integer: string, decimal: string, text: string}}
 */
function moneyParts(value) {
  const cents = safeCents(value);
  const integer = String(Math.floor(cents / 100));
  const decimal = pad2(cents % 100);
  return { integer, decimal, text: `${integer}.${decimal}` };
}

/**
 * @param {number|string} value amount in cents
 * @returns {string} e.g. "88.00"
 */
function moneyText(value) {
  return moneyParts(value).text;
}

/**
 * Mask a mainland mobile number for low-risk profile display.
 * @param {string} value
 * @returns {string} e.g. "138****8000"
 */
function maskPhone(value) {
  const phone = typeof value === 'string' ? value.replace(/\s+/g, '') : '';
  if (/^1\d{10}$/.test(phone)) {
    return `${phone.slice(0, 3)}****${phone.slice(7)}`;
  }
  return typeof value === 'string' ? value : '';
}

/**
 * @param {number} timestamp epoch milliseconds
 * @returns {string} e.g. "2026.12.22 09:05"
 */
function formatOrderTime(timestamp) {
  const date = new Date(Number(timestamp));
  if (!Number.isFinite(date.getTime())) {
    return '';
  }
  return [
    `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`,
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}`,
  ].join(' ');
}

module.exports = {
  moneyParts,
  moneyText,
  maskPhone,
  formatOrderTime,
};
