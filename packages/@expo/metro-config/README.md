# @expo-rnoh/metro-config

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/metro-config) | [官方文档](https://docs.expo.dev/guides/customizing-metro/)

Expo SDK 57 HarmonyOS 适配版默认 Metro 构建配置包。在完整保留上游 Expo Metro 打包管线的基础上，内置 RNOH（React Native OpenHarmony）解析器集成、伴生包（companion）文件虚拟叠加、npm 别名映射与鸿蒙资源路径规范化能力，且所有 HarmonyOS 钩子严格隔离在 `platform === 'harmony'` 请求中，不影响同一 Metro 服务下的 Android、iOS 与 Web 构建（配对上游 `@expo/metro-config@57.0.14`，当前版本 `57.0.14-oh.9`）。

## 安装与使用

`@expo-rnoh/metro-config` 是由 `@expo-rnoh/expo` 通过 npm 别名依赖自动引入的 8 个核心工具链包之一。

- **业务应用项目**：只需通过 `npx create-expo-oh@latest my-app` 创建项目，或在现有项目的 `package.json` 中将 `"expo"` 替换为 `@expo-rnoh/expo`，即可自动生效，无需手工单独安装，也无需手工合并 `@react-native-oh/react-native-harmony/metro.config.js`。
- **配置 `metro.config.js`**：按标准 Expo 方式从 `expo/metro-config` 导入即可自动启用 HarmonyOS 支持：

```js
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = config;
```

- **自定义 Babel Transformer**：如需扩展 Babel 转换器，请继承 `@expo/metro-config/babel-transformer`（注意：自 SDK 51 起 `exotic` 转换器已合并至默认管线，旧导出 `@expo/metro-config/transformer` 已移除，`mode: 'exotic'` 不再产生额外行为）。
- **独立安装使用**（如非标准项目）：在 `package.json` 中通过 npm 别名声明：

```json
{
  "dependencies": {
    "@expo/metro-config": "npm:@expo-rnoh/metro-config@57.0.14-oh.9"
  }
}
```

## API / 导出路径 / HarmonyOS 解析规则对照表

### 公开导出与子路径

| 导出成员 / 路径 | 说明 | HarmonyOS 适配说明 |
| --- | --- | --- |
| `getDefaultConfig(projectRoot, options?)`（`.` / `expo/metro-config`） | 生成包含 resolver、serializer、transformer、cacheStores、watchFolders 的默认 Metro 配置（`options` 支持 `isCSSEnabled`、`unstable_beforeAssetSerializationPlugins`） | 自动发现 RNOH 与伴生运行时，按需挂载 `createHarmonyResolver`、注入 `InitializeCore`、配置 `platforms` / `blockList` 与条件导出 |
| `loadUserConfig(params)`（`.` / `expo/metro-config`） | 加载项目 `metro.config.*` 并与 `getDefaultConfig` 深度合并，自动补充 `watchFolders` 与 Babel 配置提示 | 自动继承 HarmonyOS 默认配置 |
| `createStableModuleIdFactory(root)`（`.` / `expo/metro-config`） | 基于项目相对路径的稳定模块 ID 工厂（启用 `EXPO_USE_METRO_REQUIRE` 时使用） | 与上游一致 |
| `unstable_transformerPath` / `internal_supervisingTransformerPath`（`.`） | Expo Metro 转换器与监管转换器路径常量 | 与上游一致 |
| `MetroConfig` / `DefaultConfigOptions` / `LoadMetroConfigParams` / `INTERNAL_CALLSITES_REGEX` / `EXPO_DEBUG`（`.`） | 类型定义与调试/堆栈符号化常量 | 与上游一致 |
| `@expo/metro-config/babel-transformer` | Expo 定制 Babel 转换器（导出 `transform`、`getCacheKey` 与 `ExpoBabelCaller` 类型） | 通过 `caller.platform` 向 `babel-preset-expo` 传递 `'harmony'` 等目标平台信息 |
| `@expo/metro-config/file-store` | Metro 磁盘缓存实现（导出 `FileStore`、`tryRenameAndDeleteAsync`），支持跳过 `skipCache` 的 CSS 缓存并在临时目录异步清理 | 与上游一致 |

### HarmonyOS 默认配置扩展项（`ExpoMetroConfig.ts`）

| 配置项 | HarmonyOS 实际配置 | 作用说明 |
| --- | --- | --- |
| `resolver.platforms` | `['ios', 'android', 'tvos', 'macos', 'harmony']` | 启用 `.harmony.*` 平台后缀模块解析 |
| `resolver.unstable_conditionsByPlatform` | 新增 `harmony: ['react-native']` | 在解析 `package.json#exports` 条件导出时，HarmonyOS 命中 `'react-native'` 分支 |
| `resolver.blockList` | 新增排除正则 `harmony/(oh_modules\|\.hvigor\|\.cxx\|build\|entry/build\|entry/src/main/resources/rawfile)` | 屏蔽 DevEco / Hvigor 依赖与构建产物目录，避免 Metro 扫描失效与无效热重载 |
| `resolver.resolveRequest` | 检测到 `@react-native-oh/react-native-harmony/metro.config.js` 时挂载 `createHarmonyResolver(...)` | 串接 RNOH `createHarmonyMetroConfig` 解析器、别名映射、组件垫片与伴生包虚拟叠加 |
| `serializer.getModulesRunBeforeMainModule` | 存在 RNOH 时追加 `@react-native-oh/react-native-harmony/Libraries/Core/InitializeCore` | Metro 仅执行位于当前平台模块图中的前置模块，因此该条目仅对 HarmonyOS bundle 生效，不干扰 Android / iOS / Web |

### HarmonyOS 模块解析与资源处理规则

| 机制 / 函数 | 生效条件 | 详细行为 |
| --- | --- | --- |
| RNOH 运行时自动发现 | 存在 `expo/harmony/companion-index.cjs` 或项目安装了 `@react-native-oh/react-native-harmony` | 优先从伴生运行时根目录（`companions.root`）加载 `@react-native-oh/react-native-harmony/metro.config.js` 与 `Libraries/Core/InitializeCore`，未找到时回退至 `projectRoot` |
| npm 别名映射（`getHarmonyAliases`） | `platform === 'harmony'` | 扫描项目 `dependencies` / `devDependencies` 中带有 `harmony.alias` 的已安装包，将其实际作用域包名映射到 `realpath` 路径并注入 `extraNodeModules`，解决 pnpm 隔离模式下按别名安装包无法被 RNOH 反向解析的问题 |
| `AssetRegistry` 重定向 | `platform === 'harmony'` 且请求 `@react-native/assets-registry/registry(.js)` | 自动重定向至 `@react-native-oh/react-native-harmony/Libraries/Image/AssetRegistry.harmony`（同时检测 `originModulePath` 避免自身循环引用） |
| RNOH 三方库兼容修复 | `platform === 'harmony'` | 1) 针对 `@react-native-ohos/react-native-screens@4.9.1`，将 `ScreenContentWrapperNativeComponent` 指向其 `src/specs/` 实现，并将 `src/components` 下的 `../utils` 映射到内置 `harmonyScreenProps.ts`（修复 Fabric 布尔属性被序列化为字符串的问题）；2) 针对 `react-native-gesture-handler` 请求的 `.../Libraries/Renderer/shims/ReactNative`，重定向至 `@react-native-oh/react-native-harmony/Libraries/Renderer/shims/ReactFabric` |
| 伴生包虚拟叠加（`withCompanionFiles`） | `platform === 'harmony'` 且存在伴生索引 | 在不修改上游 npm 包文件的前提下：1) 优先命中伴生包 `overlay/` 内的 `.harmony.[cm]?[jt]sx?` 与对应文件；2) 映射伴生包声明的 `exports` 子路径及 `/src/`、`/build/` 补充导入；3) 保留显式 `.ios` / `.android` / `.web` 委托请求不被反向映射回自身；4) 为 `@react-native-ohos/*` 与 `@oh-rn/*` 适配器补充上游对等包的 `node_modules` 查找路径，并将 `react-native-reanimated` / `react-native-worklets` 的 `package.json` 版本检查指向真实 JS 对等包 |
| 隐藏目录资源路径规范化（`getUniversalAssetData`） | `platform === 'harmony'`、非托管导出（`!isHosted`）、含 `?export_path=` 或 `/assets` 且路径包含以 `.` 开头的隐藏目录 | Hvigor 打包时会忽略 `rawfile` 中的隐藏目录（如 `.pnpm`），此处将含隐藏目录段的 `httpServerLocation` 稳定哈希重写为 `/assets/harmony-<sha256>`，保证离线 bundle 引用与拷贝到 `rawfile` 的路径一致，同时保持开发期 Metro 实时 URL 不变 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
