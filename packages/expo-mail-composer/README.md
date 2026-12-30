# @expo-rnoh/expo-mail-composer

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-mail-composer) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/mail-composer/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-mail-composer` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.AbilityKit`（`bundleManager.canOpenLink` 与 `UIAbilityContext.startAbility`）通过 `mailto:` URI 协议拉起系统邮件客户端撰写邮件，与官方 `expo-mail-composer` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-mail-composer@57.0.2`，当前伴生包版本 `57.0.2-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-mail-composer
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as MailComposer from 'expo-mail-composer';
```

### HarmonyOS `module.json5` 配置要求（`querySchemes`）

本包不包含 Config Plugin，也无需声明敏感权限。但原生侧 `isAvailableAsync()` 与 `getClients()` 通过 `bundleManager.canOpenLink('mailto://compose')` 检测设备是否安装了可用邮件客户端；按照 HarmonyOS 约束，宿主应用必须在 `entry/src/main/module.json5` 的 `module.querySchemes` 中声明 `"mailto"`，否则 `canOpenLink` 将检测失败并导致 `isAvailableAsync()` 返回 `false`、`getClients()` 返回空数组：

```json
{
  "module": {
    "querySchemes": ["mailto"]
  }
}
```

## API 对照表

原生层注册模块 `MailComposerModule`（原生模块名 `ExpoMailComposer`），无额外 JS 差异层。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。调用 `@kit.AbilityKit` 的 `bundleManager.canOpenLink('mailto://compose')` 检测是否存在可处理 `mailto:` 的邮件客户端；若设备无可用邮件应用、调用异常或宿主 `module.json5` 未在 `querySchemes` 中声明 `"mailto"`，返回 `false`。 |
| `getClients` | `() => MailClient[]` | 支持（简化实现）。同步执行与 `isAvailableAsync` 相同的 `mailto://compose` 可用性检测：可用时返回 `[{ label: 'Mail', url: 'mailto:' }]`，不可用时返回 `[]`。HarmonyOS 侧不枚举各独立邮件应用的包名（`packageName` 为 `undefined`）或专属 Scheme。 |
| `composeAsync` | `(options: MailComposerOptions) => Promise<MailComposerResult>` | 支持（仅纯文本，不支持附件与 HTML）。<br>- 若传入非空 `attachments` 或设置 `isHtml: true`，直接抛出 `ERR_MAIL_FORMAT`。<br>- 将 `recipients`（各项经 `encodeURIComponent` 后以 `,` 连接）与可选的 `body`、`subject`、`ccRecipients`（`cc`）、`bccRecipients`（`bcc`）拼接为 `mailto:` URI，随后调用 `UIAbilityContext.startAbility({ action: 'ohos.want.action.viewData', uri })` 拉起系统邮件客户端。<br>- 因跳出至外部邮件应用后无法获知用户是否发送、保存草稿或取消，启动成功后固定返回 `{ status: MailComposerStatus.UNDETERMINED }`（`'undetermined'`）。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `MailComposerStatus` | `UNDETERMINED = 'undetermined'`, `SENT = 'sent'`, `SAVED = 'saved'`, `CANCELLED = 'cancelled'` | 完整导出；HarmonyOS 上 `composeAsync` 拉起外部邮件客户端成功后固定返回 `UNDETERMINED`。 |
| `MailComposerOptions` | `{ recipients?: string[]; ccRecipients?: string[]; bccRecipients?: string[]; subject?: string; body?: string; isHtml?: boolean; attachments?: string[] }` | 支持 `recipients`、`ccRecipients`、`bccRecipients`、`subject`、`body`；**不支持 `isHtml: true` 与非空 `attachments`**（将抛 `ERR_MAIL_FORMAT`）。 |
| `MailComposerResult` | `{ status: MailComposerStatus }` | `composeAsync` 返回结果类型。 |
| `MailClient` | `{ label: string; packageName?: string; url?: string }` | HarmonyOS 上返回 `{ label: 'Mail', url: 'mailto:' }`。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_MAIL_FORMAT` | 调用 `composeAsync` 时设置了 `isHtml: true` 或传入了非空 `attachments` 数组（消息：`'The mailto composer only supports plain text without attachments'`）。 |

### Permissions

本包无需在 `module.json5` 中声明任何 HarmonyOS 系统权限（但需在 `module.querySchemes` 中声明 `"mailto"` 以支持可用性检测）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
