const { PRODUCT_IDS } = require('../../data/products');
const { STORE } = require('../../data/store');
const { countUnits } = require('../../utils/cart');
const { maskPhone } = require('../../utils/format');
const {
  loadCart,
  loadOrders,
  loadAddress,
  loadMember,
  clearMember,
  clearLocalData,
} = require('../../utils/storage');
const { syncTabBar } = require('../../utils/tabbar');
const {
  contactStore,
  showStoreInfo,
  openLocation,
} = require('../../utils/store-actions');

function maskAddress(address) {
  if (!address) {
    return '到店自取 · 结算时选择';
  }
  const characters = Array.from(address);
  return `${characters.slice(0, Math.min(3, characters.length)).join('')}…`;
}

function maskName(name) {
  const characters = typeof name === 'string' ? Array.from(name.trim()) : [];
  return characters.length > 0 ? `${characters[0]}**` : '';
}

Page({
  data: {
    store: STORE,
    member: null,
    maskedPhone: '',
    orderCount: 0,
    pendingCount: 0,
    cartCount: 0,
    address: { name: '', phone: '', address: '' },
    hasAddress: false,
    maskedName: '',
    maskedAddress: '',
    maskedAddressPhone: '',
    showFullAddress: false,
    version: '1.0.0',
  },

  onShow() {
    syncTabBar(this, 'profile');
    this.refresh();
  },

  refresh() {
    const orders = loadOrders();
    const cart = loadCart(PRODUCT_IDS);
    const address = loadAddress();
    const member = loadMember();
    this.setData({
      member,
      maskedPhone: member ? maskPhone(member.phone) : '',
      orderCount: orders.length,
      pendingCount: orders.filter((order) => order.status === 'PENDING').length,
      cartCount: countUnits(cart),
      address,
      hasAddress: Boolean(address.name || address.phone || address.address),
      maskedName: maskName(address.name),
      maskedAddress: maskAddress(address.address),
      maskedAddressPhone: maskPhone(address.phone),
      showFullAddress: false,
    });
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  goOrders(event) {
    const status = (event && event.currentTarget.dataset.status) || 'all';
    wx.navigateTo({ url: `/pages/orders/orders?status=${status}` });
  },

  goCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goShop() {
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  toggleAddress() {
    this.setData({ showFullAddress: !this.data.showFullAddress });
  },

  contact() {
    contactStore();
  },

  storeInfo() {
    showStoreInfo();
  },

  navigateStore() {
    openLocation();
  },

  logout() {
    wx.showModal({
      title: '退出会员登录？',
      content: '退出后本机订单和地址仍会保留，下次登录可以继续使用。',
      confirmText: '退出登录',
      success: (result) => {
        if (!result.confirm) {
          return;
        }
        if (!clearMember()) {
          wx.showToast({ title: '退出失败，请重试', icon: 'none' });
          return;
        }
        this.refresh();
        wx.showToast({ title: '已退出登录', icon: 'none' });
      },
    });
  },

  about() {
    wx.showModal({
      title: '关于鲜野市集',
      content:
        '鲜野市集是一个云南本地鲜果演示店铺。每天八点上新，支持同城配送和到店自取。本小程序为前端演示，不接真实登录、支付和配送。',
      showCancel: false,
      confirmText: '知道了',
    });
  },

  clearData() {
    wx.showModal({
      title: '清除本机数据',
      content: '购物车、订单、地址和会员状态都会从这台设备移除，且无法恢复。',
      confirmText: '清除',
      confirmColor: '#E86735',
      success: (result) => {
        if (!result.confirm) {
          return;
        }
        if (!clearLocalData()) {
          wx.showToast({ title: '清除失败，请重试', icon: 'none' });
          return;
        }
        this.refresh();
        syncTabBar(this, 'profile');
        wx.showToast({ title: '已清除本机数据', icon: 'none' });
      },
    });
  },
});
