# @expo-rnoh/expo-router

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-router) | [官方文档](https://docs.expo.dev/router/introduction/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-router` 的 HarmonyOS 伴生实现（原生 ArkTS 模块 + JS/TS 差异覆盖层 + Config Plugin），与官方 `expo-router` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-router@57.0.32`，当前伴生包版本 `57.0.32-oh.8`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-router expo-linking expo-constants react-native-screens react-native-safe-area-context
```

在应用 `package.json` 中指定路由入口：

```json
{
  "main": "expo-router/entry"
}
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { Link, Stack, router, useLocalSearchParams } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import { Tabs } from 'expo-router/js-tabs';
import { TopTabs } from 'expo-router/js-top-tabs';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { SplitView } from 'expo-router/unstable-split-view';
```

### `app.json` 配置示例

在 `app.json`（或 `app.config.ts`）中配置应用自定义深链 `scheme` 与 `expo-router` 插件选项：

```json
{
  "expo": {
    "scheme": "myapp",
    "plugins": [
      [
        "expo-router",
        {
          "origin": "https://example.com",
          "platformRoutes": true,
          "asyncRoutes": {
            "harmony": "development",
            "android": "development",
            "ios": "development",
            "web": "production"
          }
        }
      ]
    ]
  }
}
```

### 平台专属路由文件与权限说明

- **HarmonyOS 专属路由扩展名**：伴生包在路由匹配器中新增 `'harmony'` 平台标识，支持在 `app/` 目录下编写 `*.harmony.tsx` / `*.harmony.ts` / `*.harmony.jsx` / `*.harmony.js` 平台专属页面或布局文件。在 HarmonyOS 构建时优先级为 `.harmony.*` > `.native.*` > 通用文件；在 iOS / Android 构建时 `.harmony.*` 文件会被自动忽略。
- **权限声明**：本包原生 HAR 模块（`expo_router`）不要求申请任何额外 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。深链 URL Scheme 监听由 `expo-linking` 与宿主 `ExpoAbility`（Want URI）协同提供。

---

## API 对照表

### 路由核心与 HarmonyOS 适配机制

| 能力领域 | 涉及覆盖文件 | HarmonyOS 真实行为 |
| --- | --- | --- |
| 路由上下文扫描 | `_ctx.harmony.js` | 使用 `require.context` 扫描 `EXPO_ROUTER_APP_ROOT` 目录，自动排除 `+api`、`+html`、`+middleware` 文件，并遵循 `EXPO_ROUTER_IMPORT_MODE`。 |
| 平台扩展名解析 | `src/matchers.tsx` | `VALID_PLATFORMS` 包含 `'android'`、`'ios'`、`'native'`、`'web'`、`'harmony'`，使 `getPlatformFromFilePath` 与 `getContextKey` 正确识别 `.harmony.*` 路由文件。 |
| 初始深链与 Want URI | `src/link/linking.ts`、`src/fork/extractPathFromURL.ts` | `getInitialURL()` 同步读取 `Linking.getLinkingURL() ?? '/'`，与 `expo-linking` 的 Want 启动快照保持一致（即使未配置自定义 scheme，冷启动也会稳定落到 `'/'`）；`extractExpoPathFromURL` 透传 HarmonyOS Want URI 时保留编码后的 query/hash 分隔符，交由 `getStateFromPath` 仅解码一次，避免双重解码。 |
| 活跃页面分离 | `CardStack.tsx`、`DrawerView.tsx`、`TabSlot.tsx` | `detachInactiveScreens` 默认值包含 `'harmony'`，与 iOS / Android / Web 保持一致。 |
| MaskedView 兼容 | `MaskedView.harmony.tsx` | 优先加载 `@expo/ui/community/masked-view`，其次回退 `@react-native-masked-view/masked-view`；若二者均未安装则直接透传渲染 `children`，避免崩溃。 |

---

### 主入口（`expo-router`）

#### 命令式导航（`router`）

| 方法 | 签名 | 功能与 HarmonyOS 行为 |
| --- | --- | --- |
| `router.navigate` | `(href: Href, options?: NavigationOptions) => void` | 导航至目标路由（已在历史栈中时复用或切换），HarmonyOS 完整支持。 |
| `router.push` | `(href: Href, options?: NavigationOptions) => void` | 向当前栈压入新页面，HarmonyOS 完整支持。 |
| `router.replace` | `(href: Href, options?: NavigationOptions) => void` | 替换当前路由而不追加历史记录，HarmonyOS 完整支持。 |
| `router.back` | `() => void` | 返回上一路由，HarmonyOS 完整支持。 |
| `router.canGoBack` | `() => boolean` | 检查当前是否可以返回上一路由，HarmonyOS 完整支持。 |
| `router.dismiss` | `(count?: number) => void` | 弹出指定数量（默认 `1`）的栈页面或关闭当前模态栈，HarmonyOS 完整支持。 |
| `router.dismissTo` | `(href: Href, options?: NavigationOptions) => void` | 弹出页面直至命中目标 `href`（未命中时替换为该路由），HarmonyOS 完整支持。 |
| `router.dismissAll` | `() => void` | 返回最近栈的首页（等价于 `StackActions.popToTop()`），HarmonyOS 完整支持。 |
| `router.canDismiss` | `() => boolean` | 判断当前栈是否存在可关闭的历史页面，HarmonyOS 完整支持。 |
| `router.setParams` | `<T extends RoutePath>(params: Partial<RouteInputParams<T>>) => void` | 更新当前路由参数，HarmonyOS 完整支持。 |
| `router.prefetch` | `(href: Href, options?: NavigationOptions) => void` | 在后台预加载目标路由；HarmonyOS 下 `NativeStackView` 对预加载页面应用 `display: 'none'`，防止拦截原生触摸事件。 |
| `router.reload` | `() => void` | 重新加载当前挂载路由（实验性服务端模式使用），HarmonyOS 与上游 JS 行为一致。 |

#### Hooks

| Hook | 签名 | 功能与 HarmonyOS 行为 |
| --- | --- | --- |
| `useRouter` | `() => Router` | 返回与 `router` 等价的命令式路由对象，HarmonyOS 完整支持。 |
| `usePathname` | `() => string` | 返回当前规范化路径（不含查询参数），HarmonyOS 完整支持。 |
| `useSegments` | `<T extends RouteSegments>() => T` | 返回当前匹配路由段数组（含分组名与动态段），HarmonyOS 完整支持。 |
| `useLocalSearchParams` | `<TParams>() => TParams` | 返回当前聚焦页面的查询与动态路由参数，HarmonyOS 完整支持。 |
| `useGlobalSearchParams` | `<TParams>() => TParams` | 返回全局当前激活路由的查询与动态路由参数，HarmonyOS 完整支持。 |
| `useUnstableGlobalHref` | `() => string` | 返回全局当前完整路径（含查询字符串），HarmonyOS 完整支持。 |
| `useCurrentRouteInfo` | `() => UrlObject \| undefined` | 返回当前路由的 URL 信息对象（路径、段、参数等），HarmonyOS 完整支持。 |
| `useLoaderData` | `<T>() => T` | 读取当前路由的数据加载器结果（静态/服务端数据加载模式），HarmonyOS 与上游一致。 |
| `useNavigation` | `<T = NavigationProp<ParamListBase>>(parent?: string) => T` | 访问当前或指定父级导航器实例，HarmonyOS 完整支持。 |
| `useRootNavigation` | `() => NavigationContainerRef \| null` | 获取根导航容器引用，HarmonyOS 完整支持。 |
| `useRootNavigationState` | `() => NavigationState` | 订阅并返回根导航树状态，HarmonyOS 完整支持。 |
| `useNavigationContainerRef` | `() => NavigationContainerRefWithCurrent<ParamListBase>` | 获取根 `NavigationContainer` 的 ref 对象，HarmonyOS 完整支持。 |
| `useRoute` | `<T extends RouteProp<ParamListBase>>() => T` | 获取当前 React Navigation 路由对象，HarmonyOS 完整支持。 |
| `useRoutePath` | `() => string \| undefined` | 返回当前路由对应的路径字符串，HarmonyOS 完整支持。 |
| `useFocusEffect` | `(effect: EffectCallback) => void` | 在页面获得焦点时执行副作用、失焦时清理，HarmonyOS 完整支持。 |
| `useIsFocused` | `() => boolean` | 返回当前页面是否处于焦点状态，HarmonyOS 完整支持。 |
| `useScrollToTop` | `(ref: RefObject<ScrollableWrapper>) => void` | 点击当前已激活 Tab 时自动滚回列表顶部，HarmonyOS 完整支持。 |
| `useTheme` | `() => Theme` | 获取当前导航主题对象（`DefaultTheme` / `DarkTheme` 或自定义主题），HarmonyOS 完整支持。 |
| `useSitemap` | `() => SitemapType \| null` | 返回当前路由树站点地图结构，HarmonyOS 完整支持。 |
| `useIsPreview` | `() => boolean` | 判断当前是否渲染在链接预览上下文中；链接预览为 iOS 专属，HarmonyOS 恒返回 `false`。 |
| `usePreventZoomTransitionDismissal` | `(options?: UsePreventZoomTransitionDismissalOptions) => void` | 限制 iOS 18+ Zoom Transition 滑动返回区域；HarmonyOS 上为空实现（no-op）。 |

#### 核心组件与导航布局

| 组件 / 静态子组件 | 功能与 HarmonyOS 行为 |
| --- | --- |
| `Stack`、`Stack.Screen`、`Stack.Protected` | 原生栈导航器（底层基于 `react-native-screens`）。HarmonyOS 上修复了带原生 Header 的 `presentation: 'modal'` 嵌套双栈拦截系统返回键的问题（自动保持单栈 `push` 并默认采用 `slide_from_bottom` 动画，保留 `ScreenPresentationContext`），并对预加载页面施加 `display: 'none'` 防止拦截触摸。 |
| `Stack.Header`、`Stack.Title`、`Stack.Screen.Title`、`Stack.Screen.BackButton`、`Stack.SearchBar` | 声明式配置原生栈标题栏样式、标题、返回按钮与搜索栏，自动映射至 `NativeStackNavigationOptions`。注：`Stack.SearchBar` 是否渲染原生搜索框取决于 RNOH `react-native-screens` 的 `isSearchBarAvailableForCurrentPlatform` 支持情况。 |
| `Stack.Toolbar` 及子组件 | 支持 `placement="left" \| "right" \| "bottom"`，详见下方 [`Stack Toolbar`](#stack-toolbarstacktoolbar) 小节。 |
| `ExperimentalStack`（含 `.Screen`、`.Protected`） | RNOH `react-native-screens` 尚未提供实验性栈入口，HarmonyOS 上通过 `experimental-stack/index.harmony.tsx` 自动回退导出标准 `Stack` 及完整类型定义。 |
| `Tabs`（含 `.Screen`、`.Protected`） | 底部标签导航器（主入口已标记 `@deprecated`，推荐从 `expo-router/js-tabs` 导入），HarmonyOS 完整支持。 |
| `Link`、`Link.resolveHref`、`Link.Trigger` | 声明式路由跳转组件，支持 `href`、`asChild`、`push`、`replace`、`dismissTo`、`prefetch`、`relativeToDirectory`、`withAnchor`、`dangerouslySingular` 等全部核心属性；HarmonyOS 完整支持。 |
| `Link.Preview`、`Link.Menu`、`Link.MenuAction` | **iOS 专属能力**：在 HarmonyOS 上自动忽略并安全返回 `null`，`Link` 仅渲染普通触发内容（`Link.Trigger` 或子元素），不抛出异常。 |
| `Link.AppleZoom`、`Link.AppleZoomTarget` | **iOS 18+ 专属能力**：HarmonyOS 上 `isZoomTransitionEnabled()` 返回 `false`，直接透传渲染子元素（无缩放转场动效）。 |
| `Redirect` | 渲染时自动重定向至目标 `href`，HarmonyOS 完整支持。 |
| `Slot`、`Navigator`（含 `.Slot`、`.Screen`、`.useContext`） | 无样式自定义布局容器与子路由插槽，HarmonyOS 完整支持。 |
| `ExpoRoot` | 根路由挂载组件（由 `expo-router/entry` 自动调用），HarmonyOS 完整支持。 |
| `ErrorBoundary`、`SuspenseFallback` | 路由级错误边界（含 `error` 与 `retry`）与异步路由回退视图，HarmonyOS 完整支持。 |
| `Unmatched`、`Sitemap` | 404 未匹配路由默认页面与内置路由清单页面，HarmonyOS 完整支持。 |
| `ThemeProvider`、`LocaleProvider` | 导航主题上下文与 LTR/RTL 文本方向上下文提供者，HarmonyOS 完整支持。 |
| `Badge`、`Icon`、`Label`、`VectorIcon` | 通用导航原语组件，供 `NativeTabs` / `Stack.Toolbar` 等复合组件声明标签、图标与角标，HarmonyOS 完整支持。 |

#### Stack Toolbar（`Stack.Toolbar.*`）

HarmonyOS 通过专用 overlay 提供标题栏左右工具栏与底部悬浮工具栏实现：

| 组件 | 位置 / 用途 | HarmonyOS 真实行为 |
| --- | --- | --- |
| `Stack.Toolbar` | `placement="left" \| "right"` | 通过 `processHeaderItemsForPlatform.harmony.tsx` 注入 `headerLeft` / `headerRight` 并自动设置 `headerShown: true`，以横向弹性容器渲染子项，向下透传 `ToolbarPlacementContext` 与 `ToolbarColorContext`。 |
| `Stack.Toolbar` | `placement="bottom"`（默认） | 通过 `RouterToolbarHost`（`toolbar/native.harmony.tsx`）在屏幕底部渲染圆角胶囊悬浮工具栏，自动适配浅/深色主题、安全区底部边距（`useSafeAreaInsets`）以及 `Keyboard` 软键盘避让（`!disableImePadding`）。 |
| `Stack.Toolbar.Button` | 按钮项 | 由 `NativeToolbarButton` 基于 `Pressable` + `Image` / `Text` + 角标实现，支持 `source`（图片资源）、`label`、`tintColor`、`imageRenderingMode`、`badge`、`disabled`、`hidden`、`onPress` 与无障碍属性。注：SF Symbols / `xcasset` 名称不会解析为系统图标，需传入图片 `src` 或文本。 |
| `Stack.Toolbar.Menu`、`Stack.Toolbar.MenuAction` | 弹出菜单及菜单项 | 由 `NativeToolbarMenu` 与 `NativeToolbarMenuAction` 基于居中半透明 `Modal` 弹出面板实现，支持菜单标题 `title`、选中勾号 `isOn`（`✓`）、警示色 `destructive`、`disabled`、`hidden` 与 `unstable_keepPresented`。 |
| `Stack.Toolbar.Spacer` | 间距 / 弹性占位 | 支持指定固定像素 `width`；当位于 `placement="bottom"` 且未指定宽度时自动以 `flex: 1` 弹性撑开。 |
| `Stack.Toolbar.View` | 自定义视图包裹 | 渲染包裹子内容的 `<View>`，支持 `hidden` 隐藏。 |
| `Stack.Toolbar.Label`、`Stack.Toolbar.Icon`、`Stack.Toolbar.Badge` | 声明式原语 | 用于配置 `Button` / `Menu` 的文本、图片图标与角标；在 HarmonyOS 同样生效（图片图标请使用 `src`）。 |
| `Stack.Toolbar.SearchBarSlot` | iOS 26+ 底部搜索栏槽位 | **平台限制**：非 iOS 平台返回 `null`。 |
| `RouterToolbarItem`（内部） | 原生工具栏项宿主 | **功能受限**：HarmonyOS 伴生实现中固定返回 `null`，不渲染原生项视图（子项由上述 React 组件直接渲染在 `RouterToolbarHost` 内）。 |

#### 系统色彩工具（`Color`）

`expo-router` 导出的 `Color` 工具在 HarmonyOS 上通过 `src/color/index.ts`、`src/color/materialColor.harmony.ts` 与 ArkTS 原生模块 `RouterModule`（`ExpoRouter`）提供支持：

| 属性路径 | HarmonyOS 返回值与真实行为 |
| --- | --- |
| `Color.android.material.<name>` | 调用原生同步方法 `ExpoRouter.Material3Color(name, scheme)`（按 `Appearance.getColorScheme()` 自动选择浅色/深色 Material 3 基准调色板，共支持 47 个色名，如 `primary`、`onPrimary`、`surface`、`surfaceContainerHighest`、`background`、`error` 等）；若原生模块不可用，自动回退至 JS 内置浅/深色 M3 调色板；未知色名返回 `null`。 |
| `Color.android.dynamic.<name>` | 调用原生同步方法 `ExpoRouter.Material3DynamicColor(name, scheme)`。当请求的主题与系统当前 `ConfigurationConstant.ColorMode` 一致且属于 8 个核心语义角色（`primary`、`onPrimary`、`surface`、`background`、`onSurface`、`onBackground`、`error`、`outline`）时，通过 `ability.resourceManager.getColorByNameSync` 读取对应鸿蒙系统资源色（`ohos_id_color_*`）并转为 `#rrggbb`；其余角色或失败时回退至对应浅/深色 M3 调色板。 |
| `Color.android.attr.<name>` | Android `?attr/` 专属，HarmonyOS 上返回 `null`。 |
| `Color.android.<systemColor>` | Android `@android:color/` 专属，HarmonyOS 上返回 `null`。 |
| `Color.ios.<name>` | iOS `PlatformColor` 专属，HarmonyOS 上返回 `null`。 |

> **提示**：在组件中使用 `Color.android.material.*` 或 `Color.android.dynamic.*` 时，建议配合 React Native 的 `useColorScheme()` 触发系统深浅色切换重渲染。

#### 工具函数、常量与事件

| API | 签名 / 类型 | 功能与 HarmonyOS 行为 |
| --- | --- | --- |
| `withLayoutContext` | `<TOptions, T, TState, TEventMap>(Nav, processor?, useOnlyUserDefinedScreens?) => LayoutComponent` | 将任意 React Navigation 导航器包装为 Expo Router 文件路由布局组件，HarmonyOS 完整支持。 |
| `SplashScreen.preventAutoHideAsync` / `hide` / `hideAsync` | `() => Promise<any>` / `() => void` / `() => Promise<void>` | 透传调用可选原生模块 `ExpoSplashScreen`（由 `@expo-rnoh/expo-splash-screen` 提供），模块未安装时安全空返回。 |
| `DefaultTheme`、`DarkTheme` | `Theme` | 默认浅色与深色导航主题对象，HarmonyOS 完整支持。 |
| `StackRouter`、`TabRouter` | `RouterFactory` | 供自定义 `<Navigator router={...} />` 使用的标准栈/标签路由器，HarmonyOS 完整支持。 |
| `unstable_navigationEvents` | `{ addListener, emit, enable, isEnabled }` | 导航分析事件总线（支持页面预加载、聚焦、失焦、移除、Action 分发等事件），HarmonyOS 完整支持。 |
| `unstable_createStandardRouterNavigator`、`unstable_integrateWithRouter` | 工厂函数 | 集成 `standard-navigation` 路由器的实验性接口，HarmonyOS 与上游 JS 行为一致。 |

---

### 导航器与扩展子入口

#### `expo-router/stack` 与 `expo-router/native-stack`

| 子入口 | 主要导出 | HarmonyOS 真实行为 |
| --- | --- | --- |
| `expo-router/stack` | `default`、`Stack`（及 `.Screen`、`.Protected`、`.Header`、`.Title`、`.SearchBar`、`.Toolbar` 等） | 与主入口 `Stack` 一致，基于 RNOH `react-native-screens` 原生栈；包含 HarmonyOS 模态单栈防吞返回键及预加载 `display: 'none'` 适配。 |
| `expo-router/native-stack` | `createNativeStackNavigator`、`NativeStackView`、`useAnimatedHeaderHeight` | 底层原生栈导航器与视图组件，共用上述 `NativeStackView.native.tsx` 的 HarmonyOS 适配。 |

#### `expo-router/js-stack`

| 分类 | 主要导出 | HarmonyOS 真实行为 |
| --- | --- | --- |
| 布局与工厂 | `default`、`Stack`（含 `.Screen`、`.Protected`）、`createStackNavigator`、`StackView`、`Header` | 纯 JS 实现的卡片式栈导航器。`GestureHandler.harmony.tsx` 复用 `GestureHandlerNative` 接入 `react-native-gesture-handler`；`CardStack.tsx` 默认对 `'harmony'` 开启 `detachInactiveScreens`。 |
| Hooks 与 Context | `useCardAnimation`、`useGestureHandlerRef`、`CardAnimationContext`、`GestureHandlerRefContext` | 完整支持转场进度动画与手势处理器引用。 |
| 动画预设与插值器 | `CardStyleInterpolators`（11 种）、`HeaderStyleInterpolators`（6 种）、`TransitionPresets`（12 种）、`TransitionSpecs`（9 种） | 纯 JS 动画计算，HarmonyOS 完整支持。 |

#### `expo-router/js-tabs` 与 `expo-router/tabs`

| 分类 | 主要导出 | HarmonyOS 真实行为 |
| --- | --- | --- |
| 布局与视图 | `default`、`Tabs`（含 `.Screen`、`.Protected`）、`createBottomTabNavigator`、`BottomTabBar`、`BottomTabView` | 纯 JS 底部标签导航器，`expo-router/tabs` 与 `expo-router/js-tabs` 指向同一实现，HarmonyOS 完整支持。 |
| Hooks 与 Context | `useBottomTabBarHeight`、`BottomTabBarHeightContext`、`BottomTabBarHeightCallbackContext` | 完整支持获取底部标签栏高度。 |
| 动画预设与插值器 | `SceneStyleInterpolators`（`forFade`、`forShift`）、`TransitionPresets`（`FadeTransition`、`ShiftTransition`）、`TransitionSpecs`（`FadeSpec`、`ShiftSpec`） | 完整支持标签切换动画。 |

#### `expo-router/js-top-tabs`

| 导出 | HarmonyOS 真实行为 |
| --- | --- |
| `default`、`TopTabs`（含 `.Screen`、`.Protected`）、`createMaterialTopTabNavigator` | 通过 `MaterialTopTabView.harmony.tsx` 与 `MaterialTopTabBar.harmony.tsx` 提供 HarmonyOS 专用实现（不依赖 `react-native-pager-view`）。 |
| `MaterialTopTabView` | 基于 `PanResponder` + `Animated` 实现水平手势切换与过渡动画，支持 `tabBarPosition`（`'top' \| 'bottom'`）、`swipeEnabled`、`animationEnabled`、`lazy`、`lazyPlaceholder`、`lazyPreloadDistance`、`keyboardDismissMode`（`'none' \| 'on-drag' \| 'auto'`）、`swipeStart`/`swipeEnd` 事件与 RTL 布局。 |
| `MaterialTopTabBar` | 基于 `ScrollView` + `Pressable` + `Animated.View` 指示条实现，支持等分与可滚动模式（`tabBarScrollEnabled`）、选中项自动居中滚动、自定义 `tabBarIcon` / `tabBarLabel` / `tabBarBadge` / `tabBarIndicator`、`tabPress` 默认拦截与 `tabLongPress` 事件。 |
| `useTabAnimation` | 读取 `TabAnimationContext` 中的 `position` 动画值，HarmonyOS 完整支持。 |

#### `expo-router/drawer`

| 导出 | HarmonyOS 真实行为 |
| --- | --- |
| `default`、`Drawer`（含 `.Screen`、`.Protected`）、`DrawerView` | 基于 `react-native-drawer-layout` 实现，`DrawerView.tsx` 默认对 `'harmony'` 启用 `detachInactiveScreens`，并支持硬件返回键自动关闭已展开的抽屉、`popToTopOnBlur` 及左/右抽屉定位与 RTL 方向。 |
| `DrawerContent`、`DrawerContentScrollView`、`DrawerItem`、`DrawerItemList`、`DrawerToggleButton` | 抽屉内置菜单列表与切换按钮组件，HarmonyOS 完整支持。 |
| `getDrawerStatusFromState`、`useDrawerStatus`、`useDrawerProgress` | 抽屉开合状态查询与展开进度 Hook，HarmonyOS 完整支持。 |

#### `expo-router/ui`（无头 Tabs）

| 导出 | HarmonyOS 真实行为 |
| --- | --- |
| `Tabs`、`TabSlot`、`TabList`、`TabTrigger`、`TabContext` | 无样式可完全自定义结构的 Tab 路由原语组件；`TabSlot.tsx` 默认对 `'harmony'` 开启 `detachInactiveScreens`。 |
| `useTabSlot`、`useTabTrigger`、`useTabsWithChildren`、`useTabsWithTriggers` | 对应的无头 Hook 接口，HarmonyOS 完整支持。 |

#### `expo-router/unstable-native-tabs`

由于 RNOH 尚未实现 `react-native-screens` 原生底部标签宿主，伴生包通过 `NativeTabsView.harmony.tsx` 提供保留完整路由状态、Descriptor 与事件拦截语义的 HarmonyOS 实现：

| API | HarmonyOS 真实行为 |
| --- | --- |
| `NativeTabs`、`NativeTabTrigger` / `NativeTabs.Trigger` | 渲染底部标签栏与多页面容器，支持 `hidden`、`backgroundColor`、`shadowColor`、`tintColor`、`iconColor`、`indicatorColor`、`disableIndicator`、`labelStyle`、`selectedLabelStyle`、`labelVisibilityMode`（`'labeled' \| 'selected' \| 'unlabeled' \| 'auto'`）、`badgeBackgroundColor`、`badgeTextColor`、`rippleColor`、`disabled`、`contentStyle`、安全区边距、深浅色主题及 `tabPress` 拦截。 |
| `.Label`、`.Badge`、`.Icon`、`.VectorIcon` | 完整支持文本标签、数字/文本角标及红点（`badgeValue === ' '`）；图标支持图片资源 `src`（含 `{ default, selected }` 态及 `renderingMode`）与 `VectorIcon` 异步加载（`useAwaitedScreensIcon`）。SF Symbols（`sf`）、`xcasset`、Android `drawable`/`md` 不直接解析为原生系统图标。 |
| `NativeTabs.BottomAccessory`、`NativeTabs.BottomAccessory.usePlacement` | **iOS 26+ 专属**：`BottomAccessory` 返回 `null`；`blurEffect`、`minimizeBehavior`、`sidebarAdaptable`、`disableTransparentOnScrollEdge` 等 iOS 专属属性在 HarmonyOS 上被忽略。 |

#### `expo-router/unstable-split-view`

伴生包通过 `split-view/index.harmony.tsx` 提供完整的响应式分栏导航实现：

| API | HarmonyOS 真实行为 |
| --- | --- |
| `SplitView`、`SplitView.Column`（`SplitViewColumn`）、`SplitView.Inspector`（`SplitViewInspector`） | 支持最多 2 个 `Column`（Primary + Supplementary）与 1 个 `Inspector`，以及通过 `<Slot />` 渲染 Secondary 详情区。 |
| 布局与显示模式 | 根据容器宽度与 `columnMetrics`（支持像素与 `0~1` 比例）自动在宽屏并列与窄屏折叠间切换；支持 `preferredDisplayMode`（`automatic`、`oneBesideSecondary`、`oneOverSecondary`、`twoBesideSecondary`、`twoOverSecondary`、`twoDisplaceSecondary`、`secondaryOnly`）、`preferredSplitBehavior`（`automatic`、`tile`、`overlay`、`displace`）、`topColumnForCollapsing`、`primaryEdge`（`leading` / `trailing`）、`primaryBackgroundStyle`、`colorScheme`、`displayModeButtonVisibility`、`showSecondaryToggleButton` 与 `showInspector`。 |
| 交互、返回拦截与回调 | 支持边缘滑动手势展开/收起侧栏（`presentsWithGesture`）、路由跳转后窄屏/浮层自动切回 Secondary、`ref.show(column)` 命令式切换、`onCollapse` / `onExpand` / `onDisplayModeWillChange` / `onInspectorHide` 回调；同时结合 `BackHandler` 与 `usePreventRemove`（`ColumnBackGuard`），确保系统返回键先收起模态 Inspector 或展开的侧栏，再交回上层 RNOH `NavDestination` 出栈。 |

#### 其他子入口

| 子入口 | 主要导出 | HarmonyOS 真实行为 |
| --- | --- | --- |
| `expo-router/head` | `default`（`Head`）、`Head.Provider` | **功能受限**：`ExpoHead.harmony.tsx` 中 `Head` 固定返回 `null`，`Head.Provider` 为 `React.Fragment`，不写入页面头信息或触发系统 Handoff，避免 Web DOM 依赖报错。 |
| `expo-router/link` | `default`（`Link`） | 重导出主入口 `Link` 组件，行为同上。 |
| `expo-router/react-navigation` | `CommonActions`、`StackActions`、`TabActions`、`DrawerActions`、`NavigationContainer`、`BaseNavigationContainer`、`ServerContainer`、`Header`、`HeaderBackButton`、`Button`、`PlatformPressable`、`MaskedView`、`ResourceSavingView`、`SafeAreaProviderCompat`、`usePreventRemove`、`useNavigationState`、`useHeaderHeight`、`useLinkTo`、`getStateFromPath`、`getPathFromState` 等 | 重导出内置 React Navigation 全部核心接口；其中 `MaskedView` 已通过 `MaskedView.harmony.tsx` 完成 HarmonyOS 适配。 |
| `expo-router/entry` | 应用入口副作用模块 | 配置为 `package.json` 的 `"main": "expo-router/entry"`，负责注册根应用并加载 `_ctx.harmony.js` 路由上下文。 |
| `expo-router/html` | `ScrollViewStyleReset`、`useServerDocumentContext` | **仅 Web 静态/服务端渲染**（`+html.tsx` 使用），HarmonyOS 客户端运行期不会加载 `+html` 文件。 |
| `expo-router/server` | `createStaticLoader`、`createServerLoader` 及服务端类型 | **仅 Node.js / 服务端与 API 路由**（`+api.ts` / `+middleware.ts` 使用），HarmonyOS 客户端不会打包此类文件。 |
| `expo-router/testing-library` | `renderRouter`、`testRouter`、`getMockConfig`、`getMockContext` 及 `@testing-library/react-native` 工具 | **仅 Jest 单元测试环境使用**，支持在测试中模拟路由树与导航断言。 |

---

### Config Plugin 配置项

伴生包提供的 `app.plugin.js` 使用 `@expo/schema-utils` 按 `plugin/options.json` 校验配置，并将结果合并写入 `config.extra.router`：

| 配置项 | 类型 | 默认值 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `origin` | `string \| boolean` | — | 生产环境公共资源及相对 `fetch` 请求的源地址；开发环境自动推断自 Expo CLI 开发服务器。 |
| `headOrigin` | `string` | 同 `origin` | `expo-router/head` 用于 iOS Handoff 的源地址（HarmonyOS 上 `Head` 为空实现，此项无额外副作用）。 |
| `root` | `string` | `'app'` | 自定义路由目录路径（不建议轻易修改）。 |
| `platformRoutes` | `boolean` | `true` | 启用/禁用平台专属路由文件（包括 `.harmony.*`）。 |
| `sitemap` | `boolean` | `true` | 启用/禁用自动生成的 `/_sitemap` 路由。 |
| `asyncRoutes` | `'development' \| 'production' \| boolean \| { ios?, android?, web?, harmony?, default? }` | — | 是否启用异步路由加载；HarmonyOS 伴生插件扩展 Schema 支持 `harmony` 键（注：`'production'` 仅 Web 生效，原生平台会禁用）。 |
| `partialRouteTypes` | `boolean` | `true` | 启用/禁用部分路由类型生成。 |
| `redirects` | `Array<{ source, destination, permanent?, methods? }>` | — | 静态重定向规则列表，在深链监听与路由跳转时生效。 |
| `rewrites` | `Array<{ source, destination, methods? }>` | — | 静态路由重写规则列表（服务端/静态导出）。 |
| `headers` | `Record<string, string \| string[]>` | — | 为所有服务端路由响应附加的 HTTP 响应头。 |
| `unstable_useServerMiddleware` | `boolean` | `false` | 启用实验性 `+middleware.ts` 服务端中间件（需 `web.output: 'server'`）。 |
| `unstable_useServerDataLoaders` | `boolean` | `false` | 启用实验性服务端数据加载器（需 `web.output: 'static' \| 'server'`）。 |
| `unstable_useServerRendering` | `boolean` | `false` | 启用实验性 SSR 请求时渲染（需 `web.output: 'server'`）。 |
| `disableSynchronousScreensUpdates` | `boolean` | `false` | 禁用原生 screens 的同步布局更新。 |
| `adaptiveColors` | `boolean` | `true` | 系统深浅色模式变化时自动触发应用树重渲染。 |

---

### ArkTS 原生模块（`RouterModule`）

原生 HAR（模块名 `expo_router`）通过 `expo-module.config.json` 注册 `RouterModule`，暴露给 JS 层的原生模块名称为 `ExpoRouter`，供 `Color` 工具内部同步调用：

| 原生方法 | 签名 | HarmonyOS 真实实现 |
| --- | --- | --- |
| `Material3Color` | `(name: string, scheme?: 'light' \| 'dark' \| 'unspecified') => string \| null` | 通过 `@kit.AbilityKit` 的 `ConfigurationConstant.ColorMode` 判断当前系统深浅色（当 `scheme` 为 `'unspecified'` 时跟随系统），从内置 47 项 Material 3 浅/深色调色板返回 `#rrggbb` 色值；不存在的色名返回 `null`。 |
| `Material3DynamicColor` | `(name: string, scheme?: 'light' \| 'dark' \| 'unspecified') => string \| null` | 当目标主题与系统当前色彩模式一致且色名命中以下系统角色映射时，调用 `this.context.ability.resourceManager.getColorByNameSync(roleName)` 读取鸿蒙系统主题色并返回 `#rrggbb`；否则回退至 `Material3Color` 调色板。 |

**`Material3DynamicColor` 鸿蒙系统色角色映射表**：

| Material 3 色名（不区分大小写） | 鸿蒙系统资源名（`resourceManager`） |
| --- | --- |
| `primary` | `ohos_id_color_emphasize` |
| `onPrimary` | `ohos_id_color_foreground_contrary` |
| `surface` / `background` | `ohos_id_color_background` |
| `onSurface` / `onBackground` | `ohos_id_color_text_primary` |
| `error` | `ohos_id_color_warning` |
| `outline` | `ohos_id_color_component_normal` |

---

### HarmonyOS 平台差异与限制汇总

1. **`expo-router/head`**：HarmonyOS 上 `Head` 返回 `null`，`Head.Provider` 为 `React.Fragment`，不修改页面头元数据或系统 Handoff 活动。
2. **链接预览与 Apple Zoom 动效**：`Link.Preview`、`Link.Menu`、`Link.MenuAction`、`Link.AppleZoom`、`Link.AppleZoomTarget`、`useIsPreview`、`usePreventZoomTransitionDismissal` 为 iOS 专属特性；在 HarmonyOS 上均安全降级为普通链接或空实现。
3. **Stack Toolbar 局限**：`Stack.Toolbar.SearchBarSlot` 与内部 `RouterToolbarItem` 在 HarmonyOS 返回 `null`；工具栏按钮与菜单图标需提供图片资源（`src`）或文本标签，不支持 SF Symbols / `xcasset` 名称。
4. **`NativeTabs` 差异**：基于 JS 视图模拟实现底部标签栏，`NativeTabs.BottomAccessory` 返回 `null`，`blurEffect`、`minimizeBehavior`、`sidebarAdaptable` 等 iOS 专属视觉属性不生效，图标优先使用 `src` 或 `VectorIcon`。
5. **`Color` 命名空间**：HarmonyOS 开放 `Color.android.material.*` 与 `Color.android.dynamic.*`（含鸿蒙系统色动态映射与浅/深色 M3 调色板）；`Color.ios.*`、`Color.android.attr.*` 及 Android 系统资源色 `Color.android.<name>` 返回 `null`。
6. **Web / 服务端专用子入口**：`expo-router/html` 与 `expo-router/server` 仅用于 Web 导出和 Node.js 服务端，不在 HarmonyOS 客户端运行时生效。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
