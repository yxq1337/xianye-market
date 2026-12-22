Component({
  properties: {
    title: { type: String, value: '' },
    meta: { type: String, value: '' },
    brand: { type: Boolean, value: false },
    back: { type: Boolean, value: false },
    tone: { type: String, value: 'paper' },
  },

  data: {
    statusBarHeight: 20,
    barHeight: 44,
  },

  lifetimes: {
    attached() {
      const app = getApp();
      const globalData = (app && app.globalData) || {};
      let statusBarHeight = Number(globalData.statusBarHeight) || 20;
      let barHeight = Number(globalData.navBarHeight) || 44;

      try {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        statusBarHeight = (info && info.statusBarHeight) || statusBarHeight;
        const capsule = wx.getMenuButtonBoundingClientRect
          ? wx.getMenuButtonBoundingClientRect()
          : null;
        if (capsule && capsule.height && capsule.top >= statusBarHeight) {
          barHeight = (capsule.top - statusBarHeight) * 2 + capsule.height;
        }
      } catch (error) {
        // Keep safe fallback dimensions when capsule metrics are unavailable.
      }

      this.setData({ statusBarHeight, barHeight });
    },
  },

  methods: {
    handleBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack({ delta: 1 });
        return;
      }
      wx.switchTab({ url: '/pages/home/home' });
    },
  },
});
