# @expo-rnoh/expo-dev-client

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-dev-client) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/dev-client/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-dev-client` 的 HarmonyOS 伴生实现（原生聚合包标记），与官方 `expo-dev-client` 及其子依赖的 HarmonyOS 伴生包（`@expo-rnoh/expo-dev-menu`、`@expo-rnoh/expo-dev-launcher`、`@expo-rnoh/expo-dev-menu-interface`、`@expo-rnoh/expo-manifests`、`@expo-rnoh/expo-updates-interface`）配套使用，为开发构建（Development Build）提供开发菜单控制与开发启动器集成能力。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-dev-client@57.0.22`，当前伴生包版本 `57.0.22-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-dev-client
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as DevClient from 'expo-dev-client';

// 打开开发菜单
DevClient.openMenu();

// 注册自定义开发菜单项
await DevClient.registerDevMenuItems([
  {
    name: '打印调试信息',
    callback: () => console.log('Custom dev menu item pressed'),
    shouldCollapse: true,
  },
]);
```

> **配置插件与权限说明**：本包在 HarmonyOS 侧不包含 `app.plugin.js`，其 HAR `module.json5` 中的 `requestPermissions` 为空，无需为本包额外声明 HarmonyOS 系统权限。

## API 对照表

与上游一致，`expo-dev-client` 本身不注册独立原生模块，其 JS 入口（`build/DevClient.js`）完整转导出 `expo-dev-menu` 的全部公开 API；在 HarmonyOS 上，运行时能力由自动同步的 `@expo-rnoh/expo-dev-menu`（原生模块 `ExpoDevMenu`）与 `@expo-rnoh/expo-dev-launcher`（原生模块 `ExpoDevLauncher`）共同承载。

### Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `openMenu` | `() => void` | ✅ 支持。转发至 `ExpoDevMenu.openMenu()`：在原生侧将 `AppStorage` 中的 `ExpoDevMenuOpen` 置为 `true`，并通过 `appContext.menu(...)` 展示开发菜单及当前已注册的自定义菜单项列表。 |
| `closeMenu` | `() => void` | ✅ 支持。转发至 `ExpoDevMenu.closeMenu()`：在原生侧将 `AppStorage` 中的 `ExpoDevMenuOpen` 置为 `false`，并调用 `appContext.menu(null)` 关闭开发菜单。 |
| `hideMenu` | `() => void` | ✅ 支持。转发至 `ExpoDevMenu.hideMenu()`：在原生侧与 `closeMenu()` 行为一致，将 `ExpoDevMenuOpen` 置为 `false` 并隐藏开发菜单。 |
| `registerDevMenuItems` | `(items: ExpoDevMenuItem[]) => Promise<void>` | ✅ 支持。JS 侧更新本地回调映射并监听 `DeviceEventEmitter` 的 `registeredCallbackFired` 事件，同时调用 `ExpoDevMenu.addDevMenuCallbacks`；原生侧经 `@expo-rnoh/expo-dev-menu-interface` 的 `checkedItems` 校验后，将自定义菜单项列表序列化写入 `AppStorage`（`ExpoDevMenuCustomItemsJson`）。传入空数组 `[]` 可清空自定义菜单项。 |

### Types

| 类型 | 定义 | 说明 |
| --- | --- | --- |
| `ExpoDevMenuItem` | `{ name: string; callback: () => void; shouldCollapse?: boolean }` | 自定义开发菜单项定义：`name` 为菜单项显示标签；`callback` 为点击回调；`shouldCollapse` 控制点击后是否自动收起菜单（默认 `false`）。 |

### ArkTS 原生聚合标记与子包职责

- **原生标记导出（`harmony/library/src/main/ets/DevClient.ets`）**：`expo-module.config.json` 中配置为 `modules: []`、`sources: ["DevClient"]`，仅导出常量标记 `EXPO_DEV_CLIENT_PACKAGE: string = 'expo-dev-client'`，用于在保持与上游无独立原生模块结构一致的前提下，确保伴生 HAR 正常构建并被 HarmonyOS autolinking 识别。
- **子依赖分工**：
  - 开发菜单界面、开关状态与偏好设置（`showFloatingActionButton`、`showsAtLaunch` 等持久化于 `preferences`）由 `@expo-rnoh/expo-dev-menu` 提供。
  - Metro 服务加载（`ExpoDevLauncher.loadApp`）、历史开发服务器列表（`preferences` 最多记录 5 条）及 `expo-development-client://?...&url=...` 深链解析由 `@expo-rnoh/expo-dev-launcher` 提供。

### Config Plugin 与平台差异说明

- 上游 `expo-dev-client` 提供的 Config Plugin 选项（`launchMode`、`addGeneratedScheme`、`defaultLaunchURL` 以及 `android.*` / `ios.*` 平台覆写项）目前仅作用于 Android 与 iOS 预构建流程。
- 本伴生包不提供 HarmonyOS 侧 `app.plugin.js`，在 `expo prebuild -p harmony` 中不会根据上述选项修改鸿蒙原生工程配置；HarmonyOS 开发构建的宿主启动器与深链处理由 HarmonyOS 宿主模板及 `@expo-rnoh/expo-dev-launcher` 协同提供。

### Permissions

本包自身在 `harmony/library/src/main/module.json5` 中的 `requestPermissions` 为空数组 `[]`，不需要声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
