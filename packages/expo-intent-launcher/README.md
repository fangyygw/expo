# @expo-rnoh/expo-intent-launcher

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-intent-launcher) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/intent-launcher/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-intent-launcher` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.AbilityKit` 的 `Want`、`startAbilityForResult`、`bundleManager` 与 `@kit.ArkTS` Base64 编码能力实现 Ability 拉起与应用图标读取，与官方 `expo-intent-launcher` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-intent-launcher@57.0.1`，当前伴生包版本 `57.0.1-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-intent-launcher
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as IntentLauncher from 'expo-intent-launcher';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoIntentLauncher`（`IntentLauncherModule`）模块；JS 差异层 `overlay/src/ExpoIntentLauncher.harmony.ts` 将平台入口绑定至 `requireNativeModule('ExpoIntentLauncher')`（上游仅提供 `.android.ts` 绑定，其余平台默认回退为空对象）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `startActivityAsync` | `(activityAction: ActivityAction \| string, params?: IntentLauncherParams) => Promise<IntentLauncherResult>` | 支持（基于 HarmonyOS `Want`）。将参数组装为 `Want` 并调用 `ability.startAbilityForResult(want)`：<br>- `activityAction` → `want.action`（须为非空字符串，否则 JS 层抛 `TypeError`）<br>- `params.packageName` → `want.bundleName`<br>- `params.className` → `want.abilityName`<br>- `params.data` → `want.uri`<br>- `params.type` → `want.type`<br>- `params.extra` → `want.parameters`<br>- `params.category` → `want.entities = [params.category]`<br>- `params.flags` → **在 HarmonyOS 上被忽略**（未映射到 `Want.flags`）<br>返回结果会做结果码适配：HarmonyOS `AbilityResult.resultCode === 0` 映射为 `-1`（`ResultCode.Success`），`-1` 映射为 `0`（`ResultCode.Canceled`），其余值原样返回；`data` 取自 `result.want?.uri`，`extra` 取自 `result.want?.parameters`。拉起失败抛 `ERR_INTENT_LAUNCHER`。 |
| `openApplication` | `(packageName: string) => void` | 部分受限（HarmonyOS 系统权限限制）。入参去除首尾空白后不能为空（否则抛 `ERR_INTENT_LAUNCHER`）：<br>- 传入**当前应用自身的 `bundleName`** 时，通过 `bundleManager.getLaunchWant()` 获取启动 `Want` 并调用 `ability.startAbility(want)`。<br>- 传入**第三方应用包名**时，尝试调用 `bundleManager.getLaunchWantForBundleSync(bundle)`；普通应用因缺少系统特权权限 `ohos.permission.GET_BUNDLE_INFO_PRIVILEGED` 会收到错误码 `201` 并抛出 `ERR_INTENT_LAUNCHER_PERMISSION`（包不存在时错误码 `17700001` 抛出 `ERR_PACKAGE_NOT_FOUND`）。跨应用跳转建议使用 App Linking 或 `startActivityAsync`。 |
| `getApplicationIconAsync` | `(packageName: string) => Promise<string>` | 部分受限（仅支持当前应用自身）。仅当 `packageName` 等于当前应用 `applicationInfo.name` 时，通过 `resourceManager.getMediaContent(applicationInfo.iconId)` 读取应用图标并经 `util.Base64Helper().encodeToString()` 返回 `data:image/png;base64,...` 字符串；传入其他包名时直接返回空字符串 `''`。 |

### Enums & Types

| 名称 | 定义 / 值 | HarmonyOS 说明 |
| --- | --- | --- |
| `ActivityAction` | 200+ 个 Android Settings Action 常量（如 `android.settings.SETTINGS`、`android.settings.WIFI_SETTINGS` 等） | **平台差异**：枚举常量值均为 Android 专属 Action 字符串，无法直接作为 HarmonyOS 系统设置页 `Want.action` 使用。在 HarmonyOS 上调用 `startActivityAsync` 时，请传入有效的 HarmonyOS `Want` action（例如 `ohos.want.action.*`）及对应的 `packageName`/`className`/`data` 参数。 |
| `ResultCode` | `Success = -1`, `Canceled = 0`, `FirstUser = 1` | 结果状态枚举。原生层已将 HarmonyOS `AbilityResult.resultCode` 的 `0` / `-1` 转换为与 Android 一致的 `Success (-1)` / `Canceled (0)`。 |
| `IntentLauncherParams` | `{ type?: string; category?: string; extra?: Record<string, any>; data?: string; flags?: number; packageName?: string; className?: string }` | `startActivityAsync` 参数对象；除 `flags` 外其余字段均映射到 HarmonyOS `Want`。 |
| `IntentLauncherResult` | `{ resultCode: ResultCode; data?: string; extra?: object }` | `startActivityAsync` 返回结果对象。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_INTENT_LAUNCHER` | `startAbilityForResult` 调用失败、`openApplication` 传入空白包名，或 `getLaunchWantForBundleSync` 发生其他系统错误。 |
| `ERR_INTENT_LAUNCHER_PERMISSION` | `openApplication` 尝试拉起第三方应用时被 HarmonyOS 拒绝（底层 `BusinessError` 错误码 `201`，缺少 `ohos.permission.GET_BUNDLE_INFO_PRIVILEGED`）。 |
| `ERR_PACKAGE_NOT_FOUND` | `openApplication` 查询的第三方包名在设备上不存在（底层 `BusinessError` 错误码 `17700001`）。 |

### Permissions

本包自身不声明任何 HarmonyOS 系统权限。注意：`openApplication` 对第三方应用的调用受限于 HarmonyOS 系统级特权权限 `ohos.permission.GET_BUNDLE_INFO_PRIVILEGED`，普通三方应用无法申请该权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
