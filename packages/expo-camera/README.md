# @expo-rnoh/expo-camera

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-camera) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/camera/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-camera` 的 HarmonyOS 伴生实现（ArkTS 原生模块 HAR、JS/TS Overlay 与 Config Plugin），基于 HarmonyOS `@kit.CameraKit`、`@kit.MediaKit`、`@kit.ScanKit`、`@kit.ImageKit`、`@kit.CoreFileKit` 与 `XComponent` 渲染表面提供相机实时预览、拍照、录像、系统/图片/实时条码扫描及 `PictureRef` 图像引用能力，与官方 `expo-camera` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-camera@57.0.6`，当前伴生包版本 `57.0.6-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-camera
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
  scanFromURLAsync,
} from 'expo-camera';
```

> **提示**：若使用 `cameraRef.takePictureAsync({ pictureRef: true })` 获取 `PictureRef` 并调用 `savePictureAsync()`，HarmonyOS 实现需要项目中同时集成 `expo-image-manipulator`（原生模块 `ExpoImageManipulator`）与 `expo-file-system`（原生模块 `FileSystem`）。

### Config Plugin 与权限配置

本包内置 HarmonyOS Config Plugin，在 `app.json` / `app.config.js` 中配置插件并执行 `expo prebuild -p harmony` 时，会自动向宿主工程的 `harmony/entry/src/main/module.json5` 注入相机与麦克风权限（本包 HAR 的 `module.json5` 同时预置了 `$string:expo_camera` 与 `$string:expo_microphone` 权限说明资源，默认 `when: "inuse"`）：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "允许 $(PRODUCT_NAME) 使用相机进行拍摄",
          "microphonePermission": "允许 $(PRODUCT_NAME) 使用麦克风录制视频声音",
          "recordAudioAndroid": true
        }
      ]
    ]
  }
}
```

| 插件选项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `cameraPermission` | `string \| false` | 默认启用 | 非 `false` 时向 `module.json5` 注入 `ohos.permission.CAMERA`；设为 `false` 则不注入。注意：HarmonyOS 插件仅控制权限开关，不将自定义文案写入 `string.json`。 |
| `microphonePermission` | `string \| false` | 默认启用 | 当 `microphonePermission !== false` 且 `recordAudioAndroid !== false` 时向 `module.json5` 注入 `ohos.permission.MICROPHONE`；设为 `false` 则不注入。 |
| `recordAudioAndroid` | `boolean` | `true` | 设为 `false` 时同样不向 HarmonyOS `module.json5` 注入 `ohos.permission.MICROPHONE`（适合仅拍照或静音录像场景）。 |
| `barcodeScannerEnabled` | `boolean` | `true` | 上游 Android 专属选项（控制是否打入 MLKit 依赖），HarmonyOS 插件忽略；HarmonyOS 扫码直接使用系统 `@kit.ScanKit`。 |

## API 对照表

### Permissions 与 Hooks

底层通过 `@expo-rnoh/expo-modules-core` 的 `ExpoPermissions`（`@kit.AbilityKit` `abilityAccessCtrl`）校验与申请运行时权限。

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `useCameraPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | React Hook，封装 `Camera.getCameraPermissionsAsync` 与 `Camera.requestCameraPermissionsAsync`。 |
| `useMicrophonePermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | React Hook，封装 `Camera.getMicrophonePermissionsAsync` 与 `Camera.requestMicrophonePermissionsAsync`。 |
| `Camera.getCameraPermissionsAsync` | `() => Promise<PermissionResponse>` | 查询 `ohos.permission.CAMERA` 授权状态（未请求且未授权时 `status` 为 `'undetermined'`，曾请求被拒为 `'denied'`，`expires` 固定 `'never'`）。 |
| `Camera.requestCameraPermissionsAsync` | `() => Promise<PermissionResponse>` | 弹窗向用户申请 `ohos.permission.CAMERA` 权限并返回 `PermissionResponse`。 |
| `Camera.getMicrophonePermissionsAsync` | `() => Promise<PermissionResponse>` | 查询 `ohos.permission.MICROPHONE` 授权状态。 |
| `Camera.requestMicrophonePermissionsAsync` | `() => Promise<PermissionResponse>` | 弹窗向用户申请 `ohos.permission.MICROPHONE` 权限并返回 `PermissionResponse`。 |

### Methods

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `scanFromURLAsync`（亦挂于 `Camera.scanFromURLAsync`） | `(url: string, barcodeTypes?: BarcodeType[]) => Promise<BarcodeScanningResult[]>` | 对给定图片 URI 进行离线条码识别（上游 JS 默认 `barcodeTypes = ['qr']`，传入 `[]` 时原生映射为 `scanCore.ScanType.ALL`）。先校验 `url` 非空与 `canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')`，再调用 `@kit.ScanKit` `detectBarcode.decode({ uri }, { scanTypes, enableMultiMode: true })` 返回全部匹配条码结果（含 `type`、`data`、`raw`、`cornerPoints`、`bounds`）。 |

### Components：`CameraView`

原生视图名为 `ExpoCamera`（ArkTS 组件 `CameraSurface`），使用 `XComponent({ type: XComponentType.SURFACE })` 承载 `@kit.CameraKit` 预览。

> **跨包纹理协同**：HarmonyOS `CameraView` Overlay 在挂载时会在 `globalThis.__expoCameraReaders` 中按视图句柄注册预览帧读取器（调用原生 `readTextureFrame`，将当前预览表面缩放到最长边 `<= 192px` 的 RGBA Base64），供 `expo-gl` 等包在无需新建相机会话的情况下读取实时相机帧。

#### `CameraView` 静态属性与静态方法

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `CameraView.isModernBarcodeScannerAvailable` | `boolean` | 读取原生常量，取决于 `canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')`。 |
| `CameraView.isAvailableAsync` | `() => Promise<boolean>` | 查询 `camera.getCameraManager().getSupportedCameras().length > 0`；设备无摄像头或查询异常时返回 `false`。 |
| `CameraView.getAvailableVideoCodecsAsync` | `() => Promise<VideoCodec[]>` | 固定返回 `['avc1']`（对应 HarmonyOS 录像使用的 H.264 / `VIDEO_AVC` 编码）。 |
| `CameraView.launchScanner` | `(options?: ScanningOptions) => Promise<void>` | 当设备支持 ScanKit 时调用 `scanBarcode.startScanForResult(ability, { scanTypes, enableAlbum: true })` 拉起系统扫码界面（支持相册选图）；扫码成功通过 `onModernBarcodeScanned` 事件派发首个匹配结果；用户取消（错误码 `1000500002`）静默返回。`ScanningOptions` 中 iOS 专属项（`isPinchToZoomEnabled`、`isGuidanceEnabled`、`isHighlightingEnabled`）忽略。 |
| `CameraView.dismissScanner` | `() => Promise<void>` | **功能受限（空实现）**。原生直接返回 `null`；HarmonyOS 系统 `startScanForResult` 界面在扫码完成或用户取消后自动关闭，不支持代码主动关闭。 |
| `CameraView.onModernBarcodeScanned` | `(listener: (event: ScanningResult) => void) => EventSubscription` | 订阅原生模块 `ExpoCamera` 的 `onModernBarcodeScanned` 事件（HarmonyOS 派发对象同时包含 `bounds` 与 `cornerPoints`）。 |
| `CameraView.ConversionTables` | `{ type, flash }` | 上游属性转换表；HarmonyOS 原生侧直接使用字符串枚举值，不在原生模块上导出 `Type` / `FlashMode` 映射表。 |

#### `CameraView` 实例方法（通过 `ref` 调用）

| 方法 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `getSupportedFeatures` | `() => { isModernBarcodeScannerAvailable: boolean; toggleRecordingAsyncAvailable: boolean }` | 返回设备能力标志：`toggleRecordingAsyncAvailable` 固定为 `true`，`isModernBarcodeScannerAvailable` 取决于设备是否支持 `SystemCapability.Multimedia.Scan.ScanBarcode`。 |
| `getAvailablePictureSizesAsync` | `() => Promise<string[]>` | 返回当前相机 `NORMAL_PHOTO` 场景支持的所有拍照分辨率（格式 `"<width>x<height>"`）；未就绪时返回 `[]`。 |
| `getAvailableLensesAsync` | `() => Promise<string[]>` | 返回 `manager.getSupportedCameras()` 的所有摄像头 `cameraId` 列表；未就绪时返回 `[]`。 |
| `pausePreview` | `() => Promise<void>` | 停止 `PhotoSession` 预览并暂停实时条码扫描轮询。 |
| `resumePreview` | `() => Promise<void>` | 恢复 `PhotoSession` 预览，若已配置 `onBarcodeScanned` 则重新启动扫码轮询。 |
| `takePictureAsync` | `(options?: CameraPictureOptions) => Promise<CameraCapturedPicture>` | 调用 `PhotoOutput.capture` 拍照并写入 `cacheDir/<uuid>.jpg`，返回 `{ width, height, uri, format: 'jpg', base64?, exif? }`（15 秒超时；预览未就绪或并发拍照抛 `ERR_CAMERA_BUSY`）。<br>• `quality`（默认 `1`）：映射至 `QUALITY_LEVEL_HIGH`（`> 0.7`）/ `MEDIUM`（`> 0.3`）/ `LOW`。<br>• `exif`：`true` 时读取 13 项 EXIF 属性（宽高、机型、方向、拍摄时间、曝光、光圈、焦距与 GPS 经纬度，自动过滤缺失/默认值）。<br>• `base64`：`true` 时附带 JPEG Base64。<br>• `mirror`：设备支持时设置镜像（优先于 `CameraView` 的 `mirror` prop）。<br>• `onPictureSaved`：写入完成后触发 `onPictureSaved` 回调并同时 resolve。<br>• 忽略项：`additionalExif`、`skipProcessing`、`shutterSound` 及 Web 专属项（`scale`、`imageType`、`isImageMirror`）。 |
| `takePictureAsync({ pictureRef: true })` | `(options: CameraPictureOptions & { pictureRef: true }) => Promise<PictureRef>` | 由 HarmonyOS Overlay 实现：完成原生拍照后，通过 `ExpoImageManipulator.renderAsync` 将临时 JPEG 转为原生 `SharedRef<'image'>` 包装为 `PictureRef` 返回，并自动删除中间缓存文件（会忽略 `onPictureSaved` 与 `fastMode`）。 |
| `recordAsync` | `(options?: CameraRecordingOptions) => Promise<{ uri: string } \| undefined>` | 关闭当前拍照会话，切换至 `NORMAL_VIDEO` 场景的 `VideoSession` + `media.AVRecorder` 录制 MP4（H.264 `VIDEO_AVC`，默认码率 `5 Mbps`，帧率夹取接近 30fps；未静音时附带单声道 `44.1kHz` / `128kbps` `AUDIO_AAC` 音轨），输出 `cacheDir/<uuid>.mp4`。支持 `options.maxDuration`（秒，到期自动停录并 resolve `{ uri }`）；忽略 `maxFileSize`、`codec`（iOS 专属）与已弃用的 `options.mirror`。停录或出错后自动恢复拍照预览会话。 |
| `toggleRecordingAsync` | `() => Promise<void \| undefined>` | 录像进行中交替调用 `AVRecorder.pause()` / `AVRecorder.resume()`；未在录像时无操作。 |
| `stopRecording` | `() => void` | 停止当前录像并释放录制器，使 `recordAsync` resolve `{ uri }` 并重新打开预览会话。 |

#### `CameraView` Props 与 Events

| 属性 / 回调 | 类型 | 默认值 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `facing` | `CameraType`（`'back' \| 'front'`） | `'back'` | 切换后置/前置摄像头（变更时重建相机会话；设备无匹配镜头抛 `ERR_CAMERA_UNAVAILABLE`）。 |
| `flash` | `FlashMode`（`'off' \| 'on' \| 'auto' \| 'screen'`） | `'off'` | 透传原生 `flashMode`，映射为 `FLASH_MODE_CLOSE` / `OPEN` / `AUTO`（`enableTorch` 为 `true` 时优先常亮）。**差异**：`'screen'` 屏幕补光未单独实现，回退为关闭闪光灯。 |
| `enableTorch` | `boolean` | `false` | 开启常亮手电筒（`FLASH_MODE_ALWAYS_OPEN`）。 |
| `zoom` | `number` | `0` | 取值 `[0, 1]`（超出时夹取），线性映射到 `session.getZoomRatioRange()` 的 `[min, max]` 变焦倍率。 |
| `autofocus` | `FocusMode`（`'off' \| 'on'`） | `'off'` | 透传原生 `autoFocus`：`'on'` 映射为 `FOCUS_MODE_AUTO`，`'off'` 映射为 `FOCUS_MODE_CONTINUOUS_AUTO`。 |
| `active` | `boolean` | `true` | 设为 `false` 时关闭相机会话与扫码轮询；恢复 `true` 时重新打开预览。 |
| `pictureSize` | `string` | — | 按 `"<width>x<height>"` 匹配拍照 profile（未匹配回退首个 profile），并自动选择同纵横比且宽 `<= 1920` 的最优预览 profile；变更时重建会话。 |
| `mirror` | `boolean` | `false` | 拍照时在支持镜像的设备上控制 `PhotoCaptureSetting.mirror`；录像时在前置摄像头且支持镜像的设备上调用 `VideoOutput.enableMirror`。 |
| `mute` | `boolean` | `false` | 设为 `true` 时录像不配置麦克风音频源，仅录视频轨。 |
| `videoQuality` | `VideoQuality`（`'2160p' \| '1080p' \| '720p' \| '480p' \| '4:3'`） | `'720p'` | 映射目标分辨率 `3840x2160` / `1920x1080` / `1280x720` / `720x480` / `640x480`，优先匹配 30fps 且与预览纵横比兼容的 `YUV_420_SP` 视频配置。 |
| `videoBitrate` | `number` | `5000000` | 指定录像目标码率（bps，须为正有限数，否则回退 `5_000_000`）。 |
| `videoStabilizationMode` | `VideoStabilization`（`'off' \| 'auto' \| 'standard' \| 'cinematic'`） | `'auto'` | 映射为 `VideoStabilizationMode` 的 `OFF` / `AUTO` / `MIDDLE` / `HIGH`（不支持时静默忽略）。 |
| `barcodeScannerSettings` | `BarcodeSettings` | — | 配置 `{ barcodeTypes: BarcodeType[] }` 过滤实时扫码格式；传入不支持的类型将触发 `onMountError`。 |
| `onBarcodeScanned` | `(scanningResult: BarcodeScanningResult) => void` | — | 设置后自动启用预览实时扫码：`CameraScanner` 每 `180ms`（连续失败 4 次后降频至 `1000ms` 并派发一次 `onMountError`）从当前预览 Surface 抓取 `PixelMap`（转 NV21），调用 `detectBarcode.decodeImage` 识别多码并按视图尺寸缩放 `bounds`/`cornerPoints`，对同一 `type:data` 做 `500ms` 去重。录像或预览暂停时自动停止。 |
| `onCameraReady` | `() => void` | — | `PhotoSession` 启动成功后触发。 |
| `onMountError` | `(event: CameraMountError) => void` | — | 打开相机会话失败、不支持 ScanKit 或实时扫码连续解码失败时触发，载荷 `{ message }`。 |
| `onAvailableLensesChanged` | `(event: AvailableLenses) => void` | — | 相机打开完成后触发，载荷 `{ lenses: string[] }`。 |
| `mode` | `CameraMode`（`'picture' \| 'video'`） | `'picture'` | 原生已接收但未改变会话模式（预览统一使用 `NORMAL_PHOTO`，调用 `recordAsync` 时自动切换至 `NORMAL_VIDEO`）。 |
| `ratio` / `animateShutter` | `CameraRatio` / `boolean` | — | 原生已声明接收但当前未处理（无实际效果）。 |
| `selectedLens` / `responsiveOrientationWhenOrientationLocked` / `onResponsiveOrientationChanged` / `poster` | 见上游定义 | — | iOS / Web 专属属性，HarmonyOS 上忽略或不会触发。 |

### Classes：`PictureRef`

HarmonyOS 由 `PictureRef.harmony.ts` Overlay 实现，包装 `ExpoImageManipulator` 返回的原生 `SharedRef<'image'>` 对象，可直接传给支持图像引用的 Expo 组件（如 `expo-image`）。不可直接 `new PictureRef()`（抛 `ERR_CAMERA_CAPTURE`），需通过 `cameraRef.takePictureAsync({ pictureRef: true })` 获取。

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `width` / `height` | `number` | 图像像素宽度与高度（只读）。 |
| `nativeRefType` | `'image'` | 固定为 `'image'`（只读）。 |
| `savePictureAsync` | `(options?: SavePictureOptions) => Promise<PhotoResult>` | 通过 `ExpoImageManipulator.saveAsync` 以 JPEG 编码保存至缓存目录返回 `{ uri, width, height, base64? }`。<br>• `quality`（默认 `1`）：须在 `[0, 1]` 内，否则抛 `RangeError`。<br>• `metadata`：非空时由 `attachMetadata` 直接在 JPEG 头部（JFIF APP0 后）插入 3 字节对齐的 Adobe XMP `APP1` 段（写入 `tiff:*` 标准标签及 `<expo:metadata>` JSON），无需在 JS 侧重解码图片；超 APP1 65535 字节上限抛 `RangeError`，写入失败自动清理输出文件。<br>• 实例已释放时抛 `ERR_CAMERA_PICTURE_RELEASED`。 |
| `release` | `() => void` | 释放底层原生图像引用；若仍有未完成的 `savePictureAsync` 调用，会延后至全部保存操作结束后释放。多次调用幂等。 |

### 支持的条码类型与核心类型 / 枚举

- **支持的全部 13 种 `BarcodeType`**（完整映射到 `@kit.ScanKit` `scanCore.ScanType`）：`aztec`、`codabar`、`code39`、`code93`、`code128`、`datamatrix`、`ean8`、`ean13`、`itf14`、`pdf417`、`qr`、`upc_a`、`upc_e`。传入列表之外的名称将抛出 `ERR_CAMERA_BARCODE_TYPE`。
- **导出枚举与核心类型**：`PermissionStatus`、`PermissionResponse`、`CameraType`、`FlashMode`、`CameraMode`、`CameraRatio`、`FocusMode`、`VideoCodec`、`VideoStabilization`、`VideoQuality`、`CameraOrientation`、`CameraCapturedPicture`、`CameraPictureOptions`、`CameraRecordingOptions`、`CameraViewProps`、`CameraMountError`、`AvailableLenses`、`BarcodeSettings`、`BarcodeType`、`BarcodeBounds`、`BarcodePoint`、`BarcodeSize`、`BarcodeScanningResult`、`ScanningOptions`、`ScanningResult`、`PhotoResult`、`SavePictureOptions`、`CameraNativeModule`、`Subscription`。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_CAMERA_INVALID_URL` | `scanFromURLAsync` 传入空字符串或非字符串 URI。 |
| `ERR_CAMERA_SCANNER_UNAVAILABLE` | 设备不支持 `SystemCapability.Multimedia.Scan.ScanBarcode`，调用 `scanFromURLAsync` 或 `launchScanner` 时抛出。 |
| `ERR_CAMERA_BARCODE_TYPE` | `barcodeTypes` 中包含不受支持的条码类型名称。 |
| `ERR_CAMERA_SCAN_FAILED` | `scanFromURLAsync` 调用 ScanKit 解码图片失败。 |
| `ERR_CAMERA_SCANNER` | `launchScanner` 系统扫码执行异常（用户主动取消不抛错）。 |
| `ERR_CAMERA_UNAVAILABLE` | 未找到匹配朝向的摄像头、无可用拍照/录像配置，或调用 `PictureRef.capture` 时相机视图未挂载。 |
| `ERR_CAMERA_BUSY` | 相机未就绪、预览未运行，或在已有拍照/录像任务进行中重复触发拍照或录像。 |
| `ERR_CAMERA_RECORDING` | 启动或停止 `AVRecorder` 视频录制失败。 |
| `ERR_CAMERA_COMMAND` | 视图层收到不支持的原生命令。 |
| `ERR_CAMERA_CAPTURE` | 直接调用 `new PictureRef()` 或原生拍照未返回有效图像 URI。 |
| `ERR_CAMERA_PICTURE_RELEASED` | 在已调用 `release()` 的 `PictureRef` 上继续调用 `savePictureAsync()`。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
