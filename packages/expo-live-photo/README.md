# @expo-rnoh/expo-live-photo

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-live-photo) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/live-photo/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-live-photo` 的 HarmonyOS 伴生实现（原生 ArkUI 视图与 JS 平台差异覆写），在 HarmonyOS 上通过原生图片与视频双层视图组合实现实况照片（Live Photo）的静态预览、长按播放与编程控制，与官方 `expo-live-photo` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-live-photo@57.0.2`，当前伴生包版本 `57.0.2-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-live-photo
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { useRef } from 'react';
import { LivePhotoView, type LivePhotoViewType } from 'expo-live-photo';

export function Demo() {
  const ref = useRef<LivePhotoViewType>(null);

  if (!LivePhotoView.isAvailable()) {
    return null;
  }

  return (
    <LivePhotoView
      ref={ref}
      source={{
        photoUri: 'file:///path/to/photo.jpg',
        pairedVideoUri: 'file:///path/to/video.mp4',
      }}
      contentFit="contain"
      isMuted
      style={{ width: 300, height: 300 }}
    />
  );
}
```

> **HarmonyOS 适配说明**：上游 `expo-live-photo` 默认仅支持 iOS（在非 iOS 平台 `LivePhotoView.isAvailable()` 固定返回 `false`）。本伴生包通过 JS 平台覆写（`overlay/src/LivePhotoView.harmony.tsx`）与 ArkTS 原生模块/视图（`LivePhotoModule` + `LivePhotoSurface`）扩展支持 HarmonyOS，并基于设备 `SystemCapability.Multimedia.Media.AVPlayer` 能力动态判断可用性。

## API 对照表

本伴生包在 HarmonyOS 侧注册原生模块 `LivePhotoModule`（原生模块名 `ExpoLivePhoto`）与 ArkUI 视图组件 `LivePhotoSurface`（视图名 `ExpoLivePhoto`），底层在 `Stack` 中叠加 ArkUI `Video`（播放层）与 `Image`（预览图层），静态时显示预览图，播放时将预览图透明度置为 `0` 并播放配对视频。

### Static Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `LivePhotoView.isAvailable` | `() => boolean` | ✅ 支持。调用原生 `ExpoLivePhoto.isAvailable()`，内部检测 `canIUse('SystemCapability.Multimedia.Media.AVPlayer')`；原生模块不可用或设备不具备 AVPlayer 能力时返回 `false`。 |

### Components

| 组件 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `LivePhotoView` | `({ ref, ...props }: LivePhotoViewProps & { ref?: Ref<LivePhotoViewType> }) => JSX.Element \| null` | ✅ 支持。当 `LivePhotoView.isAvailable()` 为 `false` 时输出警告 `'expo-live-photo is not available on harmony'` 并返回 `null`。可用时外层使用 `Pressable` 承接布局、无障碍属性与默认长按手势，内层铺满渲染原生 `ExpoLivePhoto`（`LivePhotoSurface`）。 |

### `LivePhotoView` Props

| Prop | 类型 | 默认值 | HarmonyOS 支持与真实行为 |
| --- | --- | --- | --- |
| `source` | `LivePhotoAsset \| null` | `undefined` | ✅ 支持（**仅支持本地文件**）。包含 `{ photoUri, pairedVideoUri }`。与 iOS 要求含原厂配对元数据的 Live Photo 不同，HarmonyOS 直接配对加载静态图与视频文件；**两者均必须为可读的本地常规文件**（支持 `file://` URI 或以 `/` 开头的绝对路径，不允许携带 `?` 查询参数或 `#` 片段，不支持远程 `http://`/`https://` URL），校验失败立即触发 `onLoadError`。置为 `null` / `undefined` 时停止播放并清空内容。 |
| `contentFit` | `'contain' \| 'cover'` | `'contain'` | ✅ 支持。映射为 ArkUI `ImageFit.Contain` 或 `ImageFit.Cover`，同时作用于预览图 `Image` 与视频 `Video`。媒体就绪状态下动态切换 `contentFit` 会停止播放并重新派发 `onLoadStart` → `onPreviewPhotoLoad` → `onLoadComplete`。 |
| `isMuted` | `boolean` | `true` | ✅ 支持。控制底层 ArkUI `Video.muted()` 是否静音。 |
| `useDefaultGestureRecognizer` | `boolean` | `true` | ✅ 支持。为 `true` 且 `pointerEvents` 不为 `'none'` / `'box-none'` 时，通过外层 `Pressable` 监听长按（`onLongPress`）触发 `'full'` 完整播放，松手（`onPressOut`）停止播放并复位；动态禁用手势时会中止当前长按播放。 |
| `onLoadStart` | `() => void` | — | ✅ 支持。`source` 变更为非空值时触发。 |
| `onPreviewPhotoLoad` | `() => void` | — | ✅ 支持。预览图 `Image` 加载完成（`onComplete`）时触发。 |
| `onLoadComplete` | `() => void` | — | ✅ 支持。当预览图 `Image` 加载完成**且**视频 `Video` 准备就绪（`onPrepared`）后触发一次。 |
| `onLoadError` | `(error: LivePhotoLoadError) => void` | — | ✅ 支持。回调入参为 `{ message: string }`（JS 覆写层自动解包 `event.nativeEvent`）。缺少路径、非法协议、包含查询参数/片段、URI 编码错误、文件不存在、预览图加载失败（`'Preview loading failed'`）或视频加载失败（`'Video loading failed'`）时触发。 |
| `onPlaybackStart` | `() => void` | — | ✅ 支持。视频实际开始播放（`Video.onStart`）时触发。 |
| `onPlaybackStop` | `() => void` | — | ✅ 支持。播放自然结束（`Video.onFinish`）、`'hint'` 模式播放结束、调用 `stopPlayback()`、长按松手或因 `source` / `contentFit` 变更停止时触发，同时复位视频进度至 `0` 并恢复显示预览图。 |
| 常规 `ViewProps` | `style`、`pointerEvents`、`testID`、`accessible`、`accessibilityLabel`、`accessibilityHint`、`accessibilityRole`、`accessibilityState`、`onLayout` | — | ✅ 支持。由外层 `Pressable` 容器接收处理。 |

### Ref Methods（`LivePhotoViewType`）

| 方法 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `startPlayback` | `(playbackStyle?: PlaybackStyle) => void` | ✅ 支持（受设备能力条件约束）。若 `LivePhotoView.isAvailable()` 返回 `false`，抛出 `UnavailabilityError('expo-live-photo', 'startPlayback')`。`playbackStyle` 为 `'full'` 或省略时从头完整播放配对视频；为 `'hint'` 时播放开始后约 **800ms** 自动停止并复位。视频尚未就绪或存在加载错误时静默忽略。 |
| `stopPlayback` | `() => void` | ✅ 支持（受设备能力条件约束）。若 `LivePhotoView.isAvailable()` 返回 `false`，抛出 `UnavailabilityError('expo-live-photo', 'stopPlayback')`。暂停播放、将进度归零、恢复静态预览图并触发 `onPlaybackStop`。 |

### Types

| 类型 | 定义 |
| --- | --- |
| `LivePhotoAsset` | `{ photoUri: string; pairedVideoUri: string }` |
| `LivePhotoLoadError` | `{ message: string }` |
| `ContentFit` | `'contain' \| 'cover'` |
| `PlaybackStyle` | `'hint' \| 'full'` |
| `LivePhotoViewProps` | `ViewProps` 扩展上述实况照片属性与事件回调 |
| `LivePhotoViewType` | `{ startPlayback: (playbackStyle?: PlaybackStyle) => void; stopPlayback: () => void }` |
| `LivePhotoViewStatics` | `{ isAvailable(): boolean }` |

### Permissions

本包无需在 `module.json5` 中声明任何 HarmonyOS 敏感权限（读取应用沙盒内本地文件无需额外权限）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
