# @expo-rnoh/expo-clipboard

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-clipboard) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/clipboard/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-clipboard` 的 HarmonyOS 伴生实现（原生 HAR 模块与 Config Plugin），基于 HarmonyOS `@kit.BasicServicesKit`（`pasteboard`）、`@kit.ImageKit` 与 `@kit.ArkTS` 实现系统剪贴板的纯文本/HTML/图片读写与前台变更监听，与官方 `expo-clipboard` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-clipboard@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-clipboard
```

代码导入方式与上游 Expo 完全一致：

```tsx
import * as Clipboard from 'expo-clipboard';
```

### Config Plugin 配置（可选，声明剪贴板读取权限）

HarmonyOS 上读取系统剪贴板内容（`getStringAsync` / `getImageAsync`）受 `ohos.permission.READ_PASTEBOARD` 权限管控。本伴生包额外提供了 HarmonyOS 侧 Config Plugin（上游 `expo-clipboard` 不含插件），可在 `app.json` / `app.config.js` 中配置：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-clipboard",
        {
          "clipboardPermission": "允许 $(PRODUCT_NAME) 读取您的剪贴板内容。"
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会向 `harmony/entry/src/main/module.json5` 写入 `ohos.permission.READ_PASTEBOARD` 声明，并在 `harmony/entry/src/main/resources/base/element/string.json` 中写入对应的 `expo_clipboard_read_reason` 权限说明文案；将 `clipboardPermission` 设为 `false` 可禁用注入。

> **关于受限权限（ACL）的说明**：`ohos.permission.READ_PASTEBOARD` 在 HarmonyOS 中属于受限开放的 `system_basic` 级别权限，真机发布/签名时需要配套申请对应 ACL 证书配置。若未声明权限或用户拒绝授权，原生实现会按上游安全契约静默降级：`getStringAsync()` 返回空字符串 `''`，`getImageAsync()` 返回 `null`。仅写入剪贴板（`setStringAsync` / `setImageAsync`）或探测类型（`hasStringAsync` / `hasImageAsync`）无需该权限。

## API 对照表

原生层注册模块 `ExpoClipboard`（`ClipboardModule`），基于 `pasteboard.getSystemPasteboard()` 实现文本、HTML、图片读写与 `onClipboardChanged` 事件分发。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getStringAsync` | `(options?: GetStringOptions) => Promise<string>` | 支持。先通过 `hasDataType` 判断是否存在 `MIMETYPE_TEXT_PLAIN` 或 `MIMETYPE_TEXT_HTML`，不存在时直接返回 `''`；存在时尝试检查/请求 `ohos.permission.READ_PASTEBOARD` 并读取。`preferredFormat === StringFormat.HTML` 时优先返回 `getPrimaryHtml()`，回退 `getPrimaryText()`；默认（`StringFormat.PLAIN_TEXT`）优先返回 `getPrimaryText()`，若仅有 HTML 则移除标签（`/<[^>]*>/g`）并 `trim()` 后返回。无权限或授权失败时返回 `''`。 |
| `setStringAsync` | `(text: string, options?: SetStringOptions) => Promise<boolean>` | 支持。写入系统剪贴板并固定返回 `true`。当 `inputFormat === StringFormat.HTML` 时，以 `MIMETYPE_TEXT_HTML` 写入并在剥离标签非空时附加一条 `MIMETYPE_TEXT_PLAIN` 记录；默认写入 `MIMETYPE_TEXT_PLAIN`。 |
| `hasStringAsync` | `() => Promise<boolean>` | 支持。检测 `SystemCapability.MiscServices.Pasteboard` 是否可用，并通过 `hasDataType` 判断是否包含 `MIMETYPE_TEXT_PLAIN` 或 `MIMETYPE_TEXT_HTML`（无需读取剪贴板正文）。 |
| `getImageAsync` | `(options: GetImageOptions) => Promise<ClipboardImage \| null>` | 支持。校验 `options.format` 为 `'png'` 或 `'jpeg'`（非法抛 `ERR_CLIPBOARD_IMAGE_FORMAT`），在剪贴板存在 `MIMETYPE_PIXELMAP` 且具备读权限时获取 `PixelMap`，通过 `image.createImagePacker()` 按指定格式与 `jpegQuality`（范围 `[0, 1]`，默认 `1`）编码为 Base64，返回 `{ data: 'data:image/<format>;base64,...', size: { width, height } }` 并释放原生图像资源；无图片或无权限时返回 `null`。 |
| `setImageAsync` | `(base64Image: string) => Promise<void>` | 支持。自动剥离可选 `data:image/...;base64,` 前缀与空白字符，经 `util.Base64Helper().decode` 与 `image.createImageSource().createPixelMap()` 生成 `PixelMap` 写入 `MIMETYPE_PIXELMAP`，完成后释放原生资源。 |
| `hasImageAsync` | `() => Promise<boolean>` | 支持。通过 `hasDataType(MIMETYPE_PIXELMAP)` 判断系统剪贴板是否包含图片。 |
| `getUrlAsync` | `() => Promise<string \| null>` | 不支持（仅 iOS / macOS）。HarmonyOS 原生模块未定义该方法，调用将抛出 `UnavailabilityError`。 |
| `setUrlAsync` | `(url: string) => Promise<void>` | 不支持（仅 iOS / macOS）。HarmonyOS 原生模块未定义该方法，调用将抛出 `UnavailabilityError`。 |
| `hasUrlAsync` | `() => Promise<boolean>` | 不支持（仅 iOS / macOS）。HarmonyOS 原生模块未定义该方法，调用将抛出 `UnavailabilityError`。 |
| `addClipboardListener` | `(listener: (event: ClipboardEvent) => void) => EventSubscription` | 支持。订阅原生事件 `onClipboardChanged`（底层监听 `pasteboard.on('update')`，全部移除或模块销毁时自动解绑）。**仅在应用处于前台时派发**（后台通过 `OnAppEntersBackground` / `OnAppEntersForeground` 抑制事件）。事件 `contentTypes` 按当前剪贴板数据类型填充 `'plain-text'`、`'html'`、`'image'`（不含 `'url'`）。 |
| `removeClipboardListener` | `(subscription: EventSubscription) => void` | 支持（`@deprecated`）。等价于调用 `subscription.remove()`，建议直接使用 `subscription.remove()`。 |

### Constants

| 常量 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isPasteButtonAvailable` | `boolean` | 恒为 `false`（该能力仅限 iOS 16+ 的 `UIPasteControl`）。 |

### Components

| 组件 | 属性 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `ClipboardPasteButton` | `onPress`、`backgroundColor`、`foregroundColor`、`cornerStyle`、`displayMode`、`style`、`imageOptions`、`acceptedContentTypes`（继承 `ViewProps`） | 不支持（仅 iOS 16+）。在 HarmonyOS 上不渲染任何视图（返回 `null`），开发模式会打印 `'ApplePasteButton' is not available.` 警告；使用前请检查 `isPasteButtonAvailable`。 |

### Enums

| 枚举名称 | 成员 | 说明 |
| --- | --- | --- |
| `ContentType` | `PLAIN_TEXT = 'plain-text'`、`HTML = 'html'`、`IMAGE = 'image'`、`URL = 'url'` | 剪贴板内容类型枚举；HarmonyOS 仅产生前三种，`URL` 为 iOS 专用。 |
| `StringFormat` | `PLAIN_TEXT = 'plainText'`、`HTML = 'html'` | 字符串读写格式枚举，用于 `GetStringOptions.preferredFormat` 与 `SetStringOptions.inputFormat`。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `GetStringOptions` | `{ preferredFormat?: StringFormat }` | `getStringAsync` 选项，默认 `StringFormat.PLAIN_TEXT`。 |
| `SetStringOptions` | `{ inputFormat?: StringFormat }` | `setStringAsync` 选项，默认 `StringFormat.PLAIN_TEXT`。 |
| `GetImageOptions` | `{ format: 'png' \| 'jpeg'; jpegQuality?: number }` | `getImageAsync` 选项，`jpegQuality` 范围 `0`–`1`（默认 `1`）。 |
| `ClipboardImage` | `{ data: string; size: { width: number; height: number } }` | `getImageAsync` 返回的图片 Data URI 与宽高尺寸。 |
| `ClipboardEvent` | `{ contentTypes: ContentType[] }` | `addClipboardListener` 回调事件载荷。 |
| `Subscription` | `EventSubscription` | `addClipboardListener` 返回的订阅对象别名。 |
| `ClipboardPasteButtonProps` | 含 `onPress: (data: PasteEventPayload) => void` 等属性并继承 `ViewProps` | `ClipboardPasteButton` 属性类型（仅 iOS 使用）。 |
| `AcceptedContentType` / `CornerStyleType` / `DisplayModeType` / `PasteEventPayload` / `TextPasteEvent` / `ImagePasteEvent` | 联合/对象类型 | `ClipboardPasteButton` 相关辅助类型（仅 iOS 使用）。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `clipboardPermission` | `string \| false` | 可选。传入字符串时作为 `ohos.permission.READ_PASTEBOARD` 的权限申请理由写入 `entry/src/main/resources/base/element/string.json`（键名 `expo_clipboard_read_reason`，支持 `$(PRODUCT_NAME)` 占位符替换）；省略时使用默认英文文案 `'Allow $(PRODUCT_NAME) to read content from your clipboard.'`；设为 `false` 时跳过权限与字符串资源注入。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_CLIPBOARD_IMAGE_FORMAT` | `getImageAsync` 的 `options.format` 不是 `'png'` 或 `'jpeg'`。 |
| `UnavailabilityError` | 在 HarmonyOS 上调用仅限 iOS / macOS 的 `getUrlAsync`、`setUrlAsync` 或 `hasUrlAsync`。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.READ_PASTEBOARD` | 读取系统剪贴板文本与图片（`getStringAsync` / `getImageAsync`）。 | HAR 内默认不硬编码声明；通过本包 Config Plugin 注入宿主 `entry/src/main/module.json5`（需配合 HarmonyOS 受限权限 ACL 配置）。未声明或被拒时静默返回空字符串 / `null`。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
