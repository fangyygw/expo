# @expo-rnoh/expo-modules-core

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-modules-core) | [官方文档](https://docs.expo.dev/modules/overview/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-modules-core` 的 HarmonyOS 伴生实现（原生实现与 JS 差异适配），与官方 `expo-modules-core` 配套使用。本包提供基于 RNOH 的 C++ JSI/NAPI/Fabric 核心运行时（`ExpoModulesRuntime`、`ExpoPackage`、`ExpoSurface`）、ArkTS 声明式原生模块框架（`ModuleDefinition`、`SharedObject`/`SharedRef`、`ExpoPermissions`、`ExpoMedia` 等）以及 HarmonyOS JS 适配层。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-modules-core@57.0.26`，当前伴生包版本 `57.0.26-oh.10`）。本包包含原生 HAR（`expo_modules_core`，依赖 `@rnoh/react-native-openharmony@0.86.2`），运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可（通常已随 `expo` 自动引入），Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-modules-core
```

JS/TS 代码导入方式与上游 Expo 完全一致：

```ts
import {
  Platform,
  EventEmitter,
  NativeModule,
  SharedObject,
  SharedRef,
  requireNativeModule,
  requireOptionalNativeModule,
  requireNativeViewManager,
  useReleasingSharedObject,
  uuid,
  reloadAppAsync,
} from 'expo-modules-core';
```

### HarmonyOS 工程集成说明

- **自动链接（Autolinking）**：执行 `expo prebuild -p harmony` 时，`expo-modules-autolinking` 会自动生成继承自 `ExpoPackage` 的 `ExpoModulesProvider.ets` 与 `ExpoContent.ets`，并将 C++ `rnoh::ExpoPackage` 与 `ExpoSurface` 注册到 RNOH 实例中。
- **Ability 生命周期与深链转发**：`@expo-rnoh/expo` 内置的 `ExpoRoot` 会在 `UIAbility` 的 `onCreate` / `onNewWant` 中自动调用 `dispatchExpoWant(context, want)` 与 `dispatchExpoURL(context, uri)`，将鸿蒙 `Want` 与深链 URL 分发给所有已注册的 Expo 原生模块。
- **Worklets UI 运行时（可选）**：若需调用 `installOnUIRuntime(uiRuntimeHolder)` 在 UI Worklet 线程中访问 Expo 模块与 `SharedObject`，需在工程中安装并链接 `react-native-worklets` 及其 RNOH 适配包，并在原生 CMake 构建中启用 `EXPO_WITH_WORKLETS` 宏定义。
- **原生模块开发引用**：编写 HarmonyOS 原生 Expo 模块时，可在模块 HAR 的 `oh-package.json5` 中依赖 `@expo-rnoh/expo-modules-core`（或在 C++ 中引入 `ExpoCppRegistry.h` / `ExpoJSIValue.h`），通过 ArkTS `Module` + `ModuleDefinition` DSL 或 C++ `AutoRegisterCppRuntimeInstaller` 接入。

## API 对照表

### 全局运行时（`globalThis.expo` / `ExpoGlobal`）

首次调用 `requireNativeModule`、`requireNativeViewManager`、`EventEmitter`、`SharedObject` 等入口时，JS 适配层 `ensureNativeModulesAreInstalled.harmony.ts` 会通过 RNOH TurboModule `ExpoModulesCore.installModules()` 在 JSI 运行时中挂载 `globalThis.expo`。

| API | 签名 / 类型 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `expo.modules` | `Record<string, any>` | 原生 Expo 模块注册表 | 由 C++ `ExpoModulesHostObject` + `expo::LazyObject` 按需懒加载各模块实例，挂载常量、属性、同步/异步方法、类及 `ViewPrototypes`；禁止覆写模块属性（抛出 `RuntimeError`） |
| `expo.EventEmitter` | `typeof EventEmitter` | 事件派发基类 | 使用上游通用 C++ JSI `expo::EventEmitter` 实现 |
| `expo.NativeModule` | `typeof NativeModule` | 原生模块基类 | 使用上游通用 C++ JSI `expo::NativeModule` 实现，桥接模块级事件监听生命周期（`__expo_onStartListeningToEvent` / `__expo_onStopListeningToEvent` -> ArkTS `observe`） |
| `expo.SharedObject` | `typeof SharedObject` | 跨 JS/原生共享对象基类 | 使用上游通用 C++ JSI `expo::SharedObject`，绑定 GC 终结器与 `release()` 自动释放 ArkTS 侧实例；额外挂载静态方法 `__resolveInWorklet(id)` 支持跨 Worklet 解析 |
| `expo.SharedRef` | `typeof SharedRef` | 原生引用包装基类 | 使用上游通用 C++ JSI `expo::SharedRef`，自动定义只读属性 `nativeRefType` |
| `expo.cacheDir` | `string \| undefined` | 应用缓存目录路径 | 读取 `UIAbilityContext.cacheDir` |
| `expo.documentsDir` | `string \| undefined` | 应用文档/文件目录路径 | 读取 `UIAbilityContext.filesDir` |
| `expo.expoModulesCoreVersion` | `{ version: string; major: number; minor: number; patch: number } \| undefined` | 核心库版本信息 | 读取 ArkTS `Registry.coreVersion()` 并解析主/次/修订版本号 |
| `expo.uuidv4()` | `() => string` | 生成随机 UUID v4 | C++ JSI 原生实现，通过系统 `getrandom()`（降级 `/dev/urandom`）生成 RFC 4122 v4 字符串 |
| `expo.uuidv5(name, namespace)` | `(name: string, namespace: string) => string` | 生成基于命名空间的 UUID v5 | 由 `ensureNativeModulesAreInstalled.harmony.ts` 挂载纯 JS RFC 4122 SHA-1 实现（`./uuid/index.web`） |
| `expo.getViewConfig(moduleName, viewName?)` | `(moduleName: string, viewName?: string) => ViewConfig \| null` | 查询原生视图静态配置 | 返回 ArkTS 模块 `views` 注册的 `{ validAttributes, directEventTypes, commands }`；未注册返回 `null` |
| `expo.reloadAppAsync(reason)` | `(reason: string) => Promise<void>` | 重载当前 JS Bundle | 调用 React Native `DevSettings.reload()`；`reason` 参数在 HarmonyOS 侧会被忽略 |
| `expo.installOnUIRuntime(uiRuntimeHolder)` | `(uiRuntimeHolder: object) => void` | 在 Worklets UI 运行时安装 `globalThis.expo` | 编译期开启 `EXPO_WITH_WORKLETS` 且存在 `react-native-worklets` 时，通过 `WorkletCallInvoker` 在 UI `WorkletRuntime` 中安装核心绑定（重复调用幂等）；未开启时抛出 `JSError` |
| `expo.router` | `{ navigationEvents, currentPathname, currentParams }` | 路由运行期状态（可选） | 非 `expo-modules-core` 自身挂载，由 `expo-router` 在运行时动态挂载到 `globalThis.expo` |

### 模块加载与视图管理（Methods）

| API | 签名 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `requireNativeModule` | `<ModuleType = any>(moduleName: string) => ModuleType` | 获取指定名称的原生模块，不存在则抛错 | 触发 `ensureNativeModulesAreInstalled()` 后优先从 `globalThis.expo.modules` 加载，其次回退至 `NativeModulesProxy` / `TurboModuleRegistry` |
| `requireOptionalNativeModule` | `<ModuleType = any>(moduleName: string) => ModuleType \| null` | 获取指定名称的原生模块，不存在返回 `null` | 同上，缺失时返回 `null` |
| `requireNativeViewManager` | `<P = any>(moduleName: string, viewName?: string) => React.ComponentType<P>` | 获取原生视图的 React 组件包装器 | 由 `overlay/src/NativeViewManagerAdapter.harmony.tsx` 实现：内部渲染 RNOH Fabric `ExpoSurface` 组件，自动序列化属性（提取 `SharedObject` ID、调用 `toJSON()`）、路由 `onExpoEvent` 回调，并通过 `useImperativeHandle` 在 `ref` 上挂载 `__expo_view_id__`、`getNativeRef()` 及 `ViewPrototypes` 异步视图命令；未注册视图输出告警并回退渲染普通 `View` |
| `registerWebModule` | `<EventsMap, ModuleType>(moduleImplementation: ModuleType, moduleName: string) => ModuleType` | 注册 JS/Web 模块单例至 `globalThis.expo.modules` | 使用上游纯 JS 实现（注意：若同名模块已由原生 `ExpoModulesHostObject` 暴露，则直接返回已注册实例） |
| `reloadAppAsync` | `(reason?: string) => Promise<void>` | 重载应用（不拉取新更新） | 委托调用 `globalThis.expo?.reloadAppAsync(reason)`（底层执行 `DevSettings.reload()`） |
| `installOnUIRuntime` | `(uiRuntimeHolder: object) => void` | 在 Worklets UI 运行时安装 Expo Modules | 委托调用 `globalThis.expo?.installOnUIRuntime(uiRuntimeHolder)` |
| `NativeModulesProxy` | `Record<string, ProxyNativeModule>`（`@deprecated`） | 旧版 Unimodules 代理对象 | HarmonyOS 上无旧版 `NativeModules.NativeUnimoduleProxy`，默认为空对象 `{}`；请改用 `requireNativeModule` |

### 核心基类（Classes）

| 类名 | 主要成员 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `EventEmitter<TEventsMap>` | `addListener(eventName, listener)`、`removeListener(eventName, listener)`、`removeAllListeners(eventName)`、`emit(eventName, ...args)`、`listenerCount(eventName)`、`startObserving?`、`stopObserving?` | 同步事件派发器基类 | C++ JSI 原生实现，行为与 iOS / Android 一致 |
| `NativeModule<TEventsMap>` | 继承 `EventEmitter`；`ViewPrototypes?` | 原生模块基类 | 首个/最后一个监听器变更时同步通知 ArkTS `Registry.observe(moduleName, eventName, active)`；模块发出的事件经 NAPI 回调异步派发至 JS 线程 |
| `SharedObject<TEventsMap>` | 继承 `EventEmitter`；`release(): void` | 跨语言原生共享对象 | 支持构造函数、实例属性（getter/setter）、同步/异步实例方法与静态方法、对象级事件监听与派发；支持 `setExternalMemoryPressure` 汇报内存压力；调用 `release()` 或 JS GC 回收时自动触发 ArkTS `releaseObject` -> `sharedObjectDidRelease()` / `deallocate()`；已释放后继续访问将抛出/拒绝 `ERR_SHARED_OBJECT_RELEASED` |
| `SharedRef<TNativeRefType, TEventsMap>` | 继承 `SharedObject`；`readonly nativeRefType: string` | 跨模块传递原生对象引用的共享对象 | 在不同原生模块间传递 ArkTS `SharedRef<RefType>` 实例（例如图像/媒体引用），无需序列化落盘 |
| `LegacyEventEmitter` | `addListener`、`removeAllListeners`、`removeSubscription`、`emit`（`@deprecated`） | 旧版事件订阅适配器 | 若传入对象包含 `__expo_module_name__`（新架构原生模块），构造函数直接返回该模块本身；否则包装 React Native `NativeEventEmitter` |

### Hooks

| Hook | 签名 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `useReleasingSharedObject` | `<T extends SharedObject>(factory: () => T, dependencies: DependencyList) => T` | 创建 `SharedObject` 并在依赖变更或组件卸载时自动调用 `release()` | 使用上游 React Hook 实现，配合 HarmonyOS `SharedObject.release()` 正常回收原生资源 |
| `useReleasingSharedObjectWithLifecycle` | `<T extends SharedObject>(lifecycle: ReleasingSharedObjectLifecycle<T>, dependencies: DependencyList) => T` | 支持 `shouldRecreate`、`update`（支持异步并延迟释放至完成）与自定义 `release` 回调的精细生命周期管理 | 使用上游 React Hook 实现，行为与 iOS / Android 一致 |

### 工具函数与对象（`Platform` / `uuid` / 权限 / 引用）

| API | 签名 / 成员 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `Platform` | `OS`、`select(specifics)`、`isDOMAvailable`、`canUseEventListeners`、`canUseViewport`、`isAsyncDebugging` | 平台探测与条件选择工具 | 由 `overlay/src/Platform.ts` 扩展：`PlatformSelectOSType` 增加 `'harmony'`；在 HarmonyOS 上 `Platform.OS` 为 `'harmony'`，`Platform.select({ harmony, native, default })` 优先命中 `harmony`，其次 `native` / `default`；浏览器 DOM 标志均为 `false` |
| `uuid` | `uuid.v4()`、`uuid.v5(name, namespace)`、`uuid.namespace`（`Uuidv5Namespace`：`dns` / `url` / `oid` / `x500`） | UUID v4/v5 生成器 | `uuid.v4()` 调用 C++ JSI 原生 `expo.uuidv4()`；`uuid.v5()` 支持 UUID 字符串或 16 字节数组命名空间，调用 `expo.uuidv5()`（纯 JS SHA-1 实现） |
| `createPermissionHook` | `<P extends PermissionResponse, O extends object>(methods) => (options?) => [P \| null, request, get]` | 为各模块生成统一权限 Hook 的工厂函数 | 使用上游纯 JS 实现，适配各 HarmonyOS 模块通过 `ExpoPermissions` 返回的 `PermissionResponse` |
| `createSnapshotFriendlyRef` | `<T>() => RefObject<T \| null>` | 创建测试快照友好的 React Ref（序列化为 `[React.ref]`） | 使用上游纯 JS 实现 |

### 错误类（Errors）

| 类名 | 签名 / 属性 | 说明 | HarmonyOS 实现与行为 |
| --- | --- | --- | --- |
| `CodedError` | `new CodedError(code: string, message: string)`；`code: string`、`info?: any` | 带标准错误码的 Expo 通用错误基类 | 使用上游 JS 实现；原生层抛出的 `ExpoError` 经 C++ `extractNapiError` 与 `makeJSIError` 转换为带 `code` 属性的 JS `Error` |
| `UnavailabilityError` | `new UnavailabilityError(moduleName: string, propertyName: string)`（继承 `CodedError`） | 表示某模块或属性在当前平台不可用 | 使用上游 JS 实现，`code` 固定为 `'ERR_UNAVAILABLE'` |

### 类型与枚举（Types & Enums）

| 名称 | 类型 / 成员 | 说明 |
| --- | --- | --- |
| `PermissionStatus` | `GRANTED = 'granted'`、`UNDETERMINED = 'undetermined'`、`DENIED = 'denied'` | 通用权限状态枚举，与 ArkTS `ExpoPermission.status` 返回值完全对齐 |
| `PermissionExpiration` | `'never' \| number` | 权限过期时间（HarmonyOS 当前返回 `'never'`） |
| `PermissionResponse` | `{ status: PermissionStatus; expires: PermissionExpiration; granted: boolean; canAskAgain: boolean }` | 标准权限查询/申请返回结构 |
| `PermissionHookOptions<Options>` | `{ get?: boolean; request?: boolean } & Options` | `createPermissionHook` 生成 Hook 的入参类型 |
| `EventSubscription` / `EventsMap` | `{ remove(): void }` / `Record<string, (...args: any[]) => void>` | 事件订阅句柄与事件映射表类型 |
| `ProxyNativeModule` | `{ addListener?; removeListeners? } & Record<string, any>` | 旧版代理模块类型 |
| `TypedArray` 相关类型 | `IntBasedTypedArray`、`UintBasedTypedArray`、`FloatBasedTypedArray`、`TypedArray` | 二进制视图联合类型；C++ `ExpoJSIValue` 支持 `ArrayBuffer`、`DataView` 及全部 11 种标准 `TypedArray`（含 `BigInt64Array` / `BigUint64Array`）在 JSI 与 NAPI 间双向零损拷贝转换 |
| `ReleasingSharedObjectLifecycle<T>` / `ReleasingSharedObjectLifecycleContext` | `{ factory, shouldRecreate?, update?, release? }` / `{ previousDependencies, dependencies }` | `useReleasingSharedObjectWithLifecycle` 生命周期配置类型 |
| `ExpoGlobal` / `ExpoProcess` / `ExpoProcessEnv` / `ExpoDomWebView` | 全局类型声明 | 声明 `globalThis.expo`、`process.env.EXPO_OS` 等全局类型 |

### 子路径导出与 HarmonyOS 专属 JS 适配

| 子路径 / Overlay 文件 | 导出内容 | 说明 |
| --- | --- | --- |
| `expo-modules-core/types` | `EventEmitter`、`SharedObject`、`SharedRef`、`NativeModule` 与全局类型 | 纯类型导入入口，行为与上游一致 |
| `expo-modules-core/src/uuid` | `default` (`uuid`) | 独立 UUID 子路径入口 |
| `expo-modules-core/src/polyfill/dangerous-internal` | `installExpoGlobalPolyfill` 与全局类型 | 内部 Polyfill 入口 |
| `expo-modules-core/src/HarmonyPlayer`（HarmonyOS Overlay） | `createHarmonyPlayerBase(name)`、`type HarmonyPlayer`、`type PlayerSource` | 供 `@expo-rnoh/expo-video` 与 `@expo-rnoh/expo-audio` 复用的 HarmonyOS 播放器 JS 基类，封装 `NativePlayer` `SharedObject`、播放控制、音轨/字幕轨切换、缓冲与直播状态、音频采样、锁屏 `AVSession` 与后台播放同步 |
| `overlay/src/NativeViewManagerAdapter.harmony.tsx` | `requireNativeViewManager`、`serializePropValue` | HarmonyOS 专属原生视图适配器，基于 `ExpoSurface` 桥接属性、事件与视图命令 |
| `overlay/src/Platform.ts` | `Platform`、`PlatformSelectOSType`、`PlatformSelect` | 扩展 `'harmony'` 平台选择支持 |
| `overlay/src/ensureNativeModulesAreInstalled.harmony.ts` | `ensureNativeModulesAreInstalled` | 初始化 `ExpoModulesCore` TurboModule 并挂载 `expo.uuidv5` 与 `expo.reloadAppAsync` |

### ArkTS 原生模块开发接口（`@expo-rnoh/expo-modules-core` HAR）

原生 HAR 入口 [Index.ets](harmony/library/Index.ets) 导出完整的 ArkTS 原生模块开发框架，供所有 `@expo-rnoh/*` 原生模块与业务自定义鸿蒙模块使用：

| 分组 | 源文件 | 主要导出 API | 功能与底层 HarmonyOS Kit |
| --- | --- | --- | --- |
| 声明式模块 DSL | `ModuleDefinition.ets` | `Module`、`ModuleDefinition`、`Name`、`Constant`、`Constants`、`Property`、`Function` / `Function1`–`Function5` / `TypedFunction1`–`TypedFunction3`、`AsyncFunction` / `AsyncFunction1`–`AsyncFunction5` / `TypedAsyncFunction1`–`TypedAsyncFunction3`、`Class`、`Constructor` / `Constructor1`–`Constructor3` / `TypedConstructor1`–`TypedConstructor2`、`StaticFunction` / `StaticFunction1`–`StaticFunction2`、`StaticAsyncFunction` / `StaticAsyncFunction1`–`StaticAsyncFunction2`、`View`、`Prop`、`Props`、`Events`、`OnCreate`、`OnDestroy`、`OnStartObserving`、`OnStopObserving`、`OnAppBecomesActive`、`OnAppEntersForeground`、`OnAppEntersBackground`、`OnWant`、`OnURL`、`isInsideModuleDefinition` | 提供与 Swift / Kotlin 风格一致的声明式模块、原生类与视图定义 DSL |
| 模块容器与事件桥 | `ExpoModule.ets`、`ExpoPackage.ets` | `ExpoModule`、`ExpoModuleContext`、`ExpoPackage`（继承 `RNOHPackage`）、`ExpoResources`、`ExpoViewConfig`、`ExpoPropertyDefinition`、`ExpoClassDefinition`、`ExpoViewEventPayload`、`ExpoViewStatePayload`、`dispatchExpoWant`、`dispatchExpoURL`、`emitExpoViewEvent`、`updateExpoViewState`、`rawAssetPath`、`resourcesByAbility`、`sharedObjectsByAbility` | 负责注册 `ExpoModulesCore` `UITurboModule`、同步 RNOH 前后台生命周期（`FOREGROUND` / `BACKGROUND`）、分发 `Want` 与 URL、派发视图事件与更新 `ExpoSurface` 布局状态、管理字体注册与 `I18nManager` RTL 能力 |
| 共享对象与错误 | `SharedObject.ets` | `SharedObject`、`SharedRef<RefType>`、`SharedObjectRegistry`、`SharedObjectMetadata`、`SharedObjectHostContext`、`SharedObjectEventEmitter`、`IdAllocator`、`ExpoError` | 管理 ArkTS 侧共享对象 ID 分配、生命周期钩子（`sharedObjectDidRegister` / `sharedObjectDidRelease` / `deallocate`）、内存压力汇报及对象级事件派发 |
| 参数与类型校验 | `ExpoArgs.ets`、`ExpoTypes.ets` | `requireString` / `optionalString`、`requireNumber` / `optionalNumber`、`requireBoolean` / `optionalBoolean`、`requireBytes`、`requireArray`、`optionalRecord`；`ExpoTypeConverter`、`StringType`、`NumberType`、`IntType`、`BooleanType`、`BytesType`、`ArrayType`、`OptionalType`、`NullableType`、`RecordMapType`、`SharedObjectType`、`Either` / `EitherType`、`EitherOfThree` / `EitherOfThreeType`、`EnumerableType`、`NumericEnumerableType`、`RecordSchema` | 为 ArkTS 严格静态类型提供运行时参数校验、嵌套对象反序列化与联合/枚举类型转换，校验失败统一抛出 `ExpoError('ERR_INVALID_ARGUMENT', ...)` |
| 权限工具 | `ExpoPermissions.ets` | `ExpoPermissions`（`check(name)`、`request(names)`）、`ExpoPermission` | 封装 `@kit.AbilityKit` 的 `abilityAccessCtrl.createAtManager()`，提供与 Expo 规范一致的 `granted` / `status` / `canAskAgain` / `expires` 结果对象 |
| 共享媒体播放基础 | `ExpoMedia.ets`、`PlaybackSession.ets` | `ExpoPlayer`（继承 `SharedObject`）、`bindPlayer`、`MediaSource`、`MediaCache`、`PlaybackObserver`（内部协同 `PlaybackSession`） | 基于 `@kit.MediaKit`（`media.AVPlayer`）、`@kit.CoreFileKit`（`fileIo` / `fileUri`）、`@kit.AVSessionKit`（`AVSession` 锁屏播控）与 `@kit.BackgroundTasksKit`（`MODE_AUDIO_PLAYBACK` 后台长时任务）提供音视频共享播放内核，支持网络流（含自定义请求头）、`rawfile`/`asset`、`file://`/`datashare://`、音字幕轨切换、缓冲监测及音频振幅采样 |
| 网络观测钩子 | `ExpoNetworkHooks.ets` | `EXPO_APP_METRICS_SKIP_HEADER`、`ExpoNetworkRedirect`、`ExpoNetworkRequestStarted`、`ExpoNetworkRequestCompleted`、`ExpoNetworkRequestListener`、`addNetworkRequestListener`、`removeNetworkRequestListener`、`hasNetworkRequestListeners`、`notifyNetworkRequestStarted`、`notifyNetworkRequestCompleted` | 供网络请求模块与性能观测模块（如 `expo-observe`）解耦订阅原生网络请求开始/完成事件 |

### C++ 运行时与 Fabric 组件

| 组件 / 模块 | 源文件 | 说明 |
| --- | --- | --- |
| `rnoh::ExpoPackage` 与 `ExpoModulesCore` TurboModule | `ExpoPackage.h`、`ExpoModulesRuntime.h/.cpp` | 注册 `ExpoModulesCore` TurboModule（提供 `installModules`、`uuid`、`releaseObject`、`observe`），实现 JSI ↔ NAPI ↔ ArkTS 的同步/异步调用、Promise 生命周期守卫、对象弱引用缓存与销毁清理 |
| JSI / NAPI 值编解码 | `ExpoJSIValue.h/.cpp` | 支持基础类型、对象、数组、`BigInt`（转字符串）、`toJSON()`、`SharedObject` 引用及二进制缓冲（`ArrayBuffer`、`DataView`、全部 `TypedArray`）的双向转换，最大嵌套深度限制为 `64` |
| `ExpoCppRegistry` | `ExpoCppRegistry.h` | 提供 `ExpoCppRegistry::instance()` 与 `AutoRegisterCppRuntimeInstaller`，供纯 C++ 原生模块（如 `expo-gl`、`expo-sqlite`）在 `installModules()` 时自动注入 JSI 绑定 |
| Fabric 组件 `ExpoSurface` | `ExpoSurface.h` | 所有 Expo HarmonyOS 原生视图的统一 Fabric 承载组件，支持 `expoName`、`expoProps`、`expoViewId` 属性与 `onExpoEvent`（`topExpoEvent`）事件回传，并支持从 ArkTS 通过 `updateExpoViewState` 反向更新 Yoga 节点测量尺寸（`width`/`height`/`styleWidth`/`styleHeight`） |
| Fabric 遮罩组件 `ExpoMaskGroup` / `ExpoMaskLayer` | `ExpoPackage.h` | 基于 ArkUI `NODE_BLEND_MODE`（`ARKUI_BLEND_MODE_SRC_OVER` 与 `ARKUI_BLEND_MODE_DST_IN`，应用方式 `BLEND_APPLY_TYPE_OFFSCREEN`）实现的离屏混合遮罩容器 |

### 平台行为差异与注意事项

- **原生方法调度机制（`callMethod` 替代实现）**：HarmonyOS 伴生架构不使用旧版 Android/iOS 的 `NativeModulesProxy.callMethod` 桥接通道，而是通过 C++ `ExpoModulesRuntime` 与 ArkTS `Registry` 的直接 NAPI 方法（`callSyncDirect`、`callAsyncDirect`、`callClassSyncDirect`、`callClassAsyncDirect` 等）进行模块与共享对象调度；废弃的 `NativeModulesProxy` 在 HarmonyOS 上为空对象 `{}`。
- **通用 `saveAsync`（`SavableTrait`）行为受限**：HarmonyOS 侧未提供对应 Android `SavableTrait` 的通用 `SharedObject` 保存 Trait 绑定，涉及对象持久化/保存能力需在各个具体模块对象上单独核对与实现。
- **`reloadAppAsync(reason)` 参数差异**：在 HarmonyOS 上通过 React Native `DevSettings.reload()` 实现应用重载，`reason` 参数不作传递或记录。
- **`installOnUIRuntime` 依赖编译开关**：仅当工程集成 `react-native-worklets` 及其 RNOH 原生包并定义 `EXPO_WITH_WORKLETS` 时可用；否则调用会抛出明确错误提示。
- **`uuid.v5` 实现方式**：`uuid.v4` 由 C++ 原生 `getrandom()` 实现；`uuid.v5` 由 JS 适配层挂载纯 JS RFC 4122 实现。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
