/**
 * Form validation for checkout. Values are trimmed before checking so the
 * UI never saves accidental whitespace.
 */

const PHONE_PATTERN = /^1[3-9]\d{9}$/;

function trimText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validatePhone(phone) {
  return PHONE_PATTERN.test(trimText(phone));
}

function validateCheckout(form, delivery = 'express') {
  const data = form && typeof form === 'object' ? form : {};
  const name = trimText(data.name);
  const phone = trimText(data.phone);
  const address = trimText(data.address);
  const errors = {};

  if (name.length < 2) {
    errors.name = '请填写收货人姓名';
  }
  if (!validatePhone(phone)) {
    errors.phone = '请填写 11 位手机号';
  }
  if (delivery === 'express' && address.length < 5) {
    errors.address = '请填写详细收货地址';
  }

  const keys = Object.keys(errors);
  return {
    valid: keys.length === 0,
    errors,
    firstError: keys.length > 0 ? errors[keys[0]] : '',
  };
}

module.exports = {
  trimText,
  validatePhone,
  validateCheckout,
};
