# @expo-rnoh/expo-observe

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-observe)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-observe` 的 HarmonyOS 伴生实现（原生 HAR 模块），注册原生模块 `ExpoObserve` 提供集成配置管理与事件通知，并与 `@expo-rnoh/expo-app-metrics` 协同完成启动耗时、路由交互耗时、结构化日志、全局属性与异常捕获等本地可观测性采集，与官方 `expo-observe` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-observe@57.0.29`，当前伴生包版本 `57.0.29-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`（含上游依赖的 `expo-app-metrics` 对应伴生包）。

```bash
npx expo install expo-observe
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  Observe,
  ObserveRoot,
  ObserveErrorBoundary,
  ObserveInteractiveMarker,
  useObserve,
  AppMetrics,
} from 'expo-observe';

// 可选：使用 @react-navigation/native 集成时从子路径导入
import {
  ObserveNavigationContainer,
  ObserveNavigationProvider,
} from 'expo-observe/integrations/react-navigation';
```

## API 对照表

原生层注册模块 `ExpoObserve`（`ObserveModule`），暴露 `setBundleDefaults`、`configure`、`getIntegrations`、`dispatchEvents` 以及 `'configure'` 事件；上游 `Observe` 导出为围绕原生模块的 `Proxy`，自动将 `logEvent`、`markFirstRender`、`markInteractive`、`setGlobalAttributes` 等采集方法透传至 `@expo-rnoh/expo-app-metrics` 执行本地持久化。

### 主入口 `expo-observe`

#### `Observe`（命名导出 `Observe`、已废弃的默认导出 `default` 及 `ObserveModule` 类）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `Observe.configure` | `(config: ObserveConfig) => void` | ⚠️ 部分支持。JS 层按 `config.integrations` 初始化 `expo-router` 或 `@react-navigation/native` 集成（两者同时开启时仅启用 `expo-router` 并输出警告），随后调用原生 `configure` 保存 `integrations` 并派发 `'configure'` 事件。远端派发控制字段（`environment`、`dispatchingEnabled`、`dispatchInDebug`、`sampleRate`）当前不在 HarmonyOS 原生侧执行远端发送逻辑。 |
| `Observe.getIntegrations` | `() => ObserveIntegrationsConfig` | ✅ 支持。同步返回原生模块当前保存的 `integrations` 配置对象（调用 `configure` 前返回空对象 `{}`）。 |
| `Observe.registerIntegration` | `<K extends keyof ObserveIntegrationsConfig>(name: K, callback: (config: ObserveIntegrationsConfig[K]) => void) => void` | ⚠️ 支持（注意调用顺序）。上游实现检测到 `getIntegrations()` 返回真值时会立即检查对应键并直接返回，不再挂载 `'configure'` 监听；由于 HarmonyOS 原生 `getIntegrations()` 初始即返回 `{}`，请确保在 `Observe.configure(...)` 之后调用 `registerIntegration`，或直接通过 `Observe.addListener('configure', ...)` 监听配置变更。 |
| `Observe.dispatchEvents` | `() => Promise<void>` | ❌ 未实现远端传输。HarmonyOS 尚未配置 EAS Observe 远端上报通道，调用固定拒绝并抛出 `ERR_OBSERVE_TRANSPORT`。 |
| `Observe.logEvent` | `(name: string, options?: LogEventOptions) => void` | ✅ 支持。经由 `Proxy` 透传至 `AppMetrics.logEvent`，写入本地会话存储。 |
| `Observe.reportError` | `(error: unknown) => void` | ✅ 支持。将 `Error` 或任意抛出值归一化为 `{ type?, message, stacktrace? }` 后调用 `AppMetrics.reportError({ source: 'reportedByUser', isFatal: false, ... })`；内部捕获异常，不会导致调用方二次崩溃。 |
| `Observe.markFirstRender` | `() => void` | ✅ 支持。经由 `Proxy` 透传至 `AppMetrics.markFirstRender`。 |
| `Observe.markInteractive` | `(attributes?: MetricAttributes) => void` | ✅ 支持。经由 `Proxy` 透传至 `AppMetrics.markInteractive`（启用路由集成时推荐优先使用 `useObserve().markInteractive` 以自动填充路由名）。 |
| `Observe.setGlobalAttributes` | `(attributes?: ObserveAttributes \| null) => void` | ✅ 支持。经由 `Proxy` 透传至 `AppMetrics.setGlobalAttributes`。 |
| `Observe.setBundleDefaults`（`@internal`） | `(defaults: { environment: string; isJsDev: boolean }) => void` | ✅ 支持。首次导入 `expo-observe` 时自动调用；原生在 `defaults.environment` 为非空字符串时将其缓存于内存。 |

#### 重导出对象 `AppMetrics`

| 导出项 | 说明 |
| --- | --- |
| `AppMetrics` | 直接重导出 `expo-app-metrics` 默认导出（含 `markFirstRender`、`markInteractive`、`logEvent`、`setGlobalAttributes`、`clearStoredEntries`、`NetworkRequestObserver` 等），完整 HarmonyOS 行为说明请参阅 `@expo-rnoh/expo-app-metrics`。 |

#### Components

| 组件 / 静态方法 | 签名 / Props | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ObserveRoot` | `({ children, errorBoundaryFallback, ...props }) => JSX.Element` | ✅ 支持。内部包裹 `AppMetricsRoot` 与 `ObserveProvider`（启用 `expo-router` 导航追踪上下文），自动记录首帧渲染，并可通过 `errorBoundaryFallback` 启用根级错误边界。 |
| `ObserveRoot.wrap` | `<P extends Record<string, unknown>>(Component: ComponentType<P>) => ComponentType<P>` | ✅ 支持。高阶组件工具，使用 `<ObserveRoot>` 包裹目标根组件。 |
| `ObserveErrorBoundary` | 直接重导出 `AppMetricsErrorBoundary`（支持 `fallback` 属性） | ✅ 支持。捕获子树渲染异常并通过 `AppMetrics.reportError` 以 `source: 'errorBoundary'` 记录后渲染回退 UI。 |
| `ObserveInteractiveMarker` | `(props: { params?: Record<string, unknown> }) => null` | ✅ 支持。声明式一次性 TTI 标记组件：首次挂载时调用 `useObserve().markInteractive({ params })` 并渲染 `null`；后续修改 `params` 不会重复触发（开发模式下输出告警）。 |

#### Hooks

| Hook | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useObserve` | `() => { markInteractive: (attributes?: MetricAttributes) => void }` | ✅ 支持。按已初始化的路由集成优先级（`expo-router` > `@react-navigation/native` > `AppMetrics.markInteractive`）返回 `markInteractive` 函数；请确保在页面挂载前完成 `Observe.configure(...)`，避免运行中切换集成状态。 |

#### Events

| 事件名 | 载荷类型 | HarmonyOS 行为 |
| --- | --- | --- |
| `configure` | `{ integrations: ObserveIntegrationsConfig }` | ✅ 支持。每次调用 `Observe.configure(...)` 时由原生 `ObserveModule` 派发。 |

### 子入口 `expo-observe/integrations/react-navigation`

| API | 种类 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `isReactNavigationInstalled` | `boolean` | ✅ 支持。指示当前工程是否成功解析 `@react-navigation/native`。 |
| `initReactNavigationIntegration` | `(config?: boolean \| ObserveNavigationIntegrationConfig) => void` | ✅ 支持。启用 React Navigation 导航埋点集成并保存 `filteredParams` 等过滤配置。 |
| `isReactNavigationInitialized` | `() => boolean` | ✅ 支持。查询 React Navigation 集成是否已初始化。 |
| `ObserveNavigationContainer` | `ForwardRefExoticComponent<ObserveNavigationContainerProps>` | ✅ 支持。替代默认 `<NavigationContainer>`，内部创建并透传 `navigationRef` 并包裹 `<ObserveNavigationProvider>` 以记录页面跳转与 TTI 指标。 |
| `ObserveNavigationProvider` | `({ navigationRef, children }: ObserveNavigationProviderProps) => JSX.Element` | ✅ 支持。适用于 React Navigation 静态配置等无法直接替换容器的场景，通过外部传入的 `navigationRef` 订阅路由状态变化。 |
| `ObserveReactNavigationIntegrationContext` | `React.Context<ReactNavigationIntegrationContextValue \| null>` | ✅ 支持。向子树提供导航指标计时存储上下文。 |
| `useObserveForReactNavigation` | `() => ((attributes?: MetricAttributes) => void) \| null` | ✅ 支持。结合当前路由信息上报 `AppMetrics.markInteractive` 与路由级 TTI；未初始化集成时返回 `null`。 |

### Types

主入口与子入口导出的全部类型声明均与 `expo-observe@57.0.29` 一致：`ObserveAttribute`、`ObserveAttributes`、`ObserveConfig`、`ObserveNavigationIntegrationConfig`、`ObserveIntegrationsConfig`、`ObserveModule`、`ObserveModuleEvents`、`ObserveErrorBoundaryProps`、`ObserveErrorBoundaryFallbackProps`、`ObserveInteractiveMarkerProps`、`ObserveNavigationContainerProps`、`ObserveNavigationProviderProps`。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_OBSERVE_TRANSPORT` | 调用 `Observe.dispatchEvents()` 时触发（HarmonyOS 尚未配置远端 Telemetry 上报传输层，错误信息为 `No telemetry transport configured for HarmonyOS`）。 |

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
