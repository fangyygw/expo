# @expo-rnoh/expo-sharing

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-sharing) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/sharing/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-sharing` 的 HarmonyOS 伴生实现（原生 HAR 模块与 Config Plugin），基于 HarmonyOS `@kit.ShareKit`、`@kit.CoreFileKit`、`@kit.ArkData` 与 `@kit.AbilityKit` 实现系统文件分享与外部应用分享接收能力，与官方 `expo-sharing` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-sharing@57.0.27`，当前伴生包版本 `57.0.27-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-sharing
```

代码导入方式与上游 Expo 完全一致：

```tsx
import * as Sharing from 'expo-sharing';
import { useIncomingShare } from 'expo-sharing';
```

### Config Plugin 配置（可选，启用接收外部分享）

仅调用 `shareAsync()` 向外分享文件时无需配置插件。如需让应用出现在 HarmonyOS 系统分享目标列表并接收其他应用分享的内容（配合 `useIncomingShare` / `getSharedPayloads`），请在 `app.json` / `app.config.js` 中配置 `expo-sharing` 插件：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-sharing",
        {
          "harmony": {
            "enabled": true,
            "maxFileSupported": 10,
            "utds": [
              "general.image",
              "general.text",
              "general.hyperlink",
              "general.video",
              "general.audio",
              "general.file"
            ]
          }
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会将 `harmony/entry/src/main/module.json5` 中主 Ability 的 `exported` 设为 `true`，并在其 `skills` 中注入 `action` 为 `ohos.want.action.sendData` 的分享接收声明及对应 `uris`（UTD 与单次最大文件数）。

## API 对照表

原生层注册模块 `ExpoSharing`（`SharingModule`），覆盖对外系统分享（`SystemShare`）与通过 `OnWant` 生命周期接收外部分享数据。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。调用 `canIUse('SystemCapability.Collaboration.SystemShare')` 判断当前设备是否支持系统分享能力。 |
| `shareAsync` | `(url: string, options?: SharingOptions) => Promise<void>` | 支持（仅限本地文件）。接受 `file:///...`、本地绝对路径 `/...`（自动经 `fileUri.getUriFromPath` 规范化）、`file://...` 与 `datashare://...`；传入空字符串、`http(s)://` 或其他协议抛出 `ERR_SHARING_INVALID_URL`。通过 `options.mimeType` 或文件扩展名经 `@kit.ArkData` `uniformTypeDescriptor` 解析 UTD（缺省回退 `general.file`），图片/视频采用 `SharePreviewMode.DETAIL`，其余采用 `SharePreviewMode.DEFAULT`，调用 `systemShare.ShareController.show()` 并在面板 `dismiss` 或模块销毁时完成。`options.dialogTitle` 映射为 `SharedRecord.title`，`options.anchor`（`x`/`y`/`width`/`height`）映射为 `ShareControllerOptions.anchor`；iOS 专用的 `options.UTI` 会被忽略。 |
| `getSharedPayloads` | `() => SharePayload[]` | 支持（实验性）。同步返回最近一次由 `OnWant` 接收到的外部分享载荷数组。当 `UIAbility` 收到 `ohos.want.action.sendData`、`ohos.want.action.sendMultipleData` 或含 `ability.params.udkey` 的 `Want` 时，原生层异步调用 `systemShare.getSharedData(want)` 解析记录并按 UTD MIME 类型/URL 规则分类为 `image`、`video`、`audio`、`url`、`file` 或 `text`。因解析异步进行，冷启动瞬间建议优先使用 `getResolvedSharedPayloadsAsync()` 或 `useIncomingShare()`。 |
| `getResolvedSharedPayloadsAsync` | `() => Promise<ResolvedSharePayload[]>` | 支持（实验性）。等待当前 `OnWant` 异步解析及文件大小探测（`fileIo.open` + `fileIo.stat`）完成后返回完整载荷数组，补充 `contentUri`、`contentType`（`url` 映射为 `website`）、`contentMimeType`、`originalName`（优先取 `FileUri.name` / URI 文件名，否则回退 `record.title`）与 `contentSize`。差异说明：HarmonyOS 侧不对网页 URL 发起网络请求拉取网页元数据，也不将分享文件复制到独立缓存目录，直接暴露系统传入的 `record.uri`。 |
| `clearSharedPayloads` | `() => void` | 支持。递增内部代际计数并清空内存中的已缓存载荷（同时丢弃尚未完成的旧 `OnWant` 回调写入）。因未额外复制缓存文件，不会删除磁盘源文件。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useIncomingShare` | `() => UseIncomingShareResult` | 支持（实验性）。上游 React Hook，挂载时以及 `AppState` 切换为 `'active'` 时自动读取并解析外部分享载荷，返回 `{ sharedPayloads, resolvedSharedPayloads, clearSharedPayloads, isResolving, error, refreshSharePayloads }`。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `SharingOptions` | `{ mimeType?: string; UTI?: string; dialogTitle?: string; anchor?: { x?: number; y?: number; width?: number; height?: number } }` | `shareAsync` 分享选项。HarmonyOS 使用 `mimeType`、`dialogTitle` 与 `anchor`，忽略 `UTI`。 |
| `ShareType` | `'text' \| 'url' \| 'audio' \| 'image' \| 'video' \| 'file'` | 原始分享内容分类。 |
| `ContentType` | `'text' \| 'audio' \| 'image' \| 'video' \| 'file' \| 'website'` | 解析后的内容分类。 |
| `SharePayload` | `{ value: string; shareType: ShareType; mimeType?: string }` | 未解析的分享载荷对象。 |
| `BaseResolvedSharePayload` | `SharePayload & { contentUri: string \| null; contentType: ContentType \| null; contentMimeType: string \| null; originalName: string \| null; contentSize: number \| null }` | 解析后分享载荷的公共字段定义。 |
| `UriBasedResolvedSharePayload` | `BaseResolvedSharePayload & { contentType: 'audio' \| 'file' \| 'video' \| 'image' \| 'website'; contentUri: string }` | 基于 URI 的已解析分享载荷。 |
| `TextBasedResolvedSharePayload` | `BaseResolvedSharePayload & { contentType?: 'text' }` | 纯文本类型的已解析分享载荷。 |
| `ResolvedSharePayload` | `UriBasedResolvedSharePayload \| TextBasedResolvedSharePayload` | `getResolvedSharedPayloadsAsync()` 返回项联合类型。 |
| `UseIncomingShareResult` | `{ sharedPayloads: SharePayload[]; resolvedSharedPayloads: ResolvedSharePayload[]; clearSharedPayloads: () => void; isResolving: boolean; error: Error \| null; refreshSharePayloads: () => void }` | `useIncomingShare()` 返回值结构。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `harmony.enabled` | `boolean` | 是否在 `module.json5` 中启用 HarmonyOS 接收分享声明。显式设为 `false` 时禁用；未传 `harmony` 对象但 `android.enabled === true` 时会自动启用以兼容跨平台配置。 |
| `harmony.uris` | `{ scheme?: string; utd: string; maxFileSupported?: number }[]` | 细粒度配置每个 UTD 的接收规则（`scheme` 默认 `'file'`，`maxFileSupported` 默认为 `harmony.maxFileSupported` 或 `10`），优先级高于 `harmony.utds`。 |
| `harmony.utds` | `string[]` | 简化声明支持的 HarmonyOS UTD 列表，统一以 `scheme: 'file'` 展开。 |
| `harmony.maxFileSupported` | `number` | 默认单次最多接收文件数，默认 `10`。 |
| `android.enabled` / `android.singleShareMimeTypes` / `android.multipleShareMimeTypes` | `boolean` / `string[]` | 兼容回退项。当未配置 `harmony.uris` 与 `harmony.utds` 且 `android.enabled === true` 时，自动将常见 MIME（如 `image/*`、`image/png`、`video/*`、`audio/*`、`text/plain`、`text/html`、`application/pdf`、`*/*` 等）转换为对应 UTD（单文件 `maxFileSupported: 1`，多文件取默认上限）；若均未指定，则回退默认 6 种通用 UTD。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_SHARING_UNAVAILABLE` | 当前设备不支持 `SystemCapability.Collaboration.SystemShare`。 |
| `ERR_SHARING_INVALID_URL` | `shareAsync` 传入非字符串、空字符串、`http(s)://` 网络地址或其他不受支持的非本地文件 URI。 |

### Permissions

本包无需在 `module.json5` 中声明额外的 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
