# @expo-rnoh/expo-brownfield

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-brownfield) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/brownfield/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-brownfield` 的 HarmonyOS 伴生实现（原生 HAR 模块），注册 `ExpoBrownfieldModule` 与 `ExpoBrownfieldStateModule` 两个原生模块，基于 HarmonyOS `UIAbilityContext.eventHub` 与 `SharedObject` 机制提供混合栈（Brownfield）场景下的原生退出导航、返回键策略通知、RN 与原生宿主双向消息通信以及键值共享状态同步，与官方 `expo-brownfield` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-brownfield@57.0.26`，当前伴生包版本 `57.0.26-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-brownfield
```

代码导入方式与上游 Expo 完全一致：

```ts
import {
  popToNative,
  setNativeBackEnabled,
  sendMessage,
  addMessageListener,
  removeMessageListener,
  removeAllMessageListeners,
  getMessageListenerCount,
  getSharedStateValue,
  setSharedStateValue,
  deleteSharedState,
  addSharedStateListener,
  useSharedState,
} from 'expo-brownfield';
```

### HarmonyOS 宿主 ArkTS `eventHub` 通信协议

本包原生模块通过当前 `UIAbility` 的 `ability.eventHub` 与 HarmonyOS 原生宿主通信，宿主侧可按如下事件名完成双向对接：

| `eventHub` 事件名 | 方向 | 载荷说明 |
| --- | --- | --- |
| `expoBrownfieldMessage` | RN → 原生宿主 | JS 调用 `sendMessage(message)` 时发出，参数为 `message` 对象。 |
| `expoBrownfieldResponse` | 原生宿主 → RN | 宿主向 RN 发送消息时发出，原生模块转发为 JS 的 `onMessage` 事件。 |
| `expoBrownfieldBack` | RN → 原生宿主 | JS 调用 `setNativeBackEnabled(enabled)` 时发出，参数为布尔值 `enabled`。 |
| `expoBrownfieldState` | RN → 原生宿主 | JS 更新共享状态时发出，参数为 `{ key: string, value: Object \| null }`。 |
| `expoBrownfieldSet` | 原生宿主 → RN | 宿主更新共享状态时发出，签名为 `emit('expoBrownfieldSet', key, value)`，原生模块会同步更新共享对象并通知所有 JS 监听器。 |

ArkTS 宿主侧接入示例：

```ts
const hub = abilityContext.eventHub;

// 1. 监听来自 RN 的消息与返回键开关
hub.on('expoBrownfieldMessage', (payload: Record<string, Object>) => {
  // 处理消息后回复 RN
  hub.emit('expoBrownfieldResponse', { ok: true, echo: payload });
});
hub.on('expoBrownfieldBack', (enabled: boolean) => {
  // 更新原生返回键拦截状态
});

// 2. 双向同步共享状态
hub.on('expoBrownfieldState', (change: { key: string; value: Object | null }) => {
  // 响应 RN 修改的共享状态
});
hub.emit('expoBrownfieldSet', 'theme', 'dark');
```

## API 对照表

原生层注册 `ExpoBrownfieldModule`（`BrownfieldModule`）与 `ExpoBrownfieldStateModule`（`BrownfieldStateModule`，含原生共享对象类 `SharedState` / `ExpoSharedState`）。

### Navigation API（`ExpoBrownfieldModule`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `popToNative` | `(animated?: boolean) => void` | ✅ 支持。调用 `this.appContext.ability.terminateSelf()` 关闭当前承载 RN 的 `UIAbility` 返回原生宿主；`animated` 参数为 iOS 专用，在 HarmonyOS 上忽略。 |
| `setNativeBackEnabled` | `(enabled: boolean) => void` | ✅ 支持（需宿主监听配合）。通过 `ability.eventHub.emit('expoBrownfieldBack', enabled)` 将返回键控制状态通知原生宿主。 |

### Messaging API（`ExpoBrownfieldModule`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `sendMessage` | `(message: Record<string, any>) => void` | ✅ 支持。通过 `ability.eventHub.emit('expoBrownfieldMessage', message)` 将消息载荷派发至原生宿主。 |
| `addMessageListener` | `(listener: Listener<MessageEvent>) => EventSubscription` | ✅ 支持。订阅原生模块 `'onMessage'` 事件（接收宿主经 `eventHub.emit('expoBrownfieldResponse', value)` 发来的数据），返回可调用 `remove()` 的订阅对象。 |
| `removeMessageListener` | `(listener: Listener<MessageEvent>) => void` | ✅ 支持。移除指定的 `'onMessage'` 监听回调函数。 |
| `removeAllMessageListeners` | `() => void` | ✅ 支持。移除当前注册的全部 `'onMessage'` 监听器。 |
| `getMessageListenerCount` | `() => number` | ✅ 支持。返回当前已注册的 `'onMessage'` 监听器数量。 |

### Shared State API（`ExpoBrownfieldStateModule`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `getSharedStateValue` | `<T = any>(key: string) => T \| undefined` | ✅ 支持。同步获取或创建原生 `SharedState`（`ExpoSharedState`）共享对象并调用 `get()`；当原生值为 `null` 时转换为 `undefined`。 |
| `setSharedStateValue` | `<T = any>(key: string, value: T) => void` | ✅ 支持。更新指定 `key` 的共享状态（`undefined` 归一化为 `null`），向 JS 触发该对象的 `'change'` 事件（载荷 `{ value }`），并通过 `eventHub.emit('expoBrownfieldState', { key, value })` 同步至原生宿主；若该 `key` 曾被删除，同时触发模块事件 `'onKeyRecreated'`。 |
| `deleteSharedState` | `(key: string) => void` | ✅ 支持。从原生注册表移除该 `key` 并记录至已删除集合，同时清理 JS 侧共享对象缓存；后续同 `key` 再次写入时会触发 `'onKeyRecreated'` 以便订阅方自动重新绑定。 |
| `addSharedStateListener` | `<T = any>(key: string, callback: (event: SharedStateChangeEvent<T> \| undefined) => void) => EventSubscription` | ✅ 支持。监听指定 `key` 对应共享对象的 `'change'` 事件（无论是 JS 侧写入还是原生宿主通过 `expoBrownfieldSet` 写入均会回调），返回 `{ remove() }` 订阅对象。 |

### Hooks

| Hook | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useSharedState` | `<T = any>(key: string, initialValue?: T) => [T \| undefined, (value: T \| ((prev: T \| undefined) => T)) => void]` | ✅ 支持。类 `useState` 同步共享状态 Hook：若当前共享值为 `null`/`undefined` 且提供了 `initialValue`，首次挂载时自动写入；同时订阅对象级 `'change'` 与模块级 `'onKeyRecreated'` 事件，确保被 `deleteSharedState` 删除后重建仍能无缝恢复响应。 |

### Events（底层原生模块事件）

| 所属模块 / 类 | 事件名 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `ExpoBrownfieldModule` | `onMessage` | `MessageEvent`（`Record<string, any>`） | 宿主通过 `eventHub.emit('expoBrownfieldResponse', value)` 发送消息时触发。 |
| `ExpoBrownfieldStateModule` | `onKeyRecreated` | `{ key: string }` | 曾被 `deleteSharedState` 删除的 `key` 再次被 JS 或宿主赋值时触发。 |
| `SharedState`（`ExpoSharedState`） | `change` | `{ value: Object \| null }` | 对应 `key` 的共享状态发生变更时触发。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `MessageEvent` | `Record<string, any>` | 原生宿主与 RN 之间传递的消息对象类型。 |
| `Listener<E>` | `(event: E) => void` | 消息事件监听回调类型。 |
| `EventSubscription` | 重导出自 `expo-modules-core` | 事件订阅句柄，提供 `remove()` 方法取消订阅。 |
| `SharedStateChangeEvent<T>` | `{ value: T \| undefined }` | 共享状态变更事件载荷类型。 |
| `KeyRecreatedEvent` | `{ key: string }` | 共享状态键被删除后重新创建时的事件载荷类型。 |

### Config Plugin 与 CLI 说明

- 上游 `expo-brownfield` 自带的 Config Plugin（`app.plugin.js`）与 `cli`（生成 iOS XCFramework / Android AAR 产物）仅面向 iOS 与 Android 平台。
- 本 HarmonyOS 伴生包专注提供运行时原生通信与共享状态模块（`BrownfieldModule`、`BrownfieldStateModule`），不包含 HarmonyOS 侧 Config Plugin 或独立打包 CLI。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
