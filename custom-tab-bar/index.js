const { PRODUCT_IDS } = require('../data/products');
const { loadCart } = require('../utils/storage');
const { countUnits } = require('../utils/cart');
const { openLocation } = require('../utils/store-actions');

Component({
  data: {
    selected: 'home',
    cartCount: 0,
    list: [
      {
        key: 'home',
        text: '首页',
        pagePath: '/pages/home/home',
        icon: '/assets/icons/home.png',
        activeIcon: '/assets/icons/home-active.png',
        type: 'tab',
      },
      {
        key: 'shop',
        text: '全部商品',
        pagePath: '/pages/shop/shop',
        icon: '/assets/icons/grid.png',
        activeIcon: '/assets/icons/grid-active.png',
        type: 'tab',
      },
      {
        key: 'cart',
        text: '购物车',
        pagePath: '/pages/cart/cart',
        icon: '/assets/icons/cart-white.png',
        activeIcon: '/assets/icons/cart-white.png',
        type: 'tab',
        center: true,
        badge: true,
      },
      {
        key: 'store',
        text: '导航到店',
        icon: '/assets/icons/pin.png',
        activeIcon: '/assets/icons/pin-active.png',
        type: 'action',
      },
      {
        key: 'profile',
        text: '会员中心',
        pagePath: '/pages/profile/profile',
        icon: '/assets/icons/user.png',
        activeIcon: '/assets/icons/user-active.png',
        type: 'tab',
      },
    ],
  },

  lifetimes: {
    attached() {
      let selected = this.data.selected;
      try {
        const pages = getCurrentPages();
        const current = pages[pages.length - 1];
        const route = current && current.route ? `/${current.route}` : '';
        const currentItem = this.data.list.find(
          (item) => item.type === 'tab' && item.pagePath === route
        );
        if (currentItem) {
          selected = currentItem.key;
        }
      } catch (error) {
        // Keep the default tab when the route is temporarily unavailable.
      }
      this.refresh(selected);
    },
  },

  methods: {
    refresh(selectedKey) {
      let cartCount = 0;
      try {
        cartCount = countUnits(loadCart(PRODUCT_IDS));
      } catch (error) {
        cartCount = 0;
      }
      const exists = this.data.list.some((item) => item.key === selectedKey);
      this.setData({
        selected: exists ? selectedKey : this.data.selected,
        cartCount,
      });
    },

    handleTap(event) {
      const index = Number(event.currentTarget.dataset.index);
      const item = this.data.list[index];
      if (!item) {
        return;
      }
      if (item.type === 'action') {
        openLocation();
        return;
      }
      if (item.key === this.data.selected) {
        return;
      }
      wx.switchTab({ url: item.pagePath });
    },
  },
});
