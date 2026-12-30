# @expo-rnoh/expo-eas-client

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-eas-client)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-eas-client` 的 HarmonyOS 伴生实现（原生实现），基于 HarmonyOS `@kit.ArkData`（`preferences`）与 `@kit.ArkTS`（`util.generateRandomUUID`）提供安装级持久化客户端标识 `clientID` 与确定性均匀采样值 `deterministicUniformValue`，与官方 `expo-eas-client` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-eas-client@57.0.5`，当前伴生包版本 `57.0.5-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-eas-client
```

代码导入方式与上游 Expo 完全一致（该包亦常作为 `expo-insights`、`expo-updates` 等 EAS 相关包的内部依赖自动引入）：

```ts
import { clientID, deterministicUniformValue } from 'expo-eas-client';

console.log(clientID, deterministicUniformValue);
```

> **权限与配置说明**：本包无需配置 Config Plugin，也无需在 `module.json5` 中声明额外 HarmonyOS 权限。

## API 对照表

本伴生包在 HarmonyOS 侧注册了原生模块 `EASClientModule`（原生模块名 `EASClient`），在模块初始化时同步读取或生成持久化客户端标识并导出对应常量。

### Constants

| API | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `clientID` | `string` | ✅ 支持。通过 `@kit.ArkData` 的 `preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-eas-client' })` 读取键 `clientID`；首次读取为空时调用 `@kit.ArkTS` 的 `util.generateRandomUUID(true)` 生成标准 UUID v4 字符串，调用 `putSync` 写入并异步 `flush()` 落盘。在同一应用安装周期内多次重启保持恒定。 |
| `deterministicUniformValue` | `number` | ✅ 支持。将 `clientID` 去除连字符后拆分为高/低 64 位 `BigInt` 异或，按与上游 iOS / Android 一致的 SplitMix64 混洗算法（乘数 `0xbf58476d1ce4e5b9` 与 `0x94d049bb133111eb`）计算，并取高 53 位除以 `2^53`（`9007199254740992`），返回 `[0, 1)` 区间内的确定性均匀分布浮点数。同一安装实例每次启动返回值一致。 |

### 平台行为差异与说明

- **持久化与系统备份差异**：上游 iOS 将 `clientID` 存储于 `NSUserDefaults`、Android 存储于 `SharedPreferences`（在开启系统备份或换机恢复时可能保留）；HarmonyOS 存储于应用本地首选项 `preferences`（实例名 `expo-eas-client`，键名 `clientID`），在卸载应用或清除应用数据后会重新生成新的 UUID v4。
- **异步落盘容错**：首次生成 `clientID` 时先执行内存同步写入 `store.putSync('clientID', id)`，再调用异步 `store.flush()` 持久化；若落盘出现异常会通过 `console.warn` 输出告警，不影响当次启动返回有效的 `clientID`。
- **Web 端行为**：与上游一致，`expo-eas-client` 的 Web 实现默认导出空对象 `{}`（`clientID` 与 `deterministicUniformValue` 为 `undefined`），原生常量仅在 iOS / Android / HarmonyOS 上提供。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
