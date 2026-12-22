const { PRODUCT_IDS, getProductById } = require('../../data/products');
const { addItem } = require('../../utils/cart');
const { moneyText, formatOrderTime } = require('../../utils/format');
const { completeOrder } = require('../../utils/orders');
const { loadOrders, saveOrders, loadCart, saveCart } = require('../../utils/storage');

const FILTERS = [
  { id: 'all', name: '全部' },
  { id: 'PENDING', name: '待配送' },
  { id: 'COMPLETED', name: '已完成' },
];

Page({
  data: {
    filters: FILTERS.map((item) => ({ ...item, count: 0 })),
    filter: 'all',
    orders: [],
    visibleOrders: [],
    empty: false,
    emptyTitle: '还没有订单',
    emptyDescription: '挑一份今天新到的鲜果，下一单从这里开始。',
    emptyAction: '去挑水果',
    fresh: false,
  },

  onLoad(options) {
    const requested = options && options.status;
    const filter =
      requested === 'PENDING' || requested === 'pending'
        ? 'PENDING'
        : requested === 'COMPLETED' || requested === 'completed'
          ? 'COMPLETED'
          : 'all';
    this.setData({ filter });
    if (options && options.fresh === '1') {
      this.setData({ fresh: true });
      this._freshTimer = setTimeout(() => {
        this.setData({ fresh: false });
      }, 6000);
    }
  },

  onShow() {
    this.loadAll();
  },

  onUnload() {
    if (this._freshTimer) {
      clearTimeout(this._freshTimer);
    }
  },

  loadAll() {
    const orders = loadOrders().map((order) => {
      const address = order.address || {};
      const addressLine = [address.name, address.phone, address.address]
        .filter(Boolean)
        .join(' · ');
      return {
        ...order,
        timeText: formatOrderTime(order.createdAt),
        totalText: moneyText(order.totalCents),
        shippingText: order.shippingCents > 0 ? `含运费 ¥${moneyText(order.shippingCents)}` : '免运费',
        isPending: order.status === 'PENDING',
        addressLine,
        items: (Array.isArray(order.items) ? order.items : [])
          .filter((item) => item && typeof item === 'object')
          .map((item) => ({
            ...item,
            lineTotalText: moneyText(Number(item.priceCents) * Number(item.qty)),
          })),
      };
    });

    this.setData({
      orders,
      filters: FILTERS.map((item) => ({
        ...item,
        count:
          item.id === 'all'
            ? orders.length
            : orders.filter((order) => order.status === item.id).length,
      })),
    });
    this.applyFilter(orders);
  },

  applyFilter(sourceOrders) {
    const orders = Array.isArray(sourceOrders) ? sourceOrders : this.data.orders;
    const visibleOrders =
      this.data.filter === 'all'
        ? orders
        : orders.filter((order) => order.status === this.data.filter);
    const hasAnyOrder = orders.length > 0;
    const isFiltered = this.data.filter !== 'all';

    this.setData({
      visibleOrders,
      empty: visibleOrders.length === 0,
      emptyTitle: hasAnyOrder && isFiltered ? '这个状态下没有订单' : '还没有订单',
      emptyDescription:
        hasAnyOrder && isFiltered
          ? '换一个筛选，或者看看今天的当季鲜果。'
          : '挑一份今天新到的鲜果，下一单从这里开始。',
      emptyAction: hasAnyOrder && isFiltered ? '查看全部订单' : '去挑水果',
    });
  },

  setFilter(event) {
    const filter = event.currentTarget.dataset.filter;
    if (!filter || filter === this.data.filter) {
      return;
    }
    this.setData({ filter });
    this.applyFilter();
  },

  confirmReceive(event) {
    const orderId = event.currentTarget.dataset.id;
    if (!orderId) {
      return;
    }
    wx.showModal({
      title: '把订单标记为已完成？',
      content: '演示店铺没有真实配送状态，这一步只用于归档订单。',
      confirmText: '标记完成',
      success: (result) => {
        if (!result.confirm) {
          return;
        }
        const next = loadOrders().map((order) =>
          order.id === orderId ? completeOrder(order) : order
        );
        if (!saveOrders(next)) {
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
          return;
        }
        this.loadAll();
        wx.showToast({ title: '订单已标记完成', icon: 'none' });
      },
    });
  },

  buyAgain(event) {
    const orderId = event.currentTarget.dataset.id;
    const order = loadOrders().find((item) => item.id === orderId);
    if (!order) {
      return;
    }

    let cart = loadCart(PRODUCT_IDS);
    let added = 0;
    let skipped = 0;
    (order.items || []).forEach((item) => {
      if (!item || typeof item !== 'object') {
        return;
      }
      if (!getProductById(item.productId)) {
        skipped += 1;
        return;
      }
      cart = addItem(cart, item.productId, item.qty);
      added += 1;
    });

    if (added === 0) {
      wx.showToast({
        title: skipped > 0 ? '这些鲜果暂时下架了' : '没有可加购的商品',
        icon: 'none',
      });
      return;
    }
    if (!saveCart(cart)) {
      wx.showToast({ title: '保存失败，请重试', icon: 'none' });
      return;
    }
    wx.switchTab({
      url: '/pages/cart/cart',
      success: () => {
        wx.showToast({
          title: skipped > 0 ? `已放回 ${added} 款 · ${skipped} 款已下架` : '已放回购物车',
          icon: 'none',
        });
      },
    });
  },

  openProduct(event) {
    const productId = event.currentTarget.dataset.id;
    if (productId && getProductById(productId)) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${productId}` });
    }
  },

  handleEmptyAction() {
    if (this.data.orders.length > 0) {
      this.setData({ filter: 'all' });
      this.applyFilter();
      return;
    }
    wx.switchTab({ url: '/pages/shop/shop' });
  },

  dismissFresh() {
    this.setData({ fresh: false });
  },
});
