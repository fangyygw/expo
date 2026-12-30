# @expo-rnoh/expo-blur

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-blur) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/blur-view/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-blur` 的 HarmonyOS 伴生实现（原生 HAR 模块与 ArkUI 原生模糊视图），基于 ArkUI `.backgroundEffect()` 与 `@kit.AbilityKit` 深浅色模式检测渲染实时背景毛玻璃模糊效果，与官方 `expo-blur` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-blur@57.0.3`，当前伴生包版本 `57.0.3-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-blur
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { BlurView, BlurTargetView } from 'expo-blur';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-blur` 的 JS 组件；原生层注册模块 `ExpoBlur`（`BlurModule`）及原生视图 `ExpoBlurView`（通过 `expo-module.config.json` 将 `ExpoBlur_ExpoBlurView` 映射到 ArkUI 组件 `BlurSurface`）。

- **底层模糊渲染**：`BlurSurface` 通过 ArkUI `Stack` 配合 `.backgroundEffect()`（`policy: BlurStyleActivePolicy.ALWAYS_ACTIVE`、`adaptiveColor: AdaptiveColor.DEFAULT`、`brightness: 1.0`）以及 `.hitTestBehavior(HitTestMode.None)` 实现对其下方内容的实时背景模糊。
- **模糊半径与着色映射**：最大基准模糊半径为 `25`（对齐 Android / Web / iOS 视觉强度），实际渲染参数按 `ratio = clamp(intensity, 0, 100) / 100` 计算：
  - `radius = ratio * 25 * spec.radiusScale`（按色调档位缩放 `0.85` ~ `1.2`）
  - `saturation = 1 + 0.8 * ratio`（范围 `1.0` ~ `1.8`）
  - `color` 为带透明度的 ARGB 叠加色（透明度为 `ratio * spec.maxAlpha`）
  - 当 `intensity <= 0` 时关闭模糊（`radius = 0`、`saturation = 1`、`color = '#00000000'`）。
- **深浅色模式自适应**：自适应色调通过 `this.getUIContext().getHostContext()` 读取宿主 `UIAbilityContext.config.colorMode`，自动根据系统深色/浅色模式切换底色与不透明度。

### Components

| 组件 | 签名 / 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `BlurView` | `class BlurView extends React.Component<BlurViewProps>` | 支持。外层渲染透明 `View` 容器，内部以 `StyleSheet.absoluteFill` 挂载原生视图 `ExpoBlurView`（`BlurSurface`）并承载 `children`。实例属性 `blurViewRef` 与 `getAnimatableRef()` 指向原生视图，可配合 `Animated.createAnimatedComponent(BlurView)` / `react-native-reanimated` 动画化属性。 |
| `BlurTargetView` | `(props: BlurTargetViewProps) => Element` | **行为受限（透传普通 `View`）**。HarmonyOS 上不提供 Android 专属的独立背景取样目标视图 `ExpoBlurTargetView`，直接使用上游非 Android 实现透传标准 React Native `View`。由于 ArkUI `.backgroundEffect()` 原生对视图背后内容进行实时模糊（行为类似 iOS），通常直接使用 `BlurView` 覆盖目标内容即可，无需依赖 `BlurTargetView` 进行额外取样。 |

### `BlurView` Props

| 属性 | 类型 | 默认值 | HarmonyOS 行为与说明 |
| --- | --- | --- | --- |
| `intensity` | `number` | `50` | 支持。取值裁剪至 `[0, 100]` 控制模糊半径、饱和度与叠加色不透明度；`<= 0` 时完全透明无模糊。传入 `null`、`NaN` 或非有限数值时输出 `[ExpoBlur] Ignoring non-finite intensity value` 警告并沿用上一次有效值。 |
| `tint` | `BlurTint` | `'default'` | 支持全部 21 种上游 `BlurTint` 取值。自适应材质（`default`、`regular`、`prominent`、`systemUltraThinMaterial`、`systemThinMaterial`、`systemMaterial`、`systemThickMaterial`、`systemChromeMaterial`）随系统深浅色模式自动调整配色；固定浅色/深色材质（`extraLight`、`light`、`dark` 及各 `*Light` / `*Dark` 变体）应用对应的固定配色、最大透明度与半径缩放系数。空字符串或未知值回退为 `'default'`。 |
| `blurTarget` | `RefObject<View \| null>` | `undefined` | 忽略（Android 专属）。上游 JS 会通过 `findNodeHandle` 传递 `blurTargetId` 给原生视图，HarmonyOS 端接收该属性但不做独立背景取样处理。 |
| `blurMethod` | `BlurMethod` | `'none'` | 忽略（Android 专属）。HarmonyOS 始终使用 ArkUI 原生 `.backgroundEffect()`，不受 `'none'` / `'dimezisBlurView'` / `'dimezisBlurViewSdk31Plus'` 影响。 |
| `experimentalBlurMethod` | `ExperimentalBlurMethod` | `'none'` | 已废弃且忽略（Android 专属）。上游 JS 检测到非空值时会打印弃用警告。 |
| `blurReductionFactor` | `number` | `4` | 忽略（Android 专属）。HarmonyOS 原生层不读取该系数。 |
| `...ViewProps` | `ViewProps` | — | 支持。透传至外层 React Native `View` 容器（`style` 默认合并 `{ backgroundColor: 'transparent' }`）。 |

### `BlurTargetView` Props

| 属性 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `ref` | `RefObject<View \| null>` | 透传至普通 React Native `View`。 |
| `...ViewProps` | `ViewProps` | 透传至普通 React Native `View`。 |

### Types

| 类型名称 | 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `BlurViewProps` | `{ blurTarget?: RefObject<View \| null>; tint?: BlurTint; intensity?: number; blurReductionFactor?: number; experimentalBlurMethod?: ExperimentalBlurMethod; blurMethod?: BlurMethod } & ViewProps` | `BlurView` 组件属性类型。 |
| `BlurTargetViewProps` | `{ ref?: RefObject<View \| null> } & ViewProps` | `BlurTargetView` 组件属性类型。 |
| `BlurTint` | `'light' \| 'dark' \| 'default' \| 'extraLight' \| 'regular' \| 'prominent' \| 'systemUltraThinMaterial' \| 'systemThinMaterial' \| 'systemMaterial' \| 'systemThickMaterial' \| 'systemChromeMaterial' \| 'systemUltraThinMaterialLight' \| 'systemThinMaterialLight' \| 'systemMaterialLight' \| 'systemThickMaterialLight' \| 'systemChromeMaterialLight' \| 'systemUltraThinMaterialDark' \| 'systemThinMaterialDark' \| 'systemMaterialDark' \| 'systemThickMaterialDark' \| 'systemChromeMaterialDark'` | 全部 21 个枚举值在 HarmonyOS 上均有独立视觉映射配置。 |
| `BlurMethod` | `'none' \| 'dimezisBlurView' \| 'dimezisBlurViewSdk31Plus'` | Android 专属模糊方式类型，HarmonyOS 忽略。 |
| `ExperimentalBlurMethod` | `BlurMethod` | `@deprecated`，同 `BlurMethod`，HarmonyOS 忽略。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
