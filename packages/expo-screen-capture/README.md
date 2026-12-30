# @expo-rnoh/expo-screen-capture

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-screen-capture) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/screen-capture/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-screen-capture` 的 HarmonyOS 伴生原生实现，基于 HarmonyOS `@kit.ArkUI` 窗口隐私模式（`setWindowPrivacyMode`）与窗口截屏事件（`window.on('screenshot')`）提供防截屏录屏及截屏监听能力，与官方 `expo-screen-capture` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-screen-capture@57.0.4`，当前伴生包版本 `57.0.4-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-screen-capture
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as ScreenCapture from 'expo-screen-capture';
```

### 权限声明

开启窗口防截屏/防录屏（`setWindowPrivacyMode`）需要 `ohos.permission.PRIVACY_WINDOW` 权限。本包已在 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明该权限，执行 `expo prebuild -p harmony` 或编译合并 HAR 时会自动合并至宿主应用的 `module.json5`，通常无需手动配置。

本包不包含 Config Plugin。

## API 对照表

原生层注册了 `ExpoScreenCapture`（`ScreenCaptureModule`）模块及 `onScreenshot` 事件：

- **防截屏/防录屏**：通过串行队列调用 `window.getLastWindow(ability)` 与 `host.setWindowPrivacyMode(true / false)` 控制窗口隐私模式。若窗口原本已处于隐私模式，则不会重复开启；模块销毁（`OnDestroy`）时自动解除由本模块开启的隐私模式并移除截屏监听。
- **多 `key` 协同**：由上游 JS 层维护 `activeTags` 集合，仅当所有激活的 `key` 都被 `allowScreenCaptureAsync` 释放后才调用原生解除窗口隐私模式。
- **截屏监听**：当订阅 `onScreenshot` 事件时，通过 `OnStartObserving('onScreenshot')` 在当前主窗口注册 `host.on('screenshot', ...)` 并在截屏时向 JS 派发 `onScreenshot` 事件；当所有订阅移除后通过 `OnStopObserving('onScreenshot')` 调用 `host.off('screenshot', ...)` 注销监听。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。检查原生模块是否提供 `preventScreenCapture` 与 `allowScreenCapture`，在 HarmonyOS 上解析为 `true`。 |
| `preventScreenCaptureAsync` | `(key?: string) => Promise<void>` | 支持。`key` 默认为 `'default'`。通过 `window.setWindowPrivacyMode(true)` 禁止截屏与录屏（需要 `ohos.permission.PRIVACY_WINDOW`）；传入多个不同 `key` 时需逐一调用 `allowScreenCaptureAsync(key)` 才会恢复允许截屏。 |
| `allowScreenCaptureAsync` | `(key?: string) => Promise<void>` | 支持。`key` 默认为 `'default'`。移除对应 `key`；当所有活跃 `key` 均已释放时，调用 `window.setWindowPrivacyMode(false)` 恢复允许截屏与录屏。 |
| `addScreenshotListener` | `(listener: () => void) => EventSubscription` | 支持。订阅原生 `onScreenshot` 事件（底层使用 `window.on('screenshot')`），当应用在前台且用户截屏时触发 `listener`。返回可调用 `.remove()` 取消订阅的 `EventSubscription`。 |
| `removeScreenshotListener` | `(subscription: EventSubscription) => void` | 支持（已废弃，推荐使用 `subscription.remove()`）。调用 `subscription.remove()` 注销截屏监听。 |
| `getPermissionsAsync` | `() => Promise<PermissionResponse>` | **替代实现（沿用默认响应）**。HarmonyOS 注册 `window.on('screenshot')` 无需类似旧版 Android 的媒体存储运行时权限，原生模块未实现该方法；上游 JS 层直接返回默认的已授权响应 `{ granted: true, expires: 'never', canAskAgain: true, status: PermissionStatus.GRANTED }`。注意：该返回值不校验 `ohos.permission.PRIVACY_WINDOW` 权限声明，也不能代表截屏事件必然已触发。 |
| `requestPermissionsAsync` | `() => Promise<PermissionResponse>` | **替代实现（沿用默认响应）**。原生模块未实现该方法，上游 JS 层直接返回与 `getPermissionsAsync` 相同的默认已授权 `PermissionResponse`，不会弹出系统权限对话框。 |
| `enableAppSwitcherProtectionAsync` | `(blurIntensity?: number) => Promise<void>` | **不支持（iOS 专属）**。原生模块未实现 `enableAppSwitcherProtection`，调用将抛出 `UnavailabilityError('ScreenCapture', 'enableAppSwitcherProtectionAsync')`。在 HarmonyOS 上如需防止多任务/窗口内容泄露，请使用 `preventScreenCaptureAsync()` 开启窗口隐私模式。 |
| `disableAppSwitcherProtectionAsync` | `() => Promise<void>` | **不支持（iOS 专属）**。原生模块未实现 `disableAppSwitcherProtection`，调用将抛出 `UnavailabilityError('ScreenCapture', 'disableAppSwitcherProtectionAsync')`。 |

### Hooks

| Hook | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `usePreventScreenCapture` | `(key?: string) => void` | 支持。组件挂载期间调用 `preventScreenCaptureAsync(key)`（默认 `'default'`），卸载时自动调用 `allowScreenCaptureAsync(key)`。 |
| `useScreenshotListener` | `(listener: () => void) => void` | 支持。组件挂载期间自动注册 `addScreenshotListener(listener)`，卸载或 `listener` 变更时自动清理订阅。 |
| `usePermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | 支持（基于上述默认权限响应）。封装 `getPermissionsAsync` 与 `requestPermissionsAsync` 的权限 Hook。 |

### Enums & Types

| 名称 | 说明 |
| --- | --- |
| `PermissionStatus` | 权限状态枚举（从 `expo` 重新导出，包含 `GRANTED`、`DENIED`、`UNDETERMINED`）。 |
| `PermissionResponse` | 权限查询/请求响应对象类型（从 `expo` 重新导出）。 |
| `PermissionHookOptions` | `usePermissions` 配置项类型（从 `expo` 重新导出）。 |
| `Subscription` | `EventSubscription` 类型别名（从 `expo-modules-core` 重新导出）。 |

### Permissions

| HarmonyOS 权限名 | 授权级别 | 用途说明 |
| --- | --- | --- |
| `ohos.permission.PRIVACY_WINDOW` | `system_grant`（普通权限） | 允许调用 `window.setWindowPrivacyMode()` 开启/关闭窗口隐私模式以阻止截屏和录屏。已在本包 `module.json5` 与 `expo-module.config.json` 中声明。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
