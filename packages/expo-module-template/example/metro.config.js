// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Resolve shared JS dependencies from the app and ignore native build trees.
const pattern = (dir) => path.resolve(__dirname, dir).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocked = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(blocked) ? blocked : blocked ? [blocked] : []),
  ...['../node_modules', '../harmony', 'harmony'].map((dir) => new RegExp('^' + pattern(dir) + '[/\\\\]')),
];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, './node_modules'),
  path.resolve(__dirname, '../node_modules'),
];

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  '<%- project.slug %>': path.resolve(__dirname, '..'),
};

// Load the library source in the example so edits do not require a separate tsc watcher.
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '<%- project.slug %>') {
    return { type: 'sourceFile', filePath: path.resolve(__dirname, '../src/index.ts') };
  }
  return (resolveRequest ?? context.resolveRequest)(context, name, platform);
};
config.watchFolders = [...new Set([...(config.watchFolders ?? []), path.resolve(__dirname, '..')])];

config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true,
  },
});

module.exports = config;
