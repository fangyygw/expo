# @expo-rnoh/expo-keep-awake

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-keep-awake) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/keep-awake/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-keep-awake` 的 HarmonyOS 伴生原生实现，基于 HarmonyOS `@kit.ArkUI` 窗口能力防止屏幕休眠，与官方 `expo-keep-awake` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-keep-awake@57.0.2`，当前伴生包版本 `57.0.2-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-keep-awake
```

代码导入方式与上游 Expo 完全一致：

```ts
import {
  useKeepAwake,
  activateKeepAwakeAsync,
  deactivateKeepAwake,
} from 'expo-keep-awake';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoKeepAwake`（`KeepAwakeModule`）模块，底层通过 `@kit.ArkUI` 的 `window.getLastWindow(ability)` 与 `window.setWindowKeepScreenOn()` 控制当前主窗口常亮状态：

- **多标签引用计数与串行队列**：所有 `activate`、`deactivate`、`isActivated` 以及前后台切换操作均经由内部 Promise 队列串行执行，避免并发竞态；仅当所有已激活的 `tag` 均被释放时才恢复屏幕休眠。
- **初始状态保留**：首次激活常亮前会读取 `host.getWindowProperties().isKeepScreenOn` 保存原状态，在释放所有标签、应用退到后台或模块销毁时恢复至原状态（若原窗口实例失效则尝试重新获取当前窗口恢复）。
- **前后台生命周期联动**：应用进入后台（`OnAppEntersBackground`）时临时释放窗口常亮但保留活跃 `tag` 集合；返回前台（`OnAppEntersForeground`）时若仍有未释放的 `tag` 则自动重新启用窗口常亮；模块销毁（`OnDestroy`）时清空 `tag` 并恢复窗口状态。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `activateKeepAwakeAsync` | `(tag?: string) => Promise<void>` | 支持。`tag` 省略时默认使用 `ExpoKeepAwakeTag`。将 `tag` 加入活跃集合并调用 `setWindowKeepScreenOn(true)` 保持屏幕常亮。若调用时应用正处于后台，会先登记 `tag`，待回到前台后自动重新启用常亮。 |
| `activateKeepAwake` | `(tag?: string) => Promise<void>` | 支持（已废弃，推荐使用 `activateKeepAwakeAsync`）。输出废弃警告后直接委托给 `activateKeepAwakeAsync(tag)`。 |
| `deactivateKeepAwake` | `(tag?: string) => Promise<void>` | 支持。`tag` 省略时默认使用 `ExpoKeepAwakeTag`。从活跃集合移除指定 `tag`；当集合为空且当前已应用常亮时，将窗口恢复为激活前的 `isKeepScreenOn` 状态。对未激活的 `tag` 调用不会报错。 |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。原生模块不单独提供 `isAvailableAsync`，由上游 JS 层直接返回 `true`。 |
| `addListener` | `(tagOrListener: string \| KeepAwakeListener, listener?: KeepAwakeListener) => EventSubscription` | **不支持（Web 专属）**。原生模块未实现 `addListenerForTag`，在 HarmonyOS 上调用将抛出 `UnavailabilityError('ExpoKeepAwake', 'addListenerForTag')`（与 iOS / Android 行为一致）。 |

> 说明：原生模块 `ExpoKeepAwake` 内部还实现了异步方法 `isActivated(): Promise<boolean>`，用于在串行队列完成后查询当前是否仍有活跃常亮标签（上游 JS 顶层入口未再导出该方法）。

### Hooks

| Hook | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useKeepAwake` | `(tag?: string, options?: KeepAwakeOptions) => void` | 支持。组件挂载时以传入的 `tag`（省略时使用 `React.useId()` 生成的唯一 ID）调用 `activateKeepAwakeAsync`，卸载时调用 `deactivateKeepAwake`。`options?.suppressDeactivateWarnings` 为 `true` 时会静默忽略卸载释放过程中的异常；`options?.listener` 为 Web 专属选项，在 HarmonyOS 上会被忽略。 |

### Constants

| 常量 | 值 | 说明 |
| --- | --- | --- |
| `ExpoKeepAwakeTag` | `'ExpoKeepAwakeDefaultTag'` | 未显式传入 `tag` 时 `activateKeepAwakeAsync` / `activateKeepAwake` / `deactivateKeepAwake` 使用的默认标签。 |

### Enums & Types

| 名称 | 定义 | 说明 |
| --- | --- | --- |
| `KeepAwakeEventState` | `RELEASE = 'release'` | 保持常亮事件状态枚举（主要用于 Web 端）。 |
| `KeepAwakeEvent` | `{ state: KeepAwakeEventState }` | 保持常亮事件载荷类型。 |
| `KeepAwakeListener` | `(event: KeepAwakeEvent) => void` | 保持常亮状态变化回调类型（Web 专属）。 |
| `KeepAwakeOptions` | `{ suppressDeactivateWarnings?: boolean; listener?: KeepAwakeListener }` | `useKeepAwake` 可选配置项。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_KEEP_AWAKE_TAG` | 原生 `activate` 或 `deactivate` 收到的 `tag` 参数不是字符串类型。 |
| `ERR_KEEP_AWAKE` | 前台激活常亮时调用 `window.getLastWindow()` 或 `setWindowKeepScreenOn(true)` 失败（错误消息附带 HarmonyOS `BusinessError` 错误码与描述）。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
