# @expo-rnoh/expo-background-task

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-background-task) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/background-task/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-background-task` 的 HarmonyOS 伴生实现（原生 HAR 模块与 Config Plugin），协同 `@expo-rnoh/expo-task-manager` 底层基于 HarmonyOS `@kit.BackgroundTasksKit`（`workScheduler`）提供系统级延迟后台任务调度与调试触发能力，与官方 `expo-background-task` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-background-task@57.0.24`，当前伴生包版本 `57.0.24-oh.4`），依赖 `expo-task-manager`（`@expo-rnoh/expo-task-manager`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-background-task expo-task-manager
```

代码导入方式与上游 Expo 完全一致（任务执行器必须在全局作用域通过 `TaskManager.defineTask` 定义）：

```ts
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

const BACKGROUND_TASK_IDENTIFIER = 'background-task';

TaskManager.defineTask(BACKGROUND_TASK_IDENTIFIER, async () => {
  // 执行后台任务逻辑
  return BackgroundTask.BackgroundTaskResult.Success;
});
```

### Config Plugin 配置

本包内置 HarmonyOS Config Plugin（无需额外配置参数）。在 `app.json` / `app.config.js` 中注册 `expo-background-task` 插件（或随插件链自动应用）并执行 `npx expo prebuild -p harmony` 后，会自动向 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `WorkSchedulerExtensionAbility`：

```json
{
  "name": "ExpoTaskExtension",
  "type": "workScheduler",
  "srcEntry": "./ets/ExpoTaskExtension.ets",
  "exported": false
}
```

若 `module.json5` 中已存在同名 `ExpoTaskExtension`，插件会保留既有字段（如自定义 `srcEntry`）并仅补全缺失默认项，不会影响其他 `extensionAbilities`，也不会添加额外的 `requestPermissions` 或 `backgroundModes`。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-background-task` 的 JS 接口；原生层注册模块 `ExpoBackgroundTask`（`BackgroundTaskModule`），内部委托 `@expo-rnoh/expo-task-manager` 的共享 `TaskStore` 管理任务持久化、延迟任务调度与到期事件分发。

- **HarmonyOS 调度行为**：任务以 `taskType = 'expo-background-task'` 持久化于 `@kit.ArkData` `preferences`，并通过 `workScheduler.startWork` 绑定至 `ExpoTaskExtension`（`isRepeat: true`、`batteryLevel: 1`）。
- **最小周期限制**：`options.minimumInterval` 单位为**分钟**（默认 `720` 分钟即 12 小时）。受 HarmonyOS `WorkScheduler` 系统约束，`TaskStore` 传给系统的 `repeatCycleTime` 为 `Math.max(7200000, Math.ceil(minimumInterval * 60000))`（即实际最小触发周期为 **2 小时 / 120 分钟**，低于 120 分钟的值会被钳制至 120 分钟）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getStatusAsync` | `() => Promise<BackgroundTaskStatus>` | 支持。在 Expo Go 中由上游 JS 返回 `BackgroundTaskStatus.Restricted`（`1`）；在开发构建/正式构建中调用原生 `canIUse('SystemCapability.ResourceSchedule.WorkScheduler')`，支持返回 `BackgroundTaskStatus.Available`（`2`），不支持返回 `BackgroundTaskStatus.Restricted`（`1`）。 |
| `registerTaskAsync` | `(taskName: string, options?: BackgroundTaskOptions) => Promise<void>` | 支持。上游 JS 校验任务已由 `TaskManager.defineTask` 定义、`getStatusAsync()` 非 `Restricted`（受限时打印警告并直接返回）、`taskName` 非空字符串，且若任务已注册则幂等跳过。原生层委托 `TaskStore.register(taskName, 'expo-background-task', options)` 持久化并调用 `workScheduler.startWork` 注册周期延迟任务。 |
| `unregisterTaskAsync` | `(taskName: string) => Promise<void>` | 支持。上游 JS 校验 `taskName` 非空且已注册后，原生调用 `TaskStore.remove(taskName, 'expo-background-task')` 取消 `workScheduler` 作业、删除持久化记录并清除待投递队列中的关联事件。 |
| `triggerTaskWorkerForTestingAsync` | `() => Promise<boolean>` | 支持（仅限开发模式 `__DEV__`）。非开发模式下由上游 JS 直接返回 `false`；开发模式下原生遍历 `TaskStore` 中所有 `taskType === 'expo-background-task'` 的已注册任务并逐一调用 `tasks.dispatchScheduled(taskName)` 入队触发执行，存在已注册任务时返回 `true`，否则返回 `false`。 |
| `addExpirationListener` | `(listener: () => void) => { remove: () => void }` | 支持。订阅原生模块 `ExpoBackgroundTask` 的 `onTasksExpired` 事件；当 `TaskStore` 收到系统后台任务到期/中止回调（`expire(workId)`）且对应任务类型为 `expo-background-task` 时，会向 `ExpoBackgroundTask` 派发 `onTasksExpired` 事件以通知业务方保存状态或释放资源。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `BackgroundTaskStatus` | `Restricted = 1`, `Available = 2` | 后台任务可用性状态枚举。 |
| `BackgroundTaskResult` | `Success = 1`, `Failed = 2` | 后台任务执行器返回值枚举。 |
| `BackgroundTaskOptions` | `{ minimumInterval?: number }` | `minimumInterval` 单位为分钟，默认 `720`（12 小时）；需为正有限数且换算毫秒不超过 `2147483647`；受 HarmonyOS `WorkScheduler` 约束，实际重复周期下限为 `120` 分钟（`7200000` ms）。 |

### Config Plugin

| 行为 | 说明 |
| --- | --- |
| 自动注册 `ExpoTaskExtension` | 无需配置参数。在 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `type: "workScheduler"`、`srcEntry: "./ets/ExpoTaskExtension.ets"`、`exported: false` 的扩展能力，同时保留上游 iOS / Android 插件修改。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_TASK_MANAGER_INVALID_INTERVAL` | `options.minimumInterval` 不是正有限数，或换算为毫秒（`minimumInterval * 60000`）后超过 `2147483647`。 |
| `ERR_TASK_MANAGER_NAME` | 底层 `TaskStore` 收到空字符串或纯空白的任务名。 |
| `ERR_TASK_MANAGER_CONFLICT` | 同名任务已被其他 `taskType`（如 `backgroundFetch` 或位置任务）占用。 |
| `TypeError` / `Error` | JS 侧 `taskName` 为空或非字符串，或调用 `registerTaskAsync` 前尚未通过 `TaskManager.defineTask` 定义该任务。 |

### Permissions

本包在 HarmonyOS 上无需声明额外系统权限，仅需通过 Config Plugin 在 `module.json5` 中注册 `ExpoTaskExtension`（`type: "workScheduler"`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
