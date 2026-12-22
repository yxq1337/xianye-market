const {
  CATEGORIES,
  PRODUCTS,
  PRODUCT_IDS,
  filterProducts,
} = require('../../data/products');
const { addItem } = require('../../utils/cart');
const { loadCart, saveCart } = require('../../utils/storage');
const { syncTabBar } = require('../../utils/tabbar');

Page({
  data: {
    categories: CATEGORIES,
    active: 'all',
    products: [],
    count: 0,
    totalCount: PRODUCTS.length,
  },

  onLoad() {
    this.applyCategory('all');
  },

  onShow() {
    syncTabBar(this, 'shop');

    const app = getApp();
    const pending = app && app.globalData ? app.globalData.pendingCategory : '';
    if (pending) {
      app.globalData.pendingCategory = '';
      this.applyCategory(pending);
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    }
  },

  applyCategory(category) {
    const active = CATEGORIES.some((item) => item.id === category) ? category : 'all';
    const products = filterProducts(active);
    this.setData({ active, products, count: products.length });
  },

  selectCategory(event) {
    const category = event.currentTarget.dataset.category;
    if (!category || category === this.data.active) {
      return;
    }
    this.applyCategory(category);
    wx.pageScrollTo({ scrollTop: 0, duration: 180 });
  },

  showAll() {
    this.applyCategory('all');
  },

  handleAdd(event) {
    const product = event.detail && event.detail.product;
    if (!product || !product.id) {
      return;
    }
    const next = addItem(loadCart(PRODUCT_IDS), product.id, 1);
    if (!saveCart(next)) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      return;
    }
    syncTabBar(this, 'shop');
    wx.showToast({ title: '已加入购物车', icon: 'none', duration: 1100 });
  },

  goSearch() {
    wx.navigateTo({ url: '/pages/search/search' });
  },

  onShareAppMessage() {
    return {
      title: '鲜野市集 · 今日鲜果都在这里',
      path: '/pages/shop/shop',
    };
  },
});
