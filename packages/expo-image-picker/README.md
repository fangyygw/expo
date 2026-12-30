# @expo-rnoh/expo-image-picker

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-image-picker) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/imagepicker/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-image-picker` 的 HarmonyOS 伴生实现（原生实现与配置插件），基于 HarmonyOS `@kit.CameraKit`、`@kit.MediaLibraryKit`、`@kit.ImageKit` 与 `@kit.MediaKit` 提供系统相机拍摄、图库选择、图片压缩、EXIF 读取与 Base64 编码能力，与官方 `expo-image-picker` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-image-picker@57.0.22`，当前伴生包版本 `57.0.22-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-image-picker
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as ImagePicker from 'expo-image-picker';
```

### Config Plugin 与权限配置

在 `app.json` / `app.config.js` 中注册 `expo-image-picker` 插件后，执行 `npx expo prebuild -p harmony` 会自动在 HarmonyOS 工程中配置相机与麦克风权限及权限使用说明文案：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-image-picker",
        {
          "cameraPermission": "允许 $(PRODUCT_NAME) 使用相机拍摄照片和视频",
          "microphonePermission": "允许 $(PRODUCT_NAME) 使用麦克风录制视频声音"
        }
      ]
    ]
  }
}
```

插件支持的配置项与 HarmonyOS 侧处理逻辑如下：

| 配置项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `cameraPermission` | `string \| false` | 启用（使用 `$string:expo_camera`） | 不为 `false` 时，在 `entry/src/main/module.json5` 中声明 `ohos.permission.CAMERA`（`usedScene.when` 为 `"inuse"`，绑定主 Ability）。传入字符串时，将 `$(PRODUCT_NAME)` 替换为 `expo.name` 并写入 `entry/src/main/resources/base/element/string.json` 的 `expo_camera`；未传字符串时使用本包 HAR 内置默认文案（`"仅在用户选择拍摄时使用相机"`）。设为 `false` 时跳过注入。 |
| `microphonePermission` | `string \| false` | 启用（使用 `$string:expo_microphone`） | 不为 `false` 时，在 `entry/src/main/module.json5` 中声明 `ohos.permission.MICROPHONE`（`usedScene.when` 为 `"inuse"`，绑定主 Ability）。传入字符串时，替换 `$(PRODUCT_NAME)` 并写入 `string.json` 的 `expo_microphone`；未传字符串时使用本包 HAR 内置默认文案（`"仅在用户拍摄视频时使用麦克风"`）。设为 `false` 时跳过注入。 |
| `photosPermission` | `string \| false` | — | 仅 iOS 生效，HarmonyOS 忽略（系统 `PhotoViewPicker` 无需全局相册权限）。 |
| `colors` / `dark.colors` | `ImagePickerColors` | — | 仅 Android 裁剪界面生效，HarmonyOS 忽略。 |

> **已有权限保护**：若 `module.json5` 中已存在 `ohos.permission.CAMERA` 或 `ohos.permission.MICROPHONE`，插件会自动去重并保留已有的自定义 `reason` 与 `usedScene`，仅补齐缺失字段。

## API 对照表

本伴生包在 HarmonyOS 侧注册原生模块 `ImagePickerModule`（原生模块名 `ExponentImagePicker`）。所有选取或拍摄的媒体文件都会复制到应用缓存目录 `${cacheDir}/ImagePicker/` 中，以规范的 `file://` URI 返回。

### Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `launchCameraAsync` | `(options?: ImagePickerOptions) => Promise<ImagePickerResult>` | ✅ 支持。检查 `SystemCapability.Multimedia.Camera.Core`（不可用时抛 `ERR_CAMERA_UNAVAILABLE`），调用 `@kit.CameraKit` 的 `cameraPicker.pick()` 调起系统相机拍摄照片或视频。单媒体类型拍摄时预建沙盒目标文件传给 `profile.saveUri`，取消或未写入时自动清理；拍摄完成后执行与图库选择一致的尺寸、方向校正、压缩、EXIF 与 Base64 处理。 |
| `launchImageLibraryAsync` | `(options?: ImagePickerOptions) => Promise<ImagePickerResult>` | ✅ 支持。检查 `SystemCapability.FileManagement.PhotoAccessHelper.Core`（不可用时抛 `ERR_MEDIA_LIBRARY_UNAVAILABLE`），调用 `@kit.MediaLibraryKit` 的 `PhotoViewPicker.select()` 打开系统图库选择器。支持单选/多选（单次上限 500）、图片/视频筛选、单选编辑、JPEG 压缩、EXIF 读取与 Base64 编码；取消选择时返回 `{ canceled: true, assets: null }`。 |
| `getCameraPermissionsAsync` | `() => Promise<CameraPermissionResponse>` | ✅ 支持。通过 `ExpoPermissions.check('ohos.permission.CAMERA')` 查询相机权限状态。 |
| `requestCameraPermissionsAsync` | `() => Promise<CameraPermissionResponse>` | ✅ 支持。通过 `ExpoPermissions.request(['ohos.permission.CAMERA'])` 动态申请相机权限。 |
| `getMediaLibraryPermissionsAsync` | `(writeOnly?: boolean) => Promise<MediaLibraryPermissionResponse>` | ⚠️ 系统选择器授权模型。HarmonyOS 通过系统 `PhotoViewPicker` 仅向应用临时授权所选媒体，无需申请全局相册权限；设备支持 `PhotoAccessHelper.Core` 时返回 `granted: true, canAskAgain: false, accessPrivileges: 'limited'`，否则返回 `granted: false, accessPrivileges: 'none'`。忽略 `writeOnly`。 |
| `requestMediaLibraryPermissionsAsync` | `(writeOnly?: boolean) => Promise<MediaLibraryPermissionResponse>` | ⚠️ 与 `getMediaLibraryPermissionsAsync` 相同，不弹出系统权限弹窗，直接返回系统选择器授权状态（`accessPrivileges: 'limited'` 或 `'none'`）。忽略 `writeOnly`。 |
| `getPendingResultAsync` | `() => Promise<ImagePickerResult \| ImagePickerErrorResult \| null>` | ⚠️ 平台专属（Android 专属）。仅 Android 用于恢复被系统销毁的 `MainActivity` 结果，HarmonyOS 与 iOS/Web 一致固定返回 `null`。 |

### Hooks

| Hook | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useCameraPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | ✅ 支持。封装 `getCameraPermissionsAsync` 与 `requestCameraPermissionsAsync`。 |
| `useMediaLibraryPermissions` | `(options?: PermissionHookOptions<{ writeOnly?: boolean }>) => [MediaLibraryPermissionResponse \| null, () => Promise<MediaLibraryPermissionResponse>, () => Promise<MediaLibraryPermissionResponse>]` | ⚠️ 支持。封装 `getMediaLibraryPermissionsAsync` 与 `requestMediaLibraryPermissionsAsync`，受系统选择器授权模型影响，可用时返回 `accessPrivileges: 'limited'`。 |

### `ImagePickerOptions` 选项支持情况

| 选项 | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `mediaTypes` | `MediaType \| MediaType[] \| MediaTypeOptions` | ✅ 支持 `'images'`、`'videos'` 及数组组合（默认 `['images']`）；旧版 `MediaTypeOptions` 由上游 JS 自动转换并输出废弃警告。`'livePhotos'` 为 iOS 专属，在 HarmonyOS 上无实况照片配对视频行为（未含 `'videos'` 时按图片处理）。 |
| `allowsMultipleSelection` | `boolean` | ✅ 支持（图库选择）。为 `true` 时允许一次选择多个媒体文件，并自动禁用 `allowsEditing`。 |
| `selectionLimit` | `number` | ✅ 支持（图库多选时生效）。传入 `0` 或缺省时上限为 `500`；传入正数时向下取整并限制在 `1`–`500`。 |
| `allowsEditing` | `boolean` | ⚠️ 部分支持（仅图库单选）。映射至 `PhotoSelectOptions.isEditSupported = !!allowsEditing && !allowsMultipleSelection`，由系统图库选择器提供编辑能力；拍摄场景与多选场景不生效。 |
| `cameraType` | `CameraType` | ✅ 支持（相机拍摄）。`'front'` 映射为 `CAMERA_POSITION_FRONT`，其余默认 `CAMERA_POSITION_BACK`。 |
| `videoMaxDuration` | `number` | ✅ 支持（相机录像）。须为非负有限数（否则抛 `ERR_INVALID_ARGUMENT`）；大于 `0` 时传入 `cameraPicker.PickerProfile.videoDuration`（秒）。 |
| `quality` | `number` | ✅ 支持（静态图片）。取值 `0`–`1`（超出范围抛 `ERR_INVALID_ARGUMENT`）。当 `0 <= quality < 1` 时，使用 `@kit.ImageKit` `ImagePacker` 重编码为 JPEG（`quality` 换算为 `0`–`100` 整数，优先保留属性 `needsPackProperties: true`，失败时回退 `false`），并更新 `uri`、`fileSize`、`mimeType` 为 `image/jpeg` 及 `.jpg` 文件名。**跳过重编码**：`PNG`、`GIF`、`BMP` 图片保留原文件不做有损压缩。 |
| `exif` | `boolean` | ✅ 支持（静态图片）。为 `true` 时通过 `image.ImageSource.getImageProperties()` 读取 29 项常用 EXIF 标签（宽高、相机厂商/型号/镜头、软件、方向、拍摄/原始/数字化时间、曝光/光圈/ISO/测光/白平衡/闪光灯/焦距/色彩空间、GPS 经纬度与海拔等），过滤空值与占位符 `'default_exif_value'`。 |
| `base64` | `boolean` | ✅ 支持（静态图片）。为 `true` 时使用 `@kit.ArkTS` `util.Base64Helper` 对最终图片字节（压缩后或原图）编码；视频资产不返回 `base64`（为 `null`）。 |
| `aspect` / `shape` / `defaultTab` / `legacy` | Android 专属选项 | ❌ HarmonyOS 原生忽略（注意：上游 JS 的 `launchCameraAsync` 仍会校验 `aspect` 必须为正数数组）。 |
| `orderedSelection` / `presentationStyle` / `preferredAssetRepresentationMode` / `videoExportPreset` / `videoQuality` / `shouldDownloadFromNetwork` | iOS 专属选项 | ❌ HarmonyOS 原生忽略。 |

### `ImagePickerAsset` 返回字段说明

| 字段 | 类型 | HarmonyOS 真实行为 |
| --- | --- | --- |
| `uri` | `string` | 复制到 `${cacheDir}/ImagePicker/` 后的规范 `file://` 本地文件 URI。 |
| `fileName` | `string` | 从原始 URI 解析出的文件名；触发 JPEG 压缩时扩展名替换为 `.jpg`。 |
| `type` | `'image' \| 'video'` | 根据拍摄类型、MIME 类型或扩展名判定。 |
| `width` / `height` | `number` | 图片通过 `@kit.ImageKit` 读取并根据 EXIF `Orientation`（90°/270° 旋转）自动交换宽高；视频通过 `@kit.MediaKit` `AVMetadataExtractor` 读取并根据 `videoOrientation` 自动校正旋转后的宽高。 |
| `fileSize` | `number` | 最终文件字节数（经压缩后反映压缩文件大小）。 |
| `duration` | `number \| null` | 视频时长（毫秒），图片为 `null`。 |
| `mimeType` | `string \| undefined` | 优先通过 `@kit.ArkData` `uniformTypeDescriptor` 按扩展名识别，结合图片/视频元数据补充；无法识别时图片回退 `image/jpeg`、视频回退 `video/mp4`。 |
| `base64` | `string \| null` | 仅图片且 `options.base64 === true` 时返回 Base64 字符串，其余为 `null`。 |
| `exif` | `Record<string, string> \| null` | 仅图片且 `options.exif === true` 时返回键值对象，其余为 `null`。 |
| `assetId` | `string \| null` | 从图库选取且原始 URI 以 `file://media/` 开头时保留原始媒体库 URI；相机拍摄或其他来源为 `null`。 |
| `pairedVideoAsset` / `file` | iOS / Web 专属字段 | 不返回（`undefined`）。 |

### Enums

| 枚举 | HarmonyOS 支持说明 |
| --- | --- |
| `CameraType` | ✅ 支持（`back` / `front`）。 |
| `PermissionStatus` | ✅ 支持（`granted` / `denied` / `undetermined`，自 `expo-modules-core` 转发导出）。 |
| `MediaTypeOptions` | ✅ 兼容支持（已废弃：`All` / `Videos` / `Images`，上游 JS 自动转换为 `MediaType[]`）。 |
| `UIImagePickerControllerQualityType`、`UIImagePickerPreferredAssetRepresentationMode`、`UIImagePickerPresentationStyle`、`VideoExportPreset` | ⚠️ 上游 JS 正常导出，但在 HarmonyOS 原生侧均不生效（iOS 专属配置）。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_INVALID_ARGUMENT` | `quality` 不在 `[0, 1]` 范围内、`videoMaxDuration` 为负数或非有限数值，或 `launchCameraAsync` 中 `aspect` 包含非正数。 |
| `ERR_PICKER_BUSY` | 当前已有未结束的相机或图库选择会话时重复发起调用。 |
| `ERR_CAMERA_UNAVAILABLE` | 设备不支持 `SystemCapability.Multimedia.Camera.Core`。 |
| `ERR_MEDIA_LIBRARY_UNAVAILABLE` | 设备不支持 `SystemCapability.FileManagement.PhotoAccessHelper.Core`。 |
| `ERR_IMAGE_PICKER` | 系统 `cameraPicker.pick()` 或 `PhotoViewPicker.select()` 返回业务错误。 |
| `ERR_IMAGE_READ` | 复制、读取、获取文件属性或解析所选图片/视频元数据时发生异常。 |

### Permissions

| HarmonyOS 权限名 | 用途 |
| --- | --- |
| `ohos.permission.CAMERA` | 调用 `getCameraPermissionsAsync()`、`requestCameraPermissionsAsync()` 与 `launchCameraAsync()` 时使用相机拍摄（需配置 `reason` 与 `usedScene`）。 |
| `ohos.permission.MICROPHONE` | 拍摄包含音频的视频时使用麦克风；Config Plugin 默认写入，如仅需拍照可通过插件项 `microphonePermission: false` 关闭。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
