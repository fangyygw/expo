# Expo Updates 鸿蒙用法与验收范围

## 启用更新

使用带 `expo-updates` 的独立 HAP。开发客户端连接 Metro 时跳过本地更新加载器。当前实现要求 API 23 及以上、明确的字符串 `runtimeVersion`、HTTPS 地址和 HAP 随附的公钥证书。未满足启用条件时使用内嵌包。示例应用默认未配置远程更新。

以下 `app.json` 片段使用保留测试域名。实际接入时换成自己的更新服务和证书文件。

```json
{
  "expo": {
    "runtimeVersion": "57-harmony-1",
    "updates": {
      "enabled": true,
      "url": "https://updates.example.test/manifest",
      "checkAutomatically": "NEVER",
      "codeSigningCertificate": "./certs/updates.pem",
      "codeSigningMetadata": {
        "keyid": "root",
        "alg": "rsa-v1_5-sha256"
      },
      "requestHeaders": {
        "expo-channel-name": "staging"
      }
    }
  }
}
```

构建时 `host-options.cjs` 把 PEM 公钥证书复制为 `resources/rawfile/expo-updates.pem`。签名私钥只在受控的发布端使用，不放在应用内。应用签名证书与更新内容签名证书分别管理。构建新的不兼容原生功能时更换运行时版本。不同项目使用各自专用的更新签名证书，若配置 `extra.eas.projectId`，更新清单必须提供匹配值。

## 检查、下载和切换

- `NEVER` 使用手动检查。调用 `checkForUpdateAsync()` 仅检查，`fetchUpdateAsync()` 重新获取并验证清单、资源与入口脚本。全部成功后才写入待启动目录指针。
- `ON_LOAD`、`WIFI_ONLY` 和 `ON_ERROR_RECOVERY` 支持启动时异步下载，分别对应每次启动、当前为 Wi-Fi 和恢复启动。默认 `ON_LOAD`。首屏不等待网络。下载后的内容留到下次冷启动。
- 调用 `reloadAsync()` 通过系统 `restartApp` 重启当前应用，受系统的前台与重启频率限制。内嵌启动和更新启动都沿用默认启动画面。自定义重载画面选项尚未完全实现。
- `readLogEntriesAsync(maxAge)` 返回本机最近 256 条以内的更新日志，`clearLogEntriesAsync()` 清理该日志。额外请求参数通过 `setExtraParamAsync` 保存或移除，发送时字段名转为小写。请求头覆盖只接受已配置的头，URL 覆盖要求明确启用对应配置且仍需 HTTPS、有效签名和匹配的运行时版本。

## 服务端兼容范围

请求发送 `expo-platform: harmony`、`expo-protocol-version: 1`、`expo-runtime-version`、`expo-expect-signature`。支持 HTTP 204 无更新响应和 HTTP 200 单段 UTF-8 JSON 或 multipart/mixed。服务端应在 `expo-signature` 头中以带双引号的结构化字段提供 `sig`、`keyid`、`alg`。签名覆盖完整原始响应字节，使用预置 X.509 证书对应的 RSA-2048 PKCS#1 v1.5 与 SHA-256。下载不跟随重定向，资源请求不转发清单端的请求头。

更新清单必须提供 UUID 形式的 `id`、`createdAt`、`runtimeVersion`、`launchAsset` 和 `assets`。每项资源需提供唯一的 `key`、HTTPS `url` 和 Base64URL 编码的 SHA-256 `hash`，可指定带点的 `fileExtension`。入口脚本必须兼容此 HAP 的 RNOH 和 Hermes。清单上限为 1 MiB，单个资源上限 50 MiB，总下载上限 128 MiB，除入口脚本外最多 1024 项资源。通过 `localAssets` 暴露资源键与本地 URI 的映射。

对于 multipart/mixed，从名为 manifest 或 directive 的分段读取 expo-signature，直接校验该分段的原始字节。缺少签名、重复分段、边界不完整或同时包含清单和指令均会被拒绝。extensions 分段不会用于更改资源请求头。

不支持动态证书链下发、差分更新或需要额外认证头的资源下载。结构化头工具只覆盖本实现需要的字符串字典。尚未验证 EAS Update 托管端直接支持该协议组合，也未验证所有原生图片路径对远程资源的解析。

## 回滚与故障恢复

更新时优先读取已确认版本中同名的资源。每个候选文件均按新签名清单校验大小和哈希，缺失或损坏时重新下载。复用的文件同样计入总大小限制。暂存目录和原有版本分开，回滚时可以继续读取原版本。暂不支持对同一文件做二进制差分。

在应用沙箱内暂存候选包，写完后以文件替换的方式提交状态。启动前再次验证签名和每个文件的哈希。验证失败时尝试上一次成功启动的包，必要时使用 HAP 内嵌脚本。新版本首次启动会标记为试运行，React 根组件首次挂载后通过 `markLaunchSuccessful()` 确认。若进程在确认前结束，下一次冷启动回退并拒绝最近失败的版本。根组件已挂载后的业务异常不在自动回滚范围内。

服务端可发送同样签名的 `{"type":"rollBackToEmbedded","parameters":{"commitTime":"2026-12-14T01:00:00Z"}}`。提交时间必须晚于当前候选版本及上次回滚时间。执行下载流程后下一次冷启动切回内嵌应用。

## 验证记录

- 独立临时工程中编译了 Updates、Manifests、JSON 工具、结构化头及 Updates Interface 的 release HAR。
- 在仓库根目录运行 `node --test tools/harmony/updates.test.cjs`。六项离线测试覆盖资源复用与损坏重取、单段及 multipart 签名、损坏内容、运行时和清单约束、缓存二次校验、首次挂载前失败回退与回滚时间检查。脚本使用真实的 Node RSA、SHA-256 及临时文件，并模拟网络、系统证书接口和应用上下文。
- 真实签名服务器、鸿蒙证书有效期检查、重启时机、断网恢复和真实更新包渲染仍需提供对应的测试服务及配套签名材料后实测。
