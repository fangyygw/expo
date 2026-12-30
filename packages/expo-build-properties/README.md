# @expo-rnoh/expo-build-properties

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-build-properties) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-build-properties` 的 HarmonyOS 伴生实现（配置插件），允许在 `app.json` / `app.config.js` 的 `expo-build-properties` 插件配置中通过 `harmony` 字段定制 `harmony/build-profile.json5` 的 HarmonyOS SDK 构建版本，与官方 `expo-build-properties` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-build-properties@57.0.24`，当前伴生包版本 `57.0.24-oh.3`）。本包为纯 Config Plugin 伴生包，不包含原生 HAR，也没有业务运行时 JS API。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-build-properties
```

本插件仅在执行 `npx expo prebuild`（CNG 预构建）时生效，**无需在业务代码中 import**。直接在 `app.json` 或 `app.config.js` 的 `expo.plugins` 中添加配置即可，其中 `harmony` 字段可与 `android` / `ios` 字段共存：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-build-properties",
        {
          "android": {
            "compileSdkVersion": 35,
            "targetSdkVersion": 35
          },
          "ios": {
            "deploymentTarget": "16.4"
          },
          "harmony": {
            "compatibleSdkVersion": "6.0.1(21)",
            "targetSdkVersion": "6.1.1(24)"
          }
        }
      ]
    ]
  }
}
```

> **伴生插件解析机制说明**：执行 `npx expo prebuild -p harmony` 时，`@expo-rnoh/config-plugins` 会在独立的 HarmonyOS 插件编译阶段（`EXPO_HARMONY_PLUGIN_ROOT === projectRoot`）自动将 `"expo-build-properties"` 解析至本伴生包的 `app.plugin.js`；而在 Android / iOS 预构建时仍运行上游 `expo-build-properties`，其顶层 Schema 允许保留 `harmony` 扩展字段，不会互相干扰。

## API 对照表

### Config Plugin（HarmonyOS 扩展配置 `props.harmony`）

伴生插件 `app.plugin.js` 导出 `withHarmony(config, props)`，通过 `expo/config-plugins` 提供的 `withHarmonyBuildProfile` 读取并更新工程根级 `build-profile.json5` 中 `app.products` 数组下所有 product 的 SDK 版本配置：

| 配置项 | 类型 / 格式 | 目标字段（`build-profile.json5`） | HarmonyOS 支持与真实行为 |
| --- | --- | --- | --- |
| `harmony.compatibleSdkVersion` | `string`（格式 `/^\d+\.\d+\.\d+\(\d+\)$/`，如 `"6.0.1(21)"`） | `app.products[*].compatibleSdkVersion` | ✅ 支持。设置 HarmonyOS 应用最低兼容 SDK 版本，保留同一 product 下的 `name` 及其他配置字段。 |
| `harmony.targetSdkVersion` | `string`（格式 `/^\d+\.\d+\.\d+\(\d+\)$/`，如 `"6.1.1(24)"`） | `app.products[*].targetSdkVersion` | ✅ 支持。设置 HarmonyOS 应用目标编译/运行 SDK 版本，保留同一 product 下的 `name` 及其他配置字段。 |

#### 校验规则与错误处理

1. **缺省跳过**：当 `props` 或 `props.harmony` 为 `null` / `undefined` 时，插件直接返回原 `config`，不对 `build-profile.json5` 做任何改动。
2. **结构校验**：若 `props.harmony` 不是普通对象（例如传入数组或原始类型），抛出 `Error('Expected a Harmony build properties object')`。
3. **字段与格式校验**：仅允许 `compatibleSdkVersion` 与 `targetSdkVersion` 两个键，且非空值必须匹配 `主版本.次版本.修订版本(API级别)` 格式（正则 `/^\d+\.\d+\.\d+\(\d+\)$/`）；遇到未知键或非法格式时抛出 `Error('Invalid Harmony build property: <key>')`。
4. **API 级别顺序校验**：更新 `app.products` 中每个 product 后，会提取 `compatibleSdkVersion` 与 `targetSdkVersion` 括号内的 API 数字；若 `compatibleSdkVersion` 的 API 级别大于 `targetSdkVersion` 的 API 级别，抛出 `Error('HarmonyOS compatibleSdkVersion exceeds targetSdkVersion')`。

### 上游 Android / iOS / 顶层配置项说明

| 配置域 | HarmonyOS 支持与真实行为 |
| --- | --- |
| `android.*`（如 `minSdkVersion`、`compileSdkVersion`、`targetSdkVersion`、`buildToolsVersion`、`cmakeVersion`、`kotlinVersion`、`extraProguardRules`、`extraMavenRepos`、`packagingOptions`、`manifestQueries` 等） | ➖ 不适用（Android 专属）。HarmonyOS 预构建时忽略；Android 预构建时由上游 `expo-build-properties` 正常处理。 |
| `ios.*`（如 `deploymentTarget`、`useFrameworks`、`forceStaticLinking`、`extraPods`、`ccacheEnabled`、`privacyManifestAggregationEnabled`、`usePrecompiledModules`、`enableSceneSupport` 等） | ➖ 不适用（iOS 专属）。HarmonyOS 预构建时忽略；iOS 预构建时由上游 `expo-build-properties` 正常处理。 |
| 顶层共享字段（`buildReactNativeFromSource`、`reactNativeReleaseLevel`、`useHermesV1`） | ➖ 当前未映射到 HarmonyOS 构建配置。HarmonyOS 预构建时忽略；Android / iOS 预构建时按上游规则生效。 |

### Node / TypeScript 导出

- `app.plugin.js`：HarmonyOS 预构建实际执行的 Config Plugin 入口（CommonJS 默认导出 `withHarmony`）。
- `index.js` / `index.d.ts`：透传上游 `expo-build-properties` 的 `withBuildProperties` 与类型声明，保持 Node 工具链导入兼容。

### Permissions

本包为构建期配置插件，不声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
