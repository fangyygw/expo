# @expo-rnoh/expo-dev-menu

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-dev-menu) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/dev-menu/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-dev-menu` 的 HarmonyOS 伴生原生实现，基于 `@kit.ArkData` 首选项存储、`AppStorage` 状态同步与 `@expo-rnoh/expo-dev-menu-interface` 实现开发菜单显隐控制、自定义菜单项注册与偏好持久化，与官方 `expo-dev-menu` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-dev-menu@57.0.22`，当前伴生包版本 `57.0.22-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。通常在安装 `expo-dev-client` 时会作为其依赖自动引入，也可以按上游方式单独安装官方包；Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-dev-menu
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as DevMenu from 'expo-dev-menu';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。原生 HAR 依赖 `@expo-rnoh/expo-modules-core` 与 `@expo-rnoh/expo-dev-menu-interface`，并由 `@expo-rnoh/expo` 中的 `DevMenuOverlay` 监听 `AppStorage` 状态呈现开发菜单界面与悬浮按钮（FAB）。

## API 对照表

原生层注册了 `ExpoDevMenu`（`DevMenuModule`）模块：

- **生命周期与宿主联动**：
  - 模块创建（`OnCreate`）时，从 `@kit.ArkData` 的 `'expo-dev-menu'` Preferences 中读取 `showFloatingActionButton`（默认 `true`）与 `showsAtLaunch`（默认 `false`），结合 `AppStorage.get('ExpoDevDebugEnabled')` 与 `getLauncher(ability)` 判断是否处于调试/Dev Client 模式，初始化 `AppStorage` 键 `ExpoDevMenuAvailable`、`ExpoDevMenuShowFab`、`ExpoDevMenuCustomItemsJson` 与 `ExpoDevMenuOpen`。
  - 模块销毁（`OnDestroy`）时，清空已注册自定义菜单项、将 `ExpoDevMenuOpen` 置为 `false` 并调用 `appContext.menu(null)`。
- **自定义菜单回调机制**：点击开发菜单中的自定义条目时，宿主通过 `ExpoPackage` 派发 `DeviceEventEmitter` 事件 `'registeredCallbackFired'`（携带菜单项 `name`），由上游 JS 层查表触发对应的 `callback()`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `openMenu` | `() => void` | 支持。同步将 `AppStorage` 的 `ExpoDevMenuOpen` 设为 `true`，并调用 `appContext.menu(itemNames)` 打开开发菜单。 |
| `hideMenu` | `() => void` | 支持。同步将 `AppStorage` 的 `ExpoDevMenuOpen` 设为 `false`，并调用 `appContext.menu(null)` 隐藏开发菜单（在 HarmonyOS 上与 `closeMenu` 行为一致）。 |
| `closeMenu` | `() => void` | 支持。同步将 `AppStorage` 的 `ExpoDevMenuOpen` 设为 `false`，并调用 `appContext.menu(null)` 关闭开发菜单。 |
| `registerDevMenuItems` | `(items: ExpoDevMenuItem[]) => Promise<void>` | 支持。JS 层记录 `name -> callback` 映射并将 `{ name, shouldCollapse }` 数组传给原生 `ExpoDevMenu.addDevMenuCallbacks`。原生调用 `@expo-rnoh/expo-dev-menu-interface` 的 `checkedItems()` 校验数组合法性及菜单项名称非空唯一（否则抛 `ERR_DEV_MENU_ITEM`），并序列化写入 `AppStorage` 键 `ExpoDevMenuCustomItemsJson`。重复调用会覆盖之前注册的自定义菜单项列表。 |

### 原生模块扩展方法（内部偏好接口）

除上游 `expo-dev-menu` JS 顶层导出的 4 个公开方法外，HarmonyOS 原生模块 `ExpoDevMenu` 还实现了与 Dev Client 偏好设置配套的两个异步方法（可通过 `requireOptionalNativeModule('ExpoDevMenu')` 访问）：

| 原生方法 | 签名 | 说明 |
| --- | --- | --- |
| `getPreferencesAsync` | `() => Promise<Record<string, Object>>` | 读取 `'expo-dev-menu'` Preferences 中所有键值，并与默认值合并返回（默认值：`motionGestureEnabled: true`、`touchGestureEnabled: true`、`keyCommandsEnabled: true`、`showsAtLaunch: false`、`isOnboardingFinished: false`、`showFloatingActionButton: true`）。 |
| `setPreferencesAsync` | `(options?: Record<string, boolean> \| null) => Promise<null>` | 将传入对象中的各键以布尔值写入 `'expo-dev-menu'` Preferences 并调用 `flush()` 持久化；若包含 `showFloatingActionButton`，同时更新 `AppStorage` 键 `ExpoDevMenuShowFab`。传入空值或非对象时静默返回 `null`。 |

### Types

| 类型 | 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `ExpoDevMenuItem` | `{ name: string; callback: () => void; shouldCollapse?: boolean }` | 自定义开发菜单项配置。`name` 须为非空且在同批注册中唯一的字符串；`callback` 为点击回调；`shouldCollapse` 控制点击后是否收起菜单（**注意**：尽管上游类型注释标为 `@default false`，但 HarmonyOS 经 `checkedItems()` 归一化与上游 iOS/Android 原生实现一致，省略时默认按 `true` 自动收起，仅显式设为 `false` 时保持展开）。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_DEV_MENU_ITEM` | 调用 `registerDevMenuItems` 时参数不是数组，或存在 `name` 非字符串、空白字符串或重名的菜单项（由 `@expo-rnoh/expo-dev-menu-interface` 的 `checkedItems()` 抛出）。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
