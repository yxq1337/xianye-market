const { PRODUCT_IDS, getProductById } = require('../../data/products');
const { STORE } = require('../../data/store');
const { buildTotals, buildBuyNowCart } = require('../../utils/checkout');
const { moneyText } = require('../../utils/format');
const { validateCheckout } = require('../../utils/validate');
const { snapshotItems, createOrder } = require('../../utils/orders');
const { removeSelected } = require('../../utils/cart');
const {
  loadCart,
  saveCart,
  loadAddress,
  saveAddress,
  addOrder,
} = require('../../utils/storage');

Page({
  data: {
    store: STORE,
    deliveries: [
      { id: 'express', name: '同城配送', note: '今日 20:00 前下单，明日送达' },
      { id: 'pickup', name: '到店自取', note: '文林店自提，免运费' },
    ],
    delivery: 'express',
    mode: 'cart',
    emptyAction: '回购物车',
    form: { name: '', phone: '', address: '', note: '' },
    lines: [],
    subtotalText: '0.00',
    shippingNote: '已满 ¥58 · 免运费',
    totalText: '0.00',
    ready: false,
    submitting: false,
    placed: false,
  },

  onLoad(options) {
    const mode = options && options.mode === 'buynow' ? 'buynow' : 'cart';
    const app = getApp();
    const delivery =
      app && app.globalData && app.globalData.fulfillment === 'pickup'
        ? 'pickup'
        : 'express';

    this.setData({
      mode,
      delivery,
      emptyAction: mode === 'buynow' ? '去挑水果' : '回购物车',
    });

    if (mode === 'buynow') {
      // Snapshot the transient draft so this page is independent of any other
      // checkout instance that might clear the shared app.globalData value.
      this._buyNowCart = this.getBuyNowCart();
      this.clearBuyNowDraft();
    }

    const totals = this.getTotals(delivery, mode);
    if (!totals.lines.length) {
      return;
    }

    const saved = loadAddress();
    this.setData({
      form: {
        name: saved.name,
        phone: saved.phone,
        address: saved.address,
        note: '',
      },
      lines: totals.lines.map((line) => ({
        productId: line.productId,
        name: line.product.name,
        categoryName: line.product.categoryName,
        image: line.product.image,
        spec: `${line.product.spec} · ${line.product.origin}`,
        qty: line.qty,
        lineTotalText: moneyText(line.lineTotalCents),
      })),
      subtotalText: moneyText(totals.subtotalCents),
      shippingNote: this.shippingLabel(delivery, totals.shippingCents),
      totalText: moneyText(totals.totalCents),
      ready: true,
    });
  },

  onUnload() {
    if (this.data.mode === 'buynow') {
      this.clearBuyNowDraft();
    }
  },

  getBuyNowCart() {
    const app = getApp();
    const draft = app && app.globalData ? app.globalData.buyNow : null;
    return buildBuyNowCart(draft, getProductById);
  },

  getTotals(delivery, mode = this.data.mode) {
    const cart =
      mode === 'buynow'
        ? this._buyNowCart || []
        : loadCart(PRODUCT_IDS);
    return buildTotals(cart, getProductById, delivery);
  },

  clearBuyNowDraft() {
    const app = getApp();
    if (app && app.globalData) {
      app.globalData.buyNow = null;
    }
  },

  shippingLabel(delivery, shippingCents) {
    if (delivery === 'pickup') {
      return '到店自取 · 免运费';
    }
    return shippingCents > 0
      ? `同城配送 ¥${moneyText(shippingCents)}`
      : '已满 ¥58 · 免运费';
  },

  selectDelivery(event) {
    const delivery = event.currentTarget.dataset.id;
    if (!delivery || delivery === this.data.delivery) {
      return;
    }
    const totals = this.getTotals(delivery);
    this.setData({
      delivery,
      subtotalText: moneyText(totals.subtotalCents),
      shippingNote: this.shippingLabel(delivery, totals.shippingCents),
      totalText: moneyText(totals.totalCents),
    });
  },

  onFieldInput(event) {
    const field = event.currentTarget.dataset.field;
    if (!['name', 'phone', 'address', 'note'].includes(field)) {
      return;
    }
    this.setData({ [`form.${field}`]: event.detail.value });
  },

  submitOrder() {
    if (this.data.placed) {
      this.goToOrders();
      return;
    }
    if (this.data.submitting || !this.data.ready) {
      return;
    }

    const form = this.data.form;
    const delivery = this.data.delivery;
    const validation = validateCheckout(form, delivery);
    if (!validation.valid) {
      wx.showToast({ title: validation.firstError, icon: 'none' });
      return;
    }

    const totals = this.getTotals(delivery);
    if (!totals.lines.length) {
      wx.showToast({ title: '购物车已空，请重新选择', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });

    const name = form.name.trim();
    const phone = form.phone.trim();
    const address = delivery === 'express' ? form.address.trim() : STORE.address;
    const order = createOrder({
      items: snapshotItems(totals.lines),
      subtotalCents: totals.subtotalCents,
      shippingCents: totals.shippingCents,
      totalCents: totals.totalCents,
      delivery,
      address: { name, phone, address },
      note: form.note,
    });

    const savedOrders = addOrder(order);
    if (!savedOrders) {
      this.setData({ submitting: false });
      wx.showToast({ title: '订单保存失败，请重试', icon: 'none' });
      return;
    }

    this.setData({ placed: true, submitting: false });

    if (delivery === 'express') {
      saveAddress({
        name,
        phone,
        address: form.address,
      });
    }

    if (this.data.mode === 'buynow') {
      this.clearBuyNowDraft();
      this.goToOrders();
      return;
    }

    const cleared = saveCart(removeSelected(loadCart(PRODUCT_IDS)));
    if (!cleared) {
      wx.showModal({
        title: '订单已创建',
        content: '购物车未能清空，已购商品可能仍显示在车中。请勿重复提交，可稍后手动移除。',
        showCancel: false,
        confirmText: '查看订单',
        success: () => {
          this.goToOrders();
        },
      });
      return;
    }

    this.goToOrders();
  },

  goToOrders() {
    wx.redirectTo({
      url: '/pages/orders/orders?fresh=1',
      fail: () => {
        wx.showToast({ title: '订单已创建，请从「会员中心 → 我的订单」查看', icon: 'none' });
      },
    });
  },

  goEmptyAction() {
    if (this.data.mode === 'buynow') {
      wx.switchTab({ url: '/pages/shop/shop' });
      return;
    }
    this.goCart();
  },

  goCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },
});
