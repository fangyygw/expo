# @expo-rnoh/expo-dev-menu-interface

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-dev-menu-interface) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/dev-menu/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-dev-menu-interface` 的 HarmonyOS 伴生原生接口实现，在 ArkTS 原生层提供 `Launcher` 启动器注册表与开发菜单项校验工具，用于解耦宿主 `UIAbility`、`@expo-rnoh/expo-dev-menu` 与 `@expo-rnoh/expo-dev-launcher`，与官方 `expo-dev-menu-interface` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-dev-menu-interface@57.0.0`，当前伴生包版本 `57.0.0-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生接口包说明**：本包**不提供任何公开 JS/TS 运行时 API**（上游 `expo-dev-menu-interface/index.js` 直接导出 `null`，且 `expo-module.config.json` 中 `harmony.modules` 为空数组，不向 JS 注册独立的 Expo Native Module）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本包**；当项目安装 `expo-dev-client`、`expo-dev-menu` 或 `expo-dev-launcher` 时，本包作为它们的传递依赖，会由 Expo CLI 在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动同步至 `.expo/node_modules/`、维护 `harmony-lock.json`，并通过 autolinking 链接为原生 HAR 依赖。

仅在编写 HarmonyOS 宿主 ArkTS 页面（例如 Dev Client 入口 `Index.ets`）或自定义开发菜单/启动器原生模块时，才需要直接在 ArkTS 中导入本包：

```ts
import {
  Launcher,
  MenuItem,
  registerLauncher,
  getLauncher,
  requireLauncher,
  checkedItems,
} from '@expo-rnoh/expo-dev-menu-interface';
```

### 宿主注册 `Launcher` 示例（ArkTS）

在 HarmonyOS Dev Client 宿主页面中，可在生命周期内按当前 `common.UIAbilityContext` 注册与注销 `Launcher`，使 `ExpoDevMenu` 与 `ExpoDevLauncher` 原生模块按 `UIAbility` 隔离并安全访问 Metro 加载能力：

```ts
import { common } from '@kit.AbilityKit';
import { Launcher, registerLauncher } from '@expo-rnoh/expo-dev-menu-interface';

// 页面挂载时（如 aboutToAppear）注册
registerLauncher(abilityContext, {
  load: (url: string): void => {
    // 切换并加载指定 Metro Bundle URL
  },
  home: (): void => {
    // 返回 Dev Launcher 首页
  },
  current: (): string => {
    // 返回当前已加载的 Bundle URL
    return currentUrl;
  },
});

// 页面销毁时（如 aboutToDisappear）注销
registerLauncher(abilityContext);
```

## API 对照表

本包 HAR 入口 `harmony/library/Index.ets` 导出 `DevMenuInterface.ets` 中的全部 ArkTS 类型与函数（对应上游 iOS/Android 侧用于隔离 Dev Menu 与宿主/Launcher 的原生协议层）。

### ArkTS 原生接口

#### 类型定义

| 类型名 | 定义 | 说明 |
| --- | --- | --- |
| `MenuItem` | `{ name: string; shouldCollapse?: boolean }` | 描述注册到开发菜单中的自定义菜单项。`name` 为菜单项显示名称（须为非空唯一字符串）；`shouldCollapse` 控制点击后是否收起开发菜单（归一化后默认为 `true`）。 |
| `Launcher` | `{ load: (url: string) => void; home: () => void; current: () => string }` | 宿主 `UIAbility` 提供的 Dev Client 启动器接口：`load(url)` 加载指定 Metro Bundle URL，`home()` 返回启动器主页，`current()` 返回当前加载的 URL。 |

#### 函数

| 函数 | 签名 | 实现说明 |
| --- | --- | --- |
| `registerLauncher` | `(context: common.UIAbilityContext, launcher?: Launcher) => void` | 在模块内部的 `WeakMap<common.UIAbilityContext, Launcher>` 中按 `UIAbilityContext` 绑定或解绑启动器实例：传入 `launcher` 时注册/更新，传入 `undefined` 或省略时删除绑定，确保多 `UIAbility` 表面相互隔离且不阻碍上下文回收。 |
| `getLauncher` | `(context: common.UIAbilityContext) => Launcher \| undefined` | 查询指定 `UIAbilityContext` 已注册的 `Launcher` 实例；未注册时返回 `undefined`（常用于 `DevMenuModule` 判断当前是否处于 Dev Client 调试模式，或 `DevLauncherModule` 处理深链时静默跳过非 Dev Client 场景）。 |
| `requireLauncher` | `(context: common.UIAbilityContext) => Launcher` | 获取指定 `UIAbilityContext` 已注册的 `Launcher` 实例；若尚未注册，则抛出 `ExpoError('ERR_DEV_CLIENT_DISABLED', 'Build with --dev-client to use Metro')`（供 `DevLauncherModule#loadApp` 等强依赖启动器的调用使用）。 |
| `checkedItems` | `(items: MenuItem[]) => MenuItem[]` | 校验并归一化自定义开发菜单项数组：校验入参为数组、每项 `name` 为非空字符串且无重复项，并将每个元素的 `shouldCollapse` 规范化为 `item.shouldCollapse !== false` 后返回新数组；校验失败时抛出 `ERR_DEV_MENU_ITEM`。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_DEV_CLIENT_DISABLED` | 调用 `requireLauncher(context)` 时对应 `UIAbilityContext` 未注册 `Launcher`（提示 `Build with --dev-client to use Metro`）。 |
| `ERR_DEV_MENU_ITEM` | 调用 `checkedItems(items)` 时入参非数组，或存在 `name` 非字符串、空白字符串或重名的菜单项。 |

### Permissions

本包不声明也不依赖任何 HarmonyOS 权限（`module.json5` 中 `requestPermissions` 为空数组）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
