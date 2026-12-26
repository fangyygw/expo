'use strict';
const { validate } = require('@expo/schema-utils');
const schema = require('./plugin/options.json');
function withHarmony(config, props) {
  validate(schema, props ?? {});
  return { ...config, extra: { ...config.extra, router: { ...config.extra?.router, ...props } } };
}
module.exports = withHarmony;
