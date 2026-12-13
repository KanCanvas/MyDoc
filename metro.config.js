const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb', 'gltf');
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  three: path.resolve(__dirname, 'node_modules/three'),
};

module.exports = config;
