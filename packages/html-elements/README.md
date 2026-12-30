# @expo-rnoh/html-elements

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/html-elements) | [官方文档](https://docs.expo.dev/guides/using-nextjs/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/html-elements` 的 HarmonyOS 伴生实现（纯 JS/TS 样式与组件差异覆盖，无原生模块），与官方 `@expo/html-elements` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/html-elements@57.0.0`，当前伴生包版本 `57.0.0-oh.4`）。本包不含原生 HAR 模块与 Config Plugin，直接运行在 React Native OpenHarmony（RNOH）的 `Text`、`View` 与 `Linking` 基础能力之上。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install @expo/html-elements
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  H1,
  P,
  Strong,
  EM,
  Code,
  Pre,
  A,
  UL,
  LI,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
} from '@expo/html-elements';
```

## API 对照表

> **HarmonyOS 适配差异说明**：
> - 本伴生包通过 `overlay/src/elements/Text.tsx` 修复了 `<Code>` 与纯文本 `<Pre>` 在 HarmonyOS 上的等宽字体映射：上游 `Platform.select` 仅对 `ios`（`'ui-monospace'`）和 `android`（`'monospace'`）指定了原生字体，HarmonyOS 会落入 `default` 分支的 Web CSS 逗号分隔字体栈字符串；伴生包在 `Platform.OS === 'harmony'` 时显式返回 `'monospace'`，确保代码块与行内代码正常渲染为系统等宽字体。
> - 其余全部 41 个语义化 HTML 组件及样式安全过滤层完全复用上游原生实现：相对单位 `em()` / `rem()` 按 `PixelRatio.getFontScale() * 16 * value` 换算；`createSafeStyledView` 与 `filterStyles` 自动剔除 Web 专属 CSS 样式避免原生崩溃。

### Components

#### 标题组件（Headings）

| 组件 | 属性类型 | 默认样式与 HarmonyOS 行为说明 |
| --- | --- | --- |
| `H1` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(2)`、`marginVertical: em(0.67)`、`fontWeight: 'bold'`。 |
| `H2` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(1.5)`、`marginVertical: em(0.83)`、`fontWeight: 'bold'`。 |
| `H3` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(1.17)`、`marginVertical: em(1)`、`fontWeight: 'bold'`。 |
| `H4` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(1)`、`marginVertical: em(1.33)`、`fontWeight: 'bold'`。 |
| `H5` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(0.83)`、`marginVertical: em(1.67)`、`fontWeight: 'bold'`。 |
| `H6` | `TextProps` | 基于原生 `Text`，设置 `accessibilityRole="header"`，`fontSize: em(0.67)`、`marginVertical: em(2.33)`、`fontWeight: 'bold'`。 |

#### 链接组件（Anchor）

| 组件 | 属性类型 | HarmonyOS 行为说明 |
| --- | --- | --- |
| `A` | `LinkProps` | 基于原生 `Text` 并固定设置 `role="link"`。点击时先触发传入的 `onPress(event)`，若设置了 `href` 则调用 React Native `Linking.openURL(href)` 跳转；`target`、`download`、`rel` 仅在 Web 生效，HarmonyOS 原生端会被忽略。 |

#### 语义布局组件（Layout）

| 组件 | 属性类型 | HarmonyOS 行为说明 |
| --- | --- | --- |
| `Div` | `ViewProps` | 基于经过样式安全过滤的原生 `View`。 |
| `Header` | `ViewProps` | 基于原生 `View`，默认设置 `accessibilityRole="header"`。 |
| `Section` | `ViewProps` | 基于原生 `View`，默认设置 `role="summary"`。 |
| `Nav` | `ViewProps` | 基于原生 `View`（Web 专属 `role="navigation"` 仅在 Web 注入）。 |
| `Footer` | `ViewProps` | 基于原生 `View`（Web 专属 `role="contentinfo"` 仅在 Web 注入）。 |
| `Aside` | `ViewProps` | 基于原生 `View`（Web 专属 `role="complementary"` 仅在 Web 注入）。 |
| `Main` | `ViewProps` | 基于原生 `View`（Web 专属 `role="main"` 仅在 Web 注入）。 |
| `Article` | `ViewProps` | 基于原生 `View`（Web 专属 `role="article"` 仅在 Web 注入）。 |

#### 文本与排版组件（Text）

| 组件 | 属性类型 | 默认样式与 HarmonyOS 行为说明 |
| --- | --- | --- |
| `P` | `TextProps` | 基于原生 `Text`，`marginVertical: em(1)`。 |
| `Span` | `TextProps` | 原生 `Text`（经 `createSafeStyledView` 包装）的直接别名。 |
| `B` / `Strong` | `TextProps` | 基于原生 `Text`，`fontWeight: 'bold'`（`Strong` 为 `B` 的别名）。 |
| `I` / `EM` | `TextProps` | 基于原生 `Text`，`fontStyle: 'italic'`（`EM` 为 `I` 的别名）。 |
| `S` / `Del` | `TextProps` | 基于原生 `Text`，`textDecorationLine: 'line-through'`、`textDecorationStyle: 'solid'`（`Del` 为 `S` 的别名）。 |
| `Mark` | `TextProps` | 基于原生 `Text`，`backgroundColor: 'yellow'`、`color: 'black'`。 |
| `Q` | `QuoteProps` | 基于原生 `Text`，`fontStyle: 'italic'`，自动在子节点两侧包裹英文双引号 `"{children}"`；`cite` 属性仅作类型兼容不渲染。 |
| `BlockQuote` | `BlockQuoteProps` | 基于原生 `View`，`marginVertical: em(1)`；`cite` 属性被解构，不透传给原生 `View`。 |
| `BR` | `TextProps` | 基于原生 `Text`，`width: 0`、`height: em(0.5)`。 |
| `Code` | `TextProps` | 基于原生 `Text`，`fontWeight: '500'`。**HarmonyOS 伴生适配**：将 `fontFamily` 映射为系统等宽字体 `'monospace'`。 |
| `Pre` | `TextProps \| ViewProps` | 当 `typeof props.children === 'string'` 时渲染为原生 `Text` 并应用等宽字体（**HarmonyOS 为 `'monospace'`**）与 `marginVertical: em(1)`；当子节点为组件树时渲染为带 `marginVertical: em(1)` 的原生 `View`。 |
| `Time` | `TimeProps` | 基于原生 `Text`；显式提取并忽略 `dateTime` 属性，防止透传至原生组件。 |

#### 分隔线与列表组件（Rules & Lists）

| 组件 | 属性类型 | 默认样式与 HarmonyOS 行为说明 |
| --- | --- | --- |
| `HR` | `ViewProps` | 基于原生 `View`，绘制上下细边框（`StyleSheet.hairlineWidth`，`#9A9A9A` / `#EEEEEE`）与 `marginVertical: 8`。 |
| `UL` | `ViewProps` | 基于原生 `View`（Web 专属 `role="list"` 仅在 Web 注入）。 |
| `LI` | `PropsWithChildren<TextProps \| ViewProps>` | 当 `typeof props.children === 'string'` 时渲染为原生 `Text`，否则渲染为原生 `View`；在 HarmonyOS 上保留用户显式传入的 `role`（不自动注入 Web 专属 `'listitem'`）。 |

#### 表格组件（Table）

| 组件 | 属性类型 | 默认样式与 HarmonyOS 行为说明 |
| --- | --- | --- |
| `Table` | `ViewProps` | 基于原生 `View`，作为表格根容器。 |
| `THead` | `ViewProps` | 基于原生 `View`，表头分组容器。 |
| `TBody` | `ViewProps` | 基于原生 `View`，表身分组容器。 |
| `TFoot` | `ViewProps` | 基于原生 `View`，表尾分组容器。 |
| `TR` | `ViewProps` | 基于原生 `View`，设置 `flexDirection: 'row'` 横向排列单元格。 |
| `TH` | `TableTextProps` | 基于原生 `Text`，`flex: 1`、`textAlign: 'center'`、`fontWeight: 'bold'`、`fontSize: em(1)`。 |
| `TD` | `TableTextProps` | 基于原生 `Text`，`flex: 1`、`fontSize: em(1)`。 |
| `Caption` | `TextProps` | 基于原生 `Text`，`textAlign: 'center'`、`fontSize: em(1)`。 |

### 样式与平台属性兼容说明

| 能力 / 属性 | HarmonyOS 真实行为 |
| --- | --- |
| Web 专属 CSS 样式过滤 | 所有组件均经过 `filterStyles` 自动剔除 50+ 项 Web 专属样式属性（如 `backdropFilter`、`animation*`、`backgroundImage`、`boxShadow`、`cursor`、`filter`、`grid*`、`outline`、`overflowX`/`overflowY`、`overscrollBehavior*`、`transition*`、`userSelect`、`willChange` 等），确保跨端共享样式对象在 HarmonyOS 上不会崩溃。 |
| `visibility` 与 `position` 转换 | `visibility: 'hidden'` 会自动转换为 `opacity: 0` 并移除 `visibility`；`position` 仅支持 `'absolute'` 与 `'relative'`，传入 `'fixed'`、`'sticky'` 或 `'static'` 时会输出告警并降级为 `'relative'`。 |
| Web 专属组件属性 | `TextProps` 上的 `tabIndex`、`aria-level`、`accessibilityLevel`、`href`、`target`、`hrefAttrs`、`lang` 以及 `TH`/`TD` 上的 `colSpan`、`rowSpan` 均为 Web 专属语义属性；在 HarmonyOS 原生端不会产生 HTML DOM 级跨列/跨行或无障碍层级效果。 |
| 开发环境子节点校验 | 非生产环境下，所有基于 `View` 的组件通过 `createDevView` 检查非法裸文本子节点（打印警告并显示错误提示文本），并拦截未转换的 React DOM 原生标签（如 `<div />`，直接抛出错误）。 |

### Types

| 类型 | 定义说明 |
| --- | --- |
| `TextProps` | 继承 React Native `TextProps` 并扩展 Web 文本属性（`tabIndex`、`aria-level`、`href`、`hrefAttrs`、`lang` 等）及跨端 `TextStyle`。 |
| `ViewProps` | 继承 React Native `ViewProps` 并扩展跨端 `ViewStyle`（含 `WebViewStyle`，原生端自动过滤 Web 专属键）。 |
| `LinkProps` | `PropsWithChildren<TextProps & { href?: string; target?: string; rel?: string; download?: boolean \| string }>` |
| `QuoteProps` | `PropsWithChildren<TextProps & { cite?: string }>` |
| `BlockQuoteProps` | `PropsWithChildren<ViewProps & { cite?: string }>` |
| `TimeProps` | `PropsWithChildren<TextProps & { dateTime?: string }>` |
| `TableTextProps` | `TextProps & { colSpan?: number \| string; rowSpan?: number \| string }` |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
