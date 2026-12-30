# @expo-rnoh/expo-task-manager

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-task-manager) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/task-manager/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-task-manager` 的 HarmonyOS 伴生实现（原生 HAR 模块、ArkTS 原生任务存储 `TaskStore` 与 Config Plugin），基于 HarmonyOS `@kit.BackgroundTasksKit`（`workScheduler`）、`@kit.ArkData`（`preferences`）及 `@expo-rnoh/unimodules-app-loader` 提供后台任务定义、注册持久化、延迟调度与跨上下文事件投递能力，与官方 `expo-task-manager` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-task-manager@57.0.24`，当前伴生包版本 `57.0.24-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-task-manager
```

代码导入方式与上游 Expo 完全一致（`defineTask` 必须在应用入口的全局作用域中调用，不能放在 React 组件生命周期内）：

```ts
import * as TaskManager from 'expo-task-manager';

TaskManager.defineTask('my-background-task', async ({ data, error, executionInfo }) => {
  if (error) {
    console.error(error);
    return;
  }
  console.log('Executed task:', executionInfo.taskName, data);
});
```

### Config Plugin 配置

本包内置 HarmonyOS Config Plugin（无需额外参数）。在 `app.json` / `app.config.js` 启用插件或通过依赖自动应用后，执行 `expo prebuild -p harmony` 会自动在 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中注册 `WorkSchedulerExtensionAbility`：

```json
{
  "name": "ExpoTaskExtension",
  "type": "workScheduler",
  "srcEntry": "./ets/ExpoTaskExtension.ets",
  "exported": false
}
```

若 `module.json5` 中已存在同名 `ExpoTaskExtension`，插件会保留既有配置（如自定义 `srcEntry`）并仅补全缺失的默认字段，不会影响其他 `extensionAbilities`。

> 本包自身不声明额外的系统权限；具体后台业务（如后台定位、通知处理等）所需的 HarmonyOS 权限由对应任务生产方模块（如 `expo-location`、`expo-notifications`、`expo-background-task`、`expo-background-fetch`）各自声明。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-task-manager` 的 JS 实现；原生层注册模块 `ExpoTaskManager`（`TaskManagerModule`），并向其他 Expo HarmonyOS 原生模块导出共享任务存储 `TaskStore`。

- **周期性延迟任务**（`taskType` 为 `'expo-background-task'` 或 `'backgroundFetch'`，兼容历史 `'backgroundTask'`）：元数据持久化于 `@kit.ArkData` 的 `preferences`（库名 `'expo-task-manager'`），并通过 `workScheduler.startWork` 注册到 `ExpoTaskExtension`。受 HarmonyOS `WorkScheduler` 系统约束，实际调度周期 `repeatCycleTime` 最小值为 `7200000` ms（2 小时）；`backgroundFetch` 绑定 `NETWORK_TYPE_ANY`，`expo-background-task` 绑定 `batteryLevel: 1`，`isPersisted` 由 `options.startOnBoot === true` 控制。
- **持续服务型任务**（如位置更新、地理围栏、通知等）：由对应业务模块通过 `TaskStore.bind()` 绑定到运行时服务表，并由其原生订阅直接调用 `TaskStore.dispatch()` 派发任务事件。
- **跨上下文事件投递**：当 `ExpoTaskExtension` 在独立上下文被系统唤醒时，通过 `@expo-rnoh/unimodules-app-loader` 的 `AppLoader` 将待执行记录原子落盘至 `filesDir/expo-pending-work`；当 JS 端完成监听器挂载（`OnStartObserving`）或应用返回前台（`OnAppEntersForeground`）时，投递 `Expo.taskManagerTaskRegistered` 事件，并在任务执行完成调用 `notifyTaskFinishedAsync` 后确认并删除队列记录。若收到未在 JS 侧 `defineTask` 的任务，上游 JS 层会自动确认完成并调用 `unregisterTaskAsync` 将其注销。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。通过 `canIUse('SystemCapability.ResourceSchedule.WorkScheduler')` 检测当前设备是否具备延迟任务调度系统能力。 |
| `defineTask` | `<T = unknown>(taskName: string, taskExecutor: TaskManagerTaskExecutor<T>) => void` | 支持（纯 JS 全局注册）。将任务名与异步执行器注册至模块级 `Map`；必须在全局作用域调用。参数非法时输出 `console.warn` 且不抛错。 |
| `isTaskDefined` | `(taskName: string) => boolean` | 支持（纯 JS 同步查询）。判断 `taskName` 是否已在当前 JS 运行时中通过 `defineTask` 定义。 |
| `isTaskRegisteredAsync` | `(taskName: string) => Promise<boolean>` | 支持。校验 `taskName` 非空字符串（否则抛 `TypeError`），异步查询任务是否已注册于原生 `TaskStore`（覆盖持久化任务与活跃服务任务）。 |
| `getTaskOptionsAsync` | `<TaskOptions>(taskName: string) => Promise<TaskOptions>` | 支持。返回指定已注册任务的 `options` 对象；若任务未注册则返回 `null`。 |
| `getRegisteredTasksAsync` | `() => Promise<TaskManagerTask[]>` | 支持。合并返回 `preferences` 中持久化的任务列表与内存中绑定的活跃服务任务列表（每项包含 `taskName`、`taskType`、`options`，原生对象同时附带内部 `workId`）。 |
| `unregisterTaskAsync` | `(taskName: string) => Promise<void>` | 支持。若为服务型任务则调用其原生 `stop` 回调并移除；若为持久化周期任务则调用 `workScheduler.stopWork(..., true)`（安全忽略 `9700004` 未运行错误）、更新 `preferences`（持久化失败时回滚调度器状态），并清除 `AppLoader` 中关联的未消费事件。任务不存在时静默成功。 |
| `unregisterAllTasksAsync` | `() => Promise<void>` | 支持。遍历当前所有已注册任务并逐一执行注销与清理。 |

### Types

| 类型名称 | 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `TaskManagerTask` | `{ taskName: string; taskType: string; options: any }` | 已注册任务描述对象。 |
| `TaskManagerTaskBody<T = unknown>` | `{ data: T; error: TaskManagerError \| null; executionInfo: TaskManagerTaskBodyExecutionInfo }` | 传入 `defineTask` 执行器的载荷对象。 |
| `TaskManagerTaskBodyExecutionInfo` | `{ appState?: 'active' \| 'background' \| 'inactive'; eventId: string; taskName: string }` | HarmonyOS 原生派发事件时会一并填充 `eventId`、`taskName` 与当前 `appState`。 |
| `TaskManagerError` | `{ code: string \| number; message: string }` | 任务执行错误结构。 |
| `TaskManagerTaskExecutor<T = any>` | `(body: TaskManagerTaskBody<T>) => Promise<any>` | 任务执行器函数签名。 |
| `RegisteredTask` | `TaskManagerTask` | `@deprecated`，请改用 `TaskManagerTask`。 |

### ArkTS 原生协同接口（供其他 Expo 伴生模块调用）

`harmony/library/Index.ets` 除导出 `TaskManagerModule` 外，还导出 `TaskStore`、`Task` 与 `StopService`，供同一 RN 上下文内的 `expo-background-task`、`expo-background-fetch`、`expo-location`、`expo-notifications` 等模块共享状态：

| 接口 | 说明 |
| --- | --- |
| `TaskStore.register(name, type, options)` | 在互斥队列中注册/更新持久化任务；对周期类型自动计算间隔并调用 `workScheduler.startWork`，失败时自动回滚。 |
| `TaskStore.bind(name, type, options, stop)` | 绑定由原生订阅管理的持续服务型任务，替换或销毁时自动调用 `stop()`。 |
| `TaskStore.remove(name, type?)` | 校验类型冲突并注销任务（停止原生服务或取消 WorkScheduler 作业与待投递事件）。 |
| `TaskStore.dispatch(name, data)` | 立即向 JS 侧派发 `Expo.taskManagerTaskRegistered` 事件（用于位置/通知等即时回调）。 |
| `TaskStore.dispatchScheduled(name)` | 将已注册的周期任务入队至 `AppLoader`（用于触发或测试周期任务执行）。 |
| `TaskStore.list()` / `get(name)` | 读取当前所有已注册任务（持久化任务 + 活跃服务任务）或按名称查找单个任务。 |

### Config Plugin

| 行为 | 说明 |
| --- | --- |
| 自动注册 `ExpoTaskExtension` | 无需配置参数。在 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `type: "workScheduler"`、`srcEntry: "./ets/ExpoTaskExtension.ets"`、`exported: false` 的扩展能力。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_TASK_MANAGER_NAME` | 原生 `TaskStore` 注册或注销时收到空任务名或纯空白任务名。 |
| `ERR_TASK_MANAGER_CONFLICT` | 试图以不同的 `taskType` 注册、绑定或移除已存在的同名任务。 |
| `ERR_TASK_MANAGER_INVALID_INTERVAL` | 周期任务的 `options.minimumInterval` 非正有限数，或换算为毫秒后超过 `2147483647`。 |
| `TypeError` | JS 侧调用 `isTaskRegisteredAsync`、`getTaskOptionsAsync`、`unregisterTaskAsync` 时传入空或非字符串 `taskName`。 |

### Permissions

本包本身无需声明额外的 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
