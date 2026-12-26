// A platform-specific loader prevents Metro from resolving Harmony-only
// diagnostics in an official Android or iOS package without that JS entry.
module.exports = function loader(name) {
  const method = { 'expo-dev-launcher': 'launcher', '@expo/log-box/diagnostics': 'diagnostics' }[
    name
  ];
  return method
    ? '() => require("./harmonyExtras").' + method + '()'
    : '() => require(' + JSON.stringify(name) + ')';
};
