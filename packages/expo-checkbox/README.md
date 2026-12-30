# @expo-rnoh/expo-checkbox

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-checkbox) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/checkbox/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-checkbox` 的 HarmonyOS 伴生实现（纯 JS/TS 差异层），修复上游默认选中色在 `Platform.OS === 'harmony'` 下缺少回退值的问题，提供跨平台一致的复选框组件渲染与无障碍交互能力，与官方 `expo-checkbox` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-checkbox@57.0.0`，当前伴生包版本 `57.0.0-oh.3`）。本包为纯 JS/TS 实现，不包含原生 HAR 产物，无需配置 Config Plugin 或 HarmonyOS 系统权限。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-checkbox
```

代码导入方式与上游 Expo 完全一致（支持命名导出与默认导出）：

```tsx
import { Checkbox } from 'expo-checkbox';
// 或使用默认导出: import Checkbox from 'expo-checkbox';
```

## API 对照表

本伴生包通过 `overlay/src/ExpoCheckbox.tsx` 覆写上游 `src/ExpoCheckbox.tsx`，底层基于 React Native 的 `Pressable` 与内嵌 Base64 PNG 对勾 `Image` 渲染；并在 `Platform.select` 中补充了 `default: '#009688'` 默认选中色兜底（上游仅定义了 `ios: '#007AFF'` 与 `android: '#009688'`，在 HarmonyOS 上会解析为 `undefined`）。

### Components

#### `Checkbox`（同时作为默认导出 `default`）

签名：`({ color, disabled, onChange, onValueChange, style, value, ...other }: CheckboxProps) => JSX.Element`

默认渲染为 `20 × 20`、`borderRadius: 2`、`borderWidth: 2` 的圆角矩形复选框，未选中边框默认为 `#657786`，HarmonyOS 默认选中背景与边框色为 `#009688`（内部填充白色对勾图标）；组件固定向底层 `Pressable` 设置 `accessibilityRole="checkbox"` 与 `accessibilityState={{ disabled, checked: value }}`。

| Prop | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `value` | `boolean \| undefined` | ✅ 支持。控制复选框选中状态（未传或 `false` 为未选中，`true` 为已选中并显示白色对勾与选中态底色/边框）。 |
| `disabled` | `boolean \| undefined` | ✅ 支持。为 `true` 时禁用点击响应并应用禁用灰态样式（未选中边框 `#CCD6DD` / 透明底，已选中背景与边框 `#AAB8C2`）。样式数组中禁用态优先级高于 `color`，同时设置 `color` 与 `disabled` 时呈禁用灰态（与上游原生实现一致）。 |
| `color` | `ColorValue \| undefined` | ✅ 支持。自定义边框颜色；当 `value` 为 `true` 时同时作为填充背景色。未传时 HarmonyOS 默认使用 `#009688`。 |
| `onValueChange` | `((value: boolean) => void) \| undefined` | ✅ 支持。点击复选框时触发，传入 `!value`（新的选中布尔值）。**HarmonyOS 及 iOS/Android 业务代码应统一使用此回调**。 |
| `onChange` | `((event: NativeSyntheticEvent<CheckboxEvent> \| SyntheticEvent<HTMLInputElement, CheckboxEvent>) => void) \| undefined` | ⚠️ **原生平台不触发（与上游 iOS/Android 一致）**。上游原生实现 `ExpoCheckbox.tsx` 仅解构该属性而不调用，`onChange` 仅在 Web 端（`ExpoCheckbox.web.tsx`）生效。 |
| `...other`（`ViewProps`） | 继承自 `react-native` 的 `ViewProps` | ✅ 支持。`style`、`testID`、`hitSlop`、`accessibilityLabel`、`accessibilityHint`、`onLayout` 等透传给底层 `Pressable`（其中 `accessibilityRole` 与 `accessibilityState` 由组件统一接管）。 |

### Types

| 类型名 | 定义 | 说明 |
| --- | --- | --- |
| `CheckboxProps` | `ViewProps & { value?: boolean; disabled?: boolean; color?: ColorValue; onChange?: ...; onValueChange?: (value: boolean) => void }` | `Checkbox` 组件属性类型。 |
| `CheckboxEvent` | `{ target: any; value: boolean }` | `onChange` 事件对象负载类型（原生端不派发，仅用于 Web 类型兼容）。 |

### Permissions

本包不需要声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
