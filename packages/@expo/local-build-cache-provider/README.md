# @expo-rnoh/local-build-cache-provider

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/local-build-cache-provider)

为 HarmonyOS 上的 React Native / Expo 项目提供 `@expo/local-build-cache-provider` 的 HarmonyOS 伴生实现（Node.js 构建期差异层），在本地磁盘缓存与复用 Expo 原生构建产物，并针对 HarmonyOS 补充了 `.hap` 产物校验、精确文件名匹配以及按 `buildMode` / 签名状态 / `product` / `architecture` 隔离的缓存键规则，与官方 `@expo/local-build-cache-provider` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/local-build-cache-provider@57.0.10`，当前伴生包版本 `57.0.10-oh.3`）。本包为纯 Node.js 构建期工具差异层，不包含原生 HAR 产物，也没有端上运行时 JS API。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。在基于 `@expo-rnoh/expo` 执行 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，Expo CLI 会自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

### 在 `app.json` 中启用本地构建缓存

与上游一致，在 `app.json` 中将 `expo.buildCacheProvider` 配置为 `expo/local-build-cache-provider`（`expo/local-build-cache-provider` 内部直接重导出 `@expo/local-build-cache-provider`）：

```json
{
  "expo": {
    "buildCacheProvider": {
      "plugin": "expo/local-build-cache-provider"
    }
  }
}
```

### HarmonyOS 构建期集成（`expo build:harmony --build-cache`）

在 HarmonyOS 端执行带有 `--build-cache` 标志的本地构建时，Expo CLI 内的 `hap-cache` 流程会自动加载本伴生包完成未签名 HAP（`entry-default-unsigned.hap`）的缓存读取与写入：

- **默认缓存目录**：`<projectRoot>/.expo/build-cache`（可通过插件选项 `cacheDir` 覆盖）。
- **指纹与完整性校验**：Expo CLI 在调用本插件前始终先运行 Metro 与 Config Plugin 流水线，结合宿主工程文件、HAR 依赖与工具链版本计算 SHA-256 指纹，并为写入缓存的 `.hap` 额外生成同伴 `.sha256` 校验文件；传入 `--reset-cache` 可跳过本次缓存恢复。
- **在 Node.js 工具链中直接调用**：

```ts
import LocalBuildCacheProvider from '@expo/local-build-cache-provider';
```

## API 对照表

本伴生包通过 `overlay/src/index.ts`（编译输出至 `overlay/build/index.js`）提供与上游一致的默认导出 `LocalBuildCacheProvider`（实现 `@expo/config` 的 `BuildCacheProviderPlugin` 接口）。

### Node API（默认导出 `LocalBuildCacheProvider`）

| 方法 | 签名 | HarmonyOS 真实行为与上游差异 |
| --- | --- | --- |
| `resolveBuildCache` | `(props: ResolveBuildCacheProps, options?: Options) => Promise<string \| null>` | ✅ 支持。读取缓存目录（默认 `<projectRoot>/.expo/build-cache`）并构造期望前缀 `${platform}-${fingerprintHash}-${variant}`。**HarmonyOS 差异**：当 `platform === 'harmony'` 时严格精确匹配 `file === expectedFile + '.hap'`（避免误命中前缀相似的哈希或同伴 `.sha256` 文件）；`ios` / `android` 沿用上游 `file.includes(expectedFile)` 逻辑。目录不存在或未命中时返回 `null`，命中时返回缓存产物绝对路径。 |
| `uploadBuildCache` | `(props: UploadBuildCacheProps, options?: Options) => Promise<string \| null>` | ✅ 支持。将构建产物复制到 `${cacheDir}/${platform}-${fingerprintHash}-${variant}${extname}`（目标已存在时先强制删除，支持普通文件与目录如 iOS `.app`）。**HarmonyOS 差异**：当 `platform === 'harmony'` 时，先校验 `path.extname(buildPath) === '.hap'` 且 `buildPath` 为普通文件（`stats.isFile()`），不符合时直接返回 `null`（拒绝缓存非 `.hap` 文件或目录）。发生异常或不支持的文件类型时返回 `null`，成功返回目标路径。 |

### 缓存变体键规则（`getBuildVariant`）

缓存文件名中的变体段根据 `runOptions` 区分平台与构建配置：

| 平台分支 | 识别条件 | 生成格式 |
| --- | --- | --- |
| HarmonyOS | `'buildMode' in runOptions` | `${buildMode}_${signed ? 'signed' : 'unsigned'}_${product}_${architecture}`（各段经 `encodeURIComponent` 编码；缺省 `product = 'default'`、`architecture = 'arm64-v8a'`） |
| Android | `'variant' in runOptions && runOptions.variant !== undefined` | `runOptions.variant` |
| iOS | `'configuration' in runOptions && runOptions.configuration !== undefined` | `runOptions.configuration` |
| 其他 | 以上均不满足 | `'unknown'` |

### Types

| 类型名 | 定义 / 来源 | 说明 |
| --- | --- | --- |
| `Options` | `{ cacheDir?: string }` | 插件可选配置，自定义本地缓存目录路径，缺省为 `<projectRoot>/.expo/build-cache`。 |
| `HarmonyRunOptions` | `{ buildMode: 'debug' \| 'release'; signed: boolean; product?: string; architecture?: string }`（来自 `@expo/config`） | HarmonyOS 平台 `runOptions` 参数结构，决定缓存键中的构建模式、签名状态、产物与架构隔离。 |
| `ResolveBuildCacheProps` | `{ projectRoot: string; platform: 'android' \| 'ios' \| 'harmony'; runOptions: RunOptions; fingerprintHash: string }`（来自 `@expo/config`） | `resolveBuildCache` 入参类型。 |
| `UploadBuildCacheProps` | `{ projectRoot: string; buildPath: string; platform: 'android' \| 'ios' \| 'harmony'; runOptions: RunOptions; fingerprintHash: string }`（来自 `@expo/config`） | `uploadBuildCache` 入参类型。 |
| `BuildCacheProviderPlugin` | 来自 `@expo/config` | 默认导出对象实现的 Expo 构建缓存提供者插件接口。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
