# @expo-rnoh/expo-network-addons

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-network-addons)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-network-addons` 的 HarmonyOS 伴生实现（原生包标记），用于与官方 `expo-network-addons` 配套使用，确保跨平台项目安装该依赖后在 HarmonyOS 端能够正常完成 autolinking 与 HAR 构建。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-network-addons@57.0.1`，当前伴生包版本 `57.0.1-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-network-addons
```

> **使用方式说明**：上游 `expo-network-addons` 是一个 **Android 专属的构建期 Gradle 插件**（无运行时 JS API，默认导出为空对象 `{}`），业务代码通常无需主动导入本包。若存在导入或契约校验，与上游完全一致：

```ts
import NetworkAddons from 'expo-network-addons'; // 默认导出为空对象 {}
```

> **配置插件说明**：本包无需配置 Config Plugin。

## API 对照表

### JS Exports

| 导出 | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `default` | `{}` | ✅ 与上游一致。上游 `src/index.ts` 仅导出空对象 `export default {}`，不提供任何运行时 JS 方法、组件、Hook、事件或类型。 |

### 原生特性与平台适用性差异

| 能力 / 原生结构 | HarmonyOS 支持与真实行为 |
| --- | --- |
| Android OkHttp 响应压缩拦截（Zstd / Brotli / Gzip）及 Debug 网络检视插桩 | ❌ 不适用（Android 专属）。上游 `expo-network-addons` 在 `expo-module.config.json` 中仅声明 `platforms: ["android"]`，通过 `expo-network-addons-gradle-plugin` 的 ASM 字节码插桩向 `okhttp3.OkHttpClient$Builder` 注入 `CompressionInterceptor`（以及配合 `expo-dev-launcher` Debug 构建时的网络检视拦截器）。HarmonyOS 不使用 Gradle 与 OkHttp，因此不提供该字节码插桩能力。 |
| HarmonyOS 原生 HAR 标记（`harmony/library/src/main/ets/NetworkAddons.ets`） | ✅ 支持构建与链接。`expo-module.config.json` 中配置为 `modules: []`、`sources: ["NetworkAddons"]`，仅导出标记常量 `EXPO_NETWORK_ADDONS_PACKAGE: string = 'expo-network-addons'`，不注册多余原生模块也不编造自定义接口，保证跨平台项目在 HarmonyOS 端零冲突构建。 |

### Permissions

本包 HAR 的 `harmony/library/src/main/module.json5` 中声明了以下权限（构建时会自动合并进宿主模块）：

| 权限名 | 用途说明 |
| --- | --- |
| `ohos.permission.INTERNET` | 允许应用访问网络（随伴生 HAR 自动声明）。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
