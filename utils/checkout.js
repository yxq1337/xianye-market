/**
 * Checkout math. All amounts are integer cents.
 */

const FREE_SHIPPING_CENTS = 5800;
const SHIPPING_FEE_CENTS = 500;

function safeCents(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.round(numeric);
}

function linesForCart(cart, getProduct) {
  if (!Array.isArray(cart) || typeof getProduct !== 'function') {
    return [];
  }

  return cart.reduce((lines, item) => {
    if (!item || item.selected !== true) {
      return lines;
    }
    const product = getProduct(item.productId);
    if (!product) {
      return lines;
    }
    const qty = Number.isFinite(Number(item.qty)) ? Math.max(1, Math.round(Number(item.qty))) : 1;
    lines.push({
      productId: item.productId,
      qty,
      product,
      lineTotalCents: safeCents(product.priceCents) * qty,
    });
    return lines;
  }, []);
}

/**
 * Build a transient one-line cart for "buy now". It deliberately does not read
 * or modify the saved cart: the chosen quantity must not stack with an
 * existing line, and backing out must leave the cart untouched.
 * @param {{productId?: string, qty?: number}|null} draft
 * @param {(id: string) => object|null} getProduct
 * @returns {{productId: string, qty: number, selected: boolean}[]}
 */
function buildBuyNowCart(draft, getProduct) {
  if (!draft || typeof draft !== 'object' || typeof getProduct !== 'function') {
    return [];
  }
  const productId = typeof draft.productId === 'string' ? draft.productId.trim() : '';
  if (!productId || !getProduct(productId)) {
    return [];
  }
  const numeric = Number(draft.qty);
  const qty = Number.isFinite(numeric) ? Math.min(99, Math.max(1, Math.round(numeric))) : 1;
  return [{ productId, qty, selected: true }];
}

function shippingFeeFor(subtotalCents, delivery) {
  const subtotal = safeCents(subtotalCents);
  if (subtotal <= 0 || delivery !== 'express') {
    return 0;
  }
  return subtotal >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_FEE_CENTS;
}

function buildTotals(cart, getProduct, delivery = 'express') {
  const lines = linesForCart(cart, getProduct);
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const shippingCents = shippingFeeFor(subtotalCents, delivery);
  return {
    lines,
    count,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}

module.exports = {
  FREE_SHIPPING_CENTS,
  SHIPPING_FEE_CENTS,
  linesForCart,
  buildBuyNowCart,
  shippingFeeFor,
  buildTotals,
};
