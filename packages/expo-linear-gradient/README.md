# @expo-rnoh/expo-linear-gradient

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-linear-gradient) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/linear-gradient/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-linear-gradient` 的 HarmonyOS 伴生实现（ArkTS 原生视图模块与 JS 平台差异适配层），与官方 `expo-linear-gradient` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-linear-gradient@57.0.2`，当前伴生包版本 `57.0.2-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-linear-gradient
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from 'react-native';

export default function GradientButton() {
  return (
    <LinearGradient
      colors={['#4c669f', '#3b5998', '#192f6a']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ padding: 16, borderRadius: 12 }}
    >
      <Text style={{ color: '#fff' }}>Linear Gradient</Text>
    </LinearGradient>
  );
}
```

本包无需配置 Config Plugin，也不需要额外的 HarmonyOS 系统权限声明。

## API 对照表

### Components

#### `LinearGradient`

渲染沿线性方向在多种颜色之间平滑过渡的原生视图组件，继承 React Native `ViewProps`（支持嵌套子视图和标准布局/样式属性）。

在 HarmonyOS 上，JS 适配层（`NativeLinearGradient.harmony.tsx`）负责将颜色经 `processColor` 转换为 32 位 ARGB 数值并从扁平化后的 `style` 中提取四角圆角（兼容 `borderRadius`、四角独立圆角及逻辑方向圆角与 `I18nManager.isRTL` 翻转）；原生侧由 ArkTS `LinearGradientModule` 注册原生视图 `ExpoLinearGradient`（对应 ArkUI 组件 `LinearGradientSurface`），基于 `Stack().linearGradient()` 与 `onAreaChange` 实时将归一化端点坐标投影到组件实际尺寸对应的渐变角度与 `[0, 1]` 色标区间进行渲染，同时设置 `hitTestBehavior(HitTestMode.None)` 以避免拦截子视图或父容器触摸事件。

| 属性 | 类型 | 默认值 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `colors` | `readonly [ColorValue, ColorValue, ...ColorValue[]]` | 必填 | 渐变颜色数组，至少需要 2 种颜色。HarmonyOS 适配层通过 `processColor` 转为无符号 ARGB 数值后传入原生视图，无效颜色值回退为透明（`0`）；若有效颜色不足 2 个，原生侧安全忽略该次更新。 |
| `locations` | `readonly [number, number, ...number[]] \| null` | `undefined`（均匀分布） | 长度为 `colors.length` 的递增色标位置数组，取值范围 `[0, 1]`。当 `locations` 与 `colors` 长度不一致时，JS 层输出警告并按 `colors.length` 截断；原生侧严格校验长度、有限值、`[0, 1]` 区间与单调非递减顺序，支持局部色标的两端纯色延展与重合位置的硬边过渡（如 `[0, 0.5, 0.5, 1]`）。 |
| `start` | `LinearGradientPoint \| null` | `{ x: 0.5, y: 0.0 }` | 渐变起点相对视图宽高的比例坐标，支持 `{ x, y }` 或 `[x, y]`。原生侧根据视图真实宽高与 `end` 联合计算精确角度和色标投影；当起点或终点超出 `[0, 1]` 范围时，通过预乘 Alpha 线性插值在 `[0, 1]` 边界裁剪色标。若 `start` 与 `end` 重合，退化渲染为末尾颜色纯色。 |
| `end` | `LinearGradientPoint \| null` | `{ x: 0.5, y: 1.0 }` | 渐变终点相对视图宽高的比例坐标，支持 `{ x, y }` 或 `[x, y]`。行为与 `start` 一致；若传入长度不为 2 的数组，JS 层输出警告并回退默认值。 |
| `dither` | `boolean` | `true`（仅 Android） | **Android 专属属性**。HarmonyOS 平台上忽略该属性，无额外抖动开关。 |
| `style`（及 `ViewProps`） | `ViewProps` | — | 支持全部标准 `ViewProps`。HarmonyOS 侧会自动从 `style` 提取 `borderRadius`、四角独立圆角及 `Start`/`End` 逻辑圆角（自动适配 RTL），并在原生 `Stack` 上应用 `.borderRadius(...).clip(true)`，确保渐变背景与圆角边界一致裁剪。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `LinearGradientProps` | `ViewProps & { colors: readonly [ColorValue, ColorValue, ...ColorValue[]]; locations?: readonly [number, number, ...number[]] \| null; start?: LinearGradientPoint \| null; end?: LinearGradientPoint \| null; dither?: boolean }` | `LinearGradient` 组件属性类型。 |
| `LinearGradientPoint` | `{ x: number; y: number } \| NativeLinearGradientPoint` | 表示渐变起点或终点的对象或二元坐标元组。 |
| `NativeLinearGradientPoint` | `[x: number, y: number]` | 传递给原生视图的二维比例坐标元组。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
