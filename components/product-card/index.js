Component({
  properties: {
    product: { type: Object, value: {} },
    variant: { type: String, value: 'grid' },
    showAdd: { type: Boolean, value: true },
    replace: { type: Boolean, value: false },
  },

  methods: {
    openDetail() {
      const product = this.data.product;
      if (!product || !product.id) {
        return;
      }
      const options = {
        url: `/pages/detail/detail?id=${product.id}`,
        fail: () => {
          wx.showToast({ title: '页面打开失败，请重试', icon: 'none' });
        },
      };
      if (this.data.replace) {
        wx.redirectTo(options);
      } else {
        wx.navigateTo(options);
      }
    },

    handleAdd() {
      const product = this.data.product;
      if (!product || !product.id) {
        return;
      }
      this.triggerEvent('add', { product });
    },
  },
});
