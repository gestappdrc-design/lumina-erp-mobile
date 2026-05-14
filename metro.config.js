const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

const config = {
  resolver: {
    // Force Metro to use the browser version of packages (not Node.js)
    resolveRequest: (context, moduleName, platform) => {
      // Axios: force browser build instead of Node.js build
      if (moduleName === 'axios') {
        return context.resolveRequest(context, 'axios/dist/browser/axios.cjs', platform);
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
