# @expo-rnoh/expo-video

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-video) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/video/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-video` 的 HarmonyOS 伴生实现（ArkTS 原生模块 HAR、JS/TS Overlay 与 Config Plugin），基于 HarmonyOS `@kit.MediaKit`（`AVPlayer` / `AVImageGenerator`）、`@kit.ArkUI`（`XComponent` / `PiPWindow` / 全屏控制层）、`@kit.AVSessionKit`、`@kit.BackgroundTasksKit`、`@kit.NetworkKit`、`@kit.ImageKit` 及 `@expo-rnoh/expo-modules-core` 统一媒体内核提供视频播放、原生控制条、全屏、画中画（PiP）、音轨与字幕轨切换、锁屏播控、后台播放、本地视频缩略图抽帧及渐进式磁盘缓存能力，与官方 `expo-video` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-video@57.0.5`，当前伴生包版本 `57.0.5-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-video
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  VideoView,
  useVideoPlayer,
  createVideoPlayer,
  isPictureInPictureSupported,
  getCurrentVideoCacheSize,
  setVideoCacheSizeAsync,
  clearVideoCacheAsync,
} from 'expo-video';
```

> **依赖说明**：
> - 原生侧依赖 `@expo-rnoh/expo-image-loader`（自动随伴生包解析）用于构建 `VideoThumbnail` 原生图像引用（可直接传给 `expo-image` 的 `<Image>` 渲染）。
> - `player.keepScreenOnWhilePlaying`（默认 `true`）会在运行时可选检测并使用 `expo-keep-awake`（原生模块 `ExpoKeepAwake`）在播放期间保持屏幕常亮；若项目未安装 `expo-keep-awake`，该项将静默跳过。

### Config Plugin 与权限配置

本包 HAR 的 `module.json5` 已默认声明 `ohos.permission.INTERNET` 权限以支持网络视频播放与缓存下载。如需启用后台继续播放，请在 `app.json` / `app.config.js` 中配置插件并执行 `expo prebuild -p harmony`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-video",
        {
          "supportsBackgroundPlayback": true,
          "supportsPictureInPicture": true
        }
      ]
    ]
  }
}
```

| 插件选项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `supportsBackgroundPlayback` | `boolean` | `false` | 设为 `true` 时，自动向宿主 `harmony/entry/src/main/module.json5` 注入 `ohos.permission.KEEP_BACKGROUND_RUNNING` 权限，并向主 Ability（匹配 `mainElement` 或首个 Ability）的 `backgroundModes` 中追加 `'audioPlayback'`，配合 `player.staysActiveInBackground = true` 启用后台长时任务播放。 |
| `supportsPictureInPicture` | `boolean` | `false` | 上游 Android / iOS 专属配置，HarmonyOS 插件忽略；HarmonyOS 画中画由 `@kit.ArkUI` `PiPWindow` 直接提供，运行期受系统能力 `SystemCapability.Window.SessionManager` 与 `PiPWindow.isPiPEnabled()` 决定。 |

## API 对照表

### Hooks 与模块函数

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `useVideoPlayer` | `(source: VideoSource, setup?: (player: VideoPlayer) => void, playerBuilderOptions?: PlayerBuilderOptions) => VideoPlayer` | 基于 `useReleasingSharedObject` 创建 `VideoPlayer` 实例，组件卸载或 `source`/`playerBuilderOptions` 变化时自动释放。支持字符串 URI、`require(...)` 数字资源 ID、`VideoSourceObject`（含 `assetId` 解析）或 `null`。`playerBuilderOptions` 为 Android 专属参数，HarmonyOS 忽略。 |
| `createVideoPlayer` | `(source: VideoSource, playerBuilderOptions?: PlayerBuilderOptions) => VideoPlayer` | 手动创建 `VideoPlayer` 实例，**不会自动释放**，使用完毕须显式调用 `player.release()`。 |
| `isPictureInPictureSupported` | `() => boolean` | 检查当前设备是否支持画中画，返回 `canIUse('SystemCapability.Window.SessionManager') && PiPWindow.isPiPEnabled()`。 |
| `getCurrentVideoCacheSize` | `() => number` | 返回当前应用 `cacheDir/expo-video/` 目录下已落盘完整缓存文件（`<sha256>.media`）占用的总字节数。 |
| `setVideoCacheSizeAsync` | `(sizeBytes: number) => Promise<void>` | 设置持久化视频磁盘缓存上限（字节，默认 1GB = `1024 * 1024 * 1024`，存储于 `preferences('expo-video-cache')`）并按文件修改时间执行 LRU 淘汰。要求 `sizeBytes` 为非负安全整数（否则抛 `RangeError`），且调用时**不能存在未释放的 `VideoPlayer` 实例**（否则抛 `ERR_VIDEO_CACHE_IN_USE`）。 |
| `clearVideoCacheAsync` | `() => Promise<void>` | 清空 `cacheDir/expo-video/` 下全部 `.media` 与未完成 `.part` 文件。要求当前**无存活 `VideoPlayer` 实例**（否则抛 `ERR_VIDEO_CACHE_IN_USE`）。 |

> **HarmonyOS 视频磁盘缓存说明（`VideoCache`）**：
> - 仅当 `source.useCaching === true`、缓存上限 `> 0`、地址为 `http://`/`https://`、未启用 `drm`、非流媒体清单（排除 `.m3u8`/`.mpd`/`.ism` 且 `contentType` 省略或为 `'auto'`/`'progressive'`）、且请求头不含 `Authorization`/`Cookie`/`Range` 时启用。
> - 缓存键为 `[uri, sortedHeaders]` 的 SHA-256；未命中时不阻塞首次网络播放，后台最多并发 2 路通过 `@kit.NetworkKit` 流式下载至 `.part`（自动跳过 `Cache-Control: no-store/no-cache/private`、`Content-Type` 为 `mpegurl`/`dash+xml`/`text/`/`json` 或超限文件），下载完整且字节数校验通过后按 LRU 淘汰旧缓存并原子重命名为 `.media`；命中的本地缓存会直接交给 `AVPlayer` 播放。

### Components

#### `VideoView`

原生视图名为 `ExpoVideo_VideoView`（ArkTS 组件 `VideoSurface`），基于 `XComponent({ type: XComponentType.SURFACE })` 渲染，全屏模式使用 ArkUI `bindContentCover` 模态覆盖层，画中画使用 `PiPWindow`。

**实例属性与方法（通过 `ref` 调用）**

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `nativeRef` | `RefObject<any>` | 指向底层原生视图句柄的 ref。 |
| `enterFullscreen` | `() => Promise<void>` | 进入全屏播放（若正处于 PiP 会先停止 PiP），将 `AVPlayer` 切换至全屏 `XComponent` 表面并触发 `onFullscreenEnter`。未绑定有效 `player`/表面时抛 `ERR_VIDEO_UNATTACHED`；`fullscreenOptions.enable === false` 时抛 `ERR_VIDEO_FULLSCREEN_DISABLED`。 |
| `exitFullscreen` | `() => Promise<void>` | 退出全屏并切回内联 `XComponent` 表面，触发 `onFullscreenExit`（HarmonyOS 全屏期间 JS 运行时不暂停，可随时从 JS 主动调用）。 |
| `startPictureInPicture` | `() => Promise<void>` | 通过 `PiPWindow` 启动视频模板画中画（支持 PiP 浮窗播放/暂停按钮双向同步）。未绑定有效 `player`/表面抛 `ERR_VIDEO_UNATTACHED`；未启用 `allowsPictureInPicture` 或正处于全屏状态抛 `ERR_VIDEO_PIP_DISABLED`；设备/系统不支持抛 `ERR_VIDEO_PIP_UNAVAILABLE`。 |
| `stopPictureInPicture` | `() => Promise<void>` | 若当前处于画中画状态，调用 `pip.stopPiP()` 退出。 |

**`VideoView` Props 与 Events**

| 属性 / 回调 | 类型 | 默认值 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `player` | `VideoPlayer \| null` | — | 绑定播放的 `VideoPlayer` 实例（向原生视图传递其 `__expo_shared_object_id__`）。 |
| `contentFit` | `VideoContentFit`（`'contain' \| 'cover' \| 'fill'`） | `'contain'` | 按容器与视频实际宽高计算 `XComponent` 缩放尺寸，超出区域由外层容器裁剪。 |
| `contentPosition` | `{ dx?: number; dy?: number }` | `{ dx: 0, dy: 0 }` | 通过 `.translate({ x, y })` 偏移内联视频画面位置。 |
| `nativeControls` | `boolean` | `true` | 控制内联模式下是否展示原生 ArkUI 播控层（点击画面显隐，播放中 3 秒无交互自动隐藏，含播放/暂停、快退/快进 10 秒、可拖拽进度条、静音切换、时间码、全屏按钮；全屏模式下控制层始终启用）。 |
| `fullscreenOptions` | `FullscreenOptions` | `{ enable: true }` | 支持 `enable`（设为 `false` 时隐藏内联全屏按钮并禁止 `enterFullscreen()`）；`orientation`、`autoExitOnRotate`、`keepFullscreenOnPiPStop` 在 HarmonyOS 原生侧忽略。 |
| `showsTimecodes` | `boolean` | `true` | 控制底部栏是否显示当前进度与总时长（`MM:SS` 或 `H:MM:SS`）。 |
| `requiresLinearPlayback` | `boolean` | `false` | 设为 `true` 时隐藏快进/快退 10 秒按钮，并将底部可拖拽 `Slider` 替换为只读 `Progress` 进度条。 |
| `buttonOptions` | `ButtonOptions` | — | 支持 `showPlayPause`、`showSeekForward`、`showSeekBackward`、`showBottomBar`（全屏模式下底部栏始终显示）；`showNext`、`showPrevious`、`showSubtitles`、`showSettings` 在 HarmonyOS 上忽略。 |
| `allowsPictureInPicture` | `boolean` | `false` | 是否允许当前内联视图进入画中画模式。 |
| `startsPictureInPictureAutomatically` | `boolean` | `false` | 与 `allowsPictureInPicture` 同时为 `true` 且处于内联模式时，调用 `pip.setAutoStartEnabled(true)` 在应用退后台时自动拉起画中画。 |
| `onFirstFrameRender` | `() => void` | — | `AVPlayer` 首帧渲染（`startRenderFrame`）时触发。 |
| `onFullscreenEnter` | `() => void` | — | 全屏渲染表面加载完成时触发。 |
| `onFullscreenExit` | `() => void` | — | 全屏渲染表面销毁并切回内联表面时触发。 |
| `onPictureInPictureStart` | `() => void` | — | `PiPWindow` 状态变为 `STARTED` 时触发。 |
| `onPictureInPictureStop` | `() => void` | — | `PiPWindow` 状态变为 `STOPPED` 或 `ERROR` 时触发。 |
| `surfaceType` / `useExoShutter` / `allowsVideoFrameAnalysis` / `playsInline` / `crossOrigin` / `useAudioNodePlayback` | 见上游定义 | — | Android / iOS / Web 专属属性，HarmonyOS 忽略。 |

#### `VideoAirPlayButton`

| 组件 | 说明与 HarmonyOS 行为 |
| --- | --- |
| `VideoAirPlayButton` | **平台差异（iOS 专属）**。在 HarmonyOS 上沿用上游非 iOS 回退实现，仅渲染一个最小 `30×30` 的空 `View` 占位组件，所有 props（`tint`、`activeTint`、`prioritizeVideoDevices`、`onBeginPresentingRoutes`、`onEndPresentingRoutes`）均无 AirPlay 行为。 |

### Classes：`VideoPlayer`

底层由 `@expo-rnoh/expo-modules-core` 的 `ExpoPlayer`（`AVPlayer` + `PlaybackSession`）与 `HarmonyPlayer` 基类配合 `NativeVideoModule.harmony.ts` Overlay 实现。

- **支持的片源 URI**：`http://`、`https://`（支持 `source.headers`）、`asset:`、`rawfile:`、`resource:`、`file://`、绝对文件路径与 `datashare:`。不支持 `source.drm`（直接抛 `ERR_VIDEO_DRM`）。

#### `VideoPlayer` 属性

| 属性 | 类型 | 读写 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `playing` | `boolean` | 只读 | 当前是否处于播放状态。 |
| `status` | `VideoPlayerStatus` | 只读 | 当前状态：`'idle'` \| `'loading'` \| `'readyToPlay'` \| `'error'`。 |
| `duration` | `number` | 只读 | 视频总时长（秒）；未加载或直播未知时为 `0`。 |
| `currentTime` | `number` | 读写 | 当前播放进度（秒）。赋值时校验有限数并夹取到 `[0, duration]` 后执行 `AVPlayer.seek(..., SEEK_CLOSEST)`；非有限数抛 `RangeError`。 |
| `bufferedPosition` | `number` | 只读 | 已缓冲到的位置（秒）。未加载返回 `-1`；本地片源返回 `duration`；网络流按 `AVPlayer` `CACHED_DURATION` 计算并限制在 `[currentTime, duration]`（未知时为 `-1`）。 |
| `volume` | `number` | 读写 | 音量（默认 `1.0`，区间 `[0, 1]`，与 `muted` 相互独立）。越界或非有限数抛 `RangeError`；变更触发 `volumeChange`。 |
| `muted` | `boolean` | 读写 | 静音状态（默认 `false`）。变更触发 `mutedChange`；原生控制条的静音切换也会同步该属性并派发事件。 |
| `loop` | `boolean` | 读写 | 是否循环播放（默认 `false`，透传 `AVPlayer.loop`）。 |
| `playbackRate` | `number` | 读写 | 播放倍速（默认 `1.0`）。**平台差异**：HarmonyOS 支持区间为 **`0.125` ~ `4.0`**（上游 iOS/Android 为 `0` ~ `16.0`），越界抛 `RangeError`；直播流就绪时跳过倍速设置；变更触发 `playbackRateChange`。 |
| `timeUpdateEventInterval` | `number` | 读写 | `timeUpdate` 事件触发间隔（秒，默认 `0` 不触发）；每次 `seek` 完成后也会触发一次。 |
| `keepScreenOnWhilePlaying` | `boolean` | 读写 | 播放时是否保持屏幕常亮（默认 `true`）。依赖可选原生模块 `ExpoKeepAwake`（`expo-keep-awake`），播放时激活、暂停或释放时取消。 |
| `showNowPlayingNotification` | `boolean` | 读写 | 是否启用系统锁屏/播控中心媒体通知（默认 `false`）。通过 `@kit.AVSessionKit` 创建 `video` 类型 `AVSession`，展示 `source.metadata`（`title`、`artist`、`artwork`）与播放进度，响应系统 `play`/`pause`/`stop`/`seek` 控制；同 Ability 仅允许单播放器持有会话（自动串行交接）。 |
| `staysActiveInBackground` | `boolean` | 读写 | 是否允许后台继续播放（默认 `false`）。设为 `true` 且播放中时，通过 `@kit.BackgroundTasksKit` 申请 `MODE_AUDIO_PLAYBACK` 长时后台任务（需在插件中开启 `supportsBackgroundPlayback: true`）。 |
| `audioMixingMode` | `AudioMixingMode` | 读写 | 默认 `'auto'`，允许 `'mixWithOthers'` \| `'duckOthers'` \| `'auto'` \| `'doNotMix'`（无效值抛 `RangeError`）。**平台差异**：设为 `'doNotMix'` 时，调用 `play()` 会自动暂停本应用内其他正在播放的 `VideoPlayer`；跨应用系统音频焦点混音/闪避未对接原生音频焦点 API。 |
| `isLive` | `boolean` | 只读 | 就绪后当底层 `AVPlayer.duration < 0` 时为 `true`。 |
| `availableAudioTracks` | `AudioTrack[]` | 只读 | 从 `AVPlayer.getTrackDescription()` 枚举的音频轨列表（含 `id`、`language`、`label`、`name`）。 |
| `audioTrack` | `AudioTrack \| null` | 读写 | 当前选中的音频轨；赋值为当前片源内音轨则调用 `selectTrack`，赋 `null` 调用 `deselectTrack`；传入非当前片源音轨抛 `RangeError`。 |
| `availableSubtitleTracks` | `SubtitleTrack[]` | 只读 | 从 `AVPlayer.getTrackDescription()` 枚举的字幕轨列表。 |
| `subtitleTrack` | `SubtitleTrack \| null` | 读写 | 当前选中的字幕轨（选中后由 `VideoSurface` 接收 `subtitleUpdate` 并在视频底部渲染字幕）；赋 `null` 关闭字幕；非当前片源字幕轨抛 `RangeError`。 |
| `videoTrack` | `VideoTrack \| null` | 只读 | 就绪或尺寸变更时基于 `AVPlayer` 宽高构造的单轨对象 `{ id: '0', isSupported: true, mimeType: null, url, size: { width, height } }`（不含码率、帧率与 `videoRange`）。 |
| `availableVideoTracks` | `VideoTrack[]` | 只读 | 有 `videoTrack` 时返回 `[videoTrack]`，否则返回 `[]`。 |
| `preservesPitch` / `targetOffsetFromLive` / `allowsExternalPlayback` / `bufferOptions` / `seekTolerance` / `scrubbingModeOptions` | 见上游定义 | 读写 | **仅状态存储（无原生效果）**。保留默认值与读写兼容；HarmonyOS `seek` 固定使用 `SEEK_CLOSEST`。 |
| `currentLiveTimestamp` / `currentOffsetFromLive` / `isExternalPlaybackActive` | `number \| null` / `boolean` | 只读 | **固定值**。前两者固定返回 `null`，`isExternalPlaybackActive`（iOS AirPlay）固定返回 `false`。 |

#### `VideoPlayer` 方法

| 方法 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `play` | `() => void` | 开始/恢复播放（若 `audioMixingMode === 'doNotMix'` 先暂停应用内其他活跃播放器）；未就绪时会记录播放意图并在 `prepared` 后自动开播；已释放后调用抛错。 |
| `pause` | `() => void` | 暂停播放。 |
| `replay` | `() => void` | 将进度重置为 `0` 并调用 `play()`。 |
| `seekBy` | `(seconds: number) => void` | 相对当前 `currentTime` 偏移指定秒数（按 `SEEK_CLOSEST` 跳转）。 |
| `replace` | `(source: VideoSource, disableWarning?: boolean) => void` | 异步调用 `replaceAsync(source)` 并忽略未捕获异常（不阻塞 UI 线程；`disableWarning` 仅 iOS 有效）。 |
| `replaceAsync` | `(source: VideoSource) => Promise<void>` | 清空旧轨与缓冲状态、触发 `sourceChange` 与 `statusChange` 并加载新片源（传 `null` 释放底层 `AVPlayer` 进入 `idle`）。 |
| `generateThumbnailsAsync` | `(times: number \| number[], options?: VideoThumbnailOptions) => Promise<VideoThumbnail[]>` | 使用 `@kit.MediaKit` `AVImageGenerator.fetchFrameByTime(..., AV_IMAGE_QUERY_CLOSEST)` 抽取指定时间点（秒）的视频帧，按 `maxWidth` / `maxHeight` 等比缩小（不放大），返回 `VideoThumbnail[]`（任一帧失败会自动释放已生成帧）。<br>**输入限制**：**仅支持本地文件与内置资源**（`file://`、绝对路径、`asset:`、`rawfile:`、`resource:`），**拒绝 `http://` / `https://` 远程视频 URL**（抛出 `ERR_VIDEO_THUMBNAIL`）。`times` 须为非负有限数，`maxWidth`/`maxHeight` 须为正安全整数（否则抛 `RangeError`）。 |
| `release` | `() => void` | 释放 `AVPlayer`、取消 `AVSession` 与后台任务、注销缓存句柄、解除屏幕常亮并清理事件监听（幂等）。 |

#### `VideoPlayer` 事件（`VideoPlayerEvents`）

通过 `player.addListener(eventName, listener)` 或 `expo` 的 `useEvent` / `useEventListener` 订阅：

| 事件名 | 载荷类型 | HarmonyOS 行为 |
| --- | --- | --- |
| `statusChange` | `StatusChangeEventPayload` | 播放器在 `idle` / `loading` / `readyToPlay` / `error` 间切换时派发 `{ status, oldStatus, error? }`。 |
| `playingChange` | `PlayingChangeEventPayload` | 播放/暂停/完成/停止切换时派发 `{ isPlaying, oldIsPlaying }`。 |
| `playbackRateChange` | `PlaybackRateChangeEventPayload` | `playbackRate` 变更时派发 `{ playbackRate, oldPlaybackRate }`。 |
| `volumeChange` | `VolumeChangeEventPayload` | `volume` 变更时派发 `{ volume, oldVolume }`。 |
| `mutedChange` | `MutedChangeEventPayload` | `muted` 变更（含原生控制条点击静音）时派发 `{ muted, oldMuted }`。 |
| `playToEnd` | `void` | 播放到达视频末尾（`completed`）时触发。 |
| `timeUpdate` | `TimeUpdateEventPayload` | 当 `timeUpdateEventInterval > 0` 时按节流间隔或 `seek` 完成时触发，派发 `{ currentTime, bufferedPosition, currentLiveTimestamp: null, currentOffsetFromLive: null }`。 |
| `sourceChange` | `SourceChangeEventPayload` | 调用 `replace` / `replaceAsync` 时派发 `{ source, oldSource }`。 |
| `sourceLoad` | `SourceLoadEventPayload` | 媒体准备就绪（`prepared`）时派发 `{ videoSource, duration, availableVideoTracks, availableAudioTracks, availableSubtitleTracks }`。 |
| `availableAudioTracksChange` | `AvailableAudioTracksChangeEventPayload` | 音频轨列表变化时派发 `{ availableAudioTracks, oldAvailableAudioTracks }`。 |
| `audioTrackChange` | `AudioTrackChangeEventPayload` | 选中音频轨变化时派发 `{ audioTrack, oldAudioTrack }`。 |
| `availableSubtitleTracksChange` | `AvailableSubtitleTracksChangeEventPayload` | 字幕轨列表变化时派发 `{ availableSubtitleTracks, oldAvailableSubtitleTracks }`。 |
| `subtitleTrackChange` | `SubtitleTrackChangeEventPayload` | 选中字幕轨变化时派发 `{ subtitleTrack, oldSubtitleTrack }`。 |
| `videoTrackChange` | `VideoTrackChangeEventPayload` | 视频尺寸就绪/变化或清空片源时派发 `{ videoTrack, oldVideoTrack }`。 |
| `isExternalPlaybackActiveChange` | `IsExternalPlaybackActiveChangeEventPayload` | **iOS 专属（不会触发）**。 |

### Classes：`VideoThumbnail`

继承自 `SharedRef<'image'>`（原生类 `ExpoVideoThumbnail` 继承 `@expo-rnoh/expo-image-loader` 的 `ExpoImageRef`，持有 `@kit.ImageKit` `PixelMap`），可直接作为 `expo-image` `<Image source={thumb} />` 的图片源。

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `width` / `height` | `number` | 缩略图像素宽高（只读）。 |
| `nativeRefType` | `'image'` | 固定为 `'image'`（只读）。 |
| `requestedTime` / `actualTime` | `number` | **平台差异**：HarmonyOS 原生侧记录的是内部转换后的**毫秒时间戳**（非上游文档标注的秒），且由于 `AVImageGenerator` 不返回实际关键帧时间戳，`actualTime` 与 `requestedTime` 相等。 |
| `release` | `() => void` | 释放底层 `PixelMap` 内存（存在并发渲染操作时会自动延迟至操作完成后释放）。 |

### Types

主要导出类型：`VideoSource`、`VideoSourceObject`、`VideoMetadata`、`VideoPlayerStatus`、`PlayerError`、`VideoThumbnailOptions`、`VideoContentFit`、`VideoViewProps`、`FullscreenOptions`、`FullscreenOrientation`、`KeepFullscreenOnPiPStopBehavior`、`ButtonOptions`、`SurfaceType`、`AudioMixingMode`、`ContentType`、`AudioTrack`、`SubtitleTrack`、`VideoTrack`、`VideoSize`、`VideoRange`、`BufferOptions`、`SeekTolerance`、`ScrubbingModeOptions`、`PlayerBuilderOptions`、`DRMType`、`DRMOptions`、`VideoAirPlayButtonProps`、`VideoPlayerEvents` 及各事件载荷类型。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_VIDEO_THUMBNAIL` | `generateThumbnailsAsync` 传入远程 `http://` / `https://` 视频 URL，或本地视频文件为空。 |
| `ERR_VIDEO_TIME` | 缩略图原生抽帧收到非有限或负数时间戳。 |
| `ERR_VIDEO_SIZE` | 缩略图目标宽高缩放比例非法。 |
| `ERR_VIDEO_CACHE_IN_USE` | 尚存在未释放的 `VideoPlayer` 实例时调用 `setVideoCacheSizeAsync` 或 `clearVideoCacheAsync`。 |
| `ERR_VIDEO_CACHE_SIZE` | 传入非法的缓存字节上限（非非负安全整数）。 |
| `ERR_VIDEO_UNATTACHED` | `VideoView` 尚未挂载有效 `player` 或渲染表面时调用 `enterFullscreen` / `startPictureInPicture`。 |
| `ERR_VIDEO_FULLSCREEN_DISABLED` | `fullscreenOptions.enable` 为 `false` 时调用 `enterFullscreen`。 |
| `ERR_VIDEO_PIP_DISABLED` | 未启用 `allowsPictureInPicture` 或处于全屏模式时调用 `startPictureInPicture`。 |
| `ERR_VIDEO_PIP_UNAVAILABLE` | 系统/设备不支持画中画或视频内联渲染表面不可用。 |
| `ERR_VIDEO_DISPOSED` | 创建画中画控制器期间 `VideoView` 已卸载。 |
| `ERR_VIDEO_COMMAND` | 视图层收到不支持的原生命令。 |
| `ERR_VIDEO_DRM` | 尝试加载带 `drm` 配置的片源（HarmonyOS 暂未支持 DRM 会话）。 |
| `ERR_VIDEO_TRACK` | 播放器未就绪或选择的音轨/字幕轨不属于当前片源。 |
| `ERR_MEDIA_SOURCE` | 不支持的媒体 URI 协议、非法 `file://` URI、文件无法打开或文件为空。 |
| `ERR_PLAYBACK_RATE` | 倍速超出 HarmonyOS 支持的 `[0.125, 4]` 区间。 |
| `ERR_PLAYER_DISPOSED` | 视图层尝试订阅已释放的原生播放器实例。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
