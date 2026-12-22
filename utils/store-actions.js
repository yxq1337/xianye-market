const { STORE } = require('../data/store');

function showDemoNotice(action) {
  wx.showModal({
    title: '演示门店',
    content: `${action}当前使用虚构的门店电话与坐标，不会打开系统拨号或地图。正式上线前，请在 data/store.js 换成真实信息，并把 isDemo 设为 false。`,
    showCancel: false,
    confirmText: '知道了',
  });
}

function openLocation() {
  if (STORE.isDemo) {
    showDemoNotice('导航');
    return;
  }
  wx.openLocation({
    latitude: STORE.latitude,
    longitude: STORE.longitude,
    name: STORE.name,
    address: STORE.address,
    scale: 16,
    fail: () => {
      wx.showToast({ title: '无法打开地图，请稍后重试', icon: 'none' });
    },
  });
}

function callStore() {
  if (STORE.isDemo) {
    showDemoNotice('拨号');
    return;
  }
  wx.makePhoneCall({
    phoneNumber: STORE.phone,
    fail: () => {
      wx.showToast({ title: '无法拨号，请稍后重试', icon: 'none' });
    },
  });
}

function contactStore() {
  wx.showModal({
    title: '联系鲜野市集',
    content: `微信（演示）：${STORE.wechat}\n电话（演示）：${STORE.phone}\n${STORE.hours}\n\n演示信息仅用于界面展示，请不要据此联系真实商家。`,
    confirmText: '复制演示微信',
    success: (result) => {
      if (!result.confirm) {
        return;
      }
      wx.setClipboardData({
        data: STORE.wechat,
        success: () => {
          wx.showToast({ title: '演示微信号已复制', icon: 'none' });
        },
        fail: () => {
          wx.showToast({ title: '复制失败，请重试', icon: 'none' });
        },
      });
    },
  });
}

function showStoreInfo() {
  const demoNote = STORE.isDemo ? '\n\n演示信息，未接入真实门店。' : '';
  wx.showModal({
    title: STORE.name,
    content: `${STORE.address}\n${STORE.hours}\n电话（演示）：${STORE.phone}\n${STORE.notice}${demoNote}`,
    confirmText: STORE.isDemo ? '知道了' : '导航到店',
    cancelText: '关闭',
    success: (result) => {
      if (!STORE.isDemo && result.confirm) {
        openLocation();
      }
    },
  });
}

module.exports = {
  openLocation,
  callStore,
  contactStore,
  showStoreInfo,
};
