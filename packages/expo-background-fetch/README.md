# @expo-rnoh/expo-background-fetch

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-background-fetch) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/background-fetch/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-background-fetch` 的 HarmonyOS 伴生实现（原生 HAR 模块与 Config Plugin），协同 `@expo-rnoh/expo-task-manager` 底层基于 HarmonyOS `@kit.BackgroundTasksKit`（`workScheduler`）提供周期性后台拉取调度能力，与官方 `expo-background-fetch` 配套使用。

> **废弃提示**：上游 `expo-background-fetch` 已标记为 `@deprecated`，官方推荐迁移至 `expo-background-task`（对应伴生包 `@expo-rnoh/expo-background-task`）。本伴生包为已有项目提供完整的 HarmonyOS 兼容实现。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-background-fetch@57.0.24`，当前伴生包版本 `57.0.24-oh.4`），依赖 `expo-task-manager`（`@expo-rnoh/expo-task-manager`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-background-fetch expo-task-manager
```

代码导入方式与上游 Expo 完全一致（任务执行器必须在全局作用域通过 `TaskManager.defineTask` 定义）：

```ts
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

const BACKGROUND_FETCH_TASK = 'background-fetch';

TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  // 执行后台数据拉取
  return BackgroundFetch.BackgroundFetchResult.NewData;
});
```

### Config Plugin 配置

本包内置 HarmonyOS Config Plugin（无需额外配置参数）。在 `app.json` / `app.config.js` 中注册 `expo-background-fetch` 插件（或随插件链自动应用）并执行 `npx expo prebuild -p harmony` 后，会自动向 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `WorkSchedulerExtensionAbility`：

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

本包无 JS 差异层，直接复用上游 `expo-background-fetch` 的 JS 接口；原生层注册模块 `ExpoBackgroundFetch`（`BackgroundFetchModule`），内部委托 `@expo-rnoh/expo-task-manager` 的共享 `TaskStore` 管理任务持久化与 `workScheduler` 调度。

- **HarmonyOS 调度行为**：任务以 `taskType = 'backgroundFetch'` 持久化于 `@kit.ArkData` `preferences`，并通过 `workScheduler.startWork` 绑定至 `ExpoTaskExtension`（`isRepeat: true`、`networkType: workScheduler.NetworkType.NETWORK_TYPE_ANY`）。
- **最小周期限制**：模块默认间隔为 `1200` 秒（20 分钟）；但受 HarmonyOS `WorkScheduler` 系统最小周期限制，`TaskStore` 传给系统的 `repeatCycleTime` 实际为 `Math.max(7200000, Math.ceil(minimumInterval * 1000))`（即系统级实际最小触发周期为 **2 小时 / 7200 秒**）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getStatusAsync` | `() => Promise<BackgroundFetchStatus \| null>` | 支持（`@deprecated`）。通过 `canIUse('SystemCapability.ResourceSchedule.WorkScheduler')` 检测设备调度能力，支持时返回 `BackgroundFetchStatus.Available`（`3`），不支持时返回 `BackgroundFetchStatus.Restricted`（`2`）；不会返回 `Denied`（`1`）。 |
| `setMinimumIntervalAsync` | `(minimumInterval: number) => Promise<void>` | 支持（`@deprecated`）。校验 `minimumInterval`（单位：秒）必须为正有限数且 `minimumInterval * 1000 <= 2147483647`（否则抛出 `ERR_TASK_MANAGER_INVALID_INTERVAL`）。更新模块默认间隔，并遍历当前所有已注册的 `backgroundFetch` 任务更新其 `options.minimumInterval` 后重新注册调度器。实际系统调度周期仍受 `WorkScheduler` 最小 2 小时下限约束。 |
| `registerTaskAsync` | `(taskName: string, options?: BackgroundFetchOptions) => Promise<void>` | 支持（`@deprecated`）。上游 JS 校验 `taskName` 非空字符串且已通过 `TaskManager.defineTask` 定义。原生层在未指定 `options.minimumInterval` 时填入当前默认间隔（初始 `1200` 秒），随后通过 `TaskStore.register` 写入 `preferences` 并注册 `workScheduler` 周期作业（要求任意网络连接 `NETWORK_TYPE_ANY`）。`options.startOnBoot === true` 映射为 `WorkInfo.isPersisted = true`；`options.stopOnTerminate` 仅随任务选项存储，不单独干预 `WorkScheduler` 生命周期。 |
| `unregisterTaskAsync` | `(taskName: string) => Promise<void>` | 支持（`@deprecated`）。校验 `taskName` 非空字符串后，调用 `TaskStore.remove(taskName, 'backgroundFetch')` 取消对应 `workScheduler` 作业、删除持久化记录并清理未消费的待执行事件。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `BackgroundFetchResult` | `NoData = 1`, `NewData = 2`, `Failed = 3` | 任务执行器返回值枚举，供 `TaskManager.defineTask` 回调返回执行结果。 |
| `BackgroundFetchStatus` | `Denied = 1`, `Restricted = 2`, `Available = 3` | 后台拉取可用性状态枚举。HarmonyOS 根据 `WorkScheduler` 能力返回 `Available`（`3`）或 `Restricted`（`2`）。 |
| `BackgroundFetchOptions` | `{ minimumInterval?: number; stopOnTerminate?: boolean; startOnBoot?: boolean }` | `minimumInterval`（秒，默认 `1200`，受系统最小 2 小时下限约束）与 `startOnBoot`（映射 `WorkInfo.isPersisted`）在 HarmonyOS 生效；`stopOnTerminate` 仅保存于任务配置中，不单独改变 `WorkScheduler` 行为。 |

### Config Plugin

| 行为 | 说明 |
| --- | --- |
| 自动注册 `ExpoTaskExtension` | 无需配置参数。在 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `type: "workScheduler"`、`srcEntry: "./ets/ExpoTaskExtension.ets"`、`exported: false` 的扩展能力，同时保留上游 iOS / Android 插件修改。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_TASK_MANAGER_INVALID_INTERVAL` | `setMinimumIntervalAsync` 或 `registerTaskAsync` 传入的 `minimumInterval` 不是正有限数，或换算为毫秒后超过 `2147483647`。 |
| `ERR_TASK_MANAGER_NAME` | 底层 `TaskStore` 收到空字符串或纯空白的任务名。 |
| `ERR_TASK_MANAGER_CONFLICT` | 同名任务已被其他 `taskType`（如 `expo-background-task` 或位置任务）占用。 |
| `TypeError` / `Error` | JS 侧 `taskName` 为空或非字符串，或调用 `registerTaskAsync` 前尚未通过 `TaskManager.defineTask` 定义该任务。 |

### Permissions

本包在 HarmonyOS 上无需声明额外系统权限，仅需通过 Config Plugin 在 `module.json5` 中注册 `ExpoTaskExtension`（`type: "workScheduler"`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
