Component({
  properties: {
    title: { type: String, value: '这里还很安静' },
    description: { type: String, value: '去挑一份今天新到的鲜果，让果篮有点颜色。' },
    actionText: { type: String, value: '' },
  },

  methods: {
    handleAction() {
      this.triggerEvent('action');
    },
  },
});
