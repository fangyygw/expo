# @expo-rnoh/expo-maps

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-maps) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/maps/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-maps` 的 HarmonyOS 伴生实现（包含 ArkTS 原生模块与地图视图组件、JS 差异覆写、TypeScript 扩展类型 `harmony.d.ts` 与 Config Plugin），基于 HarmonyOS `@kit.MapKit`（Map Kit）提供原生地图展示、相机控制、标记与几何覆盖物渲染、事件回调与定位权限管理，与官方 `expo-maps` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-maps@57.0.4`，当前伴生包版本 `57.0.4-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-maps
```

代码导入方式与上游 Expo 完全一致；HarmonyOS 侧额外通过 `harmony.d.ts` 与 JS 覆写扩展导出 `HarmonyMaps` 命名空间：

```tsx
import {
  HarmonyMaps,
  GoogleMaps,
  AppleMaps,
  useLocationPermissions,
  requestPermissionsAsync,
  getPermissionsAsync,
} from 'expo-maps';
```

> **视图选型说明**：
> - 在 HarmonyOS 上推荐直接使用 `HarmonyMaps.View`（支持全部 Map Kit 专属属性与事件，如 `initialCamera`、`onMapReady`、`onCameraIdle`、`onMapError`）。
> - 已有的跨平台代码中若直接渲染 `GoogleMaps.View`，伴生包通过 `overlay/src/google/GoogleMapsView.harmony.tsx` 自动将其代理到 `HarmonyMaps.View` 作为替代实现。
> - 在真机使用 HarmonyOS Map Kit 展示在线地图瓦片前，请确保应用已在 AppGallery Connect 开通地图服务并配置有效签名信息；初始化错误会通过 `onMapError` 回调上报。

### Config Plugin 与权限配置

本伴生包在 `expo-module.config.json` 中已默认声明 `ohos.permission.INTERNET` 与 `ohos.permission.GET_NETWORK_INFO`（用于加载地图瓦片与检查网络）。若需要在地图上启用定位或调用 `requestPermissionsAsync()`，需在 `app.json` / `app.config.js` 中显式启用 `requestLocationPermission`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-maps",
        {
          "requestLocationPermission": true,
          "locationPermission": "允许 $(PRODUCT_NAME) 访问您的位置以在地图上展示当前位置"
        }
      ]
    ]
  }
}
```

插件配置项在 HarmonyOS 侧的实际行为如下：

| 配置项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `requestLocationPermission` | `boolean` | `false` | 仅当显式设为 `true` 时才注入定位权限；设为 `false` 或省略时保持 `module.json5` 与 `string.json` 不变。启用后向 `entry/src/main/module.json5` 幂等写入 `ohos.permission.APPROXIMATELY_LOCATION` 与 `ohos.permission.LOCATION`（`usedScene` 绑定主 Ability 且 `when: "inuse"`，自动保留已有自定义 `reason` / `usedScene`）。 |
| `locationPermission` | `string` | `"Allow $(PRODUCT_NAME) to access your location"` | 仅在 `requestLocationPermission: true` 时生效；将 `$(PRODUCT_NAME)` 全局替换为 `expo.name` 后写入 `entry/src/main/resources/base/element/string.json` 的 `expo_approximately_location` 与 `expo_location`。 |

## API 对照表

原生模块名：`ExpoMaps`（ArkTS 模块类 `MapsModule`）；原生视图名：`ExpoMaps`（ArkUI 组件 `MapSurface`，基于 `@kit.MapKit` 的 `MapComponent` 与 `map.MapComponentController`）。若当前设备不支持 `SystemCapability.Map.Core`，视图将降级渲染提示文本 `"当前设备不支持 Map Kit 能力"`。

### 定位权限方法与 Hooks

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `getPermissionsAsync` | `() => Promise<PermissionResponse>` | **已支持**。检查 `ohos.permission.APPROXIMATELY_LOCATION` 当前授权状态。 |
| `requestPermissionsAsync` | `() => Promise<PermissionResponse>` | **已支持**。向用户申请 `ohos.permission.APPROXIMATELY_LOCATION` 与 `ohos.permission.LOCATION`；若用户仅授予模糊定位（精确定位被拒），回退返回 `APPROXIMATELY_LOCATION` 的已授权状态。 |
| `useLocationPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | **已支持**。基于 `createPermissionHook` 封装 `getPermissionsAsync` 与 `requestPermissionsAsync`。 |

### 命名空间与组件总览

| 导出项 | 平台归属 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `HarmonyMaps`（`harmony.d.ts` 扩展） | **HarmonyOS 专属扩展** | **已支持**。通过 `overlay/src/index.ts` 与 `harmony.d.ts` 扩展到 `expo-maps` 模块声明中，包含 `HarmonyMaps.View`、`HarmonyMaps.MapType`、`HarmonyMaps.MapColorScheme` 及对应类型定义；在非 HarmonyOS 平台上 `HarmonyMaps.View` 返回 `null`。 |
| `GoogleMaps.View` | Android（HarmonyOS 替代实现） | **替代实现**。通过 `overlay/src/google/GoogleMapsView.harmony.tsx` 转发至 `HarmonyMaps.View`：将 `properties.mapType === 'NORMAL'` 映射为 `'STANDARD'`，并将 `setCameraPosition(config)` 转为 `HarmonyMaps.View` 的相机控制命令（`duration > 0` 时启用动画）。开发模式下使用不支持的 `mapOptions.mapId` 或 `uiSettings.mapToolbarEnabled` 会打印 `console.warn`；部分 Google 专属样式与交互属性会被忽略，图层与事件细节建议实机比对。 |
| `GoogleMaps.StreetView` | Android 专属 | **不支持（功能缺口）**。未接入 Google 街景，在 HarmonyOS 上渲染返回 `null`。 |
| `AppleMaps.View` | iOS 专属 | **不支持（iOS 专属）**。在 HarmonyOS 上渲染返回 `null`；相关类型与枚举仍由上游 JS 正常导出以保证跨平台代码编译通过。 |

### `HarmonyMaps.View`（及 `GoogleMaps.View`）Props

> 注：下表列出 `HarmonyMaps.View` 支持的全部属性；通过 `GoogleMaps.View` 传入的同名属性会透传至 `HarmonyMaps.View`。

| 属性 | 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `style` | `StyleProp<ViewStyle>` | **已支持**。标准视图布局样式，内部 `MapComponent` 自动铺满容器 `100% × 100%`。 |
| `initialCamera` | `Camera`（`{ coordinates?, zoom?, bearing?, tilt? }`） | **已支持（HarmonyOS 扩展）**。仅在组件首次挂载（`aboutToAppear`）初始化 `MapOptions.position`；缺省坐标 `{ latitude: 0, longitude: 0 }`、缺省缩放级别 `10`。 |
| `camera` / `cameraPosition` | `Camera` / `CameraPosition` | **已支持**。受控相机位置（优先取 `camera`，其次 `cameraPosition`）；值变化时调用 `controller.moveCamera()` 立即移动视角。 |
| `mapType` | `HarmonyMaps.MapType`（`'STANDARD' \| 'NONE' \| 'SATELLITE' \| 'TERRAIN' \| 'HYBRID'`） | **已支持**。映射至 `mapCommon.MapType.*`（默认 `STANDARD`）。使用 `GoogleMaps.View` 时通过 `properties.mapType` 传入（`'NORMAL'` 自动转为 `'STANDARD'`）。 |
| `colorScheme` | `HarmonyMaps.MapColorScheme`（`'LIGHT' \| 'DARK' \| 'FOLLOW_SYSTEM'`） | **已支持**。映射至 `mapCommon.DayNightMode.DAY` / `NIGHT` / `AUTO`。 |
| `contentPadding` | `HarmonyMaps.ContentPadding`（`{ start?, end?, top?, bottom? }`） | **已支持**。映射至 `controller.setPadding({ left: start ?? 0, right: end ?? 0, top: top ?? 0, bottom: bottom ?? 0 })`。 |
| `uiSettings` | `Record<string, unknown>` / `GoogleMapsUISettings` | **部分支持**。已映射：`scrollGesturesEnabled`（默认 `true`）、`zoomGesturesEnabled`（默认 `true`）、`rotationGesturesEnabled` / `rotateGesturesEnabled`（默认 `true`）、`tiltGesturesEnabled`（默认 `true`）、`zoomControlsEnabled`（默认 `false`）、`compassEnabled`（默认 `true`）、`scaleBarEnabled`（默认 `false`）、`myLocationButtonEnabled`（默认 `false`）。已忽略 Google 专属字段：`mapToolbarEnabled`（`GoogleMaps.View` 在 `__DEV__` 下告警）、`indoorLevelPickerEnabled`、`scrollGesturesEnabledDuringRotateOrZoom`、`togglePitchEnabled`。 |
| `properties` | `Record<string, unknown>` / `GoogleMapsProperties` | **部分支持**。已映射：`isTrafficEnabled`（默认 `false`）、`isBuildingEnabled`（默认 `true`）、`isIndoorEnabled`（调用 `setIndoorMapEnabled`，依赖支持室内图的 Map Kit 构建）、`isMyLocationEnabled`（未注入 `userLocation.coordinates` 时生效）、`minZoomPreference` / `maxZoomPreference`（自动限幅至 `[2, 20]` 并保证 `min <= max`）。已忽略 Google 专属字段：`mapStyleOptions`、`selectionEnabled`。 |
| `userLocation` | `HarmonyMaps.UserLocation`（`{ coordinates, followUserLocation }`） | **已支持**。传入有效坐标时自动开启蓝点图层并通过 `controller.setMyLocation()` 注入自定义位置；当 `followUserLocation` 为 `true` 且 `userLocation` 变更时，以 300ms 动画移动相机跟随该坐标。 |
| `markers` | `HarmonyMaps.Marker[]` | **已支持**。自动跳过无效经纬度；支持 `id`、`coordinates`、`title`、`snippet`、`showCallout`（设为 `false` 时隐藏信息窗且点击/选中不弹出）、`draggable`、`zIndex`、`anchor`（`{ x, y }` 映射为 `anchorU`/`anchorV`）与 `icon`（支持 `SharedRef<'image'>` / 数值资源 ID 解析为 `image.PixelMap`，或非空字符串资源标识）。 |
| `polylines` | `HarmonyMaps.Polyline[]` | **已支持**。需至少 2 个有效坐标点；支持 `id`、`coordinates`、`color`（经 `processColor` 转换）、`width`、`geodesic`。 |
| `polygons` | `HarmonyMaps.Polygon[]` | **已支持**。需至少 3 个有效坐标点；支持 `id`、`coordinates`、`color`（填充色）、`lineColor`（描边色）、`lineWidth`（描边宽度）。 |
| `circles` | `HarmonyMaps.Circle[]` | **已支持**。需有效 `center` 且 `radius > 0`；支持 `id`、`center`、`radius`、`color`（填充色）、`lineColor`（描边色）、`lineWidth`（描边宽度）。 |
| `mapOptions` | `GoogleMapsMapOptions` | **不支持（Google 专属）**。原生层忽略；经 `GoogleMaps.View` 传入 `mapOptions.mapId` 时开发模式输出警告。 |

### Ref 实例方法（`HarmonyMaps.MapView` / `GoogleMaps.MapView`）

| 方法 | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `setCameraPosition`（`HarmonyMaps.View`） | `(options: { camera: Camera; animated?: boolean; duration?: number }) => void` | **已支持**。`animated` 为 `true` 时调用 `controller.animateCamera()`（`duration > 0` 时使用指定毫秒数，否则默认 `300` ms）；否则调用 `controller.moveCamera()` 立即生效。 |
| `setCameraPosition`（`GoogleMaps.View`） | `(config?: SetCameraPositionConfig) => void` | **已支持**。当 `config.duration > 0` 时以动画方式移动相机，否则立即移动。 |
| `selectMarker` | `(id?: string, options?: { zoom?: number; moveCamera?: boolean }) => Promise<void>` | **已支持**。若传入 `id` 在当前 `markers` 中不存在，则 reject 并附带错误码 `ERR_MARKER_NOT_FOUND`；存在时弹出目标标记信息窗（除非该标记 `showCallout === false`）并关闭其他标记信息窗，且在 `options.moveCamera !== false` 时以 300ms 动画将相机移动至标记位置（可选应用 `options.zoom`）。传 `undefined` 时清除所有信息窗选中态。 |

### Events

| 事件回调 | 载荷类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `onMapReady` | `() => void` | **已支持（HarmonyOS 扩展）**。`MapComponent` 回调返回 `MapComponentController` 时触发。 |
| `onMapLoaded` | `() => void` | **已支持**。映射自 Map Kit `mapLoad` 事件。 |
| `onMapError` | `(error: { message: string }) => void` | **已支持（HarmonyOS 扩展）**。Map Kit 初始化报错（`[code] message`）或应用属性异常时触发。 |
| `onCameraMove` | `(event: CameraMoveEvent) => void` | **已支持**。地图就绪时及 `cameraMove` 时触发，包含 `{ coordinates, zoom, tilt, bearing, latitudeDelta, longitudeDelta }`（视野跨度通过 `controller.getProjection().getVisibleRegion().bounds` 计算）。 |
| `onCameraIdle` | `(event: CameraMoveEvent) => void` | **已支持（HarmonyOS 扩展）**。相机停止移动（Map Kit `cameraIdle`）时触发。 |
| `onMapClick` | `(event: { coordinates: Coordinates }) => void` | **已支持**。点击地图空白区域（`mapClick`）触发。 |
| `onMapLongClick` | `(event: { coordinates: Coordinates }) => void` | **已支持**。长按地图（`mapLongClick`）触发。 |
| `onPOIClick` | `(event: { name: string; coordinates: Coordinates }) => void` | **已支持**。点击地图 POI（`poiClick`）且存在坐标位置时触发。 |
| `onMarkerClick` | `(marker: HarmonyMaps.Marker) => void` | **已支持**。点击标记时回传原始 JS `Marker` 对象（若标记 `showCallout === false` 会自动抑制信息窗显示）。 |
| `onPolylineClick` | `(polyline: HarmonyMaps.Polyline) => void` | **已支持**。点击折线时回传原始 JS `Polyline` 对象。 |
| `onPolygonClick` | `(polygon: HarmonyMaps.Polygon) => void` | **已支持**。点击多边形时回传原始 JS `Polygon` 对象。 |
| `onCircleClick` | `(circle: HarmonyMaps.Circle) => void` | **已支持**。点击圆形覆盖物时回传原始 JS `Circle` 对象。 |

### Constants & Enums

| 名称 | 成员与值 | 说明 |
| --- | --- | --- |
| `HarmonyMaps.MapType` | `STANDARD = 'STANDARD'`、`NONE = 'NONE'`、`SATELLITE = 'SATELLITE'`、`TERRAIN = 'TERRAIN'`、`HYBRID = 'HYBRID'` | **HarmonyOS 扩展常量**，映射至 `mapCommon.MapType`。 |
| `HarmonyMaps.MapColorScheme` | `LIGHT = 'LIGHT'`、`DARK = 'DARK'`、`FOLLOW_SYSTEM = 'FOLLOW_SYSTEM'` | **HarmonyOS 扩展常量**，映射至 `mapCommon.DayNightMode`。 |
| `GoogleMaps.MapType` | `HYBRID`、`NORMAL`、`SATELLITE`、`TERRAIN` | `GoogleMaps.View` 在 HarmonyOS 上自动将 `NORMAL` 映射为 `STANDARD`。 |
| `GoogleMaps.MapColorScheme` | `LIGHT`、`DARK`、`FOLLOW_SYSTEM` | 与 `HarmonyMaps.MapColorScheme` 对齐。 |
| `AppleMaps.*` | `MapType`、`MapStyleElevation`、`MapColorScheme`、`ContourStyle` | iOS 专属枚举，上游正常导出，HarmonyOS 不渲染 `AppleMaps.View`。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_MARKER_NOT_FOUND` | 调用 `selectMarker(id)` 时传入了非 `undefined` 且不在当前 `props.markers` 列表中的标记 `id`。 |

### Permissions

| HarmonyOS 权限名 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 加载 Map Kit 在线地图瓦片与服务数据。 | 已在 `expo-module.config.json` 与 HAR `module.json5` 中默认声明。 |
| `ohos.permission.GET_NETWORK_INFO` | Map Kit 感知网络状态以加载地图数据。 | 已在 `expo-module.config.json` 中默认声明。 |
| `ohos.permission.APPROXIMATELY_LOCATION` | 获取模糊定位以展示用户当前位置。 | 在 `app.json` 插件中配置 `requestLocationPermission: true` 后自动注入（含 `reason` 与 `usedScene`）。 |
| `ohos.permission.LOCATION` | 获取精确定位以展示高精度用户位置。 | 在 `app.json` 插件中配置 `requestLocationPermission: true` 后自动注入（含 `reason` 与 `usedScene`）。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
