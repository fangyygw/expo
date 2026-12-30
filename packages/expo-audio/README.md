# @expo-rnoh/expo-audio

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-audio) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/audio/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-audio` 的 HarmonyOS 伴生实现（包含 ArkTS 原生模块、JS 差异覆写与 Config Plugin），与官方 `expo-audio` 配套使用，支持音频播放、音频采样、锁屏播控与后台播放、播放列表、音频录制、实时 PCM 麦克风流采集及预加载管理。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-audio@57.0.5`，当前伴生包版本 `57.0.5-oh.8`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-audio
```

代码导入方式与上游 Expo 完全一致：

```ts
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlaylist,
  useAudioStream,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
```

### Config Plugin 与权限配置

本伴生包在 `expo-module.config.json` 与原生 HAR `module.json5` 中已默认声明 `ohos.permission.INTERNET` 与 `ohos.permission.MICROPHONE`（并内置默认权限文案资源 `$string:expo_microphone`）。在 `app.json` / `app.config.js` 中注册 `expo-audio` 插件后，执行 `npx expo prebuild -p harmony` 会根据插件参数自动配置麦克风权限与后台运行能力：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-audio",
        {
          "microphonePermission": "允许 $(PRODUCT_NAME) 使用麦克风进行录音",
          "enableBackgroundPlayback": true,
          "enableBackgroundRecording": false
        }
      ]
    ]
  }
}
```

插件配置项在 HarmonyOS 侧的实际行为如下：

| 配置项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `microphonePermission` | `string \| false` | `undefined` | 仅当 `microphonePermission !== false` 且 `recordAudioAndroid !== false` 时，向 `entry/src/main/module.json5` 注入 `ohos.permission.MICROPHONE`（若缺失则补充 `reason: "$string:expo_microphone"` 与 `usedScene: { abilities: [mainElement], when: "inuse" }`）。设为 `false` 时跳过注入；传入自定义字符串时目前不会覆写鸿蒙 `string.json`，如需自定义提示文案请直接覆盖宿主工程的 `expo_microphone` 字符串资源。 |
| `recordAudioAndroid` | `boolean` | `true` | 与 `microphonePermission` 共同控制是否注入 `ohos.permission.MICROPHONE`；设为 `false` 时跳过注入麦克风权限。 |
| `enableBackgroundPlayback` | `boolean` | `true` | 设为 `true` 时注入 `ohos.permission.KEEP_BACKGROUND_RUNNING`，并在主 Ability 的 `backgroundModes` 中追加 `"audioPlayback"`。 |
| `enableBackgroundRecording` | `boolean` | `false` | 设为 `true` 时注入 `ohos.permission.KEEP_BACKGROUND_RUNNING`，并在主 Ability 的 `backgroundModes` 中追加 `"audioRecording"`。 |

> **说明**：若 `enableBackgroundPlayback` 与 `enableBackgroundRecording` 均为 `false`，插件不会注入 `ohos.permission.KEEP_BACKGROUND_RUNNING` 及任何 `backgroundModes`。原生 HAR 自身已声明 `ohos.permission.INTERNET` 与 `ohos.permission.MICROPHONE`，宿主若需完全移除麦克风权限需同步检查构建产物合并结果。

## HarmonyOS 实现架构

| 子系统 | 实现位置与底层鸿蒙能力 | 说明 |
| --- | --- | --- |
| 播放引擎（`AudioPlayer`） | `AudioModule.ets` 调用 `@expo-rnoh/expo-modules-core` 的 `bindPlayer(this, this.appContext, false)` + `overlay/src/AudioModule.harmony.ts` | 底层基于 `@kit.MediaKit` 的 `media.AVPlayer` 实现，支持 `http://`、`https://`（含自定义 `headers`）、`asset:` / `rawfile:` / `resource:`、`file://`、`datashare:` 及本地绝对路径；通过 `AVPlayer.on('amplitudeUpdate')` 提供单声道归一化振幅采样。 |
| 锁屏播控与后台播放 | `@expo-rnoh/expo-modules-core` 的 `PlaybackSession.ets` | 基于 `@kit.AVSessionKit`（`avSession.createAVSession(..., 'audio')`）注册系统媒体会话与播放/暂停/拖动/快进/快退控制，并基于 `@kit.BackgroundTasksKit`（`MODE_AUDIO_PLAYBACK` / `SUBMODE_AVSESSION_AUDIO_PLAYBACK`）申请后台长时任务。 |
| 录音引擎（`AudioRecorder`） | `AudioRecorder.ets` + `overlay/src/AudioModule.harmony.ts` + `overlay/src/utils/options.ts` | 基于 `@kit.MediaKit` 的 `media.AVRecorder` 录制 `.m4a`（`CFT_MPEG_4A` + `AUDIO_AAC`）文件；输入设备枚举与切换基于 `@kit.AudioKit` 的 `AudioSessionManager` 与 `AudioRoutingManager`。 |
| 实时音频流（`AudioStream`） | `AudioStream.ets` + `overlay/src/AudioModule.harmony.ts` | 基于 `@kit.AudioKit` 的 `audio.createAudioCapturer`（`SOURCE_TYPE_MIC`、`ENCODING_TYPE_RAW`）采集原始 PCM 数据流，支持 `float32`（设备不支持 `F32LE` 时自动降级采集 `S16LE` 并转为 `Float32Array`）与 `int16`。 |
| 播放列表与预加载 | `overlay/src/AudioModule.harmony.ts` | `AudioPlaylist` 在 JS 侧基于单个 `Player` 实例管理队列与循环切歌；`preload()` 在 JS `Map` 中按 `uri` 缓存预热的 `Player` 实例。 |
| 权限接口 | `AudioModule.ets` + `overlay/src/ExpoAudio.ts` | 录音权限通过 `ExpoPermissions` 检查/申请 `ohos.permission.MICROPHONE`；通知权限通过 `@kit.NotificationKit` 的 `notificationManager` 查询与引导开启。 |

## API 对照表

原生模块名：`ExpoAudio`（ArkTS 实现类 `AudioModule`）。

### Hooks

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `useAudioPlayer` | `(source?: AudioSource, options?: AudioPlayerOptions) => AudioPlayer` | **已支持**。随组件卸载自动释放底层 `AVPlayer`。支持 `updateInterval`（默认 `500` ms，控制 `playbackStatusUpdate` 时间更新节流）与 `downloadFirst`（经 `expo-asset` 预下载后 `replace()`）。iOS 专属选项 `keepAudioSessionActive`、缓冲选项 `preferredForwardBufferDuration` 及 Web 选项 `crossOrigin` 会被忽略。 |
| `useAudioPlayerStatus` | `(player: AudioPlayer) => AudioStatus` | **已支持**。订阅 `player` 的 `playbackStatusUpdate` 事件并返回实时播放状态。 |
| `useAudioSampleListener` | `(player: AudioPlayer, listener: (data: AudioSample) => void) => void` | **已支持**。开启 `player.setAudioSamplingEnabled(true)` 并监听 `audioSampleUpdate`；数据来自 `AVPlayer` 的 `amplitudeUpdate` 回调，归一化至 `[-1.0, 1.0]` 后以单声道 `channels: [{ frames }]` 形式派发（非底层多声道原始 PCM 波形）。 |
| `useAudioRecorder` | `(options: RecordingOptions, statusListener?: (status: RecordingStatus) => void) => AudioRecorder` | **已支持**。经 `createRecordingOptions()`（HarmonyOS 与 Android 共用选项分支）构造 `AudioRecorder`，组件卸载时自动释放并订阅 `recordingStatusUpdate`。 |
| `useAudioRecorderState` | `(recorder: AudioRecorder, interval?: number) => RecorderState` | **已支持**。按 `interval`（默认 `500` ms）轮询 `recorder.getStatus()` 更新状态。 |
| `useAudioPlaylist` | `(options?: AudioPlaylistOptions) => AudioPlaylist` | **已支持**。支持 `sources`、`updateInterval`（默认 `500` ms）与 `loop`（`'none' \| 'single' \| 'all'`），组件卸载自动释放。 |
| `useAudioPlaylistStatus` | `(playlist: AudioPlaylist) => AudioPlaylistStatus` | **已支持**。订阅 `playlist` 的 `playlistStatusUpdate` 事件并返回实时播放列表状态。 |
| `useAudioStream` | `(options?: AudioStreamOptions) => AudioStreamResult` | **已支持**。默认 `sampleRate: 48000`、`channels: 1`、`encoding: 'float32'`，自动管理 `AudioStream` 生命周期与 `onBuffer` 回调，返回 `{ stream, isStreaming }`。 |

### 顶层方法

| API | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `createAudioPlayer` | `(source?: AudioSource \| string \| number \| null, options?: AudioPlayerOptions) => AudioPlayer` | **已支持**。创建不自动释放的 `AudioPlayer` 实例（使用完毕需手动调用 `release()` 或 `remove()`）；支持 `updateInterval` 与 `downloadFirst`。 |
| `createAudioPlaylist` | `(options?: AudioPlaylistOptions) => AudioPlaylist` | **已支持**。创建不自动释放的 `AudioPlaylist` 实例（使用完毕需手动调用 `destroy()` 或 `release()`）。 |
| `setIsAudioActiveAsync` | `(active: boolean) => Promise<void>` | **已支持（进程内管理）**。设为 `false` 时暂停当前进程内所有已创建的 `AudioPlayer`，后续调用 `player.play()` 将抛出 `Error('Audio is inactive')`；重新设为 `true` 后恢复允许播放。 |
| `setAudioModeAsync` | `(mode: Partial<AudioMode>) => Promise<void>` | **部分支持**。`shouldPlayInBackground` 会同步更新所有已有及新建 `AudioPlayer` 的 `staysActiveInBackground`（触发 `AVSession` 与后台长时任务）；`interruptionMode`（及废弃字段 `interruptionModeAndroid`）在设为 `'doNotMix'` 时会在播放前暂停同进程内其他 `AudioPlayer`。`playsInSilentMode`、`allowsRecording`、`shouldRouteThroughEarpiece`、`allowsBackgroundRecording` 以及跨应用系统级音频焦点/闪避（`'duckOthers'`）暂未对接系统原生音频会话接口。 |
| `getRecordingPermissionsAsync` | `() => Promise<PermissionResponse>` | **已支持**。查询 `ohos.permission.MICROPHONE` 授权状态。 |
| `requestRecordingPermissionsAsync` | `() => Promise<PermissionResponse>` | **已支持**。向用户申请 `ohos.permission.MICROPHONE` 权限。 |
| `requestNotificationPermissionsAsync` | `() => Promise<PermissionResponse>` | **已支持**。通过 `overlay/src/ExpoAudio.ts` 放开 HarmonyOS 平台校验，底层调用 `notificationManager.isNotificationEnabled()` 与 `requestEnableNotification()`；返回对象中 `canAskAgain` 固定为 `false`。 |
| `preload` | `(source: AudioSource, options?: PreloadOptions) => Promise<void>` | **已支持**。解析 `source.uri` 后在 JS 侧缓存并提前初始化一个 `AudioPlayer` 触发预加载；`options.preferredForwardBufferDuration` 在 HarmonyOS 上忽略；已预加载项需显式调用清理接口释放。 |
| `getPreloadedSources` | `() => Promise<string[]>` | **已支持**。返回当前预加载缓存中的所有 URI 字符串数组。 |
| `clearPreloadedSource` | `(source: AudioSource) => Promise<void>` | **已支持**。释放并移除指定 `source.uri` 对应的预加载播放器。 |
| `clearAllPreloadedSources` | `() => Promise<void>` | **已支持**。释放所有已预加载播放器并清空缓存。 |

### Classes

> 注：`AudioPlayer`、`AudioRecorder`、`AudioPlaylist`、`AudioStream` 均继承自 `SharedObject`，建议通过上述 Hooks 或工厂函数创建，也可通过导出的 `AudioModule` 访问对应构造类。

#### `AudioPlayer`

| 分类 | 成员 | 类型 / 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- | --- |
| 属性 | `id` | `string` | **已支持**。底层原生共享对象 ID 字符串。 |
| 属性 | `playing` / `paused` / `isLoaded` / `isBuffering` | `boolean` | **已支持**。反映 `AVPlayer` 实时播放、加载（`readyToPlay`）与缓冲状态。 |
| 属性 | `currentTime` / `duration` | `number` | **已支持**。单位为秒；支持通过属性读取（内部由 `AVPlayer` 毫秒值换算）。 |
| 属性 | `volume` / `muted` / `loop` | `number` / `boolean` / `boolean` | **已支持**。`volume` 范围 `[0, 1]`（越界抛 `RangeError`）；`muted` 通过设置音量 `0` 实现；`loop` 绑定 `AVPlayer.loop`。 |
| 属性 | `playbackRate` | `number` | **已支持**。支持范围 `[0.125, 4]`（越界抛 `RangeError` / `ERR_PLAYBACK_RATE`），非直播流下调用 `AVPlayer.setPlaybackRate()`。 |
| 属性 | `shouldCorrectPitch` | `boolean` | **仅状态保留**。默认值 `true`，HarmonyOS `AVPlayer` 暂不提供独立的变调校正开关。 |
| 属性 | `isAudioSamplingSupported` | `boolean` | **已支持**。在 HarmonyOS 上固定为 `true`。 |
| 属性 | `currentStatus` | `AudioStatus` | **已支持**。返回当前完整 `AudioStatus` 快照（其中 `currentOffsetFromLive` 固定为 `null`，`reasonForWaitingToPlay` 固定为 `''`）。 |
| 方法 | `play` / `pause` | `() => void` | **已支持**。受 `setIsAudioActiveAsync(false)` 约束；`'doNotMix'` 模式下 `play()` 会先暂停其他播放器。 |
| 方法 | `replace` | `(source: AudioSource) => void` | **已支持**。经 `resolveSource()` 解析后异步重载媒体源，并重置时长、缓冲与当前时间。 |
| 方法 | `seekTo` | `(seconds: number, toleranceMillisBefore?: number, toleranceMillisAfter?: number) => Promise<void>` | **已支持**。使用 `media.SeekMode.SEEK_CLOSEST` 定位并限幅到 `[0, duration]`；忽略 iOS 专属容差参数。 |
| 方法 | `setPlaybackRate` | `(rate: number, pitchCorrectionQuality?: PitchCorrectionQuality) => void` | **已支持**。等价设置 `playbackRate`；忽略 iOS 专属参数 `pitchCorrectionQuality`。 |
| 方法 | `setAudioSamplingEnabled` | `(enabled: boolean) => void` | **已支持**。控制原生 `amplitudeUpdate` 采样上报开关。 |
| 方法 | `setActiveForLockScreen` | `(active: boolean, metadata?: AudioMetadata, options?: AudioLockScreenOptions) => void` | **已支持**。创建并激活 `AVSession`（类型 `'audio'`），同一 `UIAbility` 同时仅由一个播放器持有系统播控会话；支持 `showSeekForward` / `showSeekBackward`（默认步进 15 秒）与 `isLiveStream`（隐藏时长并禁用进度跳转控制）。 |
| 方法 | `updateLockScreenMetadata` / `clearLockScreenControls` | `(metadata: AudioMetadata) => void` / `() => void` | **已支持**。更新 `AVMetadata`（`title`、`artist`、`albumTitle`、`artworkUrl`）或停用并销毁当前 `AVSession`。 |
| 方法 | `remove` / `release` | `() => void` | **已支持**。注销事件监听、关闭 `AVSession` / 后台任务并释放 `AVPlayer` 与文件句柄。 |
| 事件 | `playbackStatusUpdate` / `audioSampleUpdate` | `(status: AudioStatus) => void` / `(data: AudioSample) => void` | **已支持**。分别派发播放状态更新与音频采样帧。 |

#### `AudioRecorder`

| 分类 | 成员 | 类型 / 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- | --- |
| 属性 | `id` / `uri` / `isRecording` / `currentTime` | `string` / `string \| null` / `boolean` / `number` | **已支持**。`uri` 在 `prepareToRecordAsync()` 成功后返回 `file://...` 路径；`currentTime` 为 JS 侧累计录音时长（秒）。 |
| 方法 | `prepareToRecordAsync` | `(options?: Partial<RecordingOptions>) => Promise<void>` | **已支持**。在 `cacheDir`（默认）或 `filesDir`（`directory: 'document'`）创建 `<uuid>.m4a` 并以 `CFT_MPEG_4A` + `AUDIO_AAC` 准备 `AVRecorder`。生效参数为 `directory`、`numberOfChannels`（默认 `1`）、`sampleRate`（默认 `44100`）、`bitRate`（默认 `128000`）；自定义 `extension`、`isMeteringEnabled` 及 Android/iOS 编码器配置当前不生效。重复调用会抛出 `Error('Recording is already prepared')`。 |
| 方法 | `record` | `(options?: RecordingStartOptions) => void` | **已支持**。未准备时抛错；已暂停时调用 `resume`，否则调用 `start`。支持 `forDuration`（需为正有限数，到时自动停止，异步停止错误不会向外抛出）与 `atTime`（需为非负有限数，JS 定时延迟启动）。 |
| 方法 | `pause` / `stop` | `() => void` / `() => Promise<void>` | **已支持**。`pause()` 在录音中暂停；`stop()` 停止录音、释放原生 `AVRecorder` 与文件句柄并派发 `recordingStatusUpdate`（`isFinished: true`）。 |
| 方法 | `getStatus` | `() => RecorderState` | **已支持（无 metering）**。返回 `{ canRecord, isRecording, durationMillis, mediaServicesDidReset: false, url }`，暂不提供 `metering` 电平字段。 |
| 方法 | `getAvailableInputs` | `() => RecordingInput[]` | **已支持**。需先准备录音机；合并 `AudioSessionManager.getAvailableDevices(MEDIA_INPUT_DEVICES)` 与 `AudioRoutingManager.getDevicesSync(INPUT_DEVICES_FLAG)` 返回 `{ uid, name, type }` 列表。 |
| 方法 | `getCurrentInput` | `() => Promise<RecordingInput>` | **已支持**。需先准备录音机；按已选媒体输入设备 → `recorder.getCurrentAudioCapturerInfo()` → 首个可用输入设备顺序解析，无可用设备抛出 `ERR_AUDIO_INPUT`。 |
| 方法 | `setInput` | `(inputUid: string) => Promise<void>`（上游声明返回 `void`） | **已支持（依赖设备能力）**。需先准备录音机，并要求设备 **API 21+** 且支持 `SystemCapability.Multimedia.Audio.Device`（否则抛出 `ERR_UNAVAILABLE`）。校验 `inputUid` 合法后调用 `selectMediaInputDevice()`（部分不支持直接选择的场景或错误码 `6800101` 时回退 `clearSelectedMediaInputDevice()`）。 |
| 方法 | `recordForDuration` / `startRecordingAtTime` | `(seconds: number) => void` | **已支持（已废弃）**。内部转发至 `record({ forDuration })` 与 `record({ atTime })`。 |
| 方法 | `release` | `() => void` | **已支持**。清除定时器并释放底层 `AVRecorder` 与文件句柄。 |
| 事件 | `recordingStatusUpdate` | `(status: RecordingStatus) => void` | **已支持**。录音正常停止或底层命令执行出错时派发 `{ id, isFinished, hasError, error, url }`。 |

#### `AudioPlaylist`

| 分类 | 成员 | 类型 / 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- | --- |
| 属性 | `id` / `currentIndex` / `trackCount` / `sources` | `string` / `number` / `number` / `AudioSourceInfo[]` | **已支持**。`sources` 返回队列中各音轨的 `{ uri, name }`。 |
| 属性 | `playing` / `muted` / `isLoaded` / `isBuffering` / `currentTime` / `duration` / `volume` / `playbackRate` / `loop` | 对应基础类型 / `AudioPlaylistLoopMode` | **已支持**。与内部 `AudioPlayer` 同步；`loop` 支持 `'none'`、`'single'`、`'all'`。 |
| 方法 | `play` / `pause` / `seekTo` | `() => void` / `() => void` / `(seconds: number) => Promise<void>` | **已支持**。释放后调用抛出 `Error('AudioPlaylist has been released')`。 |
| 方法 | `next` / `previous` / `skipTo` | `() => void` / `() => void` / `(index: number) => void` | **已支持**。曲目结束时按 `loop` 模式自动重播或切至下一首（通过 `replace()` 切换，非底层无缝拼接）；`skipTo()` 索引越界抛出 `RangeError`。 |
| 方法 | `add` / `insert` / `remove` / `clear` | 队列增删改方法 | **已支持**。动态维护音轨队列与 `currentIndex`，索引越界抛出 `RangeError`。 |
| 方法 | `destroy` / `release` | `() => void` | **已支持**。销毁队列并释放内部播放器资源。 |
| 事件 | `playlistStatusUpdate` / `trackChanged` | `(status: AudioPlaylistStatus) => void` / `(data: { previousIndex: number; currentIndex: number }) => void` | **已支持**。分别在播放状态更新与切歌时派发。 |

#### `AudioStream`

| 分类 | 成员 | 类型 / 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- | --- |
| 属性 | `id` / `sampleRate` / `channels` / `isStreaming` | `string` / `number` / `number` / `boolean` | **已支持**。返回流标识、配置的采样率与声道数及当前采集状态。 |
| 方法 | `start` | `() => Promise<void>` | **已支持**。启动前需先获得 `ohos.permission.MICROPHONE` 权限。调用 `audio.createAudioCapturer()` 开始采集：`encoding: 'float32'` 优先尝试 `SAMPLE_FORMAT_F32LE`，若设备不支持则自动回退 `SAMPLE_FORMAT_S16LE` 并转换为归一化 `Float32`；`encoding: 'int16'` 直接使用 `SAMPLE_FORMAT_S16LE`。 |
| 方法 | `stop` / `release` | `() => void` | **已支持**。移除 `readData` 回调、停止并释放 `AudioCapturer`，派发 `audioStreamStatus: { isStreaming: false }`。 |
| 事件 | `audioStreamBuffer` / `audioStreamStatus` | `(buffer: AudioStreamBuffer) => void` / `(status: AudioStreamStatus) => void` | **已支持**。实时回调包含 `{ data: ArrayBuffer, timestamp, channels, sampleRate }` 的 PCM 数据块及采集状态变化。 |

### Constants & Enums

| 名称 | 说明 | HarmonyOS 说明 |
| --- | --- | --- |
| `RecordingPresets` | 内置录音预设对象：`HIGH_QUALITY`（44.1 kHz / 双声道 / 128 kbps / `.m4a`）与 `LOW_QUALITY`（44.1 kHz / 双声道 / 64 kbps）。 | **已支持**。HarmonyOS 会应用预设中的 `sampleRate`、`numberOfChannels`、`bitRate`，输出容器固定为 `.m4a`（AAC）。 |
| `PermissionStatus` | 权限状态枚举：`GRANTED`、`DENIED`、`UNDETERMINED`（来自 `expo`）。 | **已支持**。 |
| `AudioQuality` | 录音质量枚举：`MIN`、`LOW`、`MEDIUM`、`HIGH`、`MAX`。 | **平台差异（iOS 导向）**。由上游 JS 正常导出，HarmonyOS 原生录音不读取该字段。 |
| `IOSOutputFormat` | iOS 录音输出格式枚举。 | **平台差异（iOS 专属）**。由上游 JS 正常导出，HarmonyOS 忽略。 |

### Error codes

| 错误码 / 异常类型 | 触发场景 |
| --- | --- |
| `ERR_AUDIO_INPUT` | `AudioRecorder#getCurrentInput()` 找不到任何可用输入设备，或 `AudioRecorder#setInput()` 传入未知输入设备 `uid`。 |
| `ERR_UNAVAILABLE` | 调用 `AudioRecorder#setInput()` 时设备低于 API 21 或不支持 `SystemCapability.Multimedia.Audio.Device`。 |
| `ERR_AUDIO_OPERATION` | 原生 `AudioRecorder` 收到未知控制命令。 |
| `ERR_MEDIA_SOURCE` | `AudioPlayer` 加载的音频源 URI 协议不受支持、文件路径非法、无法打开或为空文件。 |
| `ERR_PLAYBACK_RATE` | `AudioPlayer` 播放倍速超出 `[0.125, 4]` 允许范围。 |
| `ERR_VIDEO_DRM` | 音频源对象包含当前不支持的 `drm` 字段。 |
| `ERR_PLAYER_DISPOSED` / `ERR_MEDIA_COMMAND` | 对已释放的原生播放器执行订阅或传入未知播放控制指令。 |
| `RangeError` | `volume` 超出 `[0, 1]`、`playbackRate` 超出 `[0.125, 4]`、`forDuration <= 0`、`atTime < 0` 或 `AudioPlaylist` 索引越界。 |

### Permissions

| HarmonyOS 权限名 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 播放在线 HTTP/HTTPS 音频流及下载远程音频资源。 | 已在 `expo-module.config.json` 与 HAR `module.json5` 中声明。 |
| `ohos.permission.MICROPHONE` | 录音（`AudioRecorder`）与实时麦克风 PCM 采集（`AudioStream`）。 | 已在 `expo-module.config.json` 与 HAR `module.json5` 中声明，并由 Config Plugin 默认写入宿主 `module.json5`（含 `reason` 与 `usedScene`）。 |
| `ohos.permission.KEEP_BACKGROUND_RUNNING` | 后台音频播放（配合 `backgroundModes: ["audioPlayback"]`）及后台录音（配合 `backgroundModes: ["audioRecording"]`）。 | 由 Config Plugin 根据 `enableBackgroundPlayback`（默认 `true`）与 `enableBackgroundRecording`（默认 `false`）自动写入宿主 `module.json5`。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
