# @expo-rnoh/expo-video-thumbnails

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-video-thumbnails) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/video-thumbnails/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-video-thumbnails` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.MediaKit`（`AVMetadataExtractor`、`AVImageGenerator`）、`@kit.ImageKit`、`@kit.NetworkKit`、`@kit.CoreFileKit` 以及 `@expo-rnoh/expo-video` 与 `@expo-rnoh/expo-image-loader` 从本地、包内或远程视频中提取指定时间点的 JPEG 缩略图，与官方 `expo-video-thumbnails` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-video-thumbnails@57.0.2`，当前伴生包版本 `57.0.2-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`（含本包原生依赖的 `@expo-rnoh/expo-video` 与 `@expo-rnoh/expo-image-loader`）。

```bash
npx expo install expo-video-thumbnails
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as VideoThumbnails from 'expo-video-thumbnails';
```

## API 对照表

原生层注册模块 `ExpoVideoThumbnails`（`VideoThumbnailsModule`），实现 `getThumbnail` 异步方法供上游 JS 入口 `getThumbnailAsync` 调用。

### Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `getThumbnailAsync` | `(sourceFilename: string, options?: VideoThumbnailsOptions) => Promise<VideoThumbnailsResult>` | ✅ 支持。从指定时间点提取视频帧并编码保存为 JPEG 缓存文件（路径为 `${ability.cacheDir}/VideoThumbnails/<uuid>.jpg`），返回包含 `file://` URI 与像素尺寸的结果对象。详细取帧策略见下方说明。 |

#### 原生抽帧与方向校正机制

- **系统能力校验**：调用前检查 `canIUse('SystemCapability.Multimedia.Media.AVImageGenerator')`，设备不支持时立即抛出 `ERR_VIDEO_THUMBNAIL_UNAVAILABLE`。
- **远程视频（`http://` / `https://`）**：
  - 优先使用 `media.createAVMetadataExtractor()` 配合 `setUrlSource(uri, options.headers)` 直接拉取元数据与最近关键帧（`AV_IMAGE_QUERY_CLOSEST`），若存在视频时长则自动将 `time` 钳位至 `[0, durationMs]` 并按 `videoOrientation`（`90°` / `180°` / `270°`）自动旋转。
  - 若远程直取失败，自动降级为通过 `@kit.NetworkKit` `http.createHttp()`（透传 `headers`，单文件上限 `50 MB`，仅接受 `2xx` 响应）下载至 `${ability.cacheDir}/VideoThumbnails/src-<uuid>.<ext>` 临时文件后走本地抽帧链路，结束后无论成功与否均删除临时源文件。
- **本地与包内视频**：
  - 支持绝对路径、`file://` URI（自动处理 `file:///` 解码与非 `file://media/`、`file://docs/` 路径转换），以及 `asset:` / `rawfile:` / `resource:` 包内资源 URI（经 `rawAssetPath` 配合 `resourceManager.getRawFdSync` 打开）。
  - 先通过 `AVMetadataExtractor` 读取视频时长（用于钳位 `time`）与 `videoOrientation`，再调用 `@expo-rnoh/expo-video` 的 `frameAt`（基于 `AVImageGenerator.fetchFrameByTime`，`AV_IMAGE_QUERY_CLOSEST`）解码 `PixelMap`，并按旋转角度校正。
- **JPEG 编码落盘**：通过 `image.createImagePacker().packToData()` 编码为 `image/jpeg`，压缩质量为 `Math.round(quality * 100)`（默认 `quality = 1`），输出缓冲区至少为 `25 MB`（或 `width * height * 4 + 1 MB` 较大者），写入成功后返回由 `fileUri.getUriFromPath(...)` 构造的 `uri` 与最终 `width` / `height`。

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `VideoThumbnailsOptions` | `{ quality?: number; time?: number; headers?: Record<string, string> }` | 抽帧参数：`time` 为目标位置毫秒数（默认 `0`，须为有限非负数）；`quality` 取值 `[0, 1]`（默认 `1`，越接近 `1` 质量越高）；`headers` 仅对 `http(s)://` 远程视频生效。 |
| `VideoThumbnailsResult` | `{ uri: string; width: number; height: number }` | 生成的缩略图结果：`uri` 为指向缓存 JPEG 的 `file://` URI，`width` 与 `height` 为校正旋转后的图片像素宽高。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_VIDEO_THUMBNAIL_UNAVAILABLE` | 当前设备不支持 `SystemCapability.Multimedia.Media.AVImageGenerator` 系统能力。 |
| `ERR_VIDEO_THUMBNAIL` | `sourceFilename` 为空或非字符串；`time` 为负数或非有限数值；`quality` 不在 `[0, 1]`；本地源非普通文件或为空文件；远程请求返回非 `2xx` 状态码或空响应体；临时文件/缩略图文件写入失败或底层抽帧解码失败。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 允许 `VideoThumbnailsModule` 访问 `http://` / `https://` 远程视频源并抽取缩略图。 | 已在伴生包 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明，自动合入应用权限清单。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
