# @expo-rnoh/expo-asset

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-asset) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/asset/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-asset` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），基于 HarmonyOS `@kit.NetworkKit`、`@kit.CoreFileKit`、`@kit.CryptoArchitectureKit` 与 `@kit.ArkTS` 实现远程资源、包内 `rawfile` 资源及 `data:` URI 的下载、MD5 校验缓存与本地化访问，与官方 `expo-asset` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-asset@57.0.22`，当前伴生包版本 `57.0.22-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-asset
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { Asset, useAssets } from 'expo-asset';
```

### Config Plugin 配置（可选，构建期打包静态资源）

可在 `app.json` / `app.config.js` 中配置 `expo-asset` 插件，将静态资源直接打包至 HarmonyOS HAP 的 `rawfile` 目录：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-asset",
        {
          "assets": ["./assets/app-icon.png", "./assets/data.json", "./assets/media"]
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会清空并重新生成 `harmony/entry/src/main/resources/rawfile/expo-assets/`，复制所有受支持的资源文件（重名自动追加 `_1`、`_2` 后缀）并生成 `manifest.json` 供运行时按名称或文件名定位。

## API 对照表

原生层注册模块 `ExpoAsset`（`AssetModule`），提供 `downloadAsync(uri, md5Hash?, ext?)` 核心能力；JS 差异层位于 `overlay/src/AssetSourceResolver.harmony.ts`，用于为 RNOH 补齐 `AssetSourceResolver.pickScale` 静态方法，确保多倍图资源能按屏幕像素密度正确匹配。

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useAssets` | `(moduleIds: number \| number[]) => [Asset[] \| undefined, Error \| undefined]` | 支持。组件挂载时调用 `Asset.loadAsync(moduleIds)` 下载并缓存资源，返回 `[assets, error]`；动态修改 `moduleIds` 不会重新触发加载（与上游一致）。 |

### Classes

#### `Asset`

表示应用中的静态或远程资源对象，提供元数据访问与本地缓存下载能力。

| 成员 | 签名 / 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `new Asset` | `(descriptor: AssetDescriptor) => Asset` | 支持。按描述符初始化实例属性（`name`、`type`、`hash`、`uri`、`width`、`height`）。 |
| `Asset.loadAsync` | `(moduleId: number \| number[] \| string \| string[]) => Promise<Asset[]>` | 支持。便捷封装 `Asset.fromModule(id).downloadAsync()`，支持单个或数组形式的 `require(...)` 模块 ID 与 URI 字符串。 |
| `Asset.fromModule` | `(virtualAssetModule: number \| string \| { uri: string; width: number; height: number }) => Asset` | 支持。支持 Metro `require(...)` 模块 ID、URI 字符串及 `{ uri, width, height }` 对象。 |
| `Asset.fromMetadata` | `(meta: AssetMetadata) => Asset` | 支持。依托 `AssetSourceResolver.harmony.ts` 补齐的 `pickScale` 逻辑按设备密度筛选最佳资源并按 `hash` 缓存实例。 |
| `Asset.fromURI` | `(uri: string) => Asset` | 支持。根据 URI 字符串（含 `http(s)://`、`file://`、`data:`、`resource://RAWFILE/...`、`asset://...`、`rawfile://...` 或已打包资源名）创建并缓存 `Asset` 实例。 |
| `downloadAsync` | `() => Promise<this>` | 支持（受 URI 协议范围限制）。将资源落盘至应用缓存目录 `ability.cacheDir/ExponentAsset-{md5Hash \|\| md5(uri)}{.ext}` 并写入 `localUri`（`file://` URI）与 `downloaded = true`。行为细节见下方原生下载机制说明。 |
| `name` | `string` | 资源文件名（不含扩展名与 `@2x` 等倍率后缀）。 |
| `type` | `string` | 资源扩展名（不含前导 `.`）。 |
| `hash` | `string \| null` | 资源数据的 32 位十六进制 MD5 哈希（无哈希时为 `null`）。 |
| `uri` | `string` | 原始资源 URI。 |
| `localUri` | `string \| null` | 下载完成后指向本地缓存文件的 `file://` URI；未下载前为 `null`。 |
| `width` | `number \| null` | 图片资源的逻辑宽度（非图片或未知时为 `null`）。 |
| `height` | `number \| null` | 图片资源的逻辑高度（非图片或未知时为 `null`）。 |
| `downloaded` | `boolean` | 标识资源是否已完成本地化下载。 |

#### 原生下载与缓存机制（`AssetModule.downloadAsync`）

- **本地文件直通**：`uri` 已以 `file://` 开头时直接原样返回，不重复拷贝。
- **缓存命中与校验**：若目标缓存文件已存在，未提供 `hash` 时直接复用缓存；提供了 32 位 MD5 `hash` 时，通过 `@kit.CoreFileKit` `hash.hash(path, 'md5')` 校验一致后命中，不一致则重新获取并覆盖。
- **支持的 URI 来源**：
  - `http://` / `https://`：通过 `@kit.NetworkKit` `http.createHttp()` 以 `ARRAY_BUFFER` 下载，仅接受 `2xx` HTTP 状态码。
  - `data:` URI：支持 `;base64`（`util.Base64Helper().decodeSync`）与 URL 编码文本载荷。
  - 包内资源 URI：`resource://RAWFILE/...`、`rawfile://...` 与 `asset://...`（经 `@expo-rnoh/expo-modules-core` 的 `rawAssetPath` 解析，`asset://` 自动映射至 `assets/` 前缀，由 `resourceManager.getRawFileContent` 读取）。
  - 无协议名（不含 `:`）的打包资源名：优先检索 `rawfile/expo-assets/manifest.json` 匹配 `name` / `basename` / `file`，未命中时尝试直接读取 `rawfile` 相对路径。
  - 其他协议（如 `ftp://`、`content://` 等）不支持，将抛出 `ERR_ASSET_URI`。
- **原子写入**：先写入带随机 UUID 后缀的临时文件，确认写入字节完整后通过 `fs.rename` 替换目标缓存文件，失败时自动清理临时文件。

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `AssetDescriptor` | `{ name: string; type: string; hash?: string \| null; uri: string; width?: number \| null; height?: number \| null }` | `new Asset(...)` 构造参数类型。 |
| `AssetMetadata` | `Pick<PackagerAsset, 'httpServerLocation' \| 'name' \| 'hash' \| 'type' \| 'scales' \| 'width' \| 'height'> & { uri?: string; fileHashes?: string[]; fileUris?: string[] }` | Metro 资源元数据描述类型。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `assets` | `string[]` | 相对项目根目录的资源文件或目录路径数组（目录仅扫描一层直接文件，忽略子目录）。允许扩展名（大小写不敏感）：`.png`、`.jpg`、`.gif`、`.mp4`、`.mp3`、`.lottie`、`.riv`、`.json`、`.db`、`.glb`。字体文件（`.ttf` / `.otf`）与其他不支持类型会输出 prebuild 警告并跳过（字体请使用 `expo-font` 插件）。产物写入 `harmony/entry/src/main/resources/rawfile/expo-assets/` 与 `manifest.json`。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_ASSET_URI` | URI 为空或非字符串、包含非法路径（如 `..` 或 `\`）、`data:` URI 格式错误（缺少逗号），或使用了不支持的 URI 协议。 |
| `ERR_ASSET_METADATA` | 传入的 MD5 哈希非合法 32 位十六进制字符串，或文件扩展名包含 `[a-zA-Z0-9_+-]` 之外的非法字符。 |
| `ERR_ASSET_DOWNLOAD` | HTTP 请求失败、返回非 `2xx` 状态码、响应体非 `ArrayBuffer`、读取包内 `rawfile` 失败，或 `data:` URI 解码失败。 |
| `ERR_ASSET_WRITE` | 创建/打开临时缓存文件失败、写入字节数不完整或原子重命名失败。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 允许原生 `AssetModule` 通过 HTTP/HTTPS 下载远程或开发服务器资源。 | 已在伴生包 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明，自动合入应用权限清单。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
