# @expo-rnoh/expo-symbols

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-symbols) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/symbols/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-symbols` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 TypeScript 类型扩展），基于 HarmonyOS ArkUI `SymbolGlyph` 组件与 `@kit.LocalizationKit`（`resourceManager`）提供系统矢量符号（`sys.symbol.*`）渲染能力，与官方 `expo-symbols` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-symbols@57.0.3`，当前伴生包版本 `57.0.3-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-symbols
```

代码导入方式与上游 Expo 完全一致；本包通过 `harmony.d.ts` 自动为 `expo-symbols` 扩展了 `HarmonySymbolName` 类型与 `name.harmony` 字段支持：

```tsx
import { SymbolView, type HarmonySymbolName } from 'expo-symbols';
import { Text } from 'react-native';

const homeIcon: HarmonySymbolName = {
  ios: 'house.fill',
  android: 'home',
  harmony: 'house_fill',
};

export function Example() {
  return (
    <SymbolView
      name={homeIcon}
      size={28}
      weight="semibold"
      type="monochrome"
      tintColor="#007AFF"
      fallback={<Text>Home</Text>}
    />
  );
}
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册模块 `SymbolModule` 与 ArkUI 视图组件 `SymbolSurface`；JS 差异层位于 `overlay/src/SymbolView.harmony.tsx`、`overlay/src/SymbolModule.types.ts` 与 `overlay/src/materialImageSource.harmony.ts`，TypeScript 类型增强位于 `harmony.d.ts`。

### HarmonyOS 专属类型扩展（`harmony.d.ts`）

| 扩展声明 | 定义 | 说明 |
| --- | --- | --- |
| `HarmonySymbolName` | `{ harmony?: string; ios?: SFSymbol; android?: AndroidSymbol; web?: AndroidSymbol }`（`harmony.d.ts` 中基于上游 `SymbolViewProps['name']` 扩展） | 允许在跨平台 `name` 对象中通过 `harmony` 字段指定 HarmonyOS 系统符号名称（不含 `sys.symbol.` 前缀，仅允许 `^[a-zA-Z0-9_]+$`，例如 `'house_fill'`、`'ohos_wifi'`、`'ohos_folder_badge_plus'`）。 |
| `SymbolView` 重载 | `(props: Omit<SymbolViewProps, 'name'> & { name: Exclude<SymbolViewProps['name'], string> & { harmony: string } }) => JSX.Element` | 在 TypeScript 项目中直接允许向 `SymbolView` 传入带 `harmony` 字段的 `name` 对象而不报类型错误。 |

### Components

#### `SymbolView`

原生通过 `resourceManager.getSystemResourceManager().getSymbolByName(name)` 校验系统符号是否存在，并使用 `$r('sys.symbol.' + name)`（资源类型 `40000`）交给 ArkUI `SymbolGlyph` 渲染。

| Prop | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `name` | `SFSymbol \| HarmonySymbolName` | 支持对象形式的 `name.harmony`。**解析优先级**：① 优先读取 `name.harmony`；② 若未提供 `name.harmony` 且未设置 `fallback`（`fallback === undefined`），则尝试将 `name.android ?? name.web` 经内置映射表转换为 HarmonyOS 系统符号（内置 4 项模板常用映射：`'code' → 'code'`、`'info' → 'info_circle'`、`'chevron_right' → 'chevron_right'`、`'link' → 'link'`）；③ 传入纯字符串（SF Symbol 名）、名称未命中或 `SymbolModule.isSymbolAvailable(name)` 为 `false` 时，回退渲染 `fallback`。 |
| `fallback` | `React.ReactNode` | 支持。当符号名称缺失、格式不合法或当前 HarmonyOS 系统符号库中不存在该名称时渲染此降级节点。 |
| `size` | `number` | 支持（默认 `24`）。必须为有限非负数（否则 JS 侧抛出 `RangeError('Invalid symbol size')`）。视图默认设置 `{ width: size, height: size }`，原生 `SymbolGlyph` 应用 `.fontSize(size + 'vp')`（`size === 0` 时不渲染图形）。 |
| `weight` | `SymbolWeight \| { ios: SymbolWeight; android: AndroidSymbolWeight }` | 支持字符串形式的 `SymbolWeight`，映射为 `SymbolGlyph.fontWeight` 数值：`ultraLight`（`100`）、`thin`（`200`）、`light`（`300`）、`regular`（`400`）、`medium`（`500`）、`semibold`（`600`）、`bold`（`700`）、`heavy`（`800`）、`black`（`900`）。传入 `'unspecified'` 或 `{ ios, android }` 对象时默认使用 `'regular'`（`400`）。 |
| `type` | `SymbolType`（`'monochrome' \| 'hierarchical' \| 'palette' \| 'multicolor'`） | 支持（默认 `'monochrome'`），映射至 ArkUI `SymbolRenderingStrategy`：<br>- `'monochrome'` → `SINGLE`<br>- `'hierarchical'` → `MULTIPLE_OPACITY`（可配合 `tintColor` 指定基色）<br>- `'palette'` → 传入至少 2 个有效 `colors` 且未设置 `tintColor` 时采用 `MULTIPLE_COLOR`，否则回退 `SINGLE`<br>- `'multicolor'` → 未设置 `tintColor` 时采用 `MULTIPLE_COLOR`（使用符号默认多色） |
| `tintColor` | `ColorValue` | 支持。经 React Native `processColor` 转换为 `#AARRGGBB` 十六进制颜色（非法颜色值抛 `TypeError('Invalid symbol color')`），传给 `SymbolGlyph.fontColor([tintColor])`。当同时设置 `tintColor` 与 `colors` 时，**`tintColor` 优先级更高**。 |
| `colors` | `ColorValue \| ColorValue[]` | 支持（在 `type="palette"` 且未设置 `tintColor` 时生效）。每项经 `processColor` 转换（非法颜色抛 `TypeError`），最多取前 3 个颜色；有效颜色不足 2 个时回退为单色策略 `SINGLE`。 |
| `scale` | `SymbolScale` | 仅 iOS 生效，HarmonyOS 忽略。 |
| `resizeMode` | `ContentMode` | 仅 iOS 生效，HarmonyOS 忽略。 |
| `animationSpec` | `AnimationSpec` | 仅 iOS 生效，HarmonyOS 忽略。 |
| `...viewProps` | `ViewProps` | 支持。透传至原生容器视图（支持 `style`、`onLayout`、`accessibilityLabel` 等）。 |

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `unstable_getMaterialSymbolSourceAsync` | `(symbol: AndroidSymbol \| null, size?: number, color?: string) => Promise<ImageSourcePropType \| null>` | 不支持（仅 Android Material 符号转图片源的实验性 API）。HarmonyOS 通过 ArkUI 直接渲染系统符号，`materialImageSource.harmony.ts` 复用 iOS 空实现，始终 resolve `null`。 |

### 原生模块内部方法（`SymbolModule`）

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `isSymbolAvailable` | `(name: string) => boolean` | 同步校验 `name` 是否匹配 `^[a-zA-Z0-9_]+$` 且 `resourceManager.getSystemResourceManager().getSymbolByName(name) > 0`，供 `SymbolView` 判断是否回退至 `fallback`。 |

### Types & Subpaths

| 导出 | HarmonyOS 说明 |
| --- | --- |
| `SymbolViewProps`、`HarmonySymbolName`、`SymbolType`、`SymbolWeight`、`SymbolScale`、`ContentMode`、`AnimationSpec`、`AnimationEffect`、`AnimationType`、`VariableAnimationSpec`、`SFSymbol`、`AndroidSymbol` | 类型全部完整导出；其中 `SymbolScale`、`ContentMode`、`AnimationSpec` 系列仅 iOS 生效。 |
| `expo-symbols/androidWeights/*` | 仅 Android / Web Material 符号字重子路径，HarmonyOS 无需引入。 |

### Permissions

本包无需在 `module.json5` 中声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
