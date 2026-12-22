const { contactStore } = require('../../utils/store-actions');

Component({
  properties: {
    bottom: { type: String, value: '150rpx' },
  },

  methods: {
    handleTap() {
      contactStore();
    },
  },
});
