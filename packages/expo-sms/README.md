# @expo-rnoh/expo-sms

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-sms) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/sms/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-sms` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.TelephonyKit`（`sms`）与 `@kit.AbilityKit`（`Want`）提供短信能力检测与拉起系统信息应用发送短信的功能，与官方 `expo-sms` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-sms@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-sms
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as SMS from 'expo-sms';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

本包无 JS 差异层，直接复用上游 `expo-sms` 的 JS 接口；原生层注册模块 `ExpoSMS`（`SMSModule`）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。校验 `canIUse('SystemCapability.Telephony.SmsMms') && sms.hasSmsCapability()`，异常时安全返回 `false`。无蜂窝短信能力的设备（如纯 Wi-Fi 平板或模拟器）返回 `false`。 |
| `sendSMSAsync` | `(addresses: string \| string[], message: string, options?: SMSOptions) => Promise<SMSResponse>` | **部分支持（不支持彩信附件；返回值固定为 `'unknown'`）**。<br>1. 若传入非空 `options.attachments`，原生立即抛出 `ERR_SMS_ATTACHMENT`（**不支持彩信附件**）。<br>2. 设备无短信能力时抛出 `ERR_SMS_UNAVAILABLE`；前一次短信拉起尚未返回时并发调用抛出 `ERR_SMS_IN_PROGRESS`。<br>3. 优先通过显式 `Want`（`bundleName: 'com.ohos.mms'`、`abilityName: 'com.ohos.mms.MainAbility'`、`pageFlag: 'conversation'`、`contactObjects`、`content`）拉起系统信息应用；若显式拉起失败，自动降级为隐式 `Want`（`action: 'ohos.want.action.viewData'`、`uri: 'sms:<recipients>?body=<encodedMessage>'`，去除收件人空白并保留 `+` 号）；两者均失败则抛出 `ERR_SMS_SEND_FAILED`。<br>4. 监听应用退后台（`OnAppEntersBackground`）并再次返回前台（`OnAppEntersForeground`）或模块销毁（`OnDestroy`）后完成 Promise。由于系统信息应用不回传实际发送状态，与 Android 行为一致，返回值始终为 `{ result: 'unknown' }`。 |

### Types

| 类型名称 | 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `SMSResponse` | `{ result: 'unknown' \| 'sent' \| 'cancelled' }` | HarmonyOS 固定解析为 `{ result: 'unknown' }`，不区分 `'sent'` 与 `'cancelled'`。 |
| `SMSOptions` | `{ attachments?: SMSAttachment \| SMSAttachment[] \| undefined }` | `attachments` 在 HarmonyOS 上**不受支持**，传入非空附件会抛出 `ERR_SMS_ATTACHMENT`。 |
| `SMSAttachment` | `{ uri: string; mimeType: string; filename: string }` | 彩信附件描述类型；HarmonyOS 当前不支持携带附件发送彩信。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_SMS_ATTACHMENT` | 调用 `sendSMSAsync` 时传入了非空 `options.attachments`（HarmonyOS 暂不支持彩信附件）。 |
| `ERR_SMS_UNAVAILABLE` | 设备不支持 `SystemCapability.Telephony.SmsMms` 或 `sms.hasSmsCapability()` 返回 `false`。 |
| `ERR_SMS_IN_PROGRESS` | 上一次 `sendSMSAsync` 尚未返回应用（不允许并发拉起短信界面）。 |
| `ERR_SMS_SEND_FAILED` | 显式拉起 `com.ohos.mms` 及隐式 `sms:` URI 降级拉起均失败。 |
| `TypeError` | JS 侧 `addresses` 中包含 `null` 或 `undefined`。 |

### Permissions

本包无需任何 HarmonyOS 系统权限（通过 `startAbility` 拉起系统信息应用交由用户确认发送，不进行后台静默发送）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
