# @expo-rnoh/expo-battery

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-battery) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/battery/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-battery` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.BasicServicesKit` 的 `batteryInfo`、`power` 与 `commonEventManager` 提供电量查询、充电状态、省电模式读取与实时事件监听能力，与官方 `expo-battery` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-battery@57.0.3`，当前伴生包版本 `57.0.3-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-battery
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Battery from 'expo-battery';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoBattery`（`BatteryModule`）；无 JS 差异层与 Config Plugin。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。读取原生常量 `ExpoBattery.isSupported`：当 `batteryInfo.isBatteryPresent` 为 `true` 或 `batteryInfo.batterySOC` 位于 `[0, 100]` 之间时返回 `true`，否则返回 `false`。 |
| `getBatteryLevelAsync` | `() => Promise<number>` | 支持。读取 `batteryInfo.batterySOC` 并将 `[0, 100]` 百分比归一化为 `[0, 1]` 浮点数；读取异常或数值越界时返回 `-1`。 |
| `getBatteryStateAsync` | `() => Promise<BatteryState>` | 支持。根据 `batteryInfo.chargingStatus` 与 `batteryInfo.pluggedType` 映射为 `BatteryState` 枚举：<br>- `FULL` -> `BatteryState.FULL`（`3`）<br>- `ENABLE` -> `BatteryState.CHARGING`（`2`）<br>- `DISABLE` 且未插电源（`NONE`）-> `BatteryState.UNPLUGGED`（`1`）；已插电源 -> `BatteryState.NOT_CHARGING`（`4`）<br>- `NONE` / 其他：未插电源且检测到电池时返回 `BatteryState.UNPLUGGED`（`1`），否则返回 `BatteryState.UNKNOWN`（`0`）。 |
| `isLowPowerModeEnabledAsync` | `() => Promise<boolean>` | 支持。读取 `power.getPowerMode()`，当设备处于 `MODE_POWER_SAVE`、`MODE_EXTREME_POWER_SAVE` 或自定义省电模式（`650`）时返回 `true`，否则返回 `false`。 |
| `isBatteryOptimizationEnabledAsync` | `() => Promise<boolean>` | **行为受限（Android 专属）**。HarmonyOS 原生侧未提供对应实现，上游 JS 对缺少原生方法的平台始终返回 `false`；**不能据此判断应用是否位于系统省电或后台白名单中**。 |
| `getPowerStateAsync` | `() => Promise<PowerState>` | 支持。并行调用 `getBatteryLevelAsync()`、`getBatteryStateAsync()` 与 `isLowPowerModeEnabledAsync()`，汇总返回 `{ batteryLevel, batteryState, lowPowerMode }`。 |

### Event Listeners

原生层在添加首个监听后，通过 `@kit.BasicServicesKit` 的 `commonEventManager` 订阅系统公共事件（`COMMON_EVENT_BATTERY_CHANGED`、`COMMON_EVENT_CHARGING`、`COMMON_EVENT_DISCHARGING`、`COMMON_EVENT_POWER_CONNECTED`、`COMMON_EVENT_POWER_DISCONNECTED`、`COMMON_EVENT_POWER_SAVE_MODE_CHANGED`），并在采样值相对基线发生变化时向 JS 派发事件；若公共事件订阅失败，在前台自动启用 `2000ms` 轮询兜底（进入后台时停止轮询，返回前台时重新采样并尝试恢复订阅）；全部监听移除或模块销毁时自动退订清理。

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `addBatteryLevelListener` | `(listener: (event: BatteryLevelEvent) => void) => EventSubscription` | 支持。监听 `Expo.batteryLevelDidChange`，电量变化时回调 `{ batteryLevel }`。 |
| `addBatteryStateListener` | `(listener: (event: BatteryStateEvent) => void) => EventSubscription` | 支持。监听 `Expo.batteryStateDidChange`，充电状态变化时回调 `{ batteryState }`。 |
| `addLowPowerModeListener` | `(listener: (event: PowerModeEvent) => void) => EventSubscription` | 支持。监听 `Expo.powerModeDidChange`，省电模式切换时回调 `{ lowPowerMode }`。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useBatteryLevel` | `() => number` | 支持。初始值为 `-1`，挂载后异步读取当前电量并自动订阅/卸载 `addBatteryLevelListener`。 |
| `useBatteryState` | `() => BatteryState` | 支持。初始值为 `BatteryState.UNKNOWN`，挂载后异步读取当前充电状态并自动订阅/卸载 `addBatteryStateListener`。 |
| `useLowPowerMode` | `() => boolean` | 支持。初始值为 `false`，挂载后异步读取当前省电模式并自动订阅/卸载 `addLowPowerModeListener`。 |
| `usePowerState` | `() => PowerState` | 支持。组合读取并订阅 `batteryLevel`、`batteryState` 与 `lowPowerMode` 三项状态。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `BatteryState` | `UNKNOWN = 0`, `UNPLUGGED = 1`, `CHARGING = 2`, `FULL = 3`, `NOT_CHARGING = 4` | 全部 5 种枚举值均支持（含已插电但停止充电的 `NOT_CHARGING` 状态）。 |
| `PowerState` | `{ batteryLevel: number; batteryState: BatteryState; lowPowerMode: boolean }` | `getPowerStateAsync` 与 `usePowerState` 的返回类型。 |
| `BatteryLevelEvent` | `{ batteryLevel: number }` | 电量变更事件载荷。 |
| `BatteryStateEvent` | `{ batteryState: BatteryState }` | 充电状态变更事件载荷。 |
| `PowerModeEvent` | `{ lowPowerMode: boolean }` | 省电模式变更事件载荷。 |
| `Subscription` | `EventSubscription` | `expo-modules-core` 事件订阅类型别名，支持调用 `remove()` 退订。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
