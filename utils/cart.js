/**
 * Pure cart operations. Every function returns a new array; callers persist
 * the result with the storage helpers. Cart lines are:
 * { productId: string, qty: 1..99, selected: boolean }
 */

const MAX_QTY = 99;

function normalizeQty(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 1;
  }
  return Math.min(MAX_QTY, Math.max(1, Math.round(numeric)));
}

function normalizeId(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * @param {unknown} raw stored value
 * @param {string[]|Set<string>} [validProductIds] optionally drop deleted products
 * @returns {{productId: string, qty: number, selected: boolean}[]}
 */
function normalizeCart(raw, validProductIds) {
  if (!Array.isArray(raw)) {
    return [];
  }

  let validIds = null;
  if (Array.isArray(validProductIds)) {
    validIds = new Set(validProductIds.map(String));
  } else if (validProductIds instanceof Set) {
    validIds = validProductIds;
  }

  const merged = new Map();
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const productId = normalizeId(item.productId);
    if (!productId || (validIds && !validIds.has(productId))) {
      continue;
    }
    const qty = normalizeQty(item.qty);
    const selected = item.selected !== false;
    const existing = merged.get(productId);
    if (existing) {
      existing.qty = Math.min(MAX_QTY, existing.qty + qty);
      existing.selected = existing.selected || selected;
    } else {
      merged.set(productId, { productId, qty, selected });
    }
  }
  return Array.from(merged.values());
}

function addItem(cart, productId, qty = 1) {
  const normalized = normalizeCart(cart);
  const id = normalizeId(productId);
  const amount = normalizeQty(qty);
  if (!id) {
    return normalized;
  }

  const existing = normalized.find((item) => item.productId === id);
  if (!existing) {
    return [...normalized, { productId: id, qty: amount, selected: true }];
  }
  return normalized.map((item) => {
    if (item.productId !== id) {
      return item;
    }
    return {
      ...item,
      qty: Math.min(MAX_QTY, item.qty + amount),
      selected: true,
    };
  });
}

function setQty(cart, productId, qty) {
  const normalized = normalizeCart(cart);
  const id = normalizeId(productId);
  if (!id || !normalized.some((item) => item.productId === id)) {
    return normalized;
  }
  const nextQty = normalizeQty(qty);
  return normalized.map((item) => (item.productId === id ? { ...item, qty: nextQty } : item));
}

function removeItem(cart, productId) {
  const id = normalizeId(productId);
  return normalizeCart(cart).filter((item) => item.productId !== id);
}

function setSelected(cart, productId, selected) {
  const id = normalizeId(productId);
  return normalizeCart(cart).map((item) =>
    item.productId === id ? { ...item, selected: Boolean(selected) } : item
  );
}

function toggleSelected(cart, productId) {
  const id = normalizeId(productId);
  return normalizeCart(cart).map((item) =>
    item.productId === id ? { ...item, selected: !item.selected } : item
  );
}

function setAllSelected(cart, selected) {
  return normalizeCart(cart).map((item) => ({ ...item, selected: Boolean(selected) }));
}

function removeSelected(cart) {
  return normalizeCart(cart).filter((item) => !item.selected);
}

function countUnits(cart) {
  return normalizeCart(cart).reduce((total, item) => total + item.qty, 0);
}

function selectedUnits(cart) {
  return normalizeCart(cart)
    .filter((item) => item.selected)
    .reduce((total, item) => total + item.qty, 0);
}

function isAllSelected(cart) {
  const normalized = normalizeCart(cart);
  return normalized.length > 0 && normalized.every((item) => item.selected);
}

module.exports = {
  MAX_QTY,
  normalizeQty,
  normalizeCart,
  addItem,
  setQty,
  removeItem,
  setSelected,
  toggleSelected,
  setAllSelected,
  removeSelected,
  countUnits,
  selectedUnits,
  isAllSelected,
};
