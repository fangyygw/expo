const Platform = {
  OS: 'harmony',
  isTesting: true,
  isTV: false,
  constants: { isTesting: true },
  select(options) {
    if ('harmony' in options) return options.harmony;
    return 'native' in options ? options.native : options.default;
  },
};
module.exports = { __esModule: true, default: Platform };
