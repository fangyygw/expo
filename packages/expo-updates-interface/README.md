# @expo-rnoh/expo-updates-interface

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-updates-interface) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/updates/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-updates-interface` 的 HarmonyOS 伴生原生接口实现（纯 ArkTS HAR 契约库），定义更新日志、配置覆盖、状态机上下文、检查/拉取响应及更新控制器接口，供 `@expo-rnoh/expo-updates` 及可选依赖更新能力的 HarmonyOS 原生模块共享类型契约，与官方 `expo-updates-interface` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-updates-interface@57.0.2`，当前伴生包版本 `57.0.2-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生接口包说明**：本包**不提供任何公开 JS/TS 运行时 API**（上游 `expo-updates-interface/index.js` 直接导出 `null`，且 `expo-module.config.json` 中 `harmony.modules` 为空数组，不向 JS 注册原生模块）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。当项目安装 `expo-updates` 等依赖包时，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动同步匹配版本的 `@expo-rnoh/expo-updates-interface` 至 `.expo/node_modules/`、维护 `harmony-lock.json` 并通过 autolinking 链接为原生 HAR 依赖。

仅在编写与 `@expo-rnoh/expo-updates` 交互的 HarmonyOS ArkTS 原生模块时，才需要在 `oh-package.json5` 声明依赖 `@expo-rnoh/expo-updates-interface`，并在 `.ets` 源码中导入：

```ts
import {
  UpdateLog,
  UpdateOptionsOverride,
  UpdateRollback,
  UpdateFailure,
  UpdateState,
  UpdateResponse,
  UpdatesController,
} from '@expo-rnoh/expo-updates-interface';
```

## API 对照表

原生 HAR 入口（`harmony/library/Index.ets`）导出 `UpdateContracts.ets` 中的全部接口与数据类。

### ArkTS 原生接口

#### 接口定义

| 接口名 | 定义 | 说明 |
| --- | --- | --- |
| `UpdateLog` | `{ timestamp: number; message: string; code: string; level: string }` | 更新系统单条日志数据结构，供原生侧存储及 `readLogEntriesAsync` 返回。 |
| `UpdateOptionsOverride` | `{ updateUrl: string; requestHeaders?: Record<string, string> \| null }` | 运行时更新服务地址与请求头覆盖配置，对应 `setUpdateURLAndRequestHeadersOverride` 入参。 |
| `UpdateRollback` | `{ commitTime: string }` | 回滚至内嵌版本的提交时间信息。 |
| `UpdateFailure` | `{ message: string; code: string }` | 更新检查或下载阶段失败的错误信息结构。 |
| `UpdatesController` | `{ checkForUpdateAsync(): Promise<UpdateResponse>; fetchUpdateAsync(): Promise<UpdateResponse>; reload(): Promise<void> }` | 更新控制器的精简异步契约，涵盖检查更新、下载更新与重载应用三个核心操作。 |

#### `UpdateState`

表示更新状态机上下文快照，在 `@expo-rnoh/expo-updates` 中用作原生常量 `initialContext` 以及状态变更事件 `Expo.nativeUpdatesStateChangeEvent` 的负载字段。

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `isStartupProcedureRunning` | `boolean` | `false` | 启动阶段自动更新检查流程是否正在执行。 |
| `isUpdateAvailable` | `boolean` | `false` | 是否已检测到可供下载的新更新或回滚指令。 |
| `isUpdatePending` | `boolean` | `false` | 是否已有下载完成、等待重启生效的更新。 |
| `isChecking` | `boolean` | `false` | 是否正在请求服务端检查更新。 |
| `isDownloading` | `boolean` | `false` | 是否正在下载更新清单及资源文件。 |
| `isRestarting` | `boolean` | `false` | 是否正在触发应用重启以加载新版本。 |
| `restartCount` | `number` | `0` | 经由更新系统触发的重启次数计数。 |
| `sequenceNumber` | `number` | `0` | 状态变更单调递增序号。 |
| `downloadProgress` | `number` | `0` | 当前资源下载进度（`0` ~ `1`）。 |
| `latestManifestString` | `string \| undefined` | `undefined` | 最近一次检查到的远端清单原始 JSON 字符串。 |
| `downloadedManifestString` | `string \| undefined` | `undefined` | 最近一次已下载完成的清单原始 JSON 字符串。 |
| `lastCheckForUpdateTimeString` | `string \| undefined` | `undefined` | 最近一次检查更新的 ISO 时间戳字符串。 |
| `rollback` | `UpdateRollback \| undefined` | `undefined` | 检测到的回滚指令详情。 |
| `checkError` | `UpdateFailure \| undefined` | `undefined` | 最近一次检查更新失败的错误信息。 |
| `downloadError` | `UpdateFailure \| undefined` | `undefined` | 最近一次下载更新失败的错误信息。 |

#### `UpdateResponse`

封装检查更新（`download = false`）或拉取更新（`download = true`）的返回结果。

| 成员 | 签名 / 类型 | 说明 |
| --- | --- | --- |
| `constructor` | `(download: boolean, available: boolean, reason: string = '')` | 当 `download === true` 时赋值 `isNew = available`；当 `download === false` 时赋值 `isAvailable = available`，且在 `reason` 非空时赋值 `this.reason = reason`。 |
| `isAvailable` | `boolean \| undefined` | 检查更新结果：是否存在可用更新。 |
| `isNew` | `boolean \| undefined` | 拉取更新结果：是否成功下载到新版本。 |
| `isRollBackToEmbedded` | `boolean`（默认 `false`） | 是否收到回滚至内嵌版本的指令。 |
| `manifestString` | `string \| undefined` | 对应的清单原始 JSON 字符串。 |
| `reason` | `string \| undefined` | 不可用时的原因说明（如 `'noUpdateAvailableOnServer'`、`'rollbackRejectedBySelectionPolicy'` 等）。 |

### 与上游 iOS / Android 的差异说明

- 上游 iOS 与 Android 侧的 `expo-updates-interface` 提供了 `UpdatesControllerRegistry` 单例弱引用注册表、`UpdatesInterface`（含只读属性与 `subscribeToUpdatesStateChanges` / `UpdatesStateChangeListener` / `UpdatesStateChangeSubscription`）以及面向 `expo-dev-launcher` 的 `UpdatesDevLauncherInterface`。
- HarmonyOS 伴生包当前聚焦于定义 `expo-updates` 核心 ArkTS 状态模型、日志/响应载体与精简 `UpdatesController` 接口，**未提供** `UpdatesControllerRegistry` 单例注册表、原生状态订阅接口（`UpdatesStateChangeListener` / `UpdatesStateChangeSubscription`）以及 `UpdatesDevLauncherInterface`。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`harmony/library/src/main/module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
