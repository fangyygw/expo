# @expo-rnoh/config-types

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/config-types) | [官方文档](https://docs.expo.dev/versions/v57.0.0/config/app/)

Expo 应用配置对象（`app.json` / `app.config.ts`）TypeScript 类型定义包的 HarmonyOS 适配版（配对上游 `@expo/config-types@57.0.2`，当前版本 `57.0.2-oh.3`）。本包保留上游全部 `ExpoConfig`、`IOS`、`Android` 与 `Web` 类型定义，并扩展了 `platforms` 中的 `'harmony'` 平台选项以及完整的 `expo.harmony` 配置字段类型。

## 安装与使用

本包由 `@expo-rnoh/expo` 依赖链（通过 `@expo/config` 与 `@expo/config-plugins`）以 npm 别名自动引入。业务项目只需将 `package.json` 中的 `expo` 替换为 `npm:@expo-rnoh/expo@<version>` 即可生效，**无需单独手动安装本包**。

在 `app.config.ts` 中通过 `expo/config` 或 `@expo/config-types` 导入 `ExpoConfig` 即可获得完整的 HarmonyOS 配置类型检查与自动补全：

```ts
import type { ExpoConfig } from 'expo/config';
// 也可直接导入: import type { ExpoConfig } from '@expo/config-types';

export default (): ExpoConfig => ({
  name: 'My App',
  slug: 'my-app',
  platforms: ['ios', 'android', 'harmony'],
  harmony: {
    bundleName: 'com.example.myapp',
    label: 'My App',
    versionCode: 1,
    permissions: ['ohos.permission.INTERNET'],
    scheme: 'myapp',
    backgroundColor: '#FFFFFF',
    userInterfaceStyle: 'automatic',
  },
});
```

## HarmonyOS 扩展配置与类型对照表

### `ExpoConfig.platforms` 扩展

| 字段 | 上游类型 | HarmonyOS 适配后类型 | 说明 |
| --- | --- | --- | --- |
| `platforms` | `('android' \| 'ios' \| 'web')[]` | `('android' \| 'ios' \| 'web' \| 'harmony')[]` | 声明项目显式支持的目标平台，新增 `'harmony'` |

### `ExpoConfig.harmony` 字段对照表

定义于 `src/ExpoConfig.ts`：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `bundleName` | `string` | 是 | HarmonyOS 应用唯一包名，写入 `AppScope/app.json5`（若未配置，CLI 宿主构建阶段可回退读取 `android.package`） |
| `permissions` | `string[]` | 否 | 额外声明的 HarmonyOS 系统权限列表（如 `ohos.permission.CAMERA`），预构建时通过 `withHarmonyPermissions` 写入 `entry/src/main/module.json5` |
| `scheme` | `string \| string[]` | 否 | HarmonyOS 专属深度链接 URI Scheme，覆盖顶层共享的 `expo.scheme`；设为 `[]` 可显式禁用协议注册 |
| `label` | `string` | 否 | 应用在 HarmonyOS 桌面上的显示名称，未指定时回退使用 `expo.name` |
| `icon` | `string` | 否 | HarmonyOS 平台应用图标路径 |
| `versionCode` | `number` | 否 | HarmonyOS 应用数字版本号，写入 `AppScope/app.json5`（默认 `1`） |
| `compatibleSdkVersion` | `string` | 否 | 最低兼容 HarmonyOS SDK 版本字符串（如 `'6.0.1(21)'`） |
| `targetSdkVersion` | `string` | 否 | 目标 HarmonyOS SDK 版本字符串（如 `'6.1.1(24)'`） |
| `backgroundColor` | `string` | 否 | 应用窗口默认背景色（默认 `'#FFFFFF'`） |
| `userInterfaceStyle` | `'light' \| 'dark' \| 'automatic'` | 否 | 应用界面外观模式（浅色、深色或跟随系统） |
| `widgets` | `string[]` | 否 | 在独立宿主中向 FormKit 注册的桌面卡片名称列表（搭配 `expo-widgets` 自动生成 `ExpoFormExtension` 与 `expo_forms.json`） |
| `backgroundLocation` | `boolean` | 否 | 启用后台持续定位模式（搭配 `expo-location`，自动写入 `location` 后台模式及 `KEEP_BACKGROUND_RUNNING`、`LOCATION_IN_BACKGROUND` 权限，需要匹配对应签名权限） |
| `backgroundAudio` | `boolean` | 否 | 启用后台音频播放模式（搭配 `expo-audio` / `expo-video`，自动写入 `audioPlayback` 后台模式及 `KEEP_BACKGROUND_RUNNING` 权限） |
| `pushKitEnabled` | `boolean` | 否 | 启用华为 Push Kit 推送接入（搭配 `expo-notifications`，自动在 `EntryAbility` 中挂载 `installExpoPush` 并添加 `action.ohos.push.listener` skill） |
| `appId` | `string` | 否 | AppGallery Connect `app_id`，构建时写入 `entry/src/main/module.json5` 的 `module.metadata` |
| `clientId` | `string` | 否 | AppGallery Connect `client_id`，构建时写入 `entry/src/main/module.json5` 的 `module.metadata` |

### 完整导出类型接口

| 导出接口 | 说明 |
| --- | --- |
| `ExpoConfig` | Expo 应用配置根接口（含扩展后的 `platforms` 与 `harmony` 字段） |
| `IOS` / `IOSIcons` | iOS 平台配置与图标类型（沿用上游） |
| `Android` / `AndroidIntentFiltersData` | Android 平台配置与 Intent Filter 类型（沿用上游） |
| `Web` | Web 平台配置类型（沿用上游） |

## 维护说明

本包上游类型通过 `pnpm generate` 从 Expo JSON Schema 生成（支持 `pnpm generate <sdkMajor>`、`pnpm generate unversioned` 或 `--path <schema.json>`）。在同步上游 Schema 重新生成 `src/ExpoConfig.ts` 后，请务必保留 `platforms` 中的 `'harmony'` 选项及 `ExpoConfig.harmony` 字段定义。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
