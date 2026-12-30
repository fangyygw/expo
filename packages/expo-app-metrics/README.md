# @expo-rnoh/expo-app-metrics

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-app-metrics)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-app-metrics` 的 HarmonyOS 伴生实现（原生实现与 JS 差异），基于 HarmonyOS `@kit.PerformanceAnalysisKit`（`hidebug`、`FaultLogger`）、`@kit.CoreFileKit`、`@kit.AbilityKit` 及 `@expo-rnoh/expo-modules-core` 网络 Hook 提供应用启动耗时标记、结构化日志、全局属性、JS/原生异常与崩溃采集、内存快照以及 HTTP 请求监听能力，与官方 `expo-app-metrics` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-app-metrics@57.0.25`，当前伴生包版本 `57.0.25-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-app-metrics
```

代码导入方式与上游 Expo 完全一致：

```ts
import AppMetrics, {
  AppMetricsRoot,
  AppMetricsErrorBoundary,
  NetworkRequestObserver,
  useNetworkRequestObserver,
} from 'expo-app-metrics';
```

> **自动全局错误捕获说明**：首次导入 `expo-app-metrics` 时，上游入口会自动调用幂等的 `installErrorHandler()` 包装 React Native 的 `global.ErrorUtils` 全局错误处理器；未捕获的 JS 异常会先通过 `AppMetrics.reportError()` 上报至原生侧持久化，再继续透传给原有错误处理器，不改变 React Native 默认的红屏或崩溃终止行为。

> **权限与配置说明**：本包无需配置 Config Plugin，也无需在 `module.json5` 中声明额外 HarmonyOS 权限。所有会话指标、日志与崩溃记录均持久化至应用沙箱目录 `${ability.filesDir}/expo-app-metrics/`。

## API 对照表

本伴生包在 HarmonyOS 侧注册了原生模块 `AppMetricsModule`（原生模块名 `ExpoAppMetrics`），并通过 `overlay/src/module.harmony.ts`、`overlay/src/NetworkRequestObserver.harmony.ts` 与 `overlay/src/types.harmony.ts` 接入 RNOH 的 `XMLHttpRequest` / `fetch` 网络观测桥接。

### Methods（默认导出 `AppMetrics`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `AppMetrics.markFirstRender` | `() => void` | ✅ 支持。向当前 `main` 会话写入启动指标（`category: 'appStartup'`、`name: 'timeToFirstRender'`，值为距原生模块创建时间的秒数）。同一启动周期内幂等仅记录一次；应用进入后台（`OnAppEntersBackground`）或已调用 `markInteractive()` 后停止记录，调用 `clearStoredEntries()` 可重置标记状态。 |
| `AppMetrics.markInteractive` | `(attributes?: MetricAttributes) => void` | ✅ 支持。向当前 `main` 会话写入可交互启动指标（`category: 'appStartup'`、`name: 'timeToInteractive'`，单位为秒），支持附带 `routeName` 与 `params`（自动合并全局属性，记录级字段覆盖全局）。记录后立即停止本轮启动指标采集；同一周期内仅记录一次。 |
| `AppMetrics.logEvent` | `(name: string, options?: LogEventOptions) => void` | ✅ 支持。同时向当前 `main` 会话与活跃 `foreground` 会话（若存在）追加结构化日志并持久化至 `store.json`。事件名与选项会按原生规则校验与清洗（详见下方「日志校验与存储限制」）。 |
| `AppMetrics.setGlobalAttributes` | `(attributes?: Record<string, LogAttributeValue> \| null) => void` | ✅ 支持。设置自动合并到后续 `logEvent`、启动指标及自定义指标中的全局属性（应用同等的键名/值类型过滤与 128 键上限）；传入 `null`、`undefined`、非对象或空对象时清空全局属性。 |
| `AppMetrics.clearStoredEntries` | `() => Promise<void>` | ✅ 支持。清空当前活跃 `main` / `foreground` 会话的指标、日志和崩溃报告，清除所有历史非活跃会话、`crashReports` 与 `pending-errors/` 下的待处理致命错误文件，并重置 `markFirstRender` / `markInteractive` 的启动记录标记。 |

### 内部与调试方法（`@private` / HarmonyOS 原生能力）

以下方法在上游类型中标记为 `@private`（仅供端上调试或内部调用），HarmonyOS 原生侧均已提供对应实现：

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `AppMetrics.getMainSession` | `() => Session` | ✅ 支持。同步返回进程级主会话 `Session` 共享对象（`type: 'main'`，`id` 为 UUID），同一进程生命周期内保持单例引用；模块销毁时自动写入 `endDate`。 |
| `AppMetrics.getForegroundSession` | `() => Promise<Session \| null>` | ✅ 支持。异步返回当前活跃前台会话（`type: 'foreground'`，`id` 为 `<mainSessionId>-fg-<seq>`）；应用进入后台时自动结束并返回 `null`，返回前台时创建新会话。 |
| `AppMetrics.getInactiveSessions` | `() => Promise<DebugSession[]>` | ✅ 支持。等待启动阶段异步 `FaultLogger` 崩溃摄取完成后，按最近优先顺序返回已结束的历史会话快照（含 `metrics`、`logs`、`crashReport`）。 |
| `AppMetrics.getAllCrashReports` | `() => Promise<CrashReport[]>` | ✅ 支持。等待 `FaultLogger` 摄取完成后，返回全部已持久化的崩溃报告（按最新优先，最多保留 50 条）。通过 `@kit.PerformanceAnalysisKit` 的 `FaultLogger.query(FaultType.NO_SPECIFIC)` 采集并去重，解析 Unix 信号（`SIGSEGV=11`、`SIGABRT=6`、`SIGBUS=7`、`SIGFPE=8`、`SIGILL=4`、`SIGTRAP=5`）及最多 40 帧调用栈，并按非活跃会话时间窗（含 5 秒宽限期）自动归属 `sessionId`（无法归属时为 `null`）。 |
| `AppMetrics.reportError` | `(error: { source: 'global' \| 'errorBoundary' \| 'reportedByUser'; type?: string; message: string; stacktrace?: string; componentStack?: string; isFatal: boolean }) => void` | ✅ 支持。非致命错误（`isFatal: false`）立即以 `name: 'js.exception'`、`severity: 'error'` 记录至当前活跃会话（附带 `expo.error.source`、`expo.error.is_fatal`、`exception.type`、`exception.message`、`exception.stacktrace`、`expo.error.component_stack` 属性）；致命错误（`isFatal: true`）同步写入 `pending-errors/*.json`，在下次应用启动时补录回对应会话的 `logs`（`severity: 'fatal'`）。 |
| `AppMetrics.takeMemoryUsageSnapshotAsync` | `(sessionId?: string) => Promise<MemoryUsageSnapshot>` | ✅ 支持（HarmonyOS 原生扩展方法）。基于 `hidebug.getAppNativeMemInfo()`（降级 `hidebug.getPss()`）、`hidebug.getSystemMemInfo()`、`hidebug.getNativeHeapAllocatedSize()` 采集 `{ physical, available, allocated }`（字节）；若传入非空 `sessionId`，同时向该会话写入 `memory/physical` 与 `memory/available` 两条指标。 |
| `AppMetrics.addCustomMetricToSession` | `(record: MetricInput & { sessionId?: string }) => Promise<void>` | ✅ 支持（HarmonyOS 原生扩展方法）。向指定 `sessionId`（缺省为主会话）追加自定义指标，并自动合并全局属性。 |

### Components

| 组件 / 静态方法 | 签名 / Props | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `AppMetricsRoot` | `({ children, errorBoundaryFallback }: AppMetricsRootProps) => JSX.Element` | ✅ 支持。组件挂载后在 `useEffect` 中自动调用 `AppMetrics.markFirstRender()`。仅当显式传入 `errorBoundaryFallback`（包括 `null`）时内部才会包裹 `AppMetricsErrorBoundary`；省略该属性时保持 React Native 默认错误处理行为。 |
| `AppMetricsRoot.wrap` | `<P extends Record<string, unknown>>(Component: ComponentType<P>) => ComponentType<P>` | ✅ 支持。高阶组件工具，使用 `<AppMetricsRoot>` 包裹目标根组件以自动标记首帧渲染。 |
| `AppMetricsErrorBoundary` | `React.Component<AppMetricsErrorBoundaryProps>`（`props.fallback` 支持 `ReactElement \| null \| ((props: AppMetricsErrorBoundaryFallbackProps) => ReactNode)`） | ✅ 支持。捕获子树渲染期异常并通过 `AppMetrics.reportError()` 以 `source: 'errorBoundary'`、`isFatal: false` 记录（附带 `componentStack`），随后渲染 `fallback`（函数形式提供 `{ error, resetError }` 以支持重置重试）。上报自身发生异常时会被安全吞掉，不会引发二次崩溃。 |

### Hooks

| Hook | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useNetworkRequestObserver` | `(options?: UseNetworkRequestObserverOptions) => NetworkRequestObserver` | ✅ 支持。在组件挂载时通过 `useReleasingSharedObject` 创建单个 `NetworkRequestObserver` 实例，卸载时自动 `release()` 释放原生监听槽位；`options.filter` 内容变更时调用 `setFilter()` 原地更新而不重建实例或丢失订阅；支持 `onStarted` 与 `onCompleted` 回调。 |

### Classes

#### `NetworkRequestObserver`

同时通过默认导出 `AppMetrics.NetworkRequestObserver` 与命名导出 `NetworkRequestObserver` 暴露，继承自 `SharedObject<NetworkRequestObserverEvents>`：

| 成员 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `constructor` | `new NetworkRequestObserver(filter?: NetworkRequestFilter \| null)` | ✅ 支持。分配原生 `ExpoNetworkRequestObserver` 共享对象，仅在开始监听 `requestStarted` 或 `requestCompleted` 事件后才激活网络观测钩子；在无原生类的纯 JS 测试环境中自动回退至 JS 侧 `NetworkRequestObserver` 实现。 |
| `setFilter` | `(filter: NetworkRequestFilter \| null) => void` | ✅ 支持。在原生 `ExpoNetworkRequestMonitor` 侧实时替换过滤条件（传 `null` 监听全部请求）。`hosts` 按域名精确匹配（不区分大小写，不自动匹配子域名）；`methods` 不区分大小写；空数组 `[]` 会拦截全部请求；`hosts` 与 `methods` 为逻辑与关系。已在途请求仍按开始时的匹配结果成对派发完成事件。 |
| `addListener` / `removeListener` / `removeAllListeners` | 继承自 `SharedObject` | ✅ 支持。订阅/退订 `requestStarted` 与 `requestCompleted`；当所有观察者都无活跃监听或全部释放时，自动卸载原生网络监听与 JS 侧 XHR 钩子（且不会覆盖其他工具随后安装的钩子）。 |
| `release` | `() => void` | ✅ 支持。释放原生共享对象并立即注销该观察者。 |

#### `Session`（`@private`）

继承自 `SharedObject`，不可由用户代码直接构造（调用 `new AppMetrics.Session()` 会抛出 `ERR_APP_METRICS_SESSION`），需通过 `AppMetrics.getMainSession()` 或 `AppMetrics.getForegroundSession()` 获取：

| 成员 | 类型 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `id` / `type` / `startDate` | `readonly string` / `readonly SessionType` / `readonly string` | ✅ 支持。只读快照属性，分别表示会话唯一标识、会话类型（`'main'` 或 `'foreground'`）及 ISO-8601 开始时间。 |
| `isActive` | `() => Promise<boolean>` | ✅ 支持。按实时存储状态查询会话是否尚未结束（`endDate === null`）。 |
| `getEndDate` | `() => Promise<string \| null>` | ✅ 支持。实时查询会话结束时间（ISO-8601），活跃期间返回 `null`。 |
| `getMetrics` | `() => Promise<Metric[]>` | ✅ 支持。读取该会话下记录的全部指标副本。 |
| `getLogs` | `() => Promise<LogRecord[]>` | ✅ 支持。读取该会话下记录的全部日志副本。 |
| `addMetric` | `(metric: MetricInput) => Promise<void>` | ✅ 支持。向当前会话写入自定义指标（缺省 `category` 为 `'custom'`，缺省 `timestamp` 为当前时间），并自动合并全局属性。 |

### Events（`NetworkRequestObserver`）

| 事件名 | 回调签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `requestStarted` | `(event: NetworkRequestStartedEvent) => void` | ✅ 支持。请求开始时触发，携带 `{ id, url, method, startedAt }`；URL 自动剥离用户名/密码凭据，`startedAt` 为截断到整秒的 UTC ISO-8601 时间戳。 |
| `requestCompleted` | `(event: NetworkRequestCompletedEvent) => void` | ✅ 支持。请求完成、失败、超时或取消时触发，与 `requestStarted` 共享 `id`，携带 `statusCode`、`totalDuration`（秒）、`errorDescription`、`startedAt`、`completedAt` 等字段。 |

### Types

上游导出的全部 TypeScript 类型均与 `expo-app-metrics@57.0.25` 保持一致：`AppStartupTimes`、`MemoryUsageSnapshot`、`FrameRateMetrics`、`Metric`、`MetricAttributes`、`MetricInput`、`LogSeverity`、`LogAttributeValue`、`LogRecord`、`LogEventOptions`、`SessionType`、`DebugSession`、`CrashReport`、`CallStackTree`、`CallStack`、`CallStackFrame`、`NetworkRequestStartedEvent`、`NetworkRequestCompletedEvent`、`NetworkRequestRedirect`、`NetworkRequestFilter`、`NetworkRequestObserverEvents`、`UseNetworkRequestObserverOptions`、`AppMetricsRootProps`、`AppMetricsErrorBoundaryProps`、`AppMetricsErrorBoundaryFallbackProps`、`ExpoAppMetricsModuleType`。

### 平台行为细节与差异说明

- **网络请求采集双通路与字段差异**：
  - 原生侧 `ExpoNetworkRequestMonitor` 订阅 `@expo-rnoh/expo-modules-core` 的 `addNetworkRequestListener`；若请求由原生网络 Hook 上报，可透传其提供的 `networkProtocol`、`requestBytesSent`、`responseBytesReceived` 与 `redirects`。
  - JS Overlay 按需钩住 RNOH 的 `XMLHttpRequest.prototype.__didCreateRequest`（同时覆盖 `fetch` 与 `XMLHttpRequest`），仅追踪 `http:` / `https:` 请求，自动剔除 URL 凭据且绝不读取请求/响应头或响应体；**通过该 XHR 桥接捕获的请求，`networkProtocol`、`requestBytesSent`、`responseBytesReceived` 固定为 `null`，`redirects` 固定为空数组 `[]`**，非 `load` 终止事件（`error` / `timeout` / `abort`）的 `errorDescription` 为 `'Network request <type>'`。
- **日志校验与本地存储上限**：
  - `logEvent` 会丢弃空事件名、以保留前缀 `expo.` 开头的事件名以及超过 256 字符的事件名；`body` 超过 4096 字符、`displayName` 超过 128 字符时截断并追加 `...`（`displayName` 存入属性 `expo.log.display_name`）；非法 `severity` 回退为 `'info'`；属性过滤空白键、保留键（`expo.*`、`session.id`、`event.name`）及 `NaN`/`Infinity`/函数等非合法值，超出 128 个属性时按键名排序截断。
  - 本地持久化目录为 `${ability.filesDir}/expo-app-metrics/`（`store.json` 采用临时文件原子重命名写入），默认上限为：历史非活跃会话最多保留 **30** 条、单会话 `metrics` 与 `logs` 各最多保留 **500** 条、`crashReports` 最多保留 **50** 条、已处理 `FaultLogger` 去重键最多保留 **200** 条。
- **平台自动采集范围差异**：
  - HarmonyOS 当前实现聚焦于启动标记（`timeToFirstRender` / `timeToInteractive`）、结构化日志、全局属性、异常与 `FaultLogger` 崩溃采集、内存快照、自定义指标及网络请求观测。
  - 上游类型中面向 iOS MetricKit 或 Android 专属的自动采集字段（如 `AppStartupTimes` 中的 `loadTime`/`coldLaunchTime`/`warmLaunchTime`/`bundleLoadTime`、`FrameRateMetrics` 帧率统计、`MemoryUsageSnapshot.javaHeap`、`CrashReport` 中的 Mach 异常字段 `exceptionType`/`exceptionCode`/`virtualMemoryRegionInfo`/`timestampEnd`）以及后台远端 OpenTelemetry 自动上报机制当前未在 HarmonyOS 原生侧实现。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_APP_METRICS_SESSION` | 用户代码直接调用 `new AppMetrics.Session()` 构造会话对象（应改为通过 `getMainSession()` 或 `getForegroundSession()` 获取）。 |

### Permissions

本包不需要声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
