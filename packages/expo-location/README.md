# @expo-rnoh/expo-location

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-location) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/location/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-location` 的 HarmonyOS 伴生实现（原生 HAR 模块与配置插件），基于 HarmonyOS `@kit.LocationKit`、`@kit.SensorServiceKit`、`@kit.MultimodalAwarenessKit`、`@kit.BackgroundTasksKit` 与 `@kit.AbilityKit` 提供前台/后台定位、指南针朝向、地理编码/逆地理编码、运动活动状态监听及地理围栏能力，与官方 `expo-location` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-location@57.0.24`，当前伴生包版本 `57.0.24-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**（后台持续定位任务使用 API 21 `ContinuousTaskRequest` / `continuousTaskId` 独立管理长时任务）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-location
```

如需使用后台定位更新（`startLocationUpdatesAsync`）或地理围栏（`startGeofencingAsync`），还需安装并配合 `expo-task-manager` 定义后台任务：

```bash
npx expo install expo-task-manager
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Location from 'expo-location';
```

### Config Plugin 与权限配置

在 `app.json` / `app.config.js` 中配置 `expo-location` 插件后，执行 `npx expo prebuild -p harmony` 会自动向 `entry/src/main/module.json5` 注入所需的定位权限及后台运行模式（权限说明文案 `$string:expo_*` 已内置于本 HAR 的资源文件中）：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "isHarmonyBackgroundLocationEnabled": true,
          "isHarmonyMotionActivityEnabled": true
        }
      ]
    ]
  }
}
```

插件配置项与 HarmonyOS 侧处理规则如下：

| 配置项 | 类型 | 默认行为 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| （默认无参数） | — | 始终启用 | 在 `module.json5` 中注入前台定位权限 `ohos.permission.APPROXIMATELY_LOCATION`（`reason: "$string:expo_approximately_location"`）与 `ohos.permission.LOCATION`（`reason: "$string:expo_location"`），`usedScene` 绑定主 Ability 且 `when: "inuse"`。 |
| `isHarmonyBackgroundLocationEnabled` | `boolean` | 未指定时回退到 `config.harmony?.backgroundLocation \|\| isIosBackgroundLocationEnabled \|\| isAndroidBackgroundLocationEnabled \|\| isAndroidForegroundServiceEnabled` | 为 `true` 时注入 `ohos.permission.KEEP_BACKGROUND_RUNNING`、`ohos.permission.LOCATION_IN_BACKGROUND`（`reason: "$string:expo_background_location"`，`usedScene.when: "always"`），并向主 Ability 的 `backgroundModes` 追加 `"location"`。显式设为 `false` 可覆盖上游标志与 `config.harmony.backgroundLocation`。 |
| `isHarmonyMotionActivityEnabled` | `boolean` | 未指定时回退到 `Boolean(isAndroidMotionActivityEnabled)` | 为 `true` 时注入 `ohos.permission.ACTIVITY_MOTION`（`reason: "$string:expo_location_motion"`，`usedScene.when: "inuse"`）。显式设为 `false` 可覆盖上游标志。 |
| `locationAlwaysAndWhenInUsePermission` / `locationAlwaysPermission` / `locationWhenInUsePermission` / `motionUsagePermission` / `androidForegroundServiceIcon` | — | — | iOS / Android 专属选项，HarmonyOS 忽略。 |

> **已有配置保护**：若 `module.json5` 中已存在同名权限或 `backgroundModes`，插件会自动去重并保留已有的自定义 `reason`、`usedScene` 及其他后台模式（如 `"audioPlayback"`），仅补齐缺失字段。

## API 对照表

原生侧注册了 `ExpoLocation` 模块（`LocationModule`，辅以 `LocationTasks` 与 `MotionWatch`），配合 `@expo-rnoh/expo-task-manager` 的 `TaskStore` 管理后台任务，无需额外 JS 差异层。

### 权限方法与 Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getForegroundPermissionsAsync` | `() => Promise<LocationPermissionResponse>` | ✅ 支持。检查 `ohos.permission.APPROXIMATELY_LOCATION` 授权状态；返回标准 `PermissionResponse`（不含 `ios` / `android` 子字段）。 |
| `requestForegroundPermissionsAsync` | `() => Promise<LocationPermissionResponse>` | ✅ 支持。向用户同时申请 `ohos.permission.APPROXIMATELY_LOCATION` 与 `ohos.permission.LOCATION`，并以 `APPROXIMATELY_LOCATION` 的最终结果返回授权状态。 |
| `useForegroundPermissions` | `(options?: PermissionHookOptions<object>) => [LocationPermissionResponse \| null, () => Promise<LocationPermissionResponse>, () => Promise<LocationPermissionResponse>]` | ✅ 支持。封装 `getForegroundPermissionsAsync` 与 `requestForegroundPermissionsAsync`。 |
| `getBackgroundPermissionsAsync` | `() => Promise<PermissionResponse>` | ✅ 支持。检查 `ohos.permission.LOCATION_IN_BACKGROUND` 授权状态；未授权时结合当前进程申请记录返回 `canAskAgain: true` 及对应状态。 |
| `requestBackgroundPermissionsAsync` | `() => Promise<PermissionResponse>` | ✅ 支持（需先授予前台定位权限）。未获 `APPROXIMATELY_LOCATION` 时抛出 `ERR_LOCATION_UNAUTHORIZED`；未获后台定位权限时调用 `abilityAccessCtrl.createAtManager().requestPermissionOnSetting()` 拉起系统设置页引导授权 `ohos.permission.LOCATION_IN_BACKGROUND`，返回最新权限状态。 |
| `useBackgroundPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | ✅ 支持。封装后台定位权限查询与申请。 |
| `getMotionActivityPermissionsAsync` | `() => Promise<PermissionResponse>` | ✅ 支持。检查 `ohos.permission.ACTIVITY_MOTION` 授权状态。 |
| `requestMotionActivityPermissionsAsync` | `() => Promise<PermissionResponse>` | ✅ 支持。动态申请 `ohos.permission.ACTIVITY_MOTION` 权限。 |
| `useMotionActivityPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | ✅ 支持。封装运动活动识别权限查询与申请。 |

### 定位服务状态、位置获取与前台监听

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `hasServicesEnabledAsync` | `() => Promise<boolean>` | ✅ 支持。调用 `geoLocationManager.isLocationEnabled()`，异常时安全返回 `false`。 |
| `getProviderStatusAsync` | `() => Promise<LocationProviderStatus>` | ✅ 支持。返回 `{ locationServicesEnabled, backgroundModeEnabled }`：`backgroundModeEnabled` 由 `canIUse('SystemCapability.Location.Location.Core') && canIUse('SystemCapability.ResourceSchedule.BackgroundTaskManager.ContinuousTask')` 判定。不包含 Android 专属的 `gpsAvailable`、`networkAvailable`、`passiveAvailable` 字段。 |
| `isBackgroundLocationAvailableAsync` | `() => Promise<boolean>` | ✅ 支持。返回 `getProviderStatusAsync().backgroundModeEnabled`。 |
| `enableNetworkProviderAsync` | `() => Promise<void>` | ⚠️ 平台差异（Android 专属）。HarmonyOS 无对应网络定位服务弹窗，上游 JS 仅在 Android 触发原生调用，在 HarmonyOS 上为空操作并直接返回 `undefined`。 |
| `getCurrentPositionAsync` | `(options?: LocationOptions) => Promise<LocationObject>` | ✅ 支持。校验前台权限与定位服务开关后调用 `geoLocationManager.getCurrentLocation()`（`timeoutMs: 30000`）。`accuracy` 映射：`>= 4` 为 `ACCURACY`、`<= 2` 为 `LOW_POWER`、其余（默认 `3`）为 `FIRST_FIX`。返回 `{ coords, timestamp, mocked }`（`coords.heading` 取自 `direction`，`mocked` 取自 `isFromMock ?? false`）。忽略 Android 专属 `mayShowUserSettingsDialog`。 |
| `getLastKnownPositionAsync` | `(options?: LocationLastKnownOptions) => Promise<LocationObject \| null>` | ✅ 支持。校验前台权限后调用 `geoLocationManager.getLastLocation()`；无历史缓存（系统码 `3301200` 或时间戳无效）时返回 `null`。支持按 `maxAge`（毫秒）与 `requiredAccuracy`（米）过滤，不满足条件返回 `null`。 |
| `watchPositionAsync` | `(options: LocationOptions, callback: LocationCallback, errorHandler?: LocationErrorCallback) => Promise<LocationSubscription>` | ✅ 支持。校验前台权限与定位开关后通过 `geoLocationManager.on('locationChange')` 与 `on('locationError')` 订阅更新。`timeInterval`（毫秒）按 `Math.max(1, Math.ceil((timeInterval ?? 1000) / 1000))` 换算为秒，`distanceInterval` 单位为米（默认 `0`）。调用返回对象的 `remove()` 停止监听。 |

### 朝向（指南针）与地理编码

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `watchHeadingAsync` | `(callback: LocationHeadingCallback, errorHandler?: LocationErrorCallback) => Promise<LocationSubscription>` | ✅ 支持（有字段差异）。基于 `@kit.SensorServiceKit` 订阅 `sensor.SensorId.ORIENTATION`（采样周期 `200ms`），将 `alpha` 归一化到 `[0, 360)` 作为 `magHeading`，`accuracy` 取自传感器精度；**`trueHeading` 固定返回 `-1`**。设备无方向传感器或订阅失败时抛出 `ERR_LOCATION_HEADING_UNAVAILABLE`。 |
| `getHeadingAsync` | `() => Promise<LocationHeadingObject>` | ✅ 支持。上游 JS 基于 `watchHeadingAsync` 等待至 `accuracy > 1` 或累计读取超过 5 次后返回首个结果并自动退订；`trueHeading` 同样固定为 `-1`。 |
| `geocodeAsync` | `(address: string) => Promise<LocationGeocodedLocation[]>` | ✅ 支持（依赖设备地理编码能力）。空白字符串返回 `[]`；先检测 `geoLocationManager.isGeocoderAvailable()`，不可用抛出 `ERR_NO_GEOCODER`；否则调用 `getAddressesFromLocationName({ description, maxItems: 5 })` 返回 `{ latitude, longitude }[]`。 |
| `reverseGeocodeAsync` | `(location: Pick<LocationGeocodedLocation, 'latitude' \| 'longitude'>) => Promise<LocationGeocodedAddress[]>` | ✅ 支持（依赖设备地理编码能力）。校验经纬度合法范围并检测 `isGeocoderAvailable()`，调用 `getAddressesFromLocation({ latitude, longitude, maxItems: 5 })` 映射完整地址字段（`formattedAddress` 优先取 `placeName`，否则拼接国家/省/市/区/路/门牌）；**`timezone` 固定为 `null`**。 |

### 运动活动监测

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `watchMotionActivityAsync` | `(callback: MotionActivityCallback, errorHandler?: LocationErrorCallback) => Promise<LocationSubscription>` | ⚠️ 部分支持（功能受限）。需先获得 `ohos.permission.ACTIVITY_MOTION`（未授权抛 `ERR_LOCATION_MOTION_UNAUTHORIZED`）。仅在前台运行，切后台自动释放传感器、回前台自动恢复（恢复失败经 `errorHandler` 上报）。底层结合 `@kit.MultimodalAwarenessKit` 静止检测（`SystemCapability.Msdp.DeviceStatus.Stationary`）产出 `stationary`（`confidence: 1`），以及 `@kit.SensorServiceKit` `PEDOMETER_DETECTION` 计步器按步频启发式产出 `walking` / `running`（`confidence: 0`，连续 9 步耗时 ≤ 3 秒判为 `running`；3.5~4 秒无新信号回落为 `unknown`）。**不支持 `automotive` 与 `cycling` 检测**（`detected` 恒为 `false`）。两类信号均不可用时抛 `ERR_LOCATION_MOTION_UNAVAILABLE`。 |
| `getMotionActivityAsync` | `() => Promise<MotionActivityObject>` | ⚠️ 部分支持。上游 JS 复用 `watchMotionActivityAsync` 获取首个状态样本后立即退订，检测类别限制同上。 |

### 后台定位任务与地理围栏

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `startLocationUpdatesAsync` | `(taskName: string, options?: LocationTaskOptions) => Promise<void>` | ✅ 支持（需配置后台能力）。校验前台权限、定位服务开关及 `Location.Core` + `BackgroundTaskManager.ContinuousTask` 系统能力。未指定 `options.foregroundService` 时要求已授 `ohos.permission.LOCATION_IN_BACKGROUND`；指定 `options.foregroundService` 时通过 `backgroundTaskManager.startBackgroundRunning()` 启动 `MODE_LOCATION` 长时任务（需声明 `KEEP_BACKGROUND_RUNNING` 与 `backgroundModes: ["location"]`，但通知栏样式由系统托管，忽略 `notificationTitle` / `notificationBody` / `notificationColor` / `killServiceOnDestroy`）。支持 `deferredUpdatesInterval`、`deferredUpdatesDistance`（Haversine 累积距离）与 `deferredUpdatesTimeout` 批量延迟派发（单批最多 `128` 条），向 `TaskManager` 派发 `{ locations }`。忽略 iOS 专属 `showsBackgroundLocationIndicator`、`activityType`、`pausesUpdatesAutomatically`。 |
| `stopLocationUpdatesAsync` | `(taskName: string) => Promise<void>` | ✅ 支持。注销任务绑定、退订位置回调，并在无剩余长时定位任务时调用 `backgroundTaskManager.stopBackgroundRunning()` 释放当前任务的 `continuousTaskId`。 |
| `hasStartedLocationUpdatesAsync` | `(taskName: string) => Promise<boolean>` | ✅ 支持。查询 `TaskStore` 中是否存在类型为 `'location'` 的指定任务。 |
| `startGeofencingAsync` | `(taskName: string, regions?: LocationRegion[]) => Promise<void>` | ✅ 支持（依赖 GNSS 地理围栏能力）。校验设备具备 `SystemCapability.Location.Location.Geofence` 且**同时授予 `ohos.permission.LOCATION`（精确定位）与 `ohos.permission.LOCATION_IN_BACKGROUND`**。校验 `regions` 非空、坐标与 `radius > 0` 合法、至少启用进/出事件之一且 `identifier` 不重复（缺省自动生成 UUID）。底层通过 `geoLocationManager.addGnssGeofence()` 注册（有效期 24 小时并在 23 小时自动续期），触发进入/离开事件时向 `TaskManager` 派发 `{ eventType, region }` 并更新 `region.state`。对已运行任务再次调用会先清理旧围栏再重新注册。 |
| `stopGeofencingAsync` | `(taskName: string) => Promise<void>` | ✅ 支持。取消自动续期定时器并调用 `geoLocationManager.removeGnssGeofence()` 移除全部围栏。 |
| `hasStartedGeofencingAsync` | `(taskName: string) => Promise<boolean>` | ✅ 支持。查询 `TaskStore` 中是否存在类型为 `'geofencing'` 的指定任务。 |

### 其他工具与事件

| API | 签名 / 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `installWebGeolocationPolyfill` | `() => void` | ✅ 支持。在 `window.navigator.geolocation` 挂载 `getCurrentPosition`、`watchPosition`、`clearWatch`，内部转发至 `ExpoLocation` 原生方法。 |
| `EventEmitter` | `NativeModule` 事件发射器 | ✅ 支持。指向 `ExpoLocation` 原生模块实例，原生事件包括 `Expo.locationChanged`、`Expo.locationError`、`Expo.headingChanged`、`Expo.motionActivityChanged`。 |

### Enums & Types

| 名称 | 定义 / 值 | HarmonyOS 说明 |
| --- | --- | --- |
| `LocationAccuracy`（别名 `Accuracy`） | `Lowest = 1`, `Low = 2`, `Balanced = 3`, `High = 4`, `Highest = 5`, `BestForNavigation = 6` | `1..2` 映射 `LOW_POWER`；`3` 映射 `FIRST_FIX`；`4..6` 映射 `ACCURACY`。 |
| `LocationActivityType`（别名 `ActivityType`） | `Other = 1`, `AutomotiveNavigation = 2`, `Fitness = 3`, `OtherNavigation = 4`, `Airborne = 5` | 枚举正常导出；iOS 专属选项，HarmonyOS 忽略。 |
| `LocationGeofencingEventType`（别名 `GeofencingEventType`） | `Enter = 1`, `Exit = 2` | 分别对应 `GEOFENCE_TRANSITION_EVENT_ENTER` 与 `EXIT`。 |
| `LocationGeofencingRegionState`（别名 `GeofencingRegionState`） | `Unknown = 0`, `Inside = 1`, `Outside = 2` | 围栏初始为 `Unknown (0)`，触发事件后更新为 `Inside (1)` 或 `Outside (2)`。 |
| `MotionActivityType` | `'automotive' \| 'cycling' \| 'running' \| 'walking' \| 'stationary' \| 'unknown'` | HarmonyOS 实际仅能检测 `stationary`、`walking`、`running` 与 `unknown`。 |
| `MotionActivityConfidence` | `Low = 0`, `Medium = 1`, `High = 2` | HarmonyOS 静止检测返回 `1`（`Medium`），计步/未知状态返回 `0`（`Low`）。 |
| `PermissionStatus` | 透传自 `expo` | 标准权限状态枚举（`GRANTED`、`DENIED`、`UNDETERMINED`）。 |
| 核心类型 | `LocationOptions`、`LocationLastKnownOptions`、`LocationTaskOptions`、`LocationTaskServiceOptions`、`LocationRegion`、`LocationObject`、`LocationObjectCoords`、`LocationProviderStatus`、`LocationHeadingObject`、`LocationGeocodedLocation`、`LocationGeocodedAddress`、`LocationSubscription`、`LocationPermissionResponse`、`PermissionResponse`、`MotionActivityState`、`MotionActivityObject`、`LocationCallback`、`LocationErrorCallback`、`LocationHeadingCallback`、`MotionActivityCallback` | 与上游声明一致；具体字段差异参见各方法说明。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_LOCATION_UNAUTHORIZED` | 缺少前台定位权限（含系统码 `201`），或在未授予前台权限时调用 `requestBackgroundPermissionsAsync()`。 |
| `ERR_LOCATION_SERVICES_DISABLED` | 系统定位服务未开启（含系统码 `3301100`）。 |
| `ERR_LOCATION_UNAVAILABLE` | 获取/监听位置失败、持续定位任务启动失败、设备不支持持续定位能力或不支持 GNSS 地理围栏（含系统码 `801`、`3301000`、`3301200`）。 |
| `ERR_LOCATION_NO_PERMISSION_IN_MANIFEST` | 所申请的权限未在 `module.json5` 中声明（系统码 `12100001`）。 |
| `ERR_LOCATION_BACKGROUND_PERMISSION` | 调用 `requestPermissionOnSetting()` 拉起系统设置页申请后台定位权限失败。 |
| `ERR_LOCATION_BACKGROUND_UNAUTHORIZED` | 后台定位缺少 `ohos.permission.LOCATION_IN_BACKGROUND`、`ohos.permission.KEEP_BACKGROUND_RUNNING` 或 `backgroundModes: ["location"]`（含系统码 `201`、`9800005`），或地理围栏缺少精确定位/后台定位权限。 |
| `ERR_LOCATION_HEADING_UNAVAILABLE` | 方向传感器不可用或订阅失败。 |
| `ERR_NO_GEOCODER` | 设备地理编码/逆地理编码服务不可用（`isGeocoderAvailable()` 返回 `false`）。 |
| `ERR_GEOCODING_FAILED` | 逆地理编码经纬度越界或底层地理编码服务报错（含系统码 `3301300`、`3301400`）。 |
| `ERR_LOCATION_MOTION_UNAUTHORIZED` | 监听运动活动状态前未授予 `ohos.permission.ACTIVITY_MOTION`。 |
| `ERR_LOCATION_MOTION_UNAVAILABLE` | 静止感知与计步检测信号均不可用。 |
| `ERR_LOCATION_INVALID_REGION` | 地理围栏区域数组为空、经纬度或半径非法、`notifyOnEnter` 与 `notifyOnExit` 同时为 `false` 或存在重复 `identifier`。 |
| `ERR_LOCATION_OPTIONS` | `deferredUpdatesInterval`、`deferredUpdatesTimeout` 或 `deferredUpdatesDistance` 不在 `[0, 2147483647]` 合法数值范围内。 |
| `ERR_LOCATION_GEOFENCE_FAILED` | 调用 `addGnssGeofence()` 注册地理围栏返回其他系统错误。 |
| `ERR_TASK_MANAGER_CONFLICT` | 指定 `taskName` 已被其他类型的后台任务占用。 |
| `ERR_LOCATION_CLOSED` | 定位模块已销毁后仍尝试启动定位任务或地理围栏。 |

### Permissions

| HarmonyOS 权限名 | 用途与声明说明 |
| --- | --- |
| `ohos.permission.APPROXIMATELY_LOCATION` | 获取模糊位置（前台定位基础权限；Config Plugin 默认注入，`usedScene.when: "inuse"`）。 |
| `ohos.permission.LOCATION` | 获取精确位置（前台精确定位与 GNSS 地理围栏必需；Config Plugin 默认注入，`usedScene.when: "inuse"`）。 |
| `ohos.permission.LOCATION_IN_BACKGROUND` | 后台定位更新与地理围栏必需；需配合系统设置页授权（Config Plugin 开启后台定位时注入，`usedScene.when: "always"`）。 |
| `ohos.permission.KEEP_BACKGROUND_RUNNING` | 启用 `foregroundService` 后台持续定位任务必需，需同时在主 Ability 配置 `backgroundModes: ["location"]`（Config Plugin 开启后台定位时注入）。 |
| `ohos.permission.ACTIVITY_MOTION` | 运动活动监测（`getMotionActivityAsync` / `watchMotionActivityAsync`）必需（Config Plugin 开启运动活动选项时注入，`usedScene.when: "inuse"`）。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
