const {
  PRODUCT_IDS,
  getProductById,
  getFlashProducts,
} = require('../../data/products');
const { STORE } = require('../../data/store');
const { addItem, countUnits } = require('../../utils/cart');
const { loadCart, saveCart } = require('../../utils/storage');
const {
  openLocation,
  callStore,
  contactStore,
} = require('../../utils/store-actions');

Page({
  data: {
    product: null,
    qty: 1,
    cartCount: 0,
    store: STORE,
    flashProducts: [],
  },

  onLoad(options) {
    const product = getProductById(options && options.id);
    if (!product) {
      return;
    }
    const flashProducts = getFlashProducts().filter((item) => item.id !== product.id);
    this.setData({ product, flashProducts });
  },

  onShow() {
    this._navigating = false;
    this.setData({ cartCount: countUnits(loadCart(PRODUCT_IDS)) });
  },

  changeQty(event) {
    const value = Number(event.detail && event.detail.value);
    if (Number.isFinite(value)) {
      this.setData({ qty: value });
    }
  },

  addToCart() {
    const product = this.data.product;
    if (!product) {
      return;
    }
    const next = addItem(loadCart(PRODUCT_IDS), product.id, this.data.qty);
    if (!saveCart(next)) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      return;
    }
    this.setData({ cartCount: countUnits(next) });
    wx.showToast({ title: '已加入购物车', icon: 'none', duration: 1100 });
  },

  handleFlashAdd(event) {
    const product = event.detail && event.detail.product;
    if (!product || !product.id) {
      return;
    }
    const next = addItem(loadCart(PRODUCT_IDS), product.id, 1);
    if (!saveCart(next)) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      return;
    }
    this.setData({ cartCount: countUnits(next) });
    wx.showToast({ title: '已加入购物车', icon: 'none', duration: 1100 });
  },

  buyNow() {
    const product = this.data.product;
    if (!product || this._navigating) {
      return;
    }
    const app = getApp();
    if (!app || !app.globalData) {
      wx.showToast({ title: '暂时无法结算，请重试', icon: 'none' });
      return;
    }
    this._navigating = true;
    app.globalData.buyNow = {
      productId: product.id,
      qty: this.data.qty,
    };
    wx.navigateTo({
      url: '/pages/checkout/checkout?mode=buynow',
      fail: () => {
        this._navigating = false;
        app.globalData.buyNow = null;
        wx.showToast({ title: '打开结算失败，请重试', icon: 'none' });
      },
    });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },

  goCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goShop() {
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  handleNavigate() {
    openLocation();
  },

  handleCall() {
    callStore();
  },

  handleContact() {
    contactStore();
  },

  onShareAppMessage() {
    const product = this.data.product;
    return {
      title: product ? `${product.name} · 鲜野市集` : '鲜野市集',
      path: product ? `/pages/detail/detail?id=${product.id}` : '/pages/home/home',
    };
  },
});
