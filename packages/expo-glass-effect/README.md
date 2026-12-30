# @expo-rnoh/expo-glass-effect

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-glass-effect) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/glass-effect/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-glass-effect` 的 HarmonyOS 伴生实现（原生 HAR 模块、ArkUI 视图组件与 JS 差异层），基于 ArkUI `backgroundEffect` 背景模糊材质在 HarmonyOS 上提供 `GlassView` 毛玻璃降级渲染效果，与官方 `expo-glass-effect` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-glass-effect@57.0.5`，当前伴生包版本 `57.0.5-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-glass-effect
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  GlassView,
  GlassContainer,
  isLiquidGlassAvailable,
  isGlassEffectAPIAvailable,
} from 'expo-glass-effect';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册模块 `ExpoGlassEffect`（`GlassEffectModule`），并将原生视图 `ExpoGlassEffect_GlassView` 映射至 ArkUI 组件 `GlassSurface`（`GlassSurface.ets`）；JS 差异层位于 `overlay/src/`（`GlassView.harmony.tsx`、`isGlassEffectAPIAvailable.harmony.ts`、`isLiquidGlassAvailable.harmony.ts`）。

> **平台定位说明**：Apple Liquid Glass 是 iOS 26 专属视觉系统，因此 `isLiquidGlassAvailable()` 与 `isGlassEffectAPIAvailable()` 在 HarmonyOS 上均返回 `false`。但直接渲染 `<GlassView>` 时，HarmonyOS 侧仍会通过 ArkUI `.backgroundEffect(...)` 提供毛玻璃视觉呈现，而非退化为空白 `View`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isGlassEffectAPIAvailable` | `() => boolean` | 读取原生 `ExpoGlassEffect.isGlassEffectAPIAvailable` 常量，HarmonyOS 上恒返回 `false`。 |
| `isLiquidGlassAvailable` | `() => boolean` | 读取原生 `ExpoGlassEffect.isLiquidGlassAvailable` 常量，HarmonyOS 上恒返回 `false`。 |

### Components

#### `GlassView`

渲染毛玻璃视觉容器。HarmonyOS 上通过 `overlay/src/GlassView.harmony.tsx` 挂载原生视图 `GlassSurface`（使用 ArkUI `Stack().backgroundEffect({ ..., policy: BlurStyleActivePolicy.ALWAYS_ACTIVE }).hitTestBehavior(HitTestMode.None)` 实现）。

- **圆角裁剪优化**：当 `style` 中设置了任意 `borderRadius` / `border*Radius` 且未显式指定 `overflow` 时，JS 差异层会自动补充 `overflow: 'hidden'`，防止背景模糊溢出圆角区域。

| Prop | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `glassEffectStyle` | `GlassStyle \| GlassEffectStyleConfig` | 支持（基于 ArkUI `backgroundEffect` 近似实现），默认 `'regular'`。<br>- `'regular'`：`radius: 40`、`saturation: 1.5`、`brightness: 1.0`。<br>- `'clear'`：`radius: 16`、`saturation: 1.2`、`brightness: 1.05`。<br>- `'none'`：`radius: 0`、`saturation: 1.0`、`brightness: 1.0`（且强制清除 `tintColor`）。<br>- 传入配置对象 `{ style, animate?, animationDuration? }` 时，支持在组件初始化后的样式/着色变化时通过 `getUIContext().animateTo`（`Curve.EaseInOut`）执行过渡动画，`animationDuration` 单位为秒，默认 `1` 秒（`1000ms`）。 |
| `tintColor` | `ColorValue` | 支持。JS 差异层将命名色等经 `processColor` 转为十六进制字符串；原生侧支持 `#rgb`、`#rgba`、`#rrggbb`、`#rrggbbaa`、`rgb()`、`rgba()`、`hsl()`、`hsla()`。未指定 alpha 通道的颜色自动采用 `0.32` 透明度叠加；非法格式输出警告并回退透明；当样式为 `'none'` 时忽略着色。 |
| `colorScheme` | `GlassColorScheme` | 支持，默认 `'auto'`。`'light'` 将模糊亮度 `+0.1`，`'dark'` 将亮度 `-0.1`（下限 `0`），`'auto'` 不额外调整亮度。 |
| `isInteractive` | `boolean` | 仅接收属性，无交互态视觉效果。`GlassSurface` 本身设置 `HitTestMode.None` 不拦截触摸事件，未实现 iOS 26 Liquid Glass 的按压形变与高光交互效果。 |
| `...ViewProps` / `ref` | `ViewProps & { ref?: Ref<View> }` | 透传至原生容器视图。 |

#### `GlassContainer`

| Prop | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `spacing` | `number` | 降级为普通容器。HarmonyOS 使用上游默认实现，直接渲染为 React Native `<View {...props} />`，`spacing` 不会产生 iOS 26 Liquid Glass 子元素融合形变效果。 |
| `...ViewProps` / `ref` | `ViewProps & { ref?: Ref<View> }` | 透传至底层 `<View>`。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `GlassStyle` | `'clear' \| 'regular' \| 'none'` | 玻璃材质预设样式。 |
| `GlassEffectStyleConfig` | `{ style: GlassStyle; animate?: boolean; animationDuration?: number }` | 带过渡动画控制的样式配置对象（`animationDuration` 单位为秒）。 |
| `GlassColorScheme` | `'auto' \| 'light' \| 'dark'` | 玻璃效果明暗方案。 |
| `GlassViewProps` | `{ glassEffectStyle?: GlassStyle \| GlassEffectStyleConfig; tintColor?: ColorValue; isInteractive?: boolean; colorScheme?: GlassColorScheme; ref?: Ref<View> } & ViewProps` | `GlassView` 组件属性类型。 |
| `GlassContainerProps` | `{ spacing?: number; ref?: Ref<View> } & ViewProps` | `GlassContainer` 组件属性类型。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
