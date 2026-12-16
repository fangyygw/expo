const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// DevEco creates a second dependency tree and a bundled copy of the app in this directory.
const host = path.resolve(__dirname, 'harmony').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocked = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(blocked) ? blocked : blocked ? [blocked] : []),
  new RegExp('^' + host + '[/\\\\]'),
];
module.exports = config;
