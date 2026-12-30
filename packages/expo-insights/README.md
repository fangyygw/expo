# @expo-rnoh/expo-insights

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-insights) | [官方文档](https://docs.expo.dev/eas-insights/introduction/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-insights` 的 HarmonyOS 伴生实现（原生模块占位注册），用于与官方 `expo-insights` 配套使用，确保安装该包的跨平台项目在 HarmonyOS 端能够正常完成自动链接与原生模块解析。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-insights@57.0.23`，当前伴生包版本 `57.0.23-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-insights
```

> **使用方式说明**：上游 `expo-insights` 在设计上不提供业务代码需要主动调用的 JS API（其默认导出为空对象 `{}`），安装后由原生模块自动链接接入。若业务代码或校验逻辑导入本包，与上游一致：

```ts
import ExpoInsights from 'expo-insights'; // 默认导出为空对象 {}
```

> **权限与配置说明**：本包无需配置 Config Plugin，也无需在 `module.json5` 中声明额外 HarmonyOS 权限。

## API 对照表

### JS Exports

| 导出 | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `default` | `{}` | ✅ 与上游一致。上游 `src/index.ts` 仅导出空对象 `export default {}`，不提供任何 JS 方法、组件、Hook、常量或类型。 |

### 原生模块（ArkTS）与平台行为差异

本伴生包在 `harmony/library/src/main/ets/InsightsModule.ets` 中注册了 `InsightsModule`（原生模块名 `ExpoInsights`）：

| 原生能力 / 模块 | HarmonyOS 支持与真实行为 |
| --- | --- |
| `ExpoInsights` 原生模块注册（`InsightsModule`） | ✅ 已注册。可通过 `requireNativeModule('ExpoInsights')` 正常获取原生模块实例，满足自动链接与模块契约校验。 |
| 启动事件 `APP_LAUNCH` 远端上报（EAS Insights） | ⚠️ **当前为空实现（不发起远端上报）**。上游 iOS（`InsightsModule.swift`）和 Android（`ExpoInsightsModule.kt`）会在模块 `OnCreate` 时读取 manifest 中的 `extra.eas.projectId` 与 `expo-eas-client` 的 `clientID`，向 `https://i.expo.dev/v1/c/<projectId>` 发送 `APP_LAUNCH` 统计请求（iOS 还会监听 `RCTContentDidAppearNotification` 记录 ReactMarker 启动时间日志）。HarmonyOS 当前实现仅保留模块注册壳，启动时不会触发远端网络请求，也未采集 ReactMarker 日志。 |

> **端上指标采集替代建议**：如果需要在 HarmonyOS 端采集应用首帧/可交互启动耗时、结构化日志、异常崩溃、内存快照或网络请求指标，可使用配套已适配的 `expo-app-metrics`。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（当前不发起网络上报，`module.json5` 未申请 `ohos.permission.INTERNET`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
