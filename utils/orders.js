/**
 * Order creation is pure so it can be tested outside the mini program.
 * Orders keep a snapshot of product facts: later catalog edits must not
 * rewrite past purchases.
 */

const ORDER_HISTORY_LIMIT = 30;

function pad2(value) {
  return String(value).padStart(2, '0');
}

function safeCents(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.round(numeric);
}

function statusText(status) {
  if (status === 'PENDING') {
    return '待配送';
  }
  if (status === 'COMPLETED') {
    return '已完成';
  }
  return '处理中';
}

function deliveryText(delivery) {
  return delivery === 'pickup' ? '到店自取' : '同城配送';
}

/**
 * @param {Array<{productId: string, qty: number, product: object}>} lines
 * @returns {Array<{productId: string, name: string, spec: string, image: string, priceCents: number, qty: number}>}
 */
function snapshotItems(lines) {
  if (!Array.isArray(lines)) {
    return [];
  }
  return lines.map((line) => {
    const product = line && line.product ? line.product : {};
    return {
      productId: line.productId || product.id || '',
      name: product.name || '',
      spec: [product.origin, product.spec || product.weight].filter(Boolean).join(' / '),
      image: product.image || '',
      priceCents: safeCents(product.priceCents),
      qty: Number.isFinite(Number(line.qty)) ? Math.max(1, Math.round(Number(line.qty))) : 1,
    };
  });
}

/**
 * @param {object} payload
 * @param {{now?: number, random?: () => number}} [options]
 * @returns {object}
 */
function createOrder(payload, options = {}) {
  const source = payload && typeof payload === 'object' ? payload : {};
  const now = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  const random = typeof options.random === 'function' ? options.random : Math.random;
  const date = new Date(now);
  const datePart = [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate()),
  ].join('');
  const suffix = String(Math.min(999999, Math.max(0, Math.floor(random() * 1000000)))).padStart(6, '0');
  const delivery = source.delivery === 'pickup' ? 'pickup' : 'express';
  const items = Array.isArray(source.items)
    ? source.items.map((item) => ({ ...(item && typeof item === 'object' ? item : {}) }))
    : [];

  return {
    id: `SW${datePart}${suffix}`,
    createdAt: now,
    status: 'PENDING',
    statusText: statusText('PENDING'),
    items,
    subtotalCents: safeCents(source.subtotalCents),
    shippingCents: safeCents(source.shippingCents),
    totalCents: safeCents(source.totalCents),
    delivery,
    deliveryText: deliveryText(delivery),
    address: { ...(source.address && typeof source.address === 'object' ? source.address : {}) },
    note: typeof source.note === 'string' ? source.note.trim() : '',
  };
}

function completeOrder(order, now = Date.now()) {
  const source = order && typeof order === 'object' ? order : {};
  const completedAt = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  return {
    ...source,
    status: 'COMPLETED',
    statusText: statusText('COMPLETED'),
    completedAt,
  };
}

function prependOrder(orders, order, limit = ORDER_HISTORY_LIMIT) {
  const history = Array.isArray(orders) ? orders : [];
  const max = Number.isFinite(Number(limit)) ? Math.max(1, Math.round(Number(limit))) : ORDER_HISTORY_LIMIT;
  return [order, ...history].slice(0, max);
}

/**
 * Stored orders are untrusted input. Drop malformed records and malformed
 * item entries so a corrupt local cache cannot crash the orders page.
 */
function sanitizeOrders(raw, limit = ORDER_HISTORY_LIMIT) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const max = Number.isFinite(Number(limit)) ? Math.max(1, Math.round(Number(limit))) : ORDER_HISTORY_LIMIT;
  return raw
    .filter((order) => order && typeof order === 'object' && typeof order.id === 'string')
    .map((order) => ({
      ...order,
      items: Array.isArray(order.items)
        ? order.items.filter((item) => item && typeof item === 'object')
        : [],
    }))
    .slice(0, max);
}

module.exports = {
  ORDER_HISTORY_LIMIT,
  statusText,
  deliveryText,
  snapshotItems,
  createOrder,
  completeOrder,
  prependOrder,
  sanitizeOrders,
};
