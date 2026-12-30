# @expo-rnoh/unimodules-app-loader

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/unimodules-app-loader)

为 HarmonyOS 上的 React Native / Expo 应用提供 `unimodules-app-loader` 的 HarmonyOS 伴生原生服务实现（纯 ArkTS HAR 工具库），通过应用沙箱持久化队列与文件变更监听机制，协调 HarmonyOS `WorkSchedulerExtensionAbility` 与主应用 `UIAbility` 后台任务运行时之间的事件投递与确认，与官方 `unimodules-app-loader` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `unimodules-app-loader@57.0.2`，当前伴生包版本 `57.0.2-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生服务包说明**：本包**不提供任何公开 JS/TS 运行时 API**（`expo-module.config.json` 中 `harmony.modules` 为空数组，仅导出 ArkTS 源码 `AppLoader`）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。当项目安装 `expo-task-manager`、`expo-background-fetch`、`expo-background-task`、`expo-location` 或 `expo-notifications` 等依赖包时，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动同步匹配版本的 `@expo-rnoh/unimodules-app-loader` 至 `.expo/node_modules/`、维护 `harmony-lock.json` 并通过 autolinking 链接为原生 HAR 依赖。

仅在编写 HarmonyOS 原生后台任务模块或 `WorkSchedulerExtensionAbility` 时，才需要在 `oh-package.json5` 声明对 `@expo-rnoh/unimodules-app-loader` 的依赖，并在 `.ets` 源码中导入：

```ts
import {
  AppLoader,
  BackgroundRuntime,
  PendingWork,
} from '@expo-rnoh/unimodules-app-loader';
```

## API 对照表

原生 HAR 入口（`harmony/library/Index.ets`）导出 `AppLoader.ets` 中的全部接口与类。底层基于 `@kit.CoreFileKit`（`fileIo` 原子文件写入与目录监听 `createWatcher`）与 `@kit.ArkTS`（`util.generateRandomUUID`）。

### ArkTS 原生接口

#### 接口定义

| 接口名 | 定义 | 说明 |
| --- | --- | --- |
| `PendingWork` | `{ eventId: string; workId: number; name: string }` | 持久化在沙箱队列中的待执行后台任务记录；`eventId` 为 36 位标准 UUID，`workId` 为 `workScheduler` 任务 ID，`name` 为注册任务名。 |
| `BackgroundRuntime` | `{ wake(): void; expire(workId: number): void }` | 宿主后台运行时回调接口：`wake()` 在有新任务入队或运行时刚挂载时调用，提示消费队列；`expire(workId)` 在延迟任务超时/停止时调用。 |

#### `AppLoader`

将待投递任务持久化至 `${filesDir}/expo-pending-work/` 目录，确保 `WorkSchedulerExtensionAbility` 与主应用 `UIAbility` 在不同 ArkTS VM 或生命周期下仍能可靠传递事件，且仅在执行方显式确认后移除记录。

| 成员 | 签名 | 实现说明 |
| --- | --- | --- |
| `constructor` | `(filesDir: string)` | 绑定队列目录 `${filesDir}/expo-pending-work`，若目录不存在则通过 `fs.mkdirSync(dir, true)` 递归创建。 |
| `attach` | `(runtime: BackgroundRuntime) => void` | 将 `runtime` 注册至模块静态表 `Map<string, BackgroundRuntime>`（按队列目录索引，若已有旧监听先取消）；通过 `fs.createWatcher(this.dir, 0x80, ...)` 监听目录内的原子移入事件（`.json` 文件就绪且仍为当前活跃运行时即调用 `runtime.wake()`），并在绑定完成时立即调用一次 `runtime.wake()` 以补发历史积压任务。 |
| `detach` | `(runtime: BackgroundRuntime) => void` | 停止当前实例的文件监听器；若静态注册表中对应目录仍指向该 `runtime`，则移除绑定。 |
| `enqueue` | `(workId: number, name: string) => void` | 入队一条周期性后台任务。若队列中已存在相同 `workId` 与 `name` 的未确认项，则合并去重不重复写盘；否则生成随机 UUID 作为 `eventId`，先写入 `${eventId}.tmp` 并调用 `fs.fsyncSync` 刷盘后原子重命名为 `${eventId}.json`（触发跨 VM 文件监听），最后若同进程已绑定 `runtime` 则立即调用 `runtime.wake()`。 |
| `stop` | `(workId: number) => void` | 通知当前目录已绑定的 `BackgroundRuntime` 触发 `expire(workId)`（供系统 `WorkSchedulerExtensionAbility` 回调任务超时/终止时使用）。 |
| `pending` | `() => PendingWork[]` | 遍历队列目录中符合 `/^[\da-f-]{36}\.json$/i` 的文件，读取 JSON 并校验 `item.eventId + '.json' === name` 后返回待处理列表；若文件在列举与读取之间被并发消费删除则自动跳过。 |
| `acknowledge` | `(eventId: string) => void` | 校验 `eventId` 符合 36 位 UUID 格式后删除 `${eventId}.json`；格式不合法或文件已不存在时静默忽略。 |

### 平台行为与上游差异说明

- 上游 iOS `UMAppLoader` 通过 `UMAppLoaderProvider` / `UMAppLoaderInterface` 协议允许在后台拉起无头应用实例；HarmonyOS 伴生包改为面向 `@expo-rnoh/expo-task-manager` 设计的沙箱持久化事件队列与跨 VM 唤醒机制。
- 当主应用仍在运行时，延迟任务通过原子重命名触发 `fs.createWatcher` 立即唤醒 `BackgroundRuntime` 执行；若主应用进程已被系统回收，事件将持久保留在沙箱目录中待下次应用启动挂载 `TaskStore` 时补发，**未实现进程回收后的独立无头 JS 运行时冷启动**。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（仅访问应用自有沙箱 `filesDir`，`harmony/library/src/main/module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
