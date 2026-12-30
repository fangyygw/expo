# @expo-rnoh/babel-preset-expo

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/babel-preset-expo) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/babel-preset-expo/)

Expo SDK 57 HarmonyOS 适配版 Babel 预设。在完整支持 TypeScript / Flow、React JSX、React Compiler、Hermes 编译优化、Expo Router、React Server Components、DOM 组件、Reanimated 与 Worklets 等上游能力的基础上，针对 `platform === 'harmony'` 新增 RNOH Worklets 插件解析、`@expo/ui` 伴生插件解析、`expo-widgets` 鸿蒙运行时兼容以及 `Platform.OS` / `Platform.select` 静态优化（配对上游 `babel-preset-expo@57.0.17`，当前版本 `57.0.17-oh.4`）。

## 安装与使用

`@expo-rnoh/babel-preset-expo` 是由 `@expo-rnoh/expo` 通过 npm 别名依赖自动引入的 8 个核心工具链包之一。

- **业务应用项目**：只需通过 `npx create-expo-oh@latest my-app` 创建项目，或在现有项目的 `package.json` 中将 `"expo"` 替换为 `@expo-rnoh/expo`，即可自动生效，无需手工单独安装。
- **配置 `babel.config.js`**：直接引用标准名称 `babel-preset-expo`：

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
```

- **按平台覆写选项**：`native` 与 `web` 分组选项优先级高于顶层选项。HarmonyOS 构建（`platform: 'harmony'`）会自动命中 `native` 分组：

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          jsxRuntime: 'automatic',
          native: {
            minifyTypeofWindow: false,
          },
          web: {
            disableImportExportTransform: true,
          },
        },
      ],
    ],
  };
};
```

- **独立安装使用**：在 `package.json` 中通过 npm 别名声明：

```json
{
  "devDependencies": {
    "babel-preset-expo": "npm:@expo-rnoh/babel-preset-expo@57.0.17-oh.4"
  }
}
```

## HarmonyOS 专项适配行为

| 适配点 | 触发条件 | 实际行为与与上游对比 |
| --- | --- | --- |
| 平台分支与常量内联 | `caller.platform === 'harmony'` | 命中 `options.native` 分组；编译期将 `process.env.EXPO_OS` 内联为 `'harmony'`；生产构建时将 `Platform.OS` 内联为 `'harmony'`，并通过 `minify-platform-select-plugin` 对静态 `Platform.select({ harmony, native, default })` 按 `harmony` → `native` → `default` 顺序直接折叠 |
| `expo-widgets` 转换跳过 | `platform === 'harmony'` | HarmonyOS 桌面卡片在应用运行时渲染并将序列化视图树发送至 FormKit，因此鸿蒙侧不加载面向 iOS SwiftUI 的 `widgetsPlugin`，保留组件闭包与模块导入不被函数序列化改写 |
| RNOH Worklets 插件精确匹配 | `platform === 'harmony'` 且 `worklets !== false`、`reanimated !== false` | 优先解析 `@react-native-ohos/react-native-worklets/package.json`（先在项目目录查找，缺失时再通过 `expo/harmony/companion-index.cjs` 获取伴生运行时根目录查找），并从该适配器上下文解析 `react-native-worklets/plugin`，确保 Worklets 编译插件与 RNOH 运行时版本严格匹配 |
| `@expo/ui` 伴生 Babel 插件 | `platform === 'harmony'` 且 `expoUi !== false` | 优先读取 `expo/harmony/companion-index.cjs` 中 `@expo/ui` 伴生包声明的 `babelPlugin` 路径；未命中时回退至常规 `@expo/ui/babel-plugin` |

## 配置项与 Caller 对照表

### 预设配置项（`BabelPresetExpoOptions`）

所有顶层选项均可放入 `native`（覆盖 `ios`、`android`、`harmony` 等原生平台）或 `web` 对象中进行分平台覆写。

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `jsxRuntime` | `'automatic' \| 'classic'` | `'automatic'` | 透传至 `@babel/plugin-transform-react-jsx`，`automatic` 无需手动 `import React` |
| `jsxImportSource` | `string` | `'react'` | 自定义自动 JSX 转换的导入源，仅 `jsxRuntime: 'automatic'` 时生效 |
| `reanimated` | `boolean` | `true` | 是否在检测到 `react-native-reanimated` 时自动加载 Reanimated / Worklets 插件；设为 `false` 可关闭 |
| `worklets` | `boolean` | `true` | 是否自动加载 `react-native-worklets/plugin`（适用于独立 `react-native-worklets` 或 Reanimated 4）；HarmonyOS 下优先使用 RNOH 适配器配对版本 |
| `expoUi` | `boolean` | `true` | 是否自动加载 `@expo/ui` 的 Babel 插件（用于按当前平台重写 `Icon.select(...)`）；HarmonyOS 下优先读取伴生包提供的插件 |
| `react-compiler` | `false \| ReactCompilerOptions` | 跟随 `caller.supportsReactCompiler` | 透传给 `babel-plugin-react-compiler`（需在 `app.json` 开启 `experiments.reactCompiler: true`），设为 `false` 可禁用；内置保留 `'widget'`、`'use no memo'`、`'use no forget'` 跳过指令 |
| `decorators` | `false \| { legacy?: boolean; version?: number }` | `undefined` | 禁用或自定义 `@babel/plugin-proposal-decorators` 选项 |
| `lazyImports` | `boolean` | `undefined` | 开启 CommonJS 模块懒加载初始化（仅当 `disableImportExportTransform` 为 `false` 时生效）；内部自动排除本地相对导入与有副作用的 Expo 包（`expo`、`expo-asset`、`expo-task-manager`） |
| `disableImportExportTransform` | `boolean` | 由 `caller.supportsStaticESM` 决定 | 禁用 ES Module 到 CommonJS 的转换；使用 Metro 时建议通过 `metro.config.js` 的 `experimentalImportSupport: true` 控制，而非直接手动设置 |
| `unstable_transformProfile` | `'default' \| 'hermes-v0' \| 'hermes-stable' \| 'hermes-canary'` | `engine === 'hermes'` 时为 `'hermes-stable'`，否则 `'default'` | 切换目标 JS 引擎预设（`hermes-v0` / `hermes-v1`）；DOM 组件自动使用兼容性更强的 `webview` 预设 |
| `transformImportMeta` | `boolean` | `true` | 将 `import.meta` 转换为 `globalThis.__ExpoImportMetaRegistry` |
| `minifyTypeofWindow` | `boolean` | 服务端 `true`，客户端 `false` | 将 `typeof window` 内联为 `'undefined'`（服务端）或 `'object'`（客户端） |
| `enableBabelRuntime` | `boolean \| string` | 跟随 `caller.babelRuntimeVersion` 或 `@babel/runtime` 版本 | 控制 `@babel/plugin-transform-runtime`；当 `metroSourceType === 'script'` 时自动强制禁用 |
| `enableReactFastRefresh` | `boolean` | 跟随 `caller.isHMREnabled` 与开发态 | 设为 `false` 可强制关闭 `react-refresh/babel`，设为 `true` 可强制开启 |
| `disableDeepImportWarnings` | `boolean` | `false` | 开发模式下默认对业务源码中的 React Native 深层路径导入输出告警，设为 `true` 可关闭 |
| `native` / `web` | `BabelPresetExpoPlatformOptions` | `undefined` | 平台专属配置分组，优先级高于顶层选项（HarmonyOS 归属 `native`） |

### Babel Caller 规范

打包器调用本预设时，应在 `caller` 对象上提供以下核心字段（由 `@expo-rnoh/metro-config/babel-transformer` 自动注入）：

| Caller 字段 | 可选值 | 说明 |
| --- | --- | --- |
| `platform` | `'ios'` \| `'android'` \| `'harmony'` \| `'web'` | 目标运行平台；Webpack 未显式指定时默认回退为 `'web'` |
| `bundler` | `'metro'` \| `'webpack'` \| `'jest'` | 当前打包器名称；若 caller 名称为 `babel-loader` 或 `next-babel-turbo-loader` 则识别为 `'webpack'`，其余默认 `'metro'` |
| `engine` | `'hermes'` \| `'default'` | 目标 JS 引擎，用于自动选择 `hermes-stable` 或 `default` 转换预设 |
| `projectRoot` | `string` | 项目根目录路径，供 Expo Router 与 HarmonyOS 伴生索引定位使用（缺失时回退 `EXPO_PROJECT_ROOT`） |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
