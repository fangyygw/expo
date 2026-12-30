# @expo-rnoh/expo-network

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-network) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/network/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-network` 的 HarmonyOS 伴生原生实现，与官方 `expo-network` 配套使用，用于查询设备当前网络连接状态、IPv4 地址以及监听网络状态变更。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-network@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-network
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Network from 'expo-network';
```

或按需导入：

```ts
import {
  getNetworkStateAsync,
  getIpAddressAsync,
  addNetworkStateListener,
  useNetworkState,
  NetworkStateType,
} from 'expo-network';
```

### 鸿蒙权限配置

本伴生包在 `expo-module.config.json` 与原生 HAR 的 `module.json5` 中已声明 `ohos.permission.GET_NETWORK_INFO` 权限，执行 `expo prebuild -p harmony` 时会自动合入宿主鸿蒙工程，无需手动配置 `app.json` 插件。若宿主工程手动裁剪了权限，请确保 `harmony/entry/src/main/module.json5` 的 `requestPermissions` 中包含：

```json5
{
  "module": {
    "requestPermissions": [
      {
        "name": "ohos.permission.GET_NETWORK_INFO"
      }
    ]
  }
}
```

## API 对照表

原生模块名：`ExpoNetwork`（ArkTS 实现类 `NetworkModule`，基于 `@kit.NetworkKit` 的 `connection` 接口）。

### Methods

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `getNetworkStateAsync` | `() => Promise<NetworkState>` | **已支持**。通过 `connection.hasDefaultNetSync()`、`connection.getDefaultNetSync()` 与 `connection.getNetCapabilitiesSync()` 查询当前默认数据网络；若无默认网络或 `netId === 0`，会遍历 `connection.getAllNetsSync()` 检测是否存在活跃 VPN 连接。承载类型按 `VPN` > `WIFI` > `CELLULAR` > `ETHERNET` > `BLUETOOTH` 优先映射，其他映射为 `UNKNOWN`，无连接时返回 `NONE`。<br>`isConnected` 在 `type` 非 `NONE` 且非 `UNKNOWN` 时为 `true`；`isInternetReachable` 需满足 `isConnected` 为 `true`、同时具备 `NET_CAPABILITY_INTERNET` 与 `NET_CAPABILITY_VALIDATED` 能力且不具备 `NET_CAPABILITY_PORTAL`（非认证门户网络）。查询失败时回退为 `{ type: 'UNKNOWN', isConnected: false, isInternetReachable: false }`。 |
| `getIpAddressAsync` | `() => Promise<string>` | **已支持**。通过 `connection.hasDefaultNet()`、`connection.getDefaultNet()` 与 `connection.getConnectionProperties()` 读取默认网络接口的 `linkAddresses`，跳过 IPv6（`family === 2`）及非法地址，优先返回非回环 IPv4 地址；若仅存在 `127.x.x.x` 回环地址则返回该回环地址；无默认网络或无可用 IPv4 地址时返回 `'0.0.0.0'`。若缺少 `ohos.permission.GET_NETWORK_INFO` 权限（鸿蒙错误码 `201`），将抛出 `ERR_NETWORK_PERMISSION_DENIED`。 |
| `addNetworkStateListener` | `(listener: (event: NetworkStateEvent) => void) => EventSubscription` | **已支持**。订阅原生 `onNetworkStateChanged` 事件。首次注册监听时通过 `connection.createNetConnection()` 监听 `netAvailable`、`netCapabilitiesChange`、`netLost`、`netUnavailable` 事件并实时派发最新 `NetworkState`；全部监听移除或模块销毁时自动调用 `net.unregister()` 释放系统监听。 |
| `isAirplaneModeEnabledAsync` | `() => Promise<boolean>` | **不支持（Android 专属）**。上游标注 `@platform android`；HarmonyOS 未向三方应用开放受支持的飞行模式状态查询接口（`settings.general.AIRPLANE_MODE_STATUS` 自 API 21 起已废弃且不受支持）。原生侧不注册该函数，行为与 iOS 一致：调用将抛出 `UnavailabilityError('expo-network', 'isAirplaneModeEnabledAsync')`。 |

### Hooks

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `useNetworkState` | `() => NetworkState` | **已支持**。上游 React Hook：初始渲染返回 `{}`，挂载后调用 `getNetworkStateAsync()` 拉取当前状态，并注册 `addNetworkStateListener()` 持续更新，组件卸载时自动取消订阅。 |

### Events

| 事件名 | 载荷类型 | 说明 |
| --- | --- | --- |
| `onNetworkStateChanged` | `NetworkStateEvent`（即 `NetworkState`） | 原生网络状态变化事件，推荐通过 `addNetworkStateListener()` 或 `useNetworkState()` 使用。 |

### Enums & Types

#### `NetworkStateType`

| 枚举成员 | 枚举值 | HarmonyOS 映射与说明 |
| --- | --- | --- |
| `NetworkStateType.NONE` | `'NONE'` | 无默认网络且无活跃 VPN，或网络丢失且无替代网络时返回。 |
| `NetworkStateType.UNKNOWN` | `'UNKNOWN'` | 承载类型无法识别或查询网络能力异常时返回。 |
| `NetworkStateType.WIFI` | `'WIFI'` | 映射自 `connection.NetBearType.BEARER_WIFI`。 |
| `NetworkStateType.CELLULAR` | `'CELLULAR'` | 映射自 `connection.NetBearType.BEARER_CELLULAR`。 |
| `NetworkStateType.ETHERNET` | `'ETHERNET'` | 映射自 `connection.NetBearType.BEARER_ETHERNET`。 |
| `NetworkStateType.BLUETOOTH` | `'BLUETOOTH'` | 映射自 `connection.NetBearType.BEARER_BLUETOOTH`。 |
| `NetworkStateType.VPN` | `'VPN'` | 映射自 `connection.NetBearType.BEARER_VPN`（优先级最高）。 |
| `NetworkStateType.WIMAX` | `'WIMAX'` | Android 专属枚举值，HarmonyOS 无对应承载类型，原生不会返回。 |
| `NetworkStateType.OTHER` | `'OTHER'` | Android 专属枚举值，HarmonyOS 无对应承载类型，原生不会返回。 |

#### `NetworkState` / `NetworkStateEvent`

```ts
type NetworkState = {
  type?: NetworkStateType;
  isConnected?: boolean;
  isInternetReachable?: boolean;
};

type NetworkStateEvent = NetworkState;
```

### Error codes

| 错误码 / 错误类型 | 触发场景 |
| --- | --- |
| `ERR_NETWORK_PERMISSION_DENIED` | 调用 `getIpAddressAsync()` 时缺少 `ohos.permission.GET_NETWORK_INFO` 权限（系统 `BusinessError.code === 201`）。 |
| `UnavailabilityError` | 在 HarmonyOS 上调用 Android 专属方法 `isAirplaneModeEnabledAsync()` 时由 JS 层抛出。 |

### Permissions

| 权限名 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.GET_NETWORK_INFO` | 获取默认网络状态、网络能力、IPv4 地址及注册网络变更回调。 | 已在伴生包 `expo-module.config.json` 与 HAR `module.json5` 中声明，随 `expo prebuild -p harmony` 自动合入。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
