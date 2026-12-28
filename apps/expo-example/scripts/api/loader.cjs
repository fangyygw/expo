module.exports = function loader(name) {
  return '() => require(' + JSON.stringify(name) + ')';
};
