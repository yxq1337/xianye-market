const { PRODUCT_IDS, searchProducts } = require('../../data/products');
const { addItem } = require('../../utils/cart');
const { loadCart, saveCart } = require('../../utils/storage');

Page({
  data: {
    query: '',
    results: [],
    hotKeywords: ['草莓', '阳光玫瑰', '水果礼盒', '蓝莓', '车厘子', '农场'],
  },

  handleInput(event) {
    const query = event.detail.value || '';
    this.setData({
      query,
      results: searchProducts(query),
    });
  },

  handleConfirm() {
    this.setData({ results: searchProducts(this.data.query) });
    wx.hideKeyboard();
  },

  selectKeyword(event) {
    const keyword = event.currentTarget.dataset.keyword || '';
    this.setData({
      query: keyword,
      results: searchProducts(keyword),
    });
    wx.hideKeyboard();
  },

  clearSearch() {
    this.setData({ query: '', results: [] });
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
    wx.showToast({ title: '已加入购物车', icon: 'none', duration: 1100 });
  },
});
