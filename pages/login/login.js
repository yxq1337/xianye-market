const { STORE } = require('../../data/store');
const { validatePhone } = require('../../utils/validate');
const { saveMember } = require('../../utils/storage');

const DEMO_PHONE = '13800000000';
const DEMO_CODE = '8888';

Page({
  data: {
    store: STORE,
    mode: 'quick',
    agreed: false,
    phone: '',
    code: '',
    codeSent: false,
    submitting: false,
  },

  toggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  showAgreement() {
    wx.showModal({
      title: '演示协议',
      content:
        '这是演示店铺的用户服务与隐私说明。快捷登录使用演示号码；验证码登录会把输入的手机号保存在本机。登录信息不会上传，也不会获取微信头像或资料。清除小程序数据即可删除。',
      showCancel: false,
      confirmText: '知道了',
    });
  },

  quickLogin() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意协议', icon: 'none' });
      return;
    }
    this.completeLogin(DEMO_PHONE, '鲜野会员');
  },

  switchToPhone() {
    this.setData({ mode: 'phone' });
  },

  switchToQuick() {
    this.setData({ mode: 'quick' });
  },

  onPhoneInput(event) {
    this.setData({ phone: event.detail.value || '', codeSent: false });
  },

  onCodeInput(event) {
    this.setData({ code: event.detail.value || '' });
  },

  sendCode() {
    if (!validatePhone(this.data.phone)) {
      wx.showToast({ title: '请先输入 11 位手机号', icon: 'none' });
      return;
    }
    this.setData({ codeSent: true });
    wx.showToast({ title: `演示验证码：${DEMO_CODE}`, icon: 'none', duration: 2500 });
  },

  phoneLogin() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并同意协议', icon: 'none' });
      return;
    }
    if (!validatePhone(this.data.phone)) {
      wx.showToast({ title: '请填写 11 位手机号', icon: 'none' });
      return;
    }
    if (this.data.code !== DEMO_CODE) {
      wx.showToast({ title: '验证码不正确', icon: 'none' });
      return;
    }
    this.completeLogin(this.data.phone, '鲜野会员');
  },

  completeLogin(phone, nickname) {
    if (this.data.submitting) {
      return;
    }
    this.setData({ submitting: true });
    const saved = saveMember({
      nickname,
      phone,
      joinedAt: Date.now(),
    });
    if (!saved) {
      this.setData({ submitting: false });
      wx.showToast({ title: '登录保存失败，请重试', icon: 'none' });
      return;
    }
    wx.showToast({ title: '登录成功', icon: 'none', duration: 900 });
    this._loginTimer = setTimeout(() => {
      this.back();
    }, 400);
  },

  skipLogin() {
    this.back();
  },

  onUnload() {
    if (this._loginTimer) {
      clearTimeout(this._loginTimer);
    }
  },

  back() {
    const pages = getCurrentPages();
    if (!pages.length || pages[pages.length - 1] !== this) {
      return;
    }
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({ url: '/pages/profile/profile' });
  },
});
