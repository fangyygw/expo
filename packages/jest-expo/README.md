# @expo-rnoh/jest-expo

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/jest-expo) | [官方文档](https://docs.expo.dev/develop/unit-testing/)

Expo SDK 57 的 Jest 单元测试预设包的 HarmonyOS 适配版本（配对上游 `jest-expo@57.0.6`，当前版本 `57.0.6-oh.3`）。本包在完整保留 iOS、Android、Web、Node 与 RSC 测试预设及工具函数的基础上，新增 HarmonyOS 平台预设（`jest-expo/harmony` / `getHarmonyPreset()`）、`Platform.OS = 'harmony'` 模拟、`.harmony.*` 文件扩展名解析、`process.env.EXPO_OS = 'harmony'` Babel 注入与 `.snap.harmony` 快照解析。

## 安装与使用

### 安装依赖

在已接入 `@expo-rnoh/expo` 的项目中，推荐使用 `expo install` 安装配套版本的 `jest-expo` 和 `jest`（会按内置版本清单自动解析为别名 `"jest-expo": "npm:@expo-rnoh/jest-expo@>=57.0.6-oh.3 <57.0.6"`）：

```sh
npx expo install jest-expo jest
```

如需手工配置，可在项目 `package.json` 的 `devDependencies` 中添加别名依赖，并确保安装 `jest` 与对等依赖 `@react-native/jest-preset`：

```json
{
  "devDependencies": {
    "jest-expo": "npm:@expo-rnoh/jest-expo@57.0.6-oh.3"
  }
}
```

> 说明：本包同时提供 `jest` 命令行代理（`bin/jest.js`），会将参数与 stdio 原样转发至项目安装的 `jest` 主程序，解决部分包管理器未提升嵌套依赖可执行文件的问题。

### 单独运行 HarmonyOS 单元测试

在 `package.json`（或 `jest.config.js`）中配置 `jest-expo/harmony` 预设：

```json
{
  "scripts": {
    "test": "jest"
  },
  "jest": {
    "preset": "jest-expo/harmony"
  }
}
```

在 `__tests__/` 目录下新建测试文件（如 `example-test.harmony.js` 或 `example.test.ts`）：

```js
import { Platform } from 'react-native';

it('runs in HarmonyOS Jest preset', () => {
  expect(Platform.OS).toBe('harmony');
  expect(process.env.EXPO_OS).toBe('harmony');
});
```

运行 `npm test` 或 `pnpm test` 即可执行。

### 多平台混合测试（包含 HarmonyOS）

上游默认的 `jest-expo/universal` 仅包含 Web、Node、iOS 和 Android 四个运行器，**不包含** HarmonyOS。如需在多平台测试矩阵中加入 HarmonyOS，请使用 `projects` 配置组合各单平台预设：

```json
{
  "jest": {
    "projects": [
      { "preset": "jest-expo/harmony" },
      { "preset": "jest-expo/ios" },
      { "preset": "jest-expo/android" }
    ]
  }
}
```

或在 `jest.config.js` 中使用 `jest-expo/config` 提供的辅助函数组合并启用交互式平台切换插件（Watch 模式下按 **`X`** 键可选择要运行的平台）：

```js
const {
  withWatchPlugins,
  getHarmonyPreset,
  getIOSPreset,
  getAndroidPreset,
  getWebPreset,
  getNodePreset,
} = require('jest-expo/config');

module.exports = withWatchPlugins({
  projects: [
    getHarmonyPreset(),
    getIOSPreset(),
    getAndroidPreset(),
    getWebPreset(),
    getNodePreset(),
  ],
});
```

## API / 命令 / 配置对照表

### Jest 预设入口一览

| 预设路径 | 对应入口文件 | 目标平台与环境说明 |
| --- | --- | --- |
| `jest-expo` | `jest-preset.js` | 默认基础预设（兼容旧版，默认 `caller.platform = 'ios'`）；集成 `@react-native/jest-preset`、`babel-jest`、Metro 资源转换器、`setup.js` 模块 Mock、`react-native-vector-icons` 到 `@expo/vector-icons` 别名、自动读取 `tsconfig.json`/`jsconfig.json` 的 `paths` 映射及 `transformIgnorePatterns` |
| `jest-expo/harmony` | `harmony/jest-preset.js` | **HarmonyOS 平台预设**（`getHarmonyPreset()`），提供 `Platform.OS = 'harmony'`、`.harmony.*` / `.native.*` 扩展名解析、`process.env.EXPO_OS = 'harmony'` 及 `.snap.harmony` 快照 |
| `jest-expo/ios` | `ios/jest-preset.js` | iOS 原生模拟环境（平台扩展 `['ios', 'native']`） |
| `jest-expo/android` | `android/jest-preset.js` | Android 原生模拟环境（平台扩展 `['android', 'native']`） |
| `jest-expo/web` | `web/jest-preset.js` | Expo Web 测试环境（`testEnvironment: 'jsdom'`，`react-native` 映射至 `react-native-web`，使用 `setup-web.js`） |
| `jest-expo/node` | `node/jest-preset.js` | Node / SSR 测试环境（`testEnvironment: 'node'`，平台扩展 `['node', 'web']`，`isServer: true`） |
| `jest-expo/universal` | `universal/jest-preset.js` | 上游多平台组合预设（包含 Web、Node、iOS、Android 与 `withWatchPlugins`，**不含 HarmonyOS**） |
| `jest-expo/rsc` | `rsc/jest-preset.js` | React Server Components 多平台测试预设（组合 iOS、Android、Web 的 RSC 运行器，匹配 `__rsc_tests__`，注入 `setup-rsc.js` 与 Flight 匹配器；另提供单平台 `jest-expo/rsc/ios`、`jest-expo/rsc/android`、`jest-expo/rsc/web`，当前未提供 `rsc/harmony`） |

### HarmonyOS 预设（`jest-expo/harmony`）核心配置项

| 配置项 | HarmonyOS 适配实现 | 说明 |
| --- | --- | --- |
| `displayName` | `{ name: 'HarmonyOS', color: 'cyanBright' }` | Jest 输出中的平台标识名称与高亮色 |
| `Platform` 模块映射 | `moduleNameMapper` 将 `^(?:.*?/)?Utilities/Platform$` 映射至 `src/preset/Platform.harmony.js` | 提供 `OS: 'harmony'`、`isTesting: true`、`isTV: false`、`constants: { isTesting: true }`；`Platform.select(options)` 按 `harmony` -> `native` -> `default` 顺序回退 |
| Babel `caller` | `{ name: 'metro', bundler: 'jest', platform: 'harmony' }` | 传递给 `babel-jest` 与 `babel-preset-expo`，自动内联 `process.env.EXPO_OS` 为 `'harmony'` 并应用平台相关转换 |
| 模块扩展名解析 | `haste.defaultPlatform: 'harmony'`、`haste.platforms: ['harmony', 'native']`；`moduleFileExtensions` 由 `getBareExtensions(['harmony', 'native'], { isTS: true, isReact: true, isModern: false })` 生成 | 按 `.harmony.{ts,tsx,js,jsx}` -> `.native.{ts,tsx,js,jsx}` -> `.{ts,tsx,js,jsx}` -> `.json` 顺序解析源文件 |
| 测试文件匹配（`testMatch`） | 除通用测试命名外，支持 `.harmony.[jt]s?(x)` 与 `.native.[jt]s?(x)` | 例如 `*-test.harmony.*`、`*.test.harmony.*`、`*.spec.harmony.*`、`*-test.native.*` |
| 快照解析器（`snapshotResolver`） | `src/snapshot/resolver.harmony.js` | 将快照写入 `__tests__/__snapshots__/<测试文件名>.snap.harmony`，与 `.snap.ios`、`.snap.android`、`.snap.web`、`.snap.node` 相互隔离 |
| 忽略测试路径 | `['/node_modules/', '/__rsc_tests__/']` | 跳过依赖目录与 RSC 专用测试目录 |

### 配置辅助 API（`jest-expo/config`）

| 导出函数 | 参数与行为说明 |
| --- | --- |
| `getHarmonyPreset()` | **HarmonyOS 新增**。返回与 `jest-expo/harmony` 等价的 Jest 配置对象 |
| `getIOSPreset({ isReactServer }?)` | 返回 iOS 平台 Jest 配置对象（支持可选 RSC 模式） |
| `getAndroidPreset({ isReactServer }?)` | 返回 Android 平台 Jest 配置对象（支持可选 RSC 模式） |
| `getWebPreset({ isReactServer }?)` | 返回 Expo Web（JSDOM）平台 Jest 配置对象（支持可选 RSC 模式） |
| `getNodePreset()` | 返回 Node（SSR）平台 Jest 配置对象 |
| `getWatchPlugins(jestConfig)` | 返回 Watch 插件列表：始终包含 `jest-watch-typeahead/filename` 与 `jest-watch-typeahead/testname`；当配置了 `projects` 时追加 `jest-watch-select-projects`（快捷键 `X`） |
| `withWatchPlugins(jestConfig)` | 将 `getWatchPlugins(jestConfig)` 安全合并到现有 `watchPlugins` 中 |

### 运行时测试工具与匹配器（`jest-expo`）

| 导出符号 | 类型 / 签名 | 说明 |
| --- | --- | --- |
| `mockProperty` | `mockProperty<T>(object: T, property: keyof T, mockValue: any): void` | 临时覆写对象属性并保存原始属性描述符 |
| `unmockProperty` | `unmockProperty<T>(object: T, property: keyof T): void` | 将单个属性恢复为 `mockProperty` 之前的原始状态 |
| `unmockAllProperties` | `unmockAllProperties(): void` | 一次性恢复所有由 `mockProperty` 修改过的属性 |
| `mockLinking` | `mockLinking(): (eventName: string, eventData: any) => void` | Mock `react-native` 的 `Linking.addEventListener` 与 `Linking.removeEventListener`，返回用于手动触发事件的派发函数 |
| `toMatchFlight` | `expect(value).toMatchFlight(expectedFlight: string)` | RSC 预设（`jest-expo/rsc`）提供的自定义 Jest 匹配器，校验 JSX / Flight 字符串 / `ReadableStream` 输出 |
| `toMatchFlightSnapshot` | `expect(value).toMatchFlightSnapshot()` | RSC 预设提供的自定义 Jest 快照匹配器 |

### 默认运行环境与自动 Mock 说明

- **模块与全局 Polyfill（`src/preset/setup.js`）**：加载 `expo-modules-core/src/polyfill/dangerous-internal` 的 `installExpoGlobalPolyfill()` 初始化 `globalThis.expo`，提供 `ExpoFetchModule`（`NativeRequest` / `NativeResponse`）占位实现，并在非 Web 环境下加载 `expo/src/winter` 与 `expo/virtual/streams`。
- **原生模块自动 Mock**：对 `expo-modules-core` 的 `requireNativeModule` / `requireOptionalNativeModule` / `requireNativeViewManager` 进行拦截，优先自动查找模块目录内 `mocks/<ModuleName>` 实现；同时预置 `expo-file-system/legacy`、`@react-native/assets-registry/registry`、`NativeModules`（`ImageLoader`、`ImageViewManager`、`LinkingManager` 等）与 `LogBox` 的 Jest Mock。
- **转译忽略规则（`transformIgnorePatterns`）**：默认允许转译 `.pnpm`、`react-native`、`@react-native`、`@react-native-community`、`expo`、`@expo`、`@expo-google-fonts`、`react-navigation`、`@react-navigation`、`@sentry/react-native`、`native-base`、`standard-navigation`，同时排除 `react-native-reanimated/plugin` 与 `@react-native/babel-preset` 避免重复加载冲突。
- **TypeScript 路径映射**：自动解析项目根目录的 `tsconfig.json`（或回退读取 `jsconfig.json`）中的 `compilerOptions.baseUrl` 与 `compilerOptions.paths`，合并进 `moduleNameMapper`。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
