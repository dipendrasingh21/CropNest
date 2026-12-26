module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./src",
            "@scs/shared-types": "../../packages/shared-types/src",
            "@scs/validation": "../../packages/validation/src",
            "@scs/config": "../../packages/config/src",
          },
        },
      ],
      "react-native-reanimated/plugin",
    ],
  };
};
