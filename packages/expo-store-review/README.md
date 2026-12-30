# @expo-rnoh/expo-store-review

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-store-review) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/storereview/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-store-review` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.AppGalleryKit` 的 `commentManager` 拉起华为应用市场应用内评分弹窗，并在 JS 层支持读取 HarmonyOS 应用商店配置地址，与官方 `expo-store-review` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-store-review@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-store-review
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as StoreReview from 'expo-store-review';
```

### `app.json` 配置说明

如需使用 `StoreReview.storeUrl()` 获取应用在华为应用市场的详情页地址（或用于判断 `StoreReview.hasAction()`），可在 `app.json` / `app.config.js` 的 `expo.harmony` 字段中配置 `appGalleryUrl`（或 `storeUrl`）：

```json
{
  "expo": {
    "harmony": {
      "appGalleryUrl": "https://appgallery.huawei.com/app/Cxxxxxxxx"
    }
  }
}
```

> 优先读取 `expo.harmony.appGalleryUrl`；若未配置，则回退读取 `expo.harmony.storeUrl`。

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoStoreReview`（`StoreReviewModule`）模块；JS 差异层位于 `overlay/src/StoreReview.ts`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。通过 `canIUse('SystemCapability.AppGalleryService.Distribution.Comment')` 检测设备系统是否具备 AppGallery 应用内评论弹窗能力，返回布尔值。 |
| `requestReview` | `() => Promise<void>` | 支持。直接调用原生 `commentManager.showCommentDialog(ability)` 弹出华为应用市场应用内评分对话框。若应用未上架华为应用市场、未登录华为账号、触发频控或当前环境不支持弹窗，将抛出 `ERR_STORE_REVIEW_FAILED`（注：因原生模块提供了 `requestReview`，失败时不会自动回退打开 `storeUrl()`，如需降级跳转商店页可在 `catch` 中自行配合 `storeUrl()` 与 `Linking.openURL()` 处理）。 |
| `storeUrl` | `() => string \| null` | 支持（JS 差异层增强）。在 HarmonyOS 上从 `Constants.expoConfig?.harmony` 读取 `appGalleryUrl ?? storeUrl`；若为字符串则返回该 URL，否则返回 `null`。 |
| `hasAction` | `() => Promise<boolean>` | 支持。返回 `Boolean(storeUrl()) \|\| (await isAvailableAsync())`，表示当前应用是否配置了商店地址或支持拉起系统评分弹窗。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_STORE_REVIEW_FAILED` | 调用 `commentManager.showCommentDialog()` 失败时抛出，错误消息包含 AppGallery Kit 返回的 `BusinessError` 错误码与描述（格式为 `Store review dialog unavailable (code <code>): <message>`）。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
