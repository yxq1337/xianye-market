App({
  onLaunch() {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const statusBarHeight = info && info.statusBarHeight ? info.statusBarHeight : 20;
    let navBarHeight = 44;

    try {
      const capsule = wx.getMenuButtonBoundingClientRect();
      if (capsule && capsule.height && capsule.top >= statusBarHeight) {
        navBarHeight = (capsule.top - statusBarHeight) * 2 + capsule.height;
      }
    } catch (error) {
      // The capsule API is unavailable in some simulator versions; 44px is the safe fallback.
    }

    this.globalData.statusBarHeight = statusBarHeight;
    this.globalData.navBarHeight = navBarHeight;
  },

  globalData: {
    statusBarHeight: 20,
    navBarHeight: 44,
    pendingCategory: '',
    buyNow: null,
    fulfillment: 'express',
  },
});
