const { PRODUCT_IDS, getProductById } = require('../../data/products');
const { STORE } = require('../../data/store');
const {
  setQty,
  removeItem,
  toggleSelected,
  setAllSelected,
  countUnits,
  isAllSelected,
} = require('../../utils/cart');
const { moneyText } = require('../../utils/format');
const { loadCart, saveCart } = require('../../utils/storage');
const { syncTabBar } = require('../../utils/tabbar');

Page({
  data: {
    store: STORE,
    lines: [],
    empty: true,
    totalUnits: 0,
    selectedCount: 0,
    subtotalText: '0.00',
    allSelected: false,
    navMeta: '空篮',
  },

  onShow() {
    this._navigating = false;
    this.refresh();
  },

  refresh() {
    const cart = loadCart(PRODUCT_IDS);
    const lines = cart
      .map((item) => {
        const product = getProductById(item.productId);
        if (!product) {
          return null;
        }
        return {
          ...item,
          product,
          lineTotalText: moneyText(product.priceCents * item.qty),
        };
      })
      .filter(Boolean);

    const selectedLines = lines.filter((line) => line.selected);
    const selectedCount = selectedLines.reduce((sum, line) => sum + line.qty, 0);
    const subtotalCents = selectedLines.reduce(
      (sum, line) => sum + line.product.priceCents * line.qty,
      0
    );
    const totalUnits = countUnits(cart);

    this.setData({
      lines,
      empty: lines.length === 0,
      totalUnits,
      selectedCount,
      subtotalText: moneyText(subtotalCents),
      allSelected: isAllSelected(cart),
      navMeta: totalUnits > 0 ? `${totalUnits} 件` : '空篮',
    });
    syncTabBar(this, 'cart');
  },

  persist(cart) {
    if (!saveCart(cart)) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      return false;
    }
    return true;
  },

  toggleLine(event) {
    const productId = event.currentTarget.dataset.id;
    if (!productId) {
      return;
    }
    if (!this.persist(toggleSelected(loadCart(PRODUCT_IDS), productId))) {
      return;
    }
    this.refresh();
  },

  toggleAll() {
    if (!this.persist(setAllSelected(loadCart(PRODUCT_IDS), !this.data.allSelected))) {
      return;
    }
    this.refresh();
  },

  changeQty(event) {
    const productId = event.currentTarget.dataset.id;
    const value = Number(event.detail && event.detail.value);
    if (!productId || !Number.isFinite(value)) {
      return;
    }
    if (!this.persist(setQty(loadCart(PRODUCT_IDS), productId, value))) {
      return;
    }
    this.refresh();
  },

  openDetail(event) {
    const productId = event.currentTarget.dataset.id;
    if (productId) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${productId}` });
    }
  },

  removeLine(event) {
    const productId = event.currentTarget.dataset.id;
    if (!productId) {
      return;
    }
    wx.showModal({
      title: '移除这份鲜果？',
      content: '数量会一并清空，之后也可以再加回来。',
      confirmText: '移除',
      confirmColor: '#E86735',
      success: (result) => {
        if (!result.confirm) {
          return;
        }
        if (!this.persist(removeItem(loadCart(PRODUCT_IDS), productId))) {
          return;
        }
        this.refresh();
      },
    });
  },

  checkout() {
    if (this._navigating) {
      return;
    }
    if (this.data.selectedCount <= 0) {
      wx.showToast({ title: '先选一份鲜果', icon: 'none' });
      return;
    }
    this._navigating = true;
    wx.navigateTo({
      url: '/pages/checkout/checkout',
      fail: () => {
        this._navigating = false;
        wx.showToast({ title: '打开结算失败，请重试', icon: 'none' });
      },
    });
  },

  goShop() {
    wx.switchTab({ url: '/pages/shop/shop' });
  },
});
