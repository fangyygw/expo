# @expo-rnoh/expo-image

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-image) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/image/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-image` 的 HarmonyOS 伴生实现（原生 HAR 模块、ArkUI 动图视图与 JS 差异层），基于 HarmonyOS `@kit.ImageKit`、`@kit.NetworkKit`、`@kit.CoreFileKit`、`@kit.CryptoArchitectureKit`、`@kit.ArkTS` 及 `@expo-rnoh/expo-image-loader` 提供高性能图片加载、缓存、占位哈希编解码、过渡动画与动图播放能力，与官方 `expo-image` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-image@57.0.5`，当前伴生包版本 `57.0.5-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-image
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { Image, ImageBackground, useImage } from 'expo-image';
```

### 配置插件与权限说明

- **Config Plugin**：本伴生包不包含 HarmonyOS 专属配置插件。上游 `expo-image` 插件仅提供 iOS 专属的 `disableLibdav1d` 选项，在 HarmonyOS 平台执行 `expo prebuild -p harmony` 时不会修改 `module.json5`。
- **系统权限**：本 HAR 模块自身不声明额外系统权限；若加载远程 `http://` 或 `https://` 图片，请确保宿主应用在 `entry/src/main/module.json5` 中已声明 `ohos.permission.INTERNET`（HarmonyOS 默认工程模板已包含）。

### HarmonyOS 实现架构与平台说明

- **原生模块与视图**：原生侧注册了 `ExpoImage` 模块（`ImageModule`）与 `ExpoImage_Animation` 原生视图（`AnimationSurface`）；JS 差异层位于 `overlay/src/ExpoImage.harmony.tsx`、`overlay/src/ImageModule.harmony.ts`、`overlay/src/utils/harmonyCache.ts`、`overlay/src/utils/harmonyLayout.ts`。
- **渲染管线**：静态图与占位图经解析/缓存后交由 React Native `Image` 渲染，容器内通过 `imageFrame()` 精确计算 `contentFit` / `contentPosition` / `placeholderContentFit` 的缩放帧与偏移，并使用 `Animated`（原生驱动）实现切换过渡动画；动图（`source.isAnimated === true`、`.gif` 后缀或 `data:image/gif;`）由 `AnimationSurface` 基于 `image.ImageSource` + ArkUI `ImageAnimator` 逐帧解码并循环播放（单张动图全帧解码内存预算上限为 **64 MB**）。
- **缓存机制**：磁盘缓存目录位于 `ability.cacheDir + '/ExpoImage'`，以 `SHA256(cacheKey) + '.png'` 形式落盘并支持按 `maxDiskSize` 基于修改时间（mtime）LRU 清理；内存缓存由 JS 侧 `ImageMemoryCache` 维护 PNG Data URL，支持按 `maxMemoryCost` 与 `maxMemoryCount` 进行 LRU 淘汰。
- **受支持的 URI 协议**：支持 `http:`、`https:`、`file:`、`data:`（Base64）、`asset:`、`rawfile:`、`resource:`（`resource://RAWFILE/`）、`datashare:`、`content:`、以 `/` 开头的绝对路径，以及 `blurhash:/` 与 `thumbhash:/`；**不支持 iOS 专属 `sf:`（SF Symbols）协议**，传入未匹配受支持协议的 URI 将报错。
- **`expo-observe` 集成差异**：原生 `ExpoImage` 模块未派发模块级 `imageLoaded` 事件（组件加载与显示回调由 `ExpoImage.harmony.tsx` 从视图回调直接触发），因此依赖原生 `imageLoaded` 事件的 `expo-observe` 过大图片自动检测在 HarmonyOS 上不生效。

## API 对照表

### Components

| 组件 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `Image` | `class Image extends React.PureComponent<ImageProps>` | ✅ 支持。核心图片视图组件，支持静态图、多帧动图、多源自适应选择、BlurHash / ThumbHash 占位、缓存策略、过渡动画、命令式控制及 `ImageRef` 渲染。 |
| `ImageBackground` | `({ style, imageStyle, children, ...props }: ImageBackgroundProps) => JSX.Element` | ✅ 支持。外层使用 `<View style={style}>`，内部以 `<Image {...props} style={[StyleSheet.absoluteFill, imageStyle]} />` 作为背景并在上层渲染 `children`。 |

### Hooks

| Hook | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useImage` | `(source: ImageSource \| string \| number, options?: ImageLoadOptions, dependencies?: DependencyList) => ImageRef \| null` | ✅ 支持。底层调用 `Image.loadAsync(resolvedSource, options)` 异步加载原生 `ExpoImageRef`；组件卸载或依赖变更时自动调用 `image.release()` 释放底层 `PixelMap`。支持 `maxWidth`、`maxHeight`、`tintColor`（经 `processColor` 转为整数后由原生逐像素着色）和 `onError(error, retry)`。 |

### `Image` 静态方法

| 方法 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `Image.loadAsync` | `(source: ImageSource \| string \| number, options?: ImageLoadOptions) => Promise<ImageRef>` | ✅ 支持。原生通过 `image.createImageSource` 解码为 `PixelMap` 并封装为 `ImageRef`；支持 `blurhash:/` 与 `thumbhash:/`（先在 JS 解码为 PNG Data URL）、`maxWidth` / `maxHeight` 等比缩小（不放大）、`tintColor` 逐像素着色（兼容 `RGBA_8888` / `BGRA_8888` 与预乘 Alpha）。传入 `sf:/` 协议抛出错误。 |
| `Image.prefetch` | `(urls: string \| string[], cachePolicy?: 'disk' \| 'memory' \| 'memory-disk') => Promise<boolean>`<br>`(urls: string \| string[], options?: ImagePrefetchOptions) => Promise<boolean>` | ✅ 支持。预加载单个或多个 URL 至指定缓存层（默认 `'memory-disk'`），支持 `headers`。传入空数组直接返回 `true`；任意一项失败时捕获异常并返回 `false`。 |
| `Image.clearDiskCache` | `() => Promise<boolean>` | ✅ 支持。递归删除 `ability.cacheDir + '/ExpoImage'` 磁盘缓存目录，成功返回 `true`。 |
| `Image.clearMemoryCache` | `() => Promise<boolean>` | ✅ 支持。清空 JS 侧 `ImageMemoryCache` 并递增代次计数以防止并发在途缓存回写，返回 `true`。 |
| `Image.getCachePathAsync` | `(cacheKey: string) => Promise<string \| null>` | ✅ 支持。检查 `ability.cacheDir + '/ExpoImage/' + SHA256(cacheKey) + '.png'` 是否存在；存在时返回文件绝对路径，否则返回 `null`。 |
| `Image.writeToCacheAsync` | `(source: string \| ImageRef, cacheKey: string) => Promise<void>` | ✅ 支持。经 `ImageLoader.load` 与 `ImageLoader.save({ format: 'png' })` 写入磁盘缓存并按 `maxDiskSize` 裁剪，同时清除该 `cacheKey` 在内存缓存中的旧条目。注：原生统一以 `PixelMap` 保存为单帧 PNG，传入动图 URI 或 `ImageRef` 写入缓存后均会被展平为单帧。 |
| `Image.readFromCacheAsync` | `(cacheKey: string) => Promise<ImageRef \| null>` | ✅ 支持。按 `'memory-disk'` 顺序查找缓存，命中时经 `loadAsync` 解码返回 `ImageRef`，未命中返回 `null`。 |
| `Image.configureCache` | `(config: ImageCacheConfig) => void` | ✅ 支持（上游标注 iOS，HarmonyOS 同样完整实现）。校验 `maxDiskSize`、`maxMemoryCount`、`maxMemoryCost` 必须为非负安全整数（否则抛出 `RangeError`）；`maxDiskSize` 由原生 `setDiskLimit` 生效并立即按 mtime 裁剪磁盘缓存，`maxMemoryCount` 与 `maxMemoryCost` 由 `ImageMemoryCache` 立即执行 LRU 裁剪（`0` 表示不限制）。 |
| `Image.generateBlurhashAsync` | `(source: string \| ImageRef, numberOfComponents: [number, number] \| { width: number; height: number }) => Promise<string \| null>` | ✅ 支持。原生先将图片等比缩放到最大边 ≤ `100px` 再提取 RGBA 像素并通过 `encodeBlurhash` 编码；分量默认 `[4, 3]`，每轴范围 `1..9`（超出抛出 `RangeError`）。 |
| `Image.generateThumbhashAsync` | `(source: string \| ImageRef) => Promise<string>` | ✅ 支持。原生将图片等比缩放到最大边 ≤ `100px` 后提取 RGBA 像素并通过 `encodeThumbhash` 输出 Base64 编码的 ThumbHash 字符串。 |

### `Image` 实例方法与引用属性

| 成员 | 类型 / 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `startAnimating` | `() => Promise<void>` | ✅ 支持。恢复动图视图（`AnimationSurface`）的循环播放。 |
| `stopAnimating` | `() => Promise<void>` | ✅ 支持。暂停动图视图（`AnimationSurface`）的动画播放。 |
| `lockResourceAsync` | `() => Promise<void>` | ✅ 支持。锁定当前 `source`，后续 `source` prop 变更不会触发重新加载，直至解锁或重载。 |
| `unlockResourceAsync` | `() => Promise<void>` | ✅ 支持。解除资源锁定，恢复响应最新 `source`。 |
| `reloadAsync` | `() => Promise<void>` | ✅ 支持。停止当前过渡动画、清空已渲染图层并递增 `revision` 强制重新加载（若处于锁定状态会同步更新为当前 `source` 后重载）。 |
| `getAnimatableRef` | `() => View \| Image \| null` | ✅ 支持。在非 Web 平台（含 HarmonyOS）返回 `Image` 组件实例本身。 |
| `nativeViewRef` | `React.RefObject<ExpoImage \| null>` | ✅ 支持。通过 `useImperativeHandle` 暴露上述命令式方法。 |
| `containerViewRef` | `React.RefObject<View \| null>` | ✅ 支持。绑定至外层容器 `<View>`。 |

### `Image` / `ImageBackground` Props

`ImageBackground` 继承 `Image` 全部属性，并额外提供容器样式 `style?: StyleProp<ViewStyle>`、背景图样式 `imageStyle?: StyleProp<ImageStyle>` 与子节点 `children`。

#### 图片源、布局与视觉属性

| 属性 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `source` | `ImageSource \| string \| number \| ImageSource[] \| string[] \| SharedRefType<'image'> \| null` | ✅ 支持。支持单源、多源数组（`selectSource()` 按容器物理像素面积 `innerBox * PixelRatio²` 挑选最接近源）、`require()` 资源、`ImageRef`（原生导出 PNG Data URL 渲染）、`blurhash` / `thumbhash`。❌ 不支持 `sf:<SFSymbol>`（触发 `onError`）；不支持的 URI 协议触发 `Unsupported image URI scheme`。 |
| `placeholder` | `ImageSource \| string \| number \| ImageSource[] \| string[] \| SharedRefType<'image'> \| null` | ✅ 支持。主图尚未加载完成且无过渡中的旧图时显示；占位图固定使用 `cachePolicy: 'none'`，支持静态图、多源数组、BlurHash、ThumbHash 与 `ImageRef`。 |
| `contentFit` | `'cover' \| 'contain' \| 'fill' \| 'none' \| 'scale-down'` | ✅ 支持（默认 `'cover'`）。结合容器内框尺寸（已扣除边框宽度）与图片真实尺寸由 `imageFrame()` 精确计算缩放帧：`'scale-down'` 不会放大小于容器的图片，`'none'` 保持原始像素尺寸，`'fill'` 拉伸铺满。 |
| `placeholderContentFit` | `ImageContentFit` | ✅ 支持（默认 `'scale-down'`）。与 `contentFit` 使用同一帧计算逻辑控制占位图缩放。 |
| `contentPosition` | `ImageContentPosition` | ✅ 支持（默认 `'center'`）。支持 17 种字符串简写与 `{ top \| bottom, left \| right }` 数值/百分比/`'center'` 对象，由 `imageFrame()` 计算绝对偏移坐标。 |
| `transition` | `ImageTransition \| number \| null` | ✅ 支持。基于 `Animated.timing`（`useNativeDriver: true`）实现，支持 `duration`、`timing`（`'ease-in-out'`、`'ease-in'`、`'ease-out'`、`'linear'`）及效果 `'cross-dissolve'`、`'flip-from-left'`、`'flip-from-right'`、`'flip-from-top'`、`'flip-from-bottom'`、`'curl-up'`、`'curl-down'`；`effect: null` 或 `duration <= 0` 不执行过渡；iOS 专属 `'sf:*'` 效果回退为 `'cross-dissolve'`。 |
| `cachePolicy` | `'none' \| 'disk' \| 'memory' \| 'memory-disk' \| null` | ✅ 支持（默认 `'disk'`）。动图以及携带 `headers` 且未显式指定 `cacheKey` 的请求不走缓存；仅对 `http(s):` 或显式设置 `cacheKey` 的图片在缓存未命中时自动回填缓存。 |
| `recyclingKey` | `string \| null` | ✅ 支持。值变化时立即中止过渡动画并清空现有渲染图层，防止复用列表项时残留上一张图。 |
| `autoplay` | `boolean` | ✅ 支持（默认 `true`）。控制动图（`AnimationSurface`）初始及切换源时是否自动播放。 |
| `blurRadius` | `number` | ✅ 静态图支持。透传至底层 RN `Image`；不作用于占位图与动图视图 `AnimationSurface`。 |
| `tintColor` | `string \| null` | ✅ 静态图支持（同时兼容 `style.tintColor`）。透传至底层 RN `Image`；不作用于占位图与动图视图。对 `ImageRef` 着色请使用 `useImage` / `Image.loadAsync` 的 `tintColor` 选项。 |
| `style` / `imageStyle` | `StyleProp<ImageStyle>` / `StyleProp<ViewStyle>` | ✅ 支持。常规样式生效且容器固定 `overflow: 'hidden'`，边框宽度会自动从 `innerBox` 中扣除；iOS SF Symbols 专属样式（`fontSize`、`fontWeight`、`color`）在 HarmonyOS 上无效果。 |
| `accessible` / `accessibilityLabel` / `alt` / `focusable` / `testID` | 标准无障碍与视图属性 | ✅ 支持。透传至外层容器 `<View>`；`accessibilityLabel` 未设置时自动回退使用 `alt`。 |

#### 生命周期事件回调

| 事件属性 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `onLoadStart` | `() => void` | ✅ 支持。每次新的图片解析/加载周期最多触发一次。 |
| `onLoad` | `(event: ImageLoadEventData) => void` | ✅ 支持。返回 `{ cacheType, source: { url, width, height, isAnimated, mediaType } }`；静态图 `mediaType` 由 URI / 扩展名推断，动图由原生 `ImageSource.getImageInfo().mimeType` 提供。 |
| `onProgress` | `(event: ImageProgressEventData) => void` | ⚠️ 仅静态图支持。透传自底层 RN `Image` 的 `onProgress`（`{ loaded, total }`）；动图 `AnimationSurface` 不派发加载进度事件。 |
| `onError` | `(event: ImageErrorEventData) => void` | ✅ 支持。加载、解码、协议校验或动图内存超限失败时回调 `{ error: string }`。 |
| `onDisplay` | `() => void` | ✅ 支持。图片加载完成并准备展示时紧随 `onLoad` 触发。 |
| `onLoadEnd` | `() => void` | ✅ 支持。加载成功或失败结束时均触发一次。 |

#### 兼容废弃属性与平台专属属性

| 属性 | HarmonyOS 行为与说明 |
| --- | --- |
| `resizeMode`（废弃） | ✅ 支持兼容映射。由上游 `resolveContentFit()` 转换：`'stretch' -> 'fill'`、`'center' -> 'scale-down'`、`'repeat'` 不支持并回退为 `'cover'`。 |
| `fadeDuration`（废弃） | ✅ 支持兼容映射。未设置 `transition` 时由上游 `resolveTransition()` 映射为 `{ duration: fadeDuration }` 的 `'cross-dissolve'` 过渡。 |
| `defaultSource`、`loadingIndicatorSource`（废弃） | ✅ 支持兼容映射。在 `placeholder` 未设置时作为占位图回退使用。 |
| `priority`、`allowDownscaling` | ⚠️ 忽略。HarmonyOS 侧未实现下载优先级调度，也不按 `allowDownscaling` 改变 RNOH `Image` 默认解码尺寸（加载 `ImageRef` 可使用 `maxWidth` / `maxHeight`）。 |
| `decodeFormat` | ❌ 忽略（Android 专属）。 |
| `sfEffect`、`enableLiveTextInteraction`、`useAppleWebpCodec`、`enforceEarlyResizing`、`preferHighDynamicRange` | ❌ 忽略（iOS 专属）。 |
| `loading`、`responsivePolicy`、`draggable`（及 `ImageSource.webMaxViewportWidth`） | ❌ 忽略（Web 专属）。 |

### Classes

#### `ImageRef`

原生由 `@expo-rnoh/expo-image-loader` 的 `ExpoImageRef`（继承 `SharedRef<image.PixelMap>`）实现，注册为 `ExpoImage` 模块的 `Image` 类，并向运行时上报 `width * height * 4` 字节的附加内存压力。

| 成员 | 类型 / 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `width` | `readonly width: number` | ✅ 支持。底层 `PixelMap` 的像素宽度（若指定了 `maxWidth`/`maxHeight`，为缩放后的宽度）。 |
| `height` | `readonly height: number` | ✅ 支持。底层 `PixelMap` 的像素高度。 |
| `scale` | `readonly scale: number` | ✅ 支持。HarmonyOS 上固定返回 `1`（`width` / `height` 直接为像素尺寸）。 |
| `mediaType` | `readonly mediaType: string \| null` | ✅ 支持。从 `image.ImageSource.getImageInfo().mimeType` 获取；由已有 `ImageRef` 克隆时为 `'image/png'`，无法识别时为 `null`。 |
| `isAnimated` | `readonly isAnimated?: boolean` | ✅ 支持。基于 `image.ImageSource.getFrameCount() > 1` 判断；克隆 `ImageRef` 时为 `false`。 |
| `nativeRefType` | `readonly nativeRefType: string` | ✅ 支持。固定为 `'image'`。 |
| `release` | `() => void` | ✅ 支持。继承自 `SharedRef`，标记并释放底层 `image.PixelMap`（若存在并发读写操作，待全部操作结束后自动释放）。 |

### Types

| 类型名 | 说明 |
| --- | --- |
| `ImageSource` | 图片源配置对象：`uri`、`headers`、`width`、`height`、`blurhash`、`thumbhash`、`cacheKey`、`isAnimated`（`webMaxViewportWidth` 仅 Web）。 |
| `ImageProps` / `ImageBackgroundProps` | `Image` 与 `ImageBackground` 组件属性类型。 |
| `ImageContentFit` | `'cover' \| 'contain' \| 'fill' \| 'none' \| 'scale-down'`。 |
| `ImageContentPosition` / `ImageContentPositionValue` | 图片对齐位置字符串简写或方向偏移对象。 |
| `ImageTransition` | 过渡配置对象：`{ duration?: number; timing?: 'ease-in-out' \| 'ease-in' \| 'ease-out' \| 'linear'; effect?: ... }`。 |
| `ImageLoadEventData` / `ImageProgressEventData` / `ImageErrorEventData` | `onLoad`、`onProgress`、`onError` 回调数据结构。 |
| `ImagePrefetchOptions` | `{ cachePolicy?: 'disk' \| 'memory-disk' \| 'memory'; headers?: Record<string, string> }`。 |
| `ImageLoadOptions` | `useImage` / `Image.loadAsync` 选项：`{ maxWidth?, maxHeight?, tintColor?, onError? }`。 |
| `ImageCacheConfig` | `{ maxDiskSize?: number; maxMemoryCost?: number; maxMemoryCount?: number }`。 |
| `ImageDecodeFormat` / `SFSymbolEffect` / `SFSymbolEffectObject` / `SFSymbolEffectType` / `ImageStyle` | 平台类型与样式声明（其中 `ImageDecodeFormat` 为 Android 专属，`SFSymbolEffect*` 为 iOS 专属）。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_IMAGE_UNSUPPORTED` | 原生 `loadAsync` 收到 iOS 专属 `sf:/` 资源 URI。 |
| `ERR_IMAGE_SOURCE` | URI 为空、`data:` URI 缺少 `;base64,`、未受支持的 URI 协议，或本地文件目标不是常规文件。 |
| `ERR_IMAGE_LOAD` | 远程 HTTP 图片请求失败、响应体为空或返回非 `2xx` 状态码。 |
| `ERR_IMAGE_DECODE` | `image.createImageSource` 无法创建有效图片解码源。 |
| `ERR_IMAGE_PIXELS` | 生成 BlurHash / ThumbHash 时图片尺寸非法或读取到的像素缓冲区长度与宽高不匹配。 |
| `ERR_IMAGE_CACHE` | `setDiskLimit` / `configureCache` 传入非法的 `maxDiskSize` 值。 |
| `ERR_IMAGE_ANIMATION_SIZE` | `AnimationSurface` 解码动图时帧数小于 1 或全帧总像素内存超过 `64 MB` 预算上限。 |
| `ERR_IMAGE_WRITE` / `ERR_IMAGE_OPTIONS` | 底层 `ImageLoader.save` 写入磁盘缓存失败或编码参数非法。 |
| `ERR_SHARED_OBJECT_RELEASED` / `ERR_INVALID_SHARED_OBJECT` | 使用了已释放或非法的 `ImageRef` 共享对象。 |
| `RangeError` / `Error`（JS 差异层） | `configureCache` 传入负数或非安全整数、`generateBlurhashAsync` 分量不在 `1..9`、`Invalid ThumbHash`、`SF Symbols are only supported on iOS`、`Unsupported image URI scheme: <uri>` 或 `Released or invalid native image`。 |

### Permissions

本 HAR 模块自身不声明任何权限。如需加载远程网络图片，宿主应用须确保具备 `ohos.permission.INTERNET`。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
