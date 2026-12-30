# @expo-rnoh/expo-speech

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-speech) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/speech/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-speech` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.CoreSpeechKit`（`textToSpeech`）与 `@kit.LocalizationKit`（`i18n`）提供文本转语音（TTS）队列播报、可用音色枚举与播报状态管理能力，与官方 `expo-speech` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-speech@57.0.3`，当前伴生包版本 `57.0.3-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-speech
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Speech from 'expo-speech';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-speech` 的 JS 接口；原生层注册模块 `ExpoSpeech`（`SpeechModule`），对外声明事件 `Exponent.speakingStarted`、`Exponent.speakingDone`、`Exponent.speakingStopped` 与 `Exponent.speakingError`，并在模块销毁（`OnDestroy`）时自动停止播报并关闭 TTS 引擎。

### Constants

| API | 类型 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `maxSpeechInputLength` | `number`（`4096`） | 支持。原生模块导出常量 `4096`，表示单次 `Speech.speak()` 推荐的最大文本长度。 |

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `speak` | `(text: string, options?: SpeechOptions) => void` | 支持。将话语加入原生 FIFO 播报队列顺序执行，每条播报结束后自动释放当前 `TextToSpeechEngine` 并推进队列下一条。音色选择优先级：`options.voice` 精确匹配 `Voice.identifier` → 按 `options.language`（默认取 `i18n.System.getSystemLanguage()`）的主语言前缀匹配 → 回退首个可用音色（若设备无任何可用音色则触发 `onError`）。未显式指定 `options.voice` 且按首选音色创建引擎失败时，自动降级尝试 `{ language: 'zh-CN', person: 0, online: 1 }`。透传至 `extraParams` 的参数限幅范围：`rate`（`speed`）为 `[0.5, 2]`（默认 `1`）、`pitch` 为 `[0.5, 2]`（默认 `1`）、`volume` 为 `[0, 2]`（默认 `1`）。支持 `onStart`、`onDone`、`onStopped`、`onError` 回调。 |
| `getAvailableVoicesAsync` | `() => Promise<Voice[]>` | 支持。调用 `textToSpeech.listVoices({ requestId, online: 1 })` 获取可用音色并缓存至模块内存，每项映射为 `{ identifier: String(person), name: description \|\| (language + '-' + person), language, quality: 'Default' }`。 |
| `isSpeakingAsync` | `() => Promise<boolean>` | 支持。返回原生当前是否存在正在播报的活动话语（`active !== undefined`）。 |
| `stop` | `() => Promise<void>` | 支持。立即中断当前播报、清空全部待播报队列、关闭底层 `TextToSpeechEngine`，并对当前话语及队列中所有待播话语依次派发 `Exponent.speakingStopped` 事件（触发对应 `onStopped` 回调）。 |
| `pause` | `() => Promise<void>` | **不支持（与 Android 一致）**。上游文档标记为 `@platform ios, web`，HarmonyOS 原生层未实现暂停接口，调用会由上游 JS 抛出 `UnavailabilityError`。 |
| `resume` | `() => Promise<void>` | **不支持（与 Android 一致）**。上游文档标记为 `@platform ios, web`，HarmonyOS 原生层未实现恢复接口，调用会由上游 JS 抛出 `UnavailabilityError`。 |

### `SpeechOptions` 字段支持详情

| 字段 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `language` | `string` | 支持。按主语言标签（`language.split('-')[0]`）匹配可用音色；未传时默认读取系统语言。 |
| `voice` | `string` | 支持。按 `Voice.identifier`（即 `String(VoiceInfo.person)`）精确匹配指定音色；显式指定且创建引擎失败时直接上报错误，不做 `zh-CN` 降级。 |
| `rate` | `number` | 支持。映射至 `extraParams.speed`，限幅 `[0.5, 2]`，默认 `1`（非有限数回退 `1`）。 |
| `pitch` | `number` | 支持。映射至 `extraParams.pitch`，限幅 `[0.5, 2]`，默认 `1`（非有限数回退 `1`）。 |
| `volume` | `number` | 支持。映射至 `extraParams.volume`，限幅 `[0, 2]`，默认 `1`（非有限数回退 `1`）。 |
| `onStart` / `onDone` / `onStopped` / `onError` | 回调函数 | 支持。分别由 `SpeakListener` 的 `onStart`、`onComplete`、`onStop`（含主动 `stop()` 清队）与 `onError` / 异常捕获派发对应原生事件触发。 |
| `onBoundary` | `NativeBoundaryEventCallback \| SpeechEventCallback \| null` | **不触发**。HarmonyOS `CoreSpeechKit` 未提供词边界回调，原生层不派发 `Exponent.speakingWillSayNextString` 事件。 |
| `useApplicationAudioSession` | `boolean` | 忽略（iOS 专属）。 |
| `onMark` / `onPause` / `onResume` / `_voiceIndex` | 回调函数 / 内部字段 | 忽略（Web 专属或内部字段）。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `VoiceQuality` | `Default = 'Default'`, `Enhanced = 'Enhanced'` | HarmonyOS `getAvailableVoicesAsync` 返回的音色 `quality` 统一为 `'Default'`。 |
| `Voice` | `{ identifier: string; name: string; quality: VoiceQuality; language: string }` | 音色描述对象。 |
| `WebVoice` | `Voice & { isDefault: boolean; localService: boolean; name: string; voiceURI: string }` | Web 平台扩展类型，由上游统一导出。 |
| `SpeechEventCallback` / `NativeBoundaryEvent` / `NativeBoundaryEventCallback` | 事件回调类型 | 由上游统一导出。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
