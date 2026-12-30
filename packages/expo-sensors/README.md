# @expo-rnoh/expo-sensors

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-sensors) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/sensors/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-sensors` 的 HarmonyOS 伴生实现（原生 HAR 模块与配置插件），基于 HarmonyOS `@kit.SensorServiceKit` 与 `@kit.ArkUI` 提供加速度计、气压计、陀螺仪、环境光、设备运动姿态、磁力计、未校准磁力计及计步器访问能力，与官方 `expo-sensors` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-sensors@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-sensors
```

代码导入方式与上游 Expo 完全一致：

```ts
import {
  Accelerometer,
  Barometer,
  DeviceMotion,
  Gyroscope,
  LightSensor,
  Magnetometer,
  MagnetometerUncalibrated,
  Pedometer,
} from 'expo-sensors';
```

### 配置插件（`app.json`）

在 `app.json` / `app.config.js` 中配置 `expo-sensors` 插件后，执行 `expo prebuild -p harmony` 会自动向 `harmony/entry/src/main/module.json5` 的 `module.requestPermissions` 幂等写入所需传感器权限（若已有同名权限配置，将保留原有自定义 `reason` 与 `usedScene` 不覆盖）：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-sensors",
        {
          "motionPermission": true
        }
      ]
    ]
  }
}
```

| 配置项 | 类型 | 默认值 | HarmonyOS 行为说明 |
| --- | --- | --- | --- |
| `motionPermission` | `string \| false` | 默认启用（未配置或非 `false`） | 插件始终注入 `ohos.permission.ACCELEROMETER` 与 `ohos.permission.GYROSCOPE`。当 `motionPermission !== false` 时，额外注入 `ohos.permission.ACTIVITY_MOTION`（`reason: "$string:expo_activity_motion"`，`usedScene: { abilities: ["<mainElement 或 EntryAbility>"], when: "inuse" }`）；设为 `false` 时跳过向宿主 `entry/src/main/module.json5` 注入 `ACTIVITY_MOTION`。注：传入自定义字符串时插件在 HarmonyOS 上仍引用资源键 `$string:expo_activity_motion`（本 HAR 已在 `resources/base/element/string.json` 内置默认中文说明 `"用于统计计步器监听期间的步数变化"`，可在宿主 `string.json` 中覆写该资源键，或在 `module.json5` 中预先填写自定义 `reason`）。 |

### 手动配置（未使用 `expo prebuild` 时）

若直接维护 `harmony/` 原生工程，请在 `harmony/entry/src/main/module.json5` 的 `module.requestPermissions` 中按需声明：

```json5
{
  "module": {
    "requestPermissions": [
      { "name": "ohos.permission.ACCELEROMETER" },
      { "name": "ohos.permission.GYROSCOPE" },
      {
        "name": "ohos.permission.ACTIVITY_MOTION",
        "reason": "$string:expo_activity_motion",
        "usedScene": {
          "abilities": ["EntryAbility"],
          "when": "inuse"
        }
      }
    ]
  }
}
```

## API 对照表

原生 HAR 注册了 8 个 ArkTS 模块，全部继承公共基类 `SensorBase`（位于 `harmony/library/src/main/ets/SensorBase.ets`）：

- **前后台生命周期**：仅在存在活跃 JS 监听者且应用位于前台时向 `@kit.SensorServiceKit` 注册硬件监听；应用进入后台自动调用 `sensor.off` 停止采集，返回前台自动恢复；模块销毁时自动清理订阅。
- **采样间隔与节流**：默认更新间隔 `100` ms；`setUpdateInterval(intervalMs)` 将间隔钳制为 `>= 1` ms 并换算为纳秒传入 `sensor.on`，运行中立即重启硬件订阅生效。除 `Pedometer` 外，其余 7 个传感器开启软件节流（最小事件派发间隔为 `interval * 0.95` ms）。
- **时间戳单位**：所有读数的 `timestamp` 均由 HarmonyOS 纳秒时间戳除以 `1e9` 换算为**秒**。

### Sensor Modules 概览

| 导出对象 | 原生模块 / 事件名 | 底层 HarmonyOS 传感器 | HarmonyOS 读数与行为说明 |
| --- | --- | --- | --- |
| `Accelerometer` | `ExponentAccelerometer`<br>`accelerometerDidUpdate` | `sensor.SensorId.ACCELEROMETER` | 支持。将原生 `m/s²` 除以标准重力加速度 `9.80665` 换算为重力单位 **`g`**，返回 `{ x, y, z, timestamp }`。 |
| `Barometer` | `ExpoBarometer`<br>`barometerDidUpdate` | `sensor.SensorId.BAROMETER` | 支持（不含 iOS 专属字段）。返回 `{ pressure, timestamp }`（单位 `hPa`）；**不返回 `relativeAltitude`**（iOS 专属，与 Android 行为一致）。 |
| `Gyroscope` | `ExponentGyroscope`<br>`gyroscopeDidUpdate` | `sensor.SensorId.GYROSCOPE` | 支持。返回三轴角速度 `{ x, y, z, timestamp }`（单位 `rad/s`）。 |
| `LightSensor` | `ExpoLightSensor`<br>`lightSensorDidUpdate` | `sensor.SensorId.AMBIENT_LIGHT` | 支持。将 `LightResponse.intensity` 映射为 `{ illuminance, timestamp }`（单位 `lx`）。注：上游类型注释标为 `@platform android`，HarmonyOS 原生完整支持。 |
| `Magnetometer` | `ExponentMagnetometer`<br>`magnetometerDidUpdate` | `sensor.SensorId.MAGNETIC_FIELD` | 支持。返回校准后磁场强度 `{ x, y, z, timestamp }`（单位 `μT`）。 |
| `MagnetometerUncalibrated` | `ExponentMagnetometerUncalibrated`<br>`magnetometerUncalibratedDidUpdate` | `sensor.SensorId.MAGNETIC_FIELD_UNCALIBRATED` | 支持。返回未校准磁场强度 `{ x, y, z, timestamp }`（单位 `μT`）。 |
| `DeviceMotion` | `ExponentDeviceMotion`<br>`deviceMotionDidUpdate` | `ACCELEROMETER` + `ORIENTATION`（必需）<br>`GYROSCOPE` + `LINEAR_ACCELEROMETER`（可选）<br>`@kit.ArkUI` `display` | 支持。`isAvailableAsync()` 要求设备同时支持 `ACCELEROMETER` 与 `ORIENTATION`；启动时尽力订阅 `GYROSCOPE` 与 `LINEAR_ACCELEROMETER`（若缺失则对应字段输出 `null`）。详见下方 `DeviceMotion` 专属说明。 |
| `Pedometer` | `ExponentPedometer`<br>`Exponent.pedometerUpdate` | `sensor.SensorId.PEDOMETER` | 部分支持（与 Android 一致）。支持实时监听步数与动态权限申请；**不支持 `getStepCountAsync(start, end)`**（iOS 专属历史区间查询）。详见下方 `Pedometer` 专属说明。 |

### `DeviceSensor` 通用方法（适用于 `Accelerometer` / `Barometer` / `DeviceMotion` / `Gyroscope` / `LightSensor` / `Magnetometer` / `MagnetometerUncalibrated`）

上述 7 个传感器实例均继承自导出的 `DeviceSensor<Measurement>` 基类，对外提供一致的监听、间隔、可用性与权限接口：

| 方法 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `addListener` | `(listener: (event: Measurement) => void) => EventSubscription` | 支持。订阅传感器更新事件；首个监听者注册且应用在前台时启动硬件采集，返回可通过 `subscription.remove()` 取消的订阅对象。 |
| `hasListeners` | `() => boolean` | 支持。返回当前是否已注册监听者。 |
| `getListenerCount` | `() => number` | 支持。返回当前已注册监听者数量。 |
| `removeAllListeners` | `() => void` | 支持。移除该传感器的全部监听者并触发原生 `OnStopObserving` 停止硬件采集。 |
| `removeSubscription` | `(subscription: EventSubscription) => void` | 支持（已废弃，建议直接调用 `subscription.remove()`）。 |
| `setUpdateInterval` | `(intervalMs: number) => void` | 支持。设置期望采样间隔（毫秒）。传入负数或非有限数值将抛出原生错误 `ERR_SENSOR_INTERVAL`；合法值内部钳制为 `Math.max(1, intervalMs)`。 |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。调用 `sensor.getSensorList()` 检查对应硬件传感器是否存在，发生异常时安全返回 `false`。 |
| `getPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。因加速度计/陀螺仪在 HarmonyOS 为 `system_grant` 系统授权权限、气压/光感/磁力计无需弹窗授权，原生层未覆写此方法，由 `DeviceSensor` 返回 `{ granted: true, expires: 'never', canAskAgain: true, status: PermissionStatus.GRANTED }`。 |
| `requestPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。同 `getPermissionsAsync`，直接返回已授权的默认 `PermissionResponse`。 |

### `DeviceMotion` 专属常量与合成数据说明

| 成员 / 字段 | 类型 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `DeviceMotion.Gravity` | `number`（`9.80665`） | 支持。原生通过 `Constant('Gravity', () => 9.80665)` 导出地球标准重力加速度常数（`m/s²`）。 |
| `accelerationIncludingGravity` | `{ x: number; y: number; z: number; timestamp: number }` | 支持。直接来自 `ACCELEROMETER` 读数（单位 `m/s²`）。 |
| `acceleration` | `{ x: number; y: number; z: number; timestamp: number } \| null` | 支持。来自 `LINEAR_ACCELEROMETER`（单位 `m/s²`）；设备无线性加速度传感器或尚未产生读数时为 `null`。 |
| `rotation` | `{ alpha: number; beta: number; gamma: number; timestamp: number }` | 支持。来自 `ORIENTATION` 传感器并由角度转换为弧度：`alpha = -value.alpha * π/180`、`beta = -value.beta * π/180`、`gamma = value.gamma * π/180`。仅在收到首个方向读数后开始派发合成事件。 |
| `rotationRate` | `{ alpha: number; beta: number; gamma: number; timestamp: number } \| null` | 支持。来自 `GYROSCOPE` 并将 `rad/s` 转换为 `deg/s`（`x/y/z * 180/π`）；设备无陀螺仪或尚未产生读数时为 `null`。 |
| `interval` | `number` | 支持。当前配置的采样间隔（毫秒）。 |
| `orientation` | `DeviceMotionOrientation` | 支持。基于 `@kit.ArkUI` 的 `display.getDefaultDisplaySync().rotation * 90` 映射：`0` -> `Portrait (0)`、`90` -> `RightLandscape (90)`、`180` -> `UpsideDown (180)`、`270` -> `LeftLandscape (-90)`，异常时回退为 `0`。 |

### `Pedometer` 专属接口

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `Pedometer.isAvailableAsync` | `() => Promise<boolean>` | 支持。通过 `sensor.getSensorList()` 检查设备是否具备 `sensor.SensorId.PEDOMETER`。 |
| `Pedometer.watchStepCount` | `(callback: PedometerUpdateCallback) => EventSubscription` | 支持。订阅 `sensor.SensorId.PEDOMETER`（禁用软件节流），首次收到读数时记录基线并上报自监听开始后的增量步数 `{ steps }`（若系统计步计数重置则自动重建基线）。应用进入后台时暂停硬件采集，与上游跨平台行为一致。调用前需先确保已获取 `ohos.permission.ACTIVITY_MOTION` 权限。 |
| `Pedometer.getStepCountAsync` | `(start: Date, end: Date) => Promise<PedometerResult>` | **不支持（iOS 专属，与 Android 行为一致）**。HarmonyOS `SensorServiceKit` 不提供历史区间步数查询，原生模块未注册该方法；调用时将由 JS 层抛出 `UnavailabilityError('ExponentPedometer', 'getStepCountAsync')`。 |
| `Pedometer.getPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。调用 `ExpoPermissions.check('ohos.permission.ACTIVITY_MOTION')` 检查用户授权状态；异常时返回未授权状态（`granted: false, canAskAgain: true`）。 |
| `Pedometer.requestPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。调用 `ExpoPermissions.request(['ohos.permission.ACTIVITY_MOTION'])` 弹窗请求运动数据权限。若宿主 `module.json5` 未声明该权限（系统错误码 `12100001`），将抛出 `ERR_PEDOMETER_PERMISSION`。 |
| `Pedometer.PermissionStatus` | `typeof PermissionStatus` | 支持。从 `expo` 重导出的权限状态枚举（`GRANTED` / `DENIED` / `UNDETERMINED`）。 |

### Enums & Types

| 名称 | 值 / 定义 | 说明 |
| --- | --- | --- |
| `DeviceMotionOrientation` | `Portrait = 0`, `RightLandscape = 90`, `UpsideDown = 180`, `LeftLandscape = -90` | 屏幕旋转方向枚举。 |
| `AccelerometerMeasurement` | `{ x: number; y: number; z: number; timestamp: number }` | 加速度计读数（单位 `g`，时间戳单位秒）。 |
| `BarometerMeasurement` | `{ pressure: number; relativeAltitude?: number; timestamp: number }` | 气压计读数（`pressure` 单位 `hPa`；HarmonyOS 不提供 `relativeAltitude`）。 |
| `GyroscopeMeasurement` | `{ x: number; y: number; z: number; timestamp: number }` | 陀螺仪读数（单位 `rad/s`）。 |
| `LightSensorMeasurement` | `{ illuminance: number; timestamp: number }` | 环境光读数（单位 `lx`）。 |
| `MagnetometerMeasurement` | `{ x: number; y: number; z: number; timestamp: number }` | 校准后磁力计读数（单位 `μT`）。 |
| `MagnetometerUncalibratedMeasurement` | `{ x: number; y: number; z: number; timestamp: number }` | 未校准磁力计读数（单位 `μT`）。 |
| `DeviceMotionMeasurement` | `{ acceleration: Vector \| null; accelerationIncludingGravity: Vector; rotation: Angles; rotationRate: Angles \| null; interval: number; orientation: DeviceMotionOrientation }` | 设备综合运动姿态读数。 |
| `PedometerResult` / `PedometerUpdateCallback` | `{ steps: number }` / `(result: PedometerResult) => void` | 计步器读数与回调类型。 |
| `DeviceSensor` | `class DeviceSensor<Measurement>` | 传感器订阅包装基类。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_SENSOR_INTERVAL` | 调用任意传感器的 `setUpdateInterval(intervalMs)` 时传入了非数值、`NaN`、`Infinity` 或负数。 |
| `ERR_PEDOMETER_PERMISSION` | 调用 `Pedometer.requestPermissionsAsync()` 时，系统返回错误码 `12100001`（`ohos.permission.ACTIVITY_MOTION` 未在 `module.json5` 中声明）。 |
| `ERR_UNAVAILABLE`（`UnavailabilityError`） | 在 HarmonyOS 上调用 iOS 专属的 `Pedometer.getStepCountAsync(start, end)`。 |

### Permissions

| HarmonyOS 权限 | 授权方式 | 适用模块 | 说明 |
| --- | --- | --- | --- |
| `ohos.permission.ACCELEROMETER` | `system_grant` | `Accelerometer`、`DeviceMotion` | 读取加速度计与线性加速度传感器数据；Config Plugin 默认自动写入。 |
| `ohos.permission.GYROSCOPE` | `system_grant` | `Gyroscope`、`DeviceMotion` | 读取陀螺仪传感器数据；Config Plugin 默认自动写入。 |
| `ohos.permission.ACTIVITY_MOTION` | `user_grant` | `Pedometer` | 读取计步器运动数据，需配置 `reason` 与 `usedScene` 并在运行时通过 `Pedometer.requestPermissionsAsync()` 动态申请；Config Plugin 在 `motionPermission !== false` 时自动写入。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
