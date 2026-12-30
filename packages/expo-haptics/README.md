# @expo-rnoh/expo-haptics

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-haptics) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/haptics/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-haptics` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.SensorServiceKit`（`vibrator`）提供碰撞、通知与选择触感反馈能力，并在硬件不支持预置触感效果时自动降级为定时振动，与官方 `expo-haptics` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-haptics@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-haptics
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Haptics from 'expo-haptics';
```

本包不包含 Config Plugin。所需振动权限 `ohos.permission.VIBRATE` 已在 `expo-module.config.json` 与原生 HAR 的 `module.json5` 中声明，在执行 `expo prebuild -p harmony` 及 HAR 合并时会自动接入宿主应用。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-haptics` 的 JS 接口；原生层注册模块 `ExpoHaptics`（`HapticsModule`）。

- **触感执行与自动降级机制**：每次触发触感反馈时，原生层优先调用 `vibrator.isSupportEffect(effectId)` 检测设备是否支持对应预置触感效果；若支持则以 `{ type: 'preset', effectId, count: 1, intensity }` 触发振动；若设备不支持该预置效果或预置振动在特定硬件上执行失败（非权限错误），自动降级为 `{ type: 'time', duration }` 时长振动。若设备硬件完全不具备振动能力（系统错误码 `801`），则静默完成而不抛出异常。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `impactAsync` | `(style?: ImpactFeedbackStyle) => Promise<void>` | 支持（默认 `ImpactFeedbackStyle.Medium`）。使用 `usage: 'touch'` 映射全部 5 种强度：`soft` → `EFFECT_SOFT`（强度 `40` / 降级 `8` ms）、`light` → `EFFECT_SOFT`（强度 `60` / 降级 `12` ms）、`medium` → `EFFECT_HARD`（强度 `75` / 降级 `24` ms）、`heavy` → `EFFECT_HARD`（强度 `100` / 降级 `40` ms）、`rigid` → `EFFECT_SHARP`（强度 `85` / 降级 `15` ms）。传入非法值抛出 `ERR_HAPTICS_INVALID_ARGUMENT`。 |
| `notificationAsync` | `(type?: NotificationFeedbackType) => Promise<void>` | 支持（默认 `NotificationFeedbackType.Success`）。使用 `usage: 'notification'` 映射全部 3 种通知反馈：`success` → `EFFECT_NOTICE_SUCCESS`（强度 `100` / 降级 `35` ms）、`warning` → `EFFECT_NOTICE_WARNING`（强度 `100` / 降级 `60` ms）、`error` → `EFFECT_NOTICE_FAILURE`（强度 `100` / 降级 `90` ms）。传入非法值抛出 `ERR_HAPTICS_INVALID_ARGUMENT`。 |
| `selectionAsync` | `() => Promise<void>` | 支持。使用 `usage: 'touch'` 触发 `vibrator.EffectId.EFFECT_CLOCK_TIMER`（强度 `60` / 降级 `10` ms）。 |
| `performAndroidHapticsAsync` | `(type: AndroidHaptics) => Promise<void>` | **Android 专属（JS 层空操作返回）**。由于本包直接复用上游 JS 实现，上游 `Haptics.ts` 在 `Platform.OS !== 'android'` 时会直接返回 `Promise<void>` 而不触发振动（符合 `@platform android` 契约）。原生模块 `ExpoHaptics` 内部已实现 `performHapticsAsync` 并为全部 19 个 `AndroidHaptics` 值配置了对应的 `vibrator` 触感映射（其中 `'no-haptics'` 不振动）。 |

### Enums

| 枚举名称 | 成员与值 | HarmonyOS 说明 |
| --- | --- | --- |
| `ImpactFeedbackStyle` | `Light = 'light'`, `Medium = 'medium'`, `Heavy = 'heavy'`, `Soft = 'soft'`, `Rigid = 'rigid'` | 全部 5 项均已映射至 `vibrator.HapticFeedback` 预置效果与降级时长。 |
| `NotificationFeedbackType` | `Success = 'success'`, `Warning = 'warning'`, `Error = 'error'` | 全部 3 项均已映射至 `vibrator.HapticFeedback` 通知效果与降级时长。 |
| `AndroidHaptics` | `Confirm = 'confirm'`, `Reject = 'reject'`, `Gesture_Start = 'gesture-start'`, `Gesture_End = 'gesture-end'`, `Toggle_On = 'toggle-on'`, `Toggle_Off = 'toggle-off'`, `Clock_Tick = 'clock-tick'`, `Context_Click = 'context-click'`, `Drag_Start = 'drag-start'`, `Keyboard_Tap = 'keyboard-tap'`, `Keyboard_Press = 'keyboard-press'`, `Keyboard_Release = 'keyboard-release'`, `Long_Press = 'long-press'`, `Virtual_Key = 'virtual-key'`, `Virtual_Key_Release = 'virtual-key-release'`, `No_Haptics = 'no-haptics'`, `Segment_Tick = 'segment-tick'`, `Segment_Frequent_Tick = 'segment-frequent-tick'`, `Text_Handle_Move = 'text-handle-move'` | 由上游导出（`@platform android`）；通过 `performAndroidHapticsAsync` 调用时在 HarmonyOS 上被上游 JS 守卫直接跳过，原生 `ExpoHaptics.performHapticsAsync` 内部已提供全部 19 项映射。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_HAPTICS_INVALID_ARGUMENT` | `impactAsync`、`notificationAsync` 或原生 `performHapticsAsync` 收到非字符串或未定义的反馈样式名称。 |
| `ERR_HAPTICS_PERMISSION_DENIED` | 底层振动接口返回错误码 `201`，缺少 `ohos.permission.VIBRATE` 权限。 |
| `ERR_HAPTICS_FAILED` | 降级定时振动时底层 `vibrator.startVibration` 抛出其他非 `201` / `801` 的系统错误。 |

### Permissions

| HarmonyOS 权限名 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.VIBRATE` | 调用 `@kit.SensorServiceKit` `vibrator` 触发触感反馈与定时振动。 | 已在 `expo-module.config.json` 与原生 HAR `harmony/library/src/main/module.json5` 中声明。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
