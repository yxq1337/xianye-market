const {
  PRODUCT_IDS,
  getFeatured,
  getGiftProducts,
  getFarmProducts,
} = require('../../data/products');
const { STORE } = require('../../data/store');
const { addItem } = require('../../utils/cart');
const { loadCart, saveCart } = require('../../utils/storage');
const { syncTabBar } = require('../../utils/tabbar');
const { showStoreInfo } = require('../../utils/store-actions');

Page({
  data: {
    store: STORE,
    featured: [],
    gifts: [],
    farm: [],
  },

  onLoad() {
    this.setData({
      featured: getFeatured(),
      gifts: getGiftProducts(),
      farm: getFarmProducts(),
    });
  },

  onShow() {
    syncTabBar(this, 'home');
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
    syncTabBar(this, 'home');
    wx.showToast({ title: '已加入购物车', icon: 'none', duration: 1100 });
  },

  goShop() {
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  goSearch() {
    wx.navigateTo({ url: '/pages/search/search' });
  },

  goSeasonal() {
    const app = getApp();
    if (app && app.globalData) {
      app.globalData.pendingCategory = 'seasonal';
    }
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  goGift() {
    const app = getApp();
    if (app && app.globalData) {
      app.globalData.pendingCategory = 'gift';
    }
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  showPickupInfo() {
    wx.showModal({
      title: '到店自取',
      content: `${STORE.name}\n${STORE.address}\n${STORE.hours}\n到店自取免运费，今日 21:00 前可取。`,
      confirmText: '去挑水果',
      cancelText: '知道了',
      success: (result) => {
        if (result.confirm) {
          const app = getApp();
          if (app && app.globalData) {
            app.globalData.fulfillment = 'pickup';
          }
          this.goShop();
        }
      },
    });
  },

  showDeliveryInfo() {
    wx.showModal({
      title: '同城配送',
      content: `${STORE.deliveryNote}\n满 ¥58 免运费，未满收取 ¥5 配送费。水果分拣后冷藏打包。`,
      confirmText: '去挑水果',
      cancelText: '知道了',
      success: (result) => {
        if (result.confirm) {
          const app = getApp();
          if (app && app.globalData) {
            app.globalData.fulfillment = 'express';
          }
          this.goShop();
        }
      },
    });
  },

  openStoreInfo() {
    showStoreInfo();
  },

  onShareAppMessage() {
    return {
      title: '鲜野市集 · 每天八点，新货到店',
      path: '/pages/home/home',
    };
  },
});
