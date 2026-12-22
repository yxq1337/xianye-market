Component({
  properties: {
    value: { type: Number, value: 1 },
    min: { type: Number, value: 1 },
    max: { type: Number, value: 99 },
    compact: { type: Boolean, value: false },
    disabled: { type: Boolean, value: false },
  },

  methods: {
    decrease() {
      this.emitChange(this.data.value - 1);
    },

    increase() {
      this.emitChange(this.data.value + 1);
    },

    emitChange(next) {
      if (this.data.disabled) {
        return;
      }
      const min = Number.isFinite(Number(this.data.min)) ? Number(this.data.min) : 1;
      const max = Number.isFinite(Number(this.data.max)) ? Number(this.data.max) : 99;
      const value = Math.max(min, Math.min(max, next));
      if (value !== this.data.value) {
        this.triggerEvent('change', { value });
      }
    },
  },
});
