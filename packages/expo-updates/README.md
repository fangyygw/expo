# @expo-rnoh/expo-updates

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-updates) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/updates/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-updates` 的 HarmonyOS 伴生实现（原生实现与宿主启动包加载入口），基于 HarmonyOS `@kit.NetworkKit`、`@kit.CoreFileKit`、`@kit.ArkData`、`@kit.DeviceCertificateKit` 与 `@kit.CryptoArchitectureKit` 实现带代码签名校验的 OTA 热更新、资源复用、故障回滚与日志记录，与官方 `expo-updates` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-updates@57.0.29`，当前伴生包版本 `57.0.29-oh.3`）。编译集成需要 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**；**运行时启用远程 OTA 更新要求设备至少为 API 23**（低于 API 23 时 `Updates.isEnabled` 自动为 `false`，回退加载 HAP 内嵌包）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包（含依赖的 `@expo-rnoh/expo-updates-interface`、`@expo-rnoh/expo-manifests`、`@expo-rnoh/expo-json-utils`、`@expo-rnoh/expo-structured-headers`）至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-updates
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Updates from 'expo-updates';
```

### 配置与启用条件

在独立非开发模式构建（非 Dev Client、不连接 Metro）下，`@expo-rnoh/expo` 的 HarmonyOS 宿主构建脚本会自动在 `Index.ets` 中接入 `selectUpdateBundle()` 并将 `app.json` 中配置的公钥证书复制到 `entry/src/main/resources/rawfile/expo-updates.pem`；同时 `registerRootComponent` 会在 HarmonyOS 根组件首次提交挂载后自动调用 `markLaunchSuccessful()` 确认新版本启动成功。

`app.json` 示例配置：

```json
{
  "expo": {
    "runtimeVersion": "57-harmony-1",
    "updates": {
      "enabled": true,
      "url": "https://updates.example.com/manifest",
      "checkAutomatically": "ON_LOAD",
      "codeSigningCertificate": "./certs/updates.pem",
      "codeSigningMetadata": {
        "keyid": "root",
        "alg": "rsa-v1_5-sha256"
      },
      "requestHeaders": {
        "expo-channel-name": "production"
      }
    }
  }
}
```

运行时 `Updates.isEnabled` 为 `true` 需**同时满足以下全部条件**，否则自动回退为内嵌启动：

1. 设备运行 **HarmonyOS API 23 及以上**。
2. `rawfile/app.config` 中配置了非空字符串 `runtimeVersion`，且 `updates.enabled !== false`。
3. `updates.url` 为合法的 `https://` 地址（不含用户名、密码或 `#` 片段）。
4. 已配置 `updates.codeSigningCertificate` 且 HAP 中存在有效的 X.509 PEM 公钥证书 `resources/rawfile/expo-updates.pem`（构建脚本会拒绝包含 `PRIVATE KEY` 的文件）。
5. `updates.codeSigningMetadata.alg` 缺省或为 `'rsa-v1_5-sha256'`（`keyid` 缺省为 `'root'`）。

> **开发模式提示**：在 `__DEV__` 或开发客户端连接 Metro 时，宿主跳过本地更新加载器，且上游 JS 侧调用 `checkForUpdateAsync()`、`fetchUpdateAsync()`、`reloadAsync()` 会抛出 `ERR_UPDATES_DISABLED`。

### 服务端协议与安全约束

- **请求头**：自动携带 `accept: multipart/mixed, application/expo+json, application/json`、`expo-platform: harmony`、`expo-protocol-version: 1`、`expo-runtime-version`、`expo-expect-signature`（`alg="rsa-v1_5-sha256"`），以及可选的 `expo-extra-params` 与 `expo-current-update-id`。
- **响应与签名校验**：支持 HTTP `204`（无更新）、HTTP `200` 单段 UTF-8 JSON 以及 `multipart/mixed`（校验 `manifest` 或 `directive` 分段的原始字节）；通过 `expo-signature` 结构化字段中的 `sig`、`keyid`、`alg`，使用预置 X.509 证书（含有效期检查）执行 `RSA2048|PKCS1|SHA256` 验签。
- **清单与资源限制**：清单上限 **1 MiB**；单个资源上限 **50 MiB**；总下载上限 **128 MiB**；除 `launchAsset` 外最多 **1024** 项资源。资源必须使用 `https://` 地址与 Base64URL 编码的 SHA-256 `hash`。下载不跟随 HTTP 重定向（`maxRedirects: 0`），下载资源时不转发清单端请求头。若配置了 `extra.eas.projectId`，清单中的 `extra.eas.projectId` 必须匹配。
- **复用与自动回滚**：下载新版本时优先复用当前已确认版本中同名且通过新 SHA-256 校验的资源文件；启动前二次验证签名与全部文件哈希；新版本首次启动记为试运行，若进程在 React 根组件首次挂载（`markLaunchSuccessful()`）前退出，下次冷启动自动回退至上一确认版本或内嵌包，并将该失败版本拉黑。
- **不支持项**：暂不支持动态证书链下发、二进制差分更新、需要额外鉴权头的资源下载，以及通过 `multipart/mixed` 的 `extensions` 分段改写资源请求头。

## API 对照表

### Constants

| 常量 | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `isEnabled` | `boolean` | ✅ 支持。满足上述全部启用条件时为 `true`，否则为 `false`。 |
| `isEmbeddedLaunch` | `boolean` | ✅ 支持。当前运行 HAP 内嵌 `index.js` 时为 `true`，运行已验证下载包时为 `false`。 |
| `isUsingEmbeddedAssets` | `boolean` | ✅ 支持（`@hidden`）。与 `isEmbeddedLaunch` 一致。 |
| `isEmergencyLaunch` | `boolean` | ✅ 支持。当试运行失败回退、或缓存包验签/哈希校验失败触发降级启动时为 `true`。 |
| `emergencyLaunchReason` | `string \| null` | ✅ 支持。触发恢复启动时返回错误原因描述（如 `'Last update exited before the first React commit'`、`'Staged update failed verification'` 等）；正常启动时原生未定义该字段，JS 侧读取为 `undefined`。 |
| `runtimeVersion` | `string \| null` | ✅ 支持。返回 `app.config` 中的 `runtimeVersion`（未配置时为空字符串 `''`）。 |
| `channel` | `string \| null` | ✅ 支持。读取 `updates.requestHeaders['expo-channel-name']`，未配置时为 `null`。 |
| `checkAutomatically` | `UpdatesCheckAutomaticallyValue \| null` | ✅ 支持。映射 `ON_LOAD`、`ON_ERROR_RECOVERY`、`WIFI_ONLY`、`NEVER`（启用更新后缺省为 `ON_LOAD`）。 |
| `launchDuration` | `number \| null` | ✅ 支持。记录 `VerifiedUpdateProvider` 选择并校验启动包体的耗时（毫秒）；未启用更新时为 `0`。 |
| `updateId` | `string \| null` | ✅ 支持。运行已下载更新时返回规范小写 UUID，内嵌启动或未启用时为 `null`。 |
| `createdAt` | `Date \| null` | ✅ 支持。运行已下载更新时由清单 `createdAt` 构造 `Date`，内嵌启动或未启用时为 `null`。 |
| `manifest` | `Partial<Manifest>` | ✅ 支持。运行已下载更新时返回当前已验证的清单 JSON 对象，内嵌启动或未启用时为 `{}`。 |
| `localAssets` | `Record<string, string>` | ✅ 支持（`@hidden`）。运行已下载更新时返回资源 `key` 到沙箱 `file://` URI 的映射，否则为 `{}`。 |
| `latestContext` | `UpdatesNativeStateMachineContext` | ✅ 支持。由原生状态机初始化并随 `Expo.nativeUpdatesStateChangeEvent` 持续更新（含 `isChecking`、`isDownloading`、`isUpdateAvailable`、`isUpdatePending`、`isRestarting`、`isStartupProcedureRunning`、`restartCount`、`sequenceNumber`、`downloadProgress`、`latestManifest`、`downloadedManifest`、`rollback`、`checkError`、`downloadError`、`lastCheckForUpdateTime`）。 |

### Methods

| 方法 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `checkForUpdateAsync` | `() => Promise<UpdateCheckResult>` | ✅ 支持。仅检查远端清单或 `rollBackToEmbedded` / `noUpdateAvailable` 指令并完成验签与选择策略校验，不下载资源。开发模式或未启用时抛出 `ERR_UPDATES_DISABLED`；并发调用抛出 `ERR_UPDATES_BUSY`。 |
| `fetchUpdateAsync` | `() => Promise<UpdateFetchResult>` | ✅ 支持。重新拉取并验签清单或回滚指令：新版本将按文件粒度下载/复用资源、校验 SHA-256 并通过 `downloadProgress` 上报进度，全部完成后原子提交为待启动版本；收到有效回滚指令则安排下次冷启动切回内嵌包。 |
| `reloadAsync` | `(options?: { reloadScreenOptions?: ReloadScreenOptions }) => Promise<void>` | ⚠️ 部分支持。递增持久化 `restartCount`、显示默认启动遮罩并通过 `ApplicationContext.restartApp()` 重启应用（受鸿蒙前台状态与重启频率限制）。**平台差异**：忽略自定义 `reloadScreenOptions`（背景色、自定义图片、Spinner 等）。 |
| `getExtraParamsAsync` | `() => Promise<Record<string, string>>` | ✅ 支持。从 `@kit.ArkData` `preferences`（名 `'expo-updates'`）读取已保存的附加请求参数。 |
| `setExtraParamAsync` | `(key: string, value: string \| null \| undefined) => Promise<void>` | ✅ 支持。校验 `key` 非空且长度 `<= 128`，按结构化字段规范校验后持久化（传 `null`/`undefined` 时删除）。发送更新请求时字段名转为小写并序列化到 `expo-extra-params` 头。 |
| `readLogEntriesAsync` | `(maxAge?: number) => Promise<UpdatesLogEntry[]>` | ✅ 支持。读取本地 `preferences`（名 `'expo-update-control'`）中持久化且在 `maxAge`（默认 `3600000` ms）以内的日志（最多保留最近 256 条）。日志包含 `timestamp`、`message`、`code`、`level`，不含原生 `stacktrace` / `updateId` / `assetId`。 |
| `clearLogEntriesAsync` | `() => Promise<void>` | ✅ 支持。清空内存与本地持久化存储中的全部更新日志。 |
| `setUpdateURLAndRequestHeadersOverride` | `(configOverride: { updateUrl: string; requestHeaders: Record<string, string> } \| null) => void` | ✅ 支持（内存态生效）。覆盖非空配置要求 `app.config` 显式开启 `updates.disableAntiBrickingMeasures: true`（否则抛出 `ERR_UPDATES_OVERRIDE`），且校验 HTTPS 地址与请求头格式；仍须通过预置证书验签与 `runtimeVersion` 检查。传 `null` 恢复默认。 |
| `setUpdateRequestHeadersOverride` | `(requestHeaders: Record<string, string> \| null) => void` | ✅ 支持（内存态生效）。仅允许覆盖构建配置 `updates.requestHeaders` 中**已声明**的请求头键名（大小写不敏感），否则抛出 `ERR_UPDATES_OVERRIDE`。传 `null` 恢复默认。 |
| `showReloadScreen` / `hideReloadScreen` | `(options?) => Promise<void>` / `() => Promise<void>` | ⚠️ 简化实现（`@hidden` 测试接口）。调用宿主 `context.splash(true/false, 0)` 显示/隐藏默认启动画面，忽略 `reloadScreenOptions`。 |

### Hooks 与 Events

| API | 签名 / 事件名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useUpdates` | `() => UseUpdatesReturnType` | ✅ 支持。订阅 `Expo.nativeUpdatesStateChangeEvent` 返回 `currentlyRunning`、`availableUpdate`、`downloadedUpdate`、检查/下载/重启状态、`downloadProgress`、`checkError`、`downloadError`、`restartCount`、`lastCheckForUpdateTimeSinceRestart` 等实时状态。 |
| `Expo.nativeUpdatesStateChangeEvent` | 原生状态机事件 | ✅ 支持。检查、下载进度推进、启动自动检查、重启及出错时递增 `sequenceNumber` 并推送序列化后的 `UpdateState`。启动时按 `checkAutomatically`（`ON_LOAD` / `WIFI_ONLY` / `ON_ERROR_RECOVERY`）在后台异步执行检查与下载，首屏不阻塞等待网络（`WIFI_ONLY` 使用 `connection.getNetCapabilitiesSync()` 判断 Wi-Fi 承载）。 |

### Enums

| 枚举 | 枚举值与 HarmonyOS 真实使用情况 |
| --- | --- |
| `UpdateCheckResultNotAvailableReason` | `NO_UPDATE_AVAILABLE_ON_SERVER`、`UPDATE_REJECTED_BY_SELECTION_POLICY`、`UPDATE_PREVIOUSLY_FAILED`、`ROLLBACK_REJECTED_BY_SELECTION_POLICY`、`ROLLBACK_NO_EMBEDDED`（HarmonyOS 始终具备 HAP 内嵌包，不会产生 `ROLLBACK_NO_EMBEDDED`）。 |
| `UpdateInfoType` | `NEW`（`'new'`）、`ROLLBACK`（`'rollback'`），均支持。 |
| `UpdatesCheckAutomaticallyValue` | `ON_LOAD`、`ON_ERROR_RECOVERY`、`WIFI_ONLY`、`NEVER`，均支持。 |
| `UpdatesLogEntryCode` | 导出全部上游枚举值；HarmonyOS 原生实际写入 `None`、`UpdateServerUnreachable`、`UpdateHasInvalidSignature`、`UpdateFailedToLoad`。 |
| `UpdatesLogEntryLevel` | 导出全部上游枚举值；HarmonyOS 原生实际写入 `info`、`warn`、`error`。 |

### ArkTS 原生接口（`harmony/library/Index.ets`）

| 导出符号 | 签名 | 说明 |
| --- | --- | --- |
| `selectUpdateBundle` | `(ctx: common.UIAbilityContext) => JSBundleProvider` | 宿主启动加载入口（由构建脚本自动接入 `Index.ets` 的 `ExpoRoot`）。启用更新时返回 `VerifiedUpdateProvider`，优先加载并校验待启动/已确认更新包，失败时自动降级回退至上一确认包或 HAP 内嵌 `index.js`；未启用或不可用时直接返回 `ResourceJSBundleProvider`。 |
| `getUpdateStore` | `(ctx: common.UIAbilityContext) => UpdateStore` | 按 `UIAbilityContext` 获取共享的 `UpdateStore` 实例，用于协调启动包校验结果、状态游标与 `UpdatesModule` 常量。 |
| `UpdatesModule` | `class UpdatesModule extends Module` | 注册为原生模块 `ExpoUpdates`，提供全部 JS 桥接常量、方法、状态事件及供 `registerRootComponent` 自动调用的 `markLaunchSuccessful()`。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_UPDATES_DISABLED` | 未满足启用条件（低于 API 23、缺少 `runtimeVersion` / HTTPS URL / 预置证书）或在开发模式下调用检查、下载、重载接口。 |
| `ERR_UPDATES_BUSY` | 已有更新检查、下载或重启流程正在执行。 |
| `ERR_UPDATES_URL` | 更新端点 URL 非 `https://`、缺少主机名或包含凭据/片段。 |
| `ERR_UPDATES_HEADERS` | 请求头键名/值包含非法字符，或使用了禁止的保留头（`host`、`content-length`、`transfer-encoding`、`connection`、`constructor`、`prototype`）。 |
| `ERR_UPDATES_PARAMS` | `setExtraParamAsync` 传入空键名、非字符串或长度超过 128 的键名，或非字符串/非 `null` 值。 |
| `ERR_UPDATES_READ_LOGS` | `readLogEntriesAsync` 传入非有限数或负数 `maxAge`。 |
| `ERR_UPDATES_OVERRIDE` | 未配置 `disableAntiBrickingMeasures: true` 即尝试覆盖更新 URL，或尝试覆盖未在构建配置中声明的请求头。 |
| `ERR_UPDATES_HTTP` | 服务端返回非 `200`/`204` 状态码，或响应体为空/超过大小限制。 |
| `ERR_UPDATES_MULTIPART` | `multipart/mixed` 响应边界异常、分段缺少 `expo-signature`、分段重复、同时含 `manifest` 与 `directive` 或存在未知分段名。 |
| `ERR_UPDATES_SIGNATURE` | `expo-signature` 字段不合法、证书过期/解析失败或 RSA-2048 SHA-256 验签失败。 |
| `ERR_UPDATES_HASH` | 下载或复用的资源文件 SHA-256 摘要与签名清单不匹配。 |
| `ERR_UPDATES_SIZE` | 本次更新资源总大小超出 128 MiB 上限。 |
| `ERR_UPDATES_IO` | 写入沙箱更新文件不完整。 |
| `ERR_UPDATES_REQUEST` | 更新请求、清单字段校验或网络异常的通用包装错误。 |
| `ERR_UPDATES_RELOAD` | 调用 `ApplicationContext.restartApp()` 重启应用失败。 |

### Permissions

本包已在 HAR 的 `harmony/library/src/main/module.json5` 与 `expo-module.config.json` 中声明以下权限：

| HarmonyOS 权限名 | 用途 |
| --- | --- |
| `ohos.permission.INTERNET` | 访问 HTTPS 更新服务端拉取清单与资源文件。 |
| `ohos.permission.GET_NETWORK_INFO` | 在 `checkAutomatically: "WIFI_ONLY"` 模式下查询当前默认网络是否为 Wi-Fi。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
