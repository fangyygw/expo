# @expo-rnoh/expo-document-picker

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-document-picker) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/document-picker/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-document-picker` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.CoreFileKit` 的 `picker.DocumentViewPicker` 与 `@kit.ArkData` 的统一数据类型描述符（UTD）提供系统文档选择、MIME 类型过滤与缓存副本复制能力，与官方 `expo-document-picker` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-document-picker@57.0.3`，当前伴生包版本 `57.0.3-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-document-picker
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as DocumentPicker from 'expo-document-picker';
```

本包调用系统文件选择器授权访问用户选中的文档，**无需在 `module.json5` 中声明额外 HarmonyOS 权限**。若 `app.json` 中启用了上游 `expo-document-picker` Config Plugin（用于配置 iOS iCloud 参数），在 `expo prebuild -p harmony` 下可安全通过且不会向 HarmonyOS 注入多余权限。

## API 对照表

原生层注册了 `ExpoDocumentPicker`（`DocumentPickerModule`）；无 JS 差异层与 HarmonyOS 专属 Config Plugin。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getDocumentAsync` | `(options?: DocumentPickerOptions) => Promise<DocumentPickerResult>` | 支持。基于 `@kit.CoreFileKit` 的 `new picker.DocumentViewPicker(ability).select()` 拉起系统文件选择器（需设备支持 `SystemCapability.FileManagement.UserFileService`，同一时刻仅允许一个选择会话）。<br>- **`type`**（默认 `'*/*'`）：支持单个 MIME 字符串或数组。包含 `'*/*'`、`'*'` 或 `'application/octet-stream'` 时不限制文件后缀；主类通配符（`image/*`、`audio/*`、`video/*`、`text/*`、`application/*`）映射至内置常见扩展名集合；具体 MIME 类型通过 `@kit.ArkData` 的 `uniformTypeDescriptor.getUniformDataTypesByMIMEType()` 转换为 `fileSuffixFilters`。若为空数组或无法解析出任何扩展名，抛出 `ERR_DOCUMENT_PICKER_TYPE`。<br>- **`multiple`**（默认 `false`）：为 `false` 时设置 `maxSelectNumber = 1` 且仅返回首个文件；为 `true` 时允许选择多个文件。<br>- **`copyToCacheDirectory`**（默认 `true`）：为 `true` 时将所选常规文件复制至 `${ability.cacheDir}/DocumentPicker/<uuid><ext>` 并返回该缓存文件 URI（批量复制中途失败时自动回滚清理已复制文件）；设为 `false` 时直接返回系统选择器授予的原始 URI。<br>- **`base64`**（Web 专属）：HarmonyOS 忽略该参数，结果中不包含 `base64`、`file` 与 `output` 字段。<br>- **返回值**：用户取消时返回 `{ canceled: true, assets: null }`；选中成功时返回 `{ canceled: false, assets }`，其中每个 `DocumentPickerAsset` 均包含 `name`、`uri`、`size`、`lastModified`（毫秒时间戳，无 `mtime` 时回退 `Date.now()`）与 `mimeType`（优先经 UTD 按扩展名反查，未命中时回退内置常见扩展名映射表）。 |

### Types

| 名称 | 定义 / 字段 | HarmonyOS 说明 |
| --- | --- | --- |
| `DocumentPickerOptions` | `{ type?: string \| string[]; copyToCacheDirectory?: boolean; multiple?: boolean; base64?: boolean }` | 支持 `type`、`copyToCacheDirectory`、`multiple`；`base64` 仅 Web 生效，HarmonyOS 忽略。 |
| `DocumentPickerResult` | `DocumentPickerSuccessResult \| DocumentPickerCanceledResult` | 成功时 `canceled: false` 且 `assets` 为非空数组；取消时 `canceled: true` 且 `assets: null`。 |
| `DocumentPickerAsset` | `{ name: string; uri: string; size?: number; mimeType?: string; lastModified: number; file?: File; base64?: string }` | HarmonyOS 始终填充 `name`、`uri`、`size`、`lastModified`，按扩展名推断 `mimeType`；不填充 Web 专属字段 `file` 与 `base64`。 |
| `DocumentPickerSuccessResult` | `{ canceled: false; assets: DocumentPickerAsset[]; output?: FileList }` | HarmonyOS 不填充 Web 专属字段 `output`。 |
| `DocumentPickerCanceledResult` | `{ canceled: true; assets: null; output?: null }` | HarmonyOS 不填充 Web 专属字段 `output`。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_DOCUMENT_PICKER_UNAVAILABLE` | 当前设备不支持 `SystemCapability.FileManagement.UserFileService`。 |
| `ERR_DOCUMENT_PICKER_IN_PROGRESS` | 上一次 `getDocumentAsync()` 选择会话尚未结束时重复调用。 |
| `ERR_DOCUMENT_PICKER_TYPE` | `type` 不是非空数组，或传入的 MIME 类型无法匹配到任何有效文件扩展名。 |
| `ERR_DOCUMENT_PICKER` | 系统 `DocumentViewPicker.select()` 调用失败，或选中的 URI 不是常规文件。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
