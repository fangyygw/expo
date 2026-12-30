# @expo-rnoh/expo-navigation-bar

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-navigation-bar) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/navigation-bar/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-navigation-bar` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.ArkUI` 的 `window` 窗口系统栏能力控制底部导航指示条的显隐与内容前景色，与官方 `expo-navigation-bar` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-navigation-bar@57.0.3`，当前伴生包版本 `57.0.3-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-navigation-bar
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { NavigationBar } from 'expo-navigation-bar';
```

> **Config Plugin 与权限说明**：上游 `expo-navigation-bar` 内置的 Config Plugin（`enforceContrast`、`hidden`、`style`）仅用于修改 Android `styles.xml`。本伴生包未提供 HarmonyOS Config Plugin，因此在 HarmonyOS 上不会在构建期注入静态样式，请通过运行时 `<NavigationBar />` 组件或命令式 API 进行控制。本包无需声明额外 HarmonyOS 系统权限。

## API 对照表

本伴生包在 HarmonyOS 侧注册原生模块 `NavigationBarModule`（模块名 `ExpoNavigationBar`），并通过 `overlay/src/ExpoNavigationBar.harmony.ts` 与 `overlay/src/NavigationBar.harmony.ts` 复用上游 Android 端的声明式属性栈合并逻辑与色彩模式适配逻辑。

### Components

#### `NavigationBar`

声明式控制底部导航条样式与显隐的组件（渲染返回 `null`）。支持在多个页面同时挂载多个 `<NavigationBar />`，按挂载顺序自底向上合并属性（后挂载或更深层级优先），并监听 `useColorScheme()` 自动响应浅色/深色模式切换；卸载时自动回退至栈中下一层或默认属性（`style: 'light'`、`hidden: false`）。

| Prop | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `style` | `NavigationBarStyle \| undefined`（`'auto' \| 'inverted' \| 'light' \| 'dark'`） | ✅ 支持。`'auto'` 在浅色主题下解析为 `'dark'`、深色主题下解析为 `'light'`；`'inverted'` 相反；最终通过原生 `setStyle` 映射到窗口 `navigationBarContentColor`（`'light'` → `'#FFFFFF'`，`'dark'` → `'#000000'`）。 |
| `hidden` | `boolean \| undefined` | ✅ 支持。控制底部导航指示条是否隐藏，底层调用原生 `setHidden(hidden)`。 |

### Static Methods（`NavigationBar` 静态方法）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `NavigationBar.setStyle` | `(style: NavigationBarStyle) => void` | ✅ 支持。更新默认样式并按 `Appearance.getColorScheme()` 解析 `'auto'` / `'inverted'`；解析后的 `'light'` / `'dark'` 值发生变化时调用原生 `ExpoNavigationBar.setStyle`，通过 `window.getLastWindow(ability)` 调用 `setWindowSystemBarProperties({ navigationBarContentColor })` 设置为 `'#FFFFFF'`（`'light'`）或 `'#000000'`（`'dark'`）。 |
| `NavigationBar.setHidden` | `(hidden: boolean) => void` | ✅ 支持。更新默认隐藏状态并在值变化时调用原生 `ExpoNavigationBar.setHidden`，通过 `host.setSpecificSystemBarEnabled('navigationIndicator', !hidden)` 显示或隐藏系统底部导航指示条；当实际显隐状态发生变更时派发 `ExpoNavigationBar.didChange` 事件。 |

### Methods（已废弃的上游顶层函数）

以下顶层 API 在上游 Expo SDK 57 中已标记为 `@deprecated`，HarmonyOS 伴生包仍完整支持：

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `setStyle` | `(style: NavigationBarStyle) => void` | ✅ 支持（`@deprecated`，请改用 `NavigationBar.setStyle`）。与 `NavigationBar.setStyle` 为同一函数引用。 |
| `setVisibilityAsync` | `(visibility: NavigationBarVisibility) => Promise<void>` | ✅ 支持（`@deprecated`，请改用 `NavigationBar.setHidden`）。直接调用原生 `ExpoNavigationBar.setHidden(visibility === 'hidden')`。与上游 Android 一致，该方法直接驱动原生层而不更新组件属性栈缓存。 |
| `getVisibilityAsync` | `() => Promise<NavigationBarVisibility>` | ✅ 支持（`@deprecated`）。返回原生 `NavigationBarModule` 当前记录的显隐状态（初始为 `'visible'`，隐藏后为 `'hidden'`）。 |
| `addVisibilityListener` | `(listener: (event: NavigationBarVisibilityEvent) => void) => EventSubscription` | ✅ 支持（`@deprecated`）。订阅原生事件 `ExpoNavigationBar.didChange`，返回 `EventSubscription`（调用 `.remove()` 取消订阅）。 |

### Hooks

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useVisibility` | `() => NavigationBarVisibility \| null` | ✅ 支持（`@deprecated`）。初始返回 `null`，挂载后异步调用 `getVisibilityAsync()` 获取初始值并订阅 `addVisibilityListener` 保持同步，卸载时自动清理监听。 |

### Events

| 事件名 | 回调负载类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ExpoNavigationBar.didChange` | `NavigationBarVisibilityEvent`（`{ visibility: 'visible' \| 'hidden'; rawVisibility: number }`） | ✅ 支持。当原生 `setHidden` 导致内部 `hidden` 状态发生翻转时触发；显示时 `visibility: 'visible'`、`rawVisibility: 0`，隐藏时 `visibility: 'hidden'`、`rawVisibility: 2`。 |

### Types

| 类型名 | 定义 | 说明 |
| --- | --- | --- |
| `NavigationBarProps` | `{ style?: NavigationBarStyle; hidden?: boolean }` | `<NavigationBar />` 组件属性类型。 |
| `NavigationBarStyle` | `'auto' \| 'inverted' \| 'light' \| 'dark'` | 导航栏内容样式选项。 |
| `NavigationBarVisibility` | `'visible' \| 'hidden'` | `@deprecated` 导航栏可见性枚举联合类型。 |
| `NavigationBarVisibilityEvent` | `{ visibility: NavigationBarVisibility; rawVisibility: number }` | `@deprecated` 可见性变更事件负载类型。 |

### 平台差异说明

- **窗口控制目标**：HarmonyOS 侧 `setHidden` 调用 `@kit.ArkUI` `Window.setSpecificSystemBarEnabled('navigationIndicator', !hidden)` 控制底部手势导航指示条显隐；`setStyle` 调用 `Window.setWindowSystemBarProperties({ navigationBarContentColor })` 切换内容前景色（`'light'` 为 `#FFFFFF`，`'dark'` 为 `#000000'`）。
- **状态追踪边界**：`getVisibilityAsync()` 与 `ExpoNavigationBar.didChange` 依赖 `NavigationBarModule` 内部追踪的 `hidden` 状态（默认初始为 `false` / `'visible'`），仅在通过本模块 API 切换显隐且状态实际变化时发送事件，不会捕获系统外部（如状态栏手势唤出）触发的系统栏状态变更。
- **Config Plugin**：上游 `app.json` 中的 `expo-navigation-bar` 插件配置（`enforceContrast`、`hidden`、`style`）仅作用于 Android，在 HarmonyOS 预构建阶段不生效。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`harmony/library/src/main/module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
