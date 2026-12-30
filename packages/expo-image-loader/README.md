# @expo-rnoh/expo-image-loader

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-image-loader)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-image-loader` 的 HarmonyOS 伴生实现（纯 ArkTS 原生图片加载与共享图像引用服务库），基于 HarmonyOS `@kit.ImageKit`、`@kit.NetworkKit`、`@kit.CoreFileKit` 与 `@kit.ArkTS` 为上层原生模块提供统一的图片加载、EXIF 方向纠正、保存编码及跨模块 `image.PixelMap` 共享引用能力，与官方 `expo-image-loader` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-image-loader@57.0.1`，当前伴生包版本 `57.0.1-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生服务包说明**：本包**不提供任何公开 JS/TS 运行时 API**（上游 `expo-image-loader/index.js` 直接导出 `null`，且 `expo-module.config.json` 中 `harmony.modules` 为空数组，不向 JS 注册独立的 Expo Native Module）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本包**；当项目安装了依赖本服务的包（如 `expo-image`、`expo-image-manipulator`、`expo-video`、`expo-video-thumbnails`、`expo-gl`）时，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动同步本伴生包至 `.expo/node_modules/`、维护 `harmony-lock.json` 并通过 autolinking 链接为原生 HAR 依赖。

仅在编写 HarmonyOS 原生模块（HAR / HAP）需要直接复用统一图片解码、保存或跨模块 `ExpoImageRef` 图像引用能力时，在 `oh-package.json5` 中添加 `@expo-rnoh/expo-image-loader` 依赖并在 ArkTS 代码中导入：

```ts
import {
  ExpoImageRef,
  ImageHandle,
  ImageInput,
  ImageLoader,
  ImageLoaderResultListener,
  ImageLoaderService,
  SavedImage,
  SaveOptions,
  resolvePixelMap,
} from '@expo-rnoh/expo-image-loader';
```

本包不包含 Config Plugin。

## API 对照表

原生 HAR 入口（`harmony/library/Index.ets`）完整导出 `ImageLoader.ets` 中的所有 ArkTS 类、接口与工具函数。

### ArkTS 原生接口

#### `ImageLoader`（静态加载与保存工具类）

| 方法 | 签名 | 实现说明 |
| --- | --- | --- |
| `ImageLoader.load` | `(context: ExpoModuleContext, input: ImageInput) => Promise<image.PixelMap>` | 从多种来源加载并解码为可编辑的 `image.PixelMap`（`createPixelMap({ editable: true })`），并自动读取 EXIF `ORIENTATION`（支持值 `2`–`8` 及对应方向名 `Top-right` / `Bottom-right` / `Bottom-left` / `Left-top` / `Right-top` / `Right-bottom` / `Left-bottom`）执行 `flip`/`rotate` 矫正，完成后释放 `ImageSource`。支持的输入来源：<br>- `ExpoImageRef` 实例或 `input.id`：通过 `acquire()`/`finishOp()` 保护并发释放并 `clone()` 返回独立 `PixelMap` 副本。<br>- `http://` / `https://`：经 `@kit.NetworkKit` `http.createHttp()` 下载（支持自定义 `input.headers`，响应上限 `50 MB`，校验 `2xx` 状态码与非空 `ArrayBuffer`）。<br>- `data:...;base64,...`：去除空白后经 `util.Base64Helper().decode` 解码。<br>- `resource://rawfile/...`、`asset://...`、`rawfile://...`：通过 `rawAssetPath` 转换并经 `resourceManager.getRawFileContent` 读取。<br>- `file://`（含 `file://localhost/...`、`file:///...`、`file://media/...`、`file://docs/...`）及本地文件路径：只读打开并校验为常规文件后解码。 |
| `ImageLoader.save` | `(context: ExpoModuleContext, map: image.PixelMap, options: SaveOptions) => Promise<SavedImage>` | 将 `PixelMap` 编码并保存至应用缓存目录 `context.ability.cacheDir/{uuid}.{format}`。支持格式 `'jpeg'`（兼容 `'jpg'` 别名）、`'png'`、`'webp'`，压缩比 `compress` 范围为 `[0, 1]`（默认 `1`）；自动按像素尺寸分配足够编码缓冲区（至少 `25 MB`）；写入失败或不完整时清理残留文件并抛错；当 `options.base64 === true` 时同步填充不带前缀的 Base64 字符串。 |

#### `ImageLoaderService`（面向 URL 的加载服务类）

对齐上游 Android `ImageLoaderInterface` 约定的服务封装类，同时支持 `Promise` 返回值与回调监听器。

| 成员 | 签名 | 实现说明 |
| --- | --- | --- |
| `new ImageLoaderService` | `(context: ExpoModuleContext)` | 绑定当前 `ExpoModuleContext` 创建加载服务实例。 |
| `loadImageForDisplayFromURL` | `(uri: string, listener?: ImageLoaderResultListener) => Promise<image.PixelMap>` | 校验 URI 合法性（拒绝空字符串、解码后含 `..` 路径穿越或 `content://` 协议）；对不含 `:` 且不以 `/` 开头的相对路径自动补全 `rawfile://` 前缀；委托 `ImageLoader.load()` 加载并在传入 `listener` 时触发 `onSuccess` / `onFailure`。任何失败均包装为 `ERR_IMAGE_LOADER`。 |
| `loadImageForManipulationFromURL` | `(uri: string, listener?: ImageLoaderResultListener) => Promise<image.PixelMap>` | 委托 `loadImageForDisplayFromURL(uri, listener)`（底层 `ImageLoader.load` 默认产出 `{ editable: true }` 的可编辑 `PixelMap`）。 |

#### `ExpoImageRef`（跨模块共享图像引用，继承 `SharedRef<image.PixelMap>`）

供 `expo-image`、`expo-image-manipulator`、`expo-video` 等模块跨 JS/原生边界共享 `image.PixelMap`（`nativeRefType = 'image'`），内置活跃操作计数以防止并发使用期间提前释放底层像素内存。

| 成员 | 签名 / 类型 | 说明 |
| --- | --- | --- |
| `new ExpoImageRef` | `(map: image.PixelMap, size: image.Size, moduleName: string, className: string, mediaType?: string \| null, isAnimated?: boolean)` | 封装 `PixelMap` 与元数据，绑定所属模块名与类名。 |
| `width` / `height` / `scale` / `mediaType` / `isAnimated` | `number` / `number` / `number`（固定 `1`） / `string \| null` / `boolean` | 只读图像元数据属性。 |
| `acquire` | `() => image.PixelMap` | 标记开始一次异步/同步操作并递增 `activeOps`，返回底层 `PixelMap`；若已释放则抛出 `ERR_SHARED_OBJECT_RELEASED`。 |
| `finishOp` | `() => void` | 递减 `activeOps`；若对象已标记释放且无剩余活跃操作，则异步释放底层 `PixelMap`。 |
| `getAdditionalMemoryPressure` | `() => number` | 返回估算像素内存压力 `width * height * 4`（字节）。 |
| `deallocate` | `() => void` | 标记释放状态；若当前无活跃操作则立即异步释放 `PixelMap`，否则延迟至最后一个 `finishOp()` 完成时释放。 |

#### 其他类、函数与接口

| 导出项 | 定义 / 签名 | 说明 |
| --- | --- | --- |
| `resolvePixelMap` | `(context: ExpoModuleContext, source: Object) => image.PixelMap` | 从 `ExpoImageRef` 实例或数值 ID（依次查找 `context.sharedObjects` 与 `context.resources`）解析底层 `PixelMap`；入参非法抛出 `ERR_INVALID_SHARED_OBJECT`。 |
| `ImageHandle` | `class { id: number; width: number; height: number; constructor(context: ExpoModuleContext, map: image.PixelMap, size: image.Size) }` | 通过 `context.resources.retain('image', map, ...)` 托管 `PixelMap` 生命周期并返回数值句柄 `id`。 |
| `SavedImage` | `class { uri: string; width: number; height: number; base64?: string; constructor(path: string, size: image.Size) }` | `ImageLoader.save()` 的返回结果类，`uri` 通过 `fileUri.getUriFromPath(path)` 生成。 |
| `ImageInput` | `interface { id?: number; uri?: string; headers?: Record<string, string> }` | `ImageLoader.load()` 输入参数接口（亦可直接传入 `ExpoImageRef` 实例）。 |
| `SaveOptions` | `interface { compress?: number; format?: string; base64?: boolean }` | `ImageLoader.save()` 编码保存选项接口。 |
| `ImageLoaderResultListener` | `interface { onSuccess(pixel: image.PixelMap): void; onFailure(error: Error): void }` | `ImageLoaderService` 回调监听接口。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_SHARED_OBJECT_RELEASED` | 对已释放的 `ExpoImageRef` 调用 `acquire()`。 |
| `ERR_INVALID_SHARED_OBJECT` | `resolvePixelMap()` 接收到既非 `ExpoImageRef` 也非有效数值句柄的参数。 |
| `ERR_IMAGE_SOURCE` | `uri` 为空、`data:` URI 缺少 `;base64,` 或载荷为空、不支持的 URI 协议，或本地路径不是常规文件。 |
| `ERR_IMAGE_LOAD` | HTTP/HTTPS 下载失败、响应非 `2xx` 状态码或响应体为空。 |
| `ERR_IMAGE_DECODE` | 创建 `ImageSource` 失败。 |
| `ERR_IMAGE_OPTIONS` | `ImageLoader.save()` 传入非 `jpeg`/`jpg`/`png`/`webp` 格式，或 `compress` 不在 `[0, 1]` 范围内。 |
| `ERR_IMAGE_WRITE` | 编码结果为空或写入缓存文件不完整。 |
| `ERR_IMAGE_LOADER` | `ImageLoaderService` 拦截到非法 URI（含路径穿越 `..` 或 `content://`）或底层加载/解码抛出的任意异常。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 允许 `ImageLoader` / `ImageLoaderService` 通过 HTTP/HTTPS 加载远程图片。 | 已在 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明，自动合入应用权限清单。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
