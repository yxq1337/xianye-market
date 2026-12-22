/**
 * Local persistence. Keys are versioned so a future schema change can migrate
 * without guessing what old data means. Every read is defensive: corrupt or
 * missing storage must never break the shop.
 */

const { normalizeCart, countUnits } = require('./cart');
const { prependOrder, sanitizeOrders, ORDER_HISTORY_LIMIT } = require('./orders');

const KEYS = Object.freeze({
  CART: 'xy:v1:cart',
  ORDERS: 'xy:v1:orders',
  ADDRESS: 'xy:v1:address',
  MEMBER: 'xy:v1:member',
});

const EMPTY_ADDRESS = Object.freeze({ name: '', phone: '', address: '' });

function read(key, fallback) {
  try {
    const value = wx.getStorageSync(key);
    if (value === '' || value === undefined || value === null) {
      return fallback;
    }
    return value;
  } catch (error) {
    return fallback;
  }
}

function write(key, value) {
  try {
    wx.setStorageSync(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function loadCart(validProductIds) {
  return normalizeCart(read(KEYS.CART, []), validProductIds);
}

function saveCart(cart) {
  return write(KEYS.CART, normalizeCart(cart));
}

function loadOrders() {
  return sanitizeOrders(read(KEYS.ORDERS, []), ORDER_HISTORY_LIMIT);
}

function saveOrders(orders) {
  const safe = Array.isArray(orders) ? orders.slice(0, ORDER_HISTORY_LIMIT) : [];
  return write(KEYS.ORDERS, safe);
}

function addOrder(order) {
  const next = prependOrder(loadOrders(), order, ORDER_HISTORY_LIMIT);
  return saveOrders(next) ? next : null;
}

function loadAddress() {
  const stored = read(KEYS.ADDRESS, EMPTY_ADDRESS);
  if (!stored || typeof stored !== 'object') {
    return { ...EMPTY_ADDRESS };
  }
  return {
    name: typeof stored.name === 'string' ? stored.name : '',
    phone: typeof stored.phone === 'string' ? stored.phone : '',
    address: typeof stored.address === 'string' ? stored.address : '',
  };
}

function saveAddress(address) {
  const source = address && typeof address === 'object' ? address : {};
  return write(KEYS.ADDRESS, {
    name: typeof source.name === 'string' ? source.name.trim() : '',
    phone: typeof source.phone === 'string' ? source.phone.trim() : '',
    address: typeof source.address === 'string' ? source.address.trim() : '',
  });
}

function loadMember() {
  const stored = read(KEYS.MEMBER, null);
  if (!stored || typeof stored !== 'object' || typeof stored.phone !== 'string') {
    return null;
  }
  return {
    nickname: typeof stored.nickname === 'string' ? stored.nickname : '鲜野会员',
    phone: stored.phone,
    joinedAt: Number(stored.joinedAt) || 0,
  };
}

function saveMember(member) {
  const source = member && typeof member === 'object' ? member : {};
  const phone = typeof source.phone === 'string' ? source.phone.trim() : '';
  if (!phone) {
    return false;
  }
  return write(KEYS.MEMBER, {
    nickname: typeof source.nickname === 'string' ? source.nickname.trim() : '鲜野会员',
    phone,
    joinedAt: Number(source.joinedAt) || Date.now(),
  });
}

function clearMember() {
  try {
    wx.removeStorageSync(KEYS.MEMBER);
    return true;
  } catch (error) {
    return false;
  }
}

function clearLocalData() {
  try {
    let keys = Object.keys(KEYS).map((name) => KEYS[name]);
    if (typeof wx.getStorageInfoSync === 'function') {
      const info = wx.getStorageInfoSync();
      if (info && Array.isArray(info.keys)) {
        // Remove every schema version in this app's namespace, so old PII
        // does not survive after keys are bumped.
        keys = keys.concat(info.keys.filter((key) => typeof key === 'string' && key.indexOf('xy:') === 0));
      }
    }
    Array.from(new Set(keys)).forEach((key) => wx.removeStorageSync(key));
    return true;
  } catch (error) {
    return false;
  }
}

function cartBadgeCount(validProductIds) {
  return countUnits(loadCart(validProductIds));
}

module.exports = {
  KEYS,
  EMPTY_ADDRESS,
  loadCart,
  saveCart,
  loadOrders,
  saveOrders,
  addOrder,
  loadAddress,
  saveAddress,
  loadMember,
  saveMember,
  clearMember,
  clearLocalData,
  cartBadgeCount,
};
