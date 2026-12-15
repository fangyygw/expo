"use strict";

exports.__esModule = true;
exports.withSystemBars = exports.setSystemBarsStyles = void 0;
function _Styles() {
  const data = require("./Styles");
  _Styles = function () {
    return data;
  };
  return data;
}
function _androidPlugins() {
  const data = require("../plugins/android-plugins");
  _androidPlugins = function () {
    return data;
  };
  return data;
}
function WarningAggregator() {
  const data = _interopRequireWildcard(require("../utils/warnings"));
  WarningAggregator = function () {
    return data;
  };
  return data;
}
var cache;
function _interopRequireWildcard(e, t) { if (!t && e && e.__esModule) return e; var r, c, a = Object.defineProperty, n = { __proto__: null, default: e }; if (Object(e) !== e) return n; if (cache || "function" != typeof WeakMap || (cache = new WeakMap()), cache) { if (cache.has(e)) return cache.get(e); cache.set(e, n); } for (c in e) "default" !== c && {}.hasOwnProperty.call(e, c) && ((r = a && Object.getOwnPropertyDescriptor(e, c)) && (r.get || r.set) ? a(n, c, r) : n[c] = e[c]); return n; }
const TAG = 'SYSTEM_BARS_PLUGIN';
const setSystemBarsStyles = styles => {
  styles = (0, _Styles().assignStylesValue)(styles, {
    add: true,
    parent: (0, _Styles().getAppThemeGroup)(),
    name: 'android:statusBarColor',
    value: '@android:color/transparent'
  });
  styles = (0, _Styles().assignStylesValue)(styles, {
    add: true,
    parent: (0, _Styles().getAppThemeGroup)(),
    name: 'android:navigationBarColor',
    value: '@android:color/transparent'
  });
  return styles;
};
exports.setSystemBarsStyles = setSystemBarsStyles;
const withSystemBars = config => {
  if ('androidStatusBar' in config) {
    WarningAggregator().addWarningAndroid(TAG, '`androidStatusBar` is deprecated and has no effect. Use the `expo-status-bar` plugin configuration instead.');
  }
  if ('androidNavigationBar' in config) {
    WarningAggregator().addWarningAndroid(TAG, '`androidNavigationBar` is deprecated and has no effect. Use the `expo-navigation-bar` plugin configuration instead.');
  }
  return (0, _androidPlugins().withAndroidStyles)(config, config => {
    config.modResults = setSystemBarsStyles(config.modResults);
    return config;
  });
};
exports.withSystemBars = withSystemBars;
//# sourceMappingURL=SystemBars.js.map