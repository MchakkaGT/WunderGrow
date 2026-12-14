const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add "glb" to the asset extensions to support 3D models
config.resolver.assetExts.push('glb');
config.resolver.assetExts.push('gltf');

module.exports = config;
