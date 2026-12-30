# @expo-rnoh/ui

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-ui) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/ui/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/ui` 的 HarmonyOS 伴生实现（包含 ArkTS 原生视图 HAR、JS/TS 平台差异层、HarmonyOS 专属原生 ArkUI 声明式子入口 `@expo/ui/ark-ui` 与 `@expo/ui/ark-ui/modifiers`、类型扩充声明以及 `Icon.select` 鸿蒙分支 Babel 插件），与官方 `@expo/ui` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/ui@57.0.26`，当前伴生包版本 `57.0.26-oh.8`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install @expo/ui
```

### 1. 跨平台通用组件与社区兼容组件

代码导入方式与上游 Expo 完全一致：

```tsx
import { Host, Column, Button, Switch, Slider, Icon, BottomSheet } from '@expo/ui';
import DateTimePicker from '@expo/ui/community/datetime-picker';
import SegmentedControl from '@expo/ui/community/segmented-control';
import PagerView from '@expo/ui/community/pager-view';

const starIcon = Icon.select({
  ios: 'star.fill',
  android: require('./assets/star.xml'),
  harmony: 'star_fill', // 可选：鸿蒙系统符号名或图片资源；省略时回退至 ios 字段
});
```

### 2. HarmonyOS 专属原生 ArkUI 声明式子入口

本伴生包通过 `harmony.exports` 与 `harmony-modules.d.ts` 扩展了 `@expo/ui/ark-ui` 和 `@expo/ui/ark-ui/modifiers` 子路径（对标 iOS 的 `@expo/ui/swift-ui` 与 Android 的 `@expo/ui/jetpack-compose`），可直接用声明式 JSX 构建原生 ArkUI 组件树：

```tsx
import { Host, Column, Row, Text, Button, SymbolGlyph, Sheet } from '@expo/ui/ark-ui';
import { padding, backgroundColor, borderRadius, width } from '@expo/ui/ark-ui/modifiers';

export function HarmonyCard() {
  return (
    <Host matchContents={{ vertical: true }}>
      <Column
        space={12}
        modifiers={[
          width('100%'),
          padding(16),
          backgroundColor('#f8fafc'),
          borderRadius(12),
        ]}>
        <Row space={8} alignItems="center">
          <SymbolGlyph name="star_fill" fontSize={20} fontColor="#0a59f7" />
          <Text fontSize={16} fontWeight="bold">
            原生 ArkUI 卡片
          </Text>
        </Row>
        <Button label="确认" type="capsule" buttonStyle="emphasized" onClick={() => {}} />
      </Column>
    </Host>
  );
}
```

### 3. Babel 插件与权限说明

- **Babel 插件自动启用**：本伴生包内置支持 `harmony` 平台的 `plugin/build/babel-plugin.js`，项目使用 `babel-preset-expo` 时会自动优先加载，无需额外在 `babel.config.js` 中手动配置。它会在打包阶段把 `Icon.select({ ios, android, harmony })` 静态重写为当前平台的值并剔除无关平台资源。
- **系统权限**：本 HAR 模块（`expo_ui`）本身不要求声明额外鸿蒙系统权限；若使用 `@expo/ui/ark-ui` 的 `Image` 加载远程 HTTP/HTTPS 图片，请确保应用在 `module.json5` 中已配置 `ohos.permission.INTERNET`。

## API 对照表

### 子入口总览

| 子入口路径 | 适用平台 | HarmonyOS 实现状态与说明 |
| --- | --- | --- |
| `@expo/ui` | iOS / Android / Web / HarmonyOS | **完整原生单树适配**：全部 19 个跨平台通用组件底层均由 `@expo/ui/ark-ui` 驱动（通过 `defineArkComposite` 在同一 `<Host>` 内合并渲染为单棵原生 `ExpoUI_ArkHost` 树，与上游 iOS `universal → swift-ui` / Android `universal → jetpack-compose` 架构完全对称） |
| `@expo/ui/ark-ui` | **HarmonyOS 专属扩展** | **伴生包新增**：通过 `harmony.exports` 与 `harmony-modules.d.ts` 导出 **54 个原生 ArkUI 声明式组件符号 + `showToast`**（覆盖 49 个逻辑组件，含布局、列表、网格、页签、轮播、下拉刷新、数据可视化、表单、选择器、弹窗与命令式 Toast），由单树原生视图 `ExpoUI_ArkHost` 驱动 |
| `@expo/ui/ark-ui/modifiers` | **HarmonyOS 专属扩展** | **伴生包新增**：导出 **26 个原生 ArkUI 布局、外观与交互修饰器函数**（同时兼容上游 `ModifierConfig` 接口，可直接传入 `@expo/ui` 通用组件的 `modifiers` 属性） |
| `@expo/ui/community/bottom-sheet` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 ArkUI `.bindSheet()` + `ContentSlot`，兼容 `@gorhom/bottom-sheet` 接口 |
| `@expo/ui/community/datetime-picker` | iOS / Android / Web / HarmonyOS | **原生适配**：支持 `dialog`（`showDatePickerDialog` / `showTimePickerDialog`）与 `inline`（`DatePicker` / `TimePicker`） |
| `@expo/ui/community/masked-view` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 `@expo-rnoh/expo-modules-core` 的 C++ Fabric 节点 `ExpoMaskGroup` / `ExpoMaskLayer` |
| `@expo/ui/community/menu` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 ArkUI `.bindMenu()`，兼容 `@react-native-menu/menu` 接口 |
| `@expo/ui/community/pager-view` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 ArkUI `Swiper` + `ContentSlot`，兼容 `react-native-pager-view` 接口 |
| `@expo/ui/community/picker` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 ArkUI `Select` 与 `showTextPickerDialog`，兼容 `@react-native-picker/picker` 接口 |
| `@expo/ui/community/segmented-control` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 `@kit.ArkUI` 的 `CapsuleSegmentButtonV2` / `TabSegmentButtonV2` |
| `@expo/ui/community/slider` | iOS / Android / Web / HarmonyOS | **原生适配**：基于 ArkUI `Slider`，兼容 `@react-native-community/slider` 接口 |
| `@expo/ui/babel-plugin` | 构建期工具 | **已增强**：伴生包覆盖版本增加 `harmony` 平台分支和 `Icon.select({ harmony })` 支持 |
| `@expo/ui/swift-ui` / `@expo/ui/swift-ui/modifiers` | 仅 iOS | **不适用于 HarmonyOS**：底层依赖 iOS SwiftUI 原生视图；鸿蒙端请改用 `@expo/ui/ark-ui` |
| `@expo/ui/jetpack-compose` / `@expo/ui/jetpack-compose/modifiers` | 仅 Android | **不适用于 HarmonyOS**：底层依赖 Android Compose 原生视图与 Material 3；鸿蒙端请改用 `@expo/ui/ark-ui` |

---

### 主入口通用组件（`@expo/ui`）

全部 19 个通用组件（`Host`、`Column`、`Row`、`Text`、`Button`、`Switch`、`Checkbox`、`Slider`、`Picker`、`Icon`、`BottomSheet`、`ScrollView`、`Spacer`、`RNHostView`、`Collapsible`、`List`、`ListItem`、`FieldGroup`、`TextInput`）在 HarmonyOS 上均基于 `@expo/ui/ark-ui` 单树引擎实现：同一 `<Host>` 内的任意多层嵌套只创建 **1 个** 原生 `ExpoUI_ArkHost` 视图，无多余 RN/ArkUI 桥接开销，同时支持直接透传 `@expo/ui/ark-ui/modifiers` 修饰器。

> **提示**：通用组件上的 `modifiers` 属性在 HarmonyOS 上可直接接收 `@expo/ui/ark-ui/modifiers` 导出的全部 26 个修饰器；其他平台（SwiftUI / Jetpack Compose）的修饰器会自动安全忽略。

#### Hooks & Utilities（`@expo/ui`）

| 符号 | 签名 | HarmonyOS 行为说明 |
| --- | --- | --- |
| `useNativeState` | `<T>(initialValue: T) => ObservableState<T>` | 在 HarmonyOS 上解析为 React `useState` + `useRef` 兼容实现（`State.ts`），支持 `.value` 读写以及 `get()` / `set(v)`；写入操作会立即生效并触发 React 重渲染，**暂不支持**原生 SharedObject 与 UI 线程 Worklet `onChange` 监听 |
| `getFieldItemPosition` | `(index: number, total: number) => FieldItemPosition` | 纯 JS 工具函数，返回 `'leading' \| 'middle' \| 'trailing' \| 'only'` |

---

### HarmonyOS 原生 ArkUI 组件（`@expo/ui/ark-ui`）

所有组件均由原生 `ExpoUI_ArkHost`（`ArkHostSurface.ets`）通过单树序列化协议渲染为真实 ArkUI 节点，并支持 `modifiers?: Array<ArkModifier \| false \| null \| undefined>`。脱离 `<Host>` 单独渲染任意组件时会自动包裹 `matchContents: true` 的 `<Host>`。

#### 1. 宿主与互操作（2 个）

| 组件 | 核心 Props | 原生 ArkUI 映射与说明 |
| --- | --- | --- |
| `Host` | `colorScheme?: 'light' \| 'dark'`, `layoutDirection?: 'ltr' \| 'rtl'`, `matchContents?: boolean \| { horizontal?: boolean; vertical?: boolean }`, `onLayoutContent`, `style`, `testID` | 顶层原生容器 `ArkHostSurface`，负责序列化子节点树（`treeJson`）、同步主题/方向、测量内容尺寸并通过 `onLayoutContent` 回调、以及派发命令式 Ref 指令（`commandJson`）与接收节点事件（`onArkEvent`） |
| `RNHostView` | `matchContents?: boolean`, `style`, `modifiers`, `children` | 在原生 ArkUI 树内通过 `ExpoSurface` + `ContentSlot` 嵌入任意 React Native 子树并自动同步测量宽高与转发触摸事件；此外，在 `@expo/ui/ark-ui` 树中直接书写的非 ArkUI React 元素也会自动隐式包裹为 `RNHostView` |

#### 2. 布局与列表容器（9 个）

| 组件 | 核心 Props / Ref | 原生 ArkUI 映射与说明 |
| --- | --- | --- |
| `Column` | `space`, `alignItems?: 'start' \| 'center' \| 'end'`, `justifyContent?: ArkFlexAlign`, `reverse` | ArkUI `Column`，支持子节点的 `layoutWeight` 与 `alignSelf` 修饰器 |
| `Row` | `space`, `alignItems?: 'top' \| 'center' \| 'bottom'`, `justifyContent?: ArkFlexAlign`, `reverse` | ArkUI `Row`，支持子节点的 `layoutWeight` 与 `alignSelf` 修饰器 |
| `Stack` | `alignContent?: ArkAlignment` | ArkUI `Stack`，支持子节点的 `zIndex` 修饰器 |
| `Scroll` | `scrollable?: 'vertical' \| 'horizontal' \| 'none'`, `scrollBar`, `scrollBarColor`, `scrollBarWidth`, `edgeEffect`, `enableScrollInteraction`, `nestedScroll`, `onScroll`, `onScrollEdge`, `onReachStart`, `onReachEnd`, `ref?: Ref<ScrollRef>` | ArkUI `Scroll` + `Scroller`；`ScrollRef` 提供 `scrollTo({ x, y, animated })`、`scrollBy({ dx, dy })`、`scrollEdge('top' \| 'bottom' \| 'start' \| 'end')` |
| `Blank` | `min?: ArkLength`, `color` | ArkUI `Blank`，在 `Row` / `Column` 内自动填充主轴剩余空白 |
| `Divider` | `vertical`, `strokeWidth`, `color`, `lineCap?: 'butt' \| 'round' \| 'square'` | ArkUI `Divider`，默认自动适配明暗分割线颜色 |
| `List` | `space`, `initialIndex`, `listDirection?: 'vertical' \| 'horizontal'`, `lanes`, `divider?: ArkListDivider`, `scrollBar`, `edgeEffect`, `sticky?: 'none' \| 'header' \| 'footer' \| 'both'`, `chainAnimation`, `nestedScroll`, `onScrollIndex`, `onReachStart`, `onReachEnd`, `ref?: Ref<ListRef>` | ArkUI `List` + `ListScroller`；`ListRef` 继承 `ScrollRef` 并扩展 `scrollToIndex({ index, animated, align })` |
| `ListItem` | `selected`, `selectable`, `onSelect` | ArkUI `ListItem`，作为 `List` 或 `ListItemGroup` 的直接项渲染 |
| `ListItemGroup` | `header?: ReactNode`, `footer?: ReactNode`, `space`, `divider?: ArkListDivider` | ArkUI `ListItemGroup`，支持配合 `List.sticky` 实现吸顶/吸底分组头尾 |

#### 3. 展示与反馈组件（5 个）

| 组件 | 核心 Props | 原生 ArkUI 映射与说明 |
| --- | --- | --- |
| `Text` | `children`, `fontSize`, `fontColor`, `fontWeight`, `fontStyle`, `fontFamily`, `textAlign`, `maxLines`, `textOverflow?: 'none' \| 'clip' \| 'ellipsis' \| 'marquee'`, `lineHeight`, `letterSpacing`, `decoration`, `textCase`, `copyOption` | ArkUI `Text`，完整支持跑马灯、文本装饰线、大小写转换及应用内/跨设备复制选项 |
| `SymbolGlyph` | `name`, `fontSize`, `fontColor?: ColorValue \| ColorValue[]`, `fontWeight`, `renderingStrategy?: 'single' \| 'multipleColor' \| 'multipleOpacity'`, `effectStrategy?: 'none' \| 'scale' \| 'hierarchical'` | ArkUI `SymbolGlyph`，通过 `resourceManager.getSystemResourceManager().getSymbolByName()` 校验并构造 `$r('sys.symbol.<name>')`（自动兼容 `ohos_` 前缀），支持多色数组与系统符号动效 |
| `Image` | `source: string \| { uri: string } \| number`, `objectFit`, `interpolation`, `renderMode?: 'original' \| 'template'`, `fillColor`, `alt`, `autoResize`, `draggable`, `onComplete`, `onError` | ArkUI `Image`，`number` 资源经 `RNImage.resolveAssetSource` 转换为 URI；支持模板着色与加载完成/失败事件 |
| `Progress` | `value`, `total`, `type?: 'linear' \| 'ring' \| 'eclipse' \| 'scaleRing' \| 'capsule'`, `color`, `backgroundColor`, `strokeWidth`, `scaleCount`, `scaleWidth`, `enableSmoothEffect` | ArkUI `Progress`，按 `type` 分别应用对应样式配置（默认总值 `100`、主色 `#0a59f7`） |
| `LoadingProgress` | `color`, `enableLoading` | ArkUI `LoadingProgress` 原生加载指示器 |

#### 4. 交互与输入控件（8 个）

| 组件 | 核心 Props / Ref | 原生 ArkUI 映射与说明 |
| --- | --- | --- |
| `Button` | `label`, `children`, `type?: 'capsule' \| 'normal' \| 'circle'`, `buttonStyle?: 'emphasized' \| 'normal' \| 'textual'`, `controlSize?: 'normal' \| 'small'`, `role?: 'normal' \| 'error'`, `stateEffect`, `fontSize`, `fontColor`, `fontWeight`, `onClick` | ArkUI `Button`，支持纯文本按钮或内嵌任意 ArkUI 子元素（横向居中排列） |
| `Toggle` | `type?: 'switch' \| 'checkbox' \| 'button'`, `isOn`, `selectedColor`, `switchPointColor`, `onChange`, `children` | ArkUI `Toggle`，`type="button"` 时可内嵌子元素渲染切换按钮 |
| `Checkbox` | `name`, `group`, `select`, `selectedColor`, `unselectedColor`, `shape?: 'circle' \| 'roundedSquare'`, `mark?: { strokeColor?, size?, strokeWidth? }`, `onChange` | ArkUI `Checkbox`，支持圆形/圆角方形与勾选标记样式定制 |
| `Slider` | `value`, `min`, `max`, `step`, `style?: 'outSet' \| 'inSet' \| 'none'`, `direction?: 'horizontal' \| 'vertical'`, `reverse`, `showSteps`, `showTips`, `blockColor`, `trackColor`, `selectedColor`, `trackThickness`, `onChange?: (value, mode) => void` | ArkUI `Slider`，`onChange` 同步透传 `ArkSliderChangeMode`（`'begin' \| 'moving' \| 'end' \| 'click'`） |
| `SegmentButton` | `type?: 'tab' \| 'capsule'`, `options`, `selectedIndex`, `tintColor`, `backgroundColor`, `fontColor`, `selectedFontColor`, `selectedBackgroundColor`, `disabled`, `onChange` | `@kit.ArkUI` 的 `TabSegmentButtonV2` / `CapsuleSegmentButtonV2`，支持单项 `enabled` 控制与明暗默认配色 |
| `Select` | `options`, `selected`, `value`, `fontColor`, `selectedOptionBgColor`, `selectedOptionFontColor`, `optionBgColor`, `optionFontColor`, `space`, `arrowPosition?: 'end' \| 'start'`, `onSelect?: (index, value) => void` | ArkUI `Select` 原生下拉选择框，支持带图标的 `SelectOption` |
| `TextInput` | `text`, `placeholder`, `type?: 'normal' \| 'password' \| 'email' \| 'number' \| 'phoneNumber' \| 'numberDecimal' \| 'url'`, `enterKeyType`, `maxLength`, `placeholderColor`, `fontColor`, `fontSize`, `caretColor`, `showPasswordIcon`, `showUnderline`, `cancelButton`, `textAlign`, `onChange`, `onSubmit`, `onFocus`, `onBlur`, `onEditChange`, `ref?: Ref<TextInputRef>` | ArkUI `TextInput` + `TextInputController`；`TextInputRef` 提供 `focus()`、`blur()`、`clear()`、`caretPosition(pos)`、`setSelection(start, end)`、`isFocused()` |
| `Search` | `value`, `placeholder`, `searchButton`, `placeholderColor`, `fontColor`, `fontSize`, `caretColor`, `cancelButton`, `enableKeyboardOnFocus`, `onChange`, `onSubmit`, `onFocus`, `onBlur`, `ref?: Ref<SearchRef>` | ArkUI `Search` + `SearchController`；`SearchRef` 与 `TextInputRef` 拥有相同命令集合 |

#### 5. 高级布局、导航、数据可视化、表单选择器与弹窗（28 个新增符号 + `showToast`）

| 分类 | 组件 / 方法 | 原生 ArkUI 映射与说明 |
| --- | --- | --- |
| **高级布局与导航** | `Flex`、`Grid` / `GridItem`、`Tabs` / `TabContent`、`Swiper`、`Refresh` | 原生 `Flex`、`Grid`（含 `GridLayoutOptions` 跨行列合并与 `ScrollRef`）、`Tabs`（含自定义 `tabBar` 节点与 `TabsRef`）、`Swiper`（含 `SwiperRef`）、`Refresh` |
| **展示与可视化** | `Badge`、`Marquee`、`Gauge`、`DataPanel`、`QRCode` | 原生角标、跑马灯、仪表盘、多段数据面板与二维码生成 |
| **表单与选择器** | `TextArea`、`Radio`、`CheckboxGroup`、`Chip`、`ChipGroup`、`Counter`、`Rating`、`TextPicker`、`DatePicker`、`TimePicker`、`CalendarPicker` | 多行文本（含 `TextAreaRef`）、分组单选/全选组、标签芯片组、步进器、评分条及四大原生选择器 |
| **弹层、弹窗与提示** | `Sheet`、`Menu`、`Popup`、`AlertDialog`、`ActionSheet`、`CustomDialog`、`Toast`、`showToast(opts)` | 原生 `.bindSheet()`、`.bindMenu()`（支持 `SymbolGlyphModifier` / 图片图标）、`.bindPopup()`、`showAlertDialog`、`showActionSheet`、API 12+ `openCustomDialog(ComponentContent)` 及声明式/命令式 `promptAction.showToast` |

---

### HarmonyOS ArkUI 修饰器（`@expo/ui/ark-ui/modifiers`）

| 分类 | 修饰器函数与签名 | 原生 ArkUI 对应属性 |
| --- | --- | --- |
| **布局（11 个）** | `width(value: ArkLength)`、`height(value: ArkLength)`、`size({ width?, height? })` | `.width()` / `.height()` / `.size()` |
| | `padding(value: ArkEdgeInsets)`、`margin(value: ArkEdgeInsets)` | `.padding()` / `.margin()`（支持单值及 `horizontal`/`vertical`/`top`/`right`/`bottom`/`left`） |
| | `layoutWeight(value: number)`、`align(value: ArkAlignment)`、`alignSelf(value: ArkItemAlign)` | `.layoutWeight()` / `.align()` / `.alignSelf()` |
| | `offset({ x?, y? })`、`zIndex(value: number)`、`aspectRatio(value: number)` | `.offset()` / `.zIndex()` / `.aspectRatio()` |
| **外观（8 个）** | `backgroundColor(color)`、`foregroundColor(color)` | `.backgroundColor()` / `.foregroundColor()` |
| | `border({ width?, color?, radius?, style?: 'solid' \| 'dashed' \| 'dotted' })`、`borderRadius(number \| { topLeft?, topRight?, bottomLeft?, bottomRight? })` | `.border()` / `.borderRadius()` |
| | `opacity(value: number)`、`shadow({ radius, color?, offsetX?, offsetY?, fill? })`、`backdropBlur(radius: number)`、`clip(value?: boolean)` | `.opacity()` / `.shadow()` / `.backdropBlur()` / `.clip()` |
| **交互与状态（7 个）** | `enabled(value: boolean)`、`visibility('visible' \| 'hidden' \| 'none')`、`id(value: string)` | `.enabled()` / `.visibility()` / `.id()` |
| | `animation({ duration?, curve?, delay?, iterations?, playMode? })` | `.animation(AnimateParam)`，支持 8 种内置缓动曲线与 4 种播放模式 |
| | `onClick(handler)`、`onAppear(handler)`、`onDisappear(handler)` | `.onClick()` / `.onAppear()` / `.onDisAppear()`（经 `onArkEvent` 回调 JS） |

---

### 社区兼容组件（`@expo/ui/community/*`）

| 子路径 | 导出符号 | HarmonyOS 原生实现与差异说明 |
| --- | --- | --- |
| `@expo/ui/community/bottom-sheet` | `BottomSheet`（默认/具名）、`BottomSheetModal`、`BottomSheetModalProvider`、`BottomSheetView`、`BottomSheetScrollView`、`BottomSheetFlatList`、`BottomSheetSectionList`、`BottomSheetTextInput`、`useBottomSheet` | 基于 ArkUI `.bindSheet()` + `ContentSlot` 实现，支持最多 3 档 `snapPoints`（像素或 `%`）、`enableDynamicSizing`、`enablePanDownToClose`（联动返回键/蒙层/下滑关闭）、`handleComponent={null}` 隐藏拖动条、`backgroundStyle.backgroundColor`、`footerComponent` 及完整 `BottomSheetMethods` Ref。自定义非空 `handleComponent`、`backdropComponent`、`backgroundComponent`、`animateOnMount`、过拖及键盘策略属性仅做兼容接收，不产生效果 |
| `@expo/ui/community/datetime-picker` | `DateTimePicker`（默认/具名） | `presentation="dialog"`（默认）调用 `UIContext.showDatePickerDialog`（`date`/`datetime`）或 `showTimePickerDialog`（`time`）；`presentation="inline"` 渲染内联 ArkUI `DatePicker` / `TimePicker`。支持 `minimumDate`、`maximumDate`、`is24Hour`、`accentColor`、`themeVariant`、`disabled`、`onValueChange`/`onChange`/`onDismiss`。`display`、`locale`、`timeZoneName`、`positiveButton`/`negativeButton` 自定义文案在鸿蒙端未透传 |
| `@expo/ui/community/masked-view` | `MaskedView`（默认/具名） | 通过 `@expo-rnoh/expo-modules-core` 注册的 C++ Fabric 原生节点 `ExpoMaskGroup`（`ARKUI_BLEND_MODE_SRC_OVER`）和 `ExpoMaskLayer`（`ARKUI_BLEND_MODE_DST_IN`）实现硬件 Alpha 遮罩 |
| `@expo/ui/community/menu` | `MenuView`（默认/具名） | 基于 ArkUI `.bindMenu()` 实现，支持点击或长按打开（`shouldOpenOnLongPress`）、`ref.show()`、嵌套子菜单（`subactions`）、内联分组（`displayInline`）、勾选态（`state: 'on'`）、隐藏/禁用/破坏性样式、`titleColor` 及 `onOpenMenu`/`onCloseMenu`/`onPressAction`。`action.image` 与 `imageColor` 当前尚未在原生 `MenuItem` 中绘制图标 |
| `@expo/ui/community/pager-view` | `PagerView`（默认/具名） | 基于 ArkUI `Swiper` + `SwiperController` + `ContentSlot` 实现，支持 `initialPage`、`scrollEnabled`、`layoutDirection`（`'ltr' \| 'rtl'`）、`pageMargin`、`offscreenPageLimit`、`onPageSelected`、`onPageScroll`、`onPageScrollStateChanged`（`'idle' \| 'dragging' \| 'settling'`）及 `PagerViewRef`（`setPage`/`setPageWithoutAnimation`/`setScrollEnabled`） |
| `@expo/ui/community/picker` | `Picker`（默认/具名）、`Picker.Item` | 基于 ArkUI `Select` 实现下拉选择，支持单项 `enabled={false}` 禁用；`ref.focus()` 会调用 `UIContext.showTextPickerDialog` 打开原生选择弹窗，`ref.blur()` 记录关闭世代。单项 `color` / `fontFamily` / `style` 暂未透传至原生 `SelectOption` |
| `@expo/ui/community/segmented-control` | `SegmentedControl`（默认/具名） | 设置 `tintColor` 时使用 `CapsuleSegmentButtonV2`，否则使用 `TabSegmentButtonV2`；完整支持 `values`、`selectedIndex`、`enabled`、`tintColor`、`appearance`、`onChange` 与 `onValueChange` |
| `@expo/ui/community/slider` | `Slider`（默认/具名） | 基于 ArkUI `Slider` 实现，支持 `minimumValue`、`maximumValue`、`lowerLimit`、`upperLimit`、`step`、`disabled`、`inverted`（通过 `scaleX: -1` 实现）、三段颜色定制与 `onValueChange` |

---

### Babel 插件与类型扩展

| 文件 / 机制 | 作用说明 |
| --- | --- |
| `plugin/build/babel-plugin.js`（`harmony.babelPlugin: true`） | 由 `babel-preset-expo` 自动接管 `@expo/ui/babel-plugin`：识别 `@expo/ui` 与 `@expo-rnoh/ui` 导入的 `Icon.select({ ios, android, harmony })`（含命名空间与别名导入）。当 `platform === 'harmony'` 时编译期直接替换为 `harmony ?? ios` 且跳过 Android `import('*.xml')` 改写；平台未知时生成含 `process.env.EXPO_OS === 'harmony'` 的四分支三元表达式 |
| `harmony.d.ts` | 为 `@expo/ui` 的 `IconSelectSpec` 声明合并补充 `harmony?: string \| ImageSourcePropType` |
| `harmony-modules.d.ts` | 为 `@expo/ui/ark-ui` 与 `@expo/ui/ark-ui/modifiers` 提供完整 TypeScript 模块类型声明 |

---

### 原生模块与视图（ArkTS）

本伴生包的原生 HAR（`expo_ui`，`Index.ets` 导出 `ExpoUIModule`、`ControlSurface`、`ArkHostSurface`）向 `expo-modules-core` 注册原生模块 `ExpoUI`：

- `ExpoUI_Control`（`ControlSurface`）：承载通用与社区原生控件，支持 `kind` 取值 `icon`、`button`、`slider`、`switch`、`checkbox`、`picker`、`wheel`、`segmented`、`date`、`time`、`datetimeDialog`、`menu`、`sheet`、`pager`、`slot`；注册原生事件 `onValueChange`、`onPress`、`onDismiss`、`onOpen`、`onClose`、`onPageScroll`、`onPageScrollStateChanged`。
- `ExpoUI_ArkHost`（`ArkHostSurface`）：承载 `@expo/ui` 通用层与 `@expo/ui/ark-ui` 的单树原生渲染，接收 `treeJson`、`colorScheme`、`layoutDirection`、`matchContentsVertical`、`matchContentsHorizontal`、`commandJson`（支持批量队列），对外派发 `onArkEvent` 与 `onLayoutContent`。
- `ExpoUI.showToast(options)`：通过 `AsyncFunction('showToast')` 触发 HarmonyOS 原生 `promptAction.showToast`。

---

### 平台差异与已知限制

- **iOS / Android 专属主题与组件差异**：`@expo/ui/swift-ui*` 与 `@expo/ui/jetpack-compose*` 为平台专属子入口，不适用于 HarmonyOS；Android Material 3 主题常量与动态配色接口（`SwitchDefaultIconSize`、`ToggleButtonIconSize`、`ToggleButtonIconSpacing`、`getMaterialColors`、`useMaterialColors`、`isDynamicColorAvailable`）在 HarmonyOS 上无对应实现，ArkUI 控件不直接采用 Android Material 主题常量。
- **原生状态与 Worklet 绑定缺口**：原生模块 `ExpoUI` 尚未为 `ObservableState` 与 `WorkletCallback`（`__expo_ui_shared_object__`、`getValue`、`setValue`、`setOnChange`、`setWorklet`）建立 SharedObject / UI Worklet 绑定；通用入口的 `useNativeState` 当前以 React `useState` 兼容实现运行。
- **通用 `Control` 视图事件范围**：`ExpoUI_Control` 当前注册的事件覆盖 `onValueChange`、`onPress`、`onDismiss`、`onOpen`、`onClose`、`onPageScroll`、`onPageScrollStateChanged`；上游部分平台特定控件事件（如 `onError`、`onLoad`、`onSlotEvent`、`onValueChangeFinished`）未在通用 `Control` 上注册。如需监听图片加载回调或滑块拖拽阶段，请使用 `@expo/ui/ark-ui` 的 `Image`（`onComplete`/`onError`）与 `Slider`（`onChange(value, mode)`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
