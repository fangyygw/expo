# @expo-rnoh/fingerprint

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/fingerprint) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/fingerprint/)

为 HarmonyOS 上的 React Native / Expo 项目提供 `@expo/fingerprint` 的 HarmonyOS 伴生实现（Node.js 工具链 JS 差异层），与官方 `@expo/fingerprint` 配套使用。本包运行于 Node.js 构建与工具链环境（不包含 ArkTS 原生 HAR，也不在设备运行时执行），在计算项目原生指纹（用于构建缓存、`expo-updates` 指纹版本策略等场景）时新增对 `'harmony'` 平台、HarmonyOS 宿主工程目录、`expo-modules-autolinking` HarmonyOS 原生模块与 HarmonyOS 构建产物忽略规则的支持。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/fingerprint@0.20.17`，当前伴生包版本 `0.20.17-oh.3`）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，工程代码与构建脚本**无需手动安装或导入本伴生包**。按上游方式安装官方包（或直接使用 `@expo-rnoh/expo` 提供的 `expo/fingerprint` 入口）即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/`（含供 Node 工具链解析的 `node/` 兼容目录）并维护 `harmony-lock.json`。

```bash
npx expo install @expo/fingerprint
```

在 Node.js 脚本或构建工具中的导入方式与上游一致（请勿在 HarmonyOS 客户端业务代码中导入）：

```ts
import * as Fingerprint from '@expo/fingerprint';
// 或在已安装 expo 的项目中：
// import * as Fingerprint from 'expo/fingerprint';

const fingerprint = await Fingerprint.createFingerprintAsync(process.cwd(), {
  platforms: ['harmony'],
});
console.log(fingerprint.hash);
```

### 重要使用提示

1. **显式指定 `'harmony'` 平台**：为保持与上游默认行为兼容，`options.platforms` 的默认值仍为 `['android', 'ios']`。如需采集 HarmonyOS 原生目录、`expo-modules-autolinking` HarmonyOS 模块与 `expo.harmony` 配置外部文件，调用 Node API 时必须显式传入 `platforms: ['harmony']`（或 `['android', 'ios', 'harmony']`）。
2. **关于 CLI 命令 `npx @expo/fingerprint`**：上游内置 CLI（`cli/build/commands/generateFingerprint.js`）未纳入伴生差异层，其 `--platform` 参数校验仅允许 `'ios'` 与 `'android'`，传入 `--platform harmony` 将报参数错误。计算 HarmonyOS 指纹请通过 Node.js 编程接口调用。
3. **配置文件与忽略文件**：支持项目根目录下的 `fingerprint.config.js`（导出 `Config` 对象）与 `.fingerprintignore`（glob 忽略模式，每行一条，支持 `!` 前缀取消默认忽略规则）。

## API 对照表

JS 差异层位于 `overlay/src/Fingerprint.types.ts`、`overlay/src/Options.ts`、`overlay/src/ProjectWorkflow.ts`、`overlay/src/sourcer/Expo.ts` 与 `overlay/src/sourcer/Sourcer.ts`。

### Node API

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `createFingerprintAsync` | `(projectRoot: string, options?: Options) => Promise<Fingerprint>` | 支持。规范化选项（加载 `fingerprint.config.js`、`.fingerprintignore` 与默认忽略路径），并行采集所有指纹源、去重排序后计算整体哈希与逐源详情。当 `options.platforms` 包含 `'harmony'` 时，纳入 HarmonyOS 原生源与配置外部文件。 |
| `createProjectHashAsync` | `(projectRoot: string, options?: Options) => Promise<string>` | 支持。内部调用 `createFingerprintAsync(projectRoot, options)` 并返回最终聚合哈希字符串 `fingerprint.hash`。 |
| `diffFingerprintChangesAsync` | `(fingerprint: Fingerprint, projectRoot: string, options?: Options) => Promise<FingerprintDiffItem[]>` | 支持。重新计算项目当前指纹并与历史 `fingerprint` 对比；总哈希一致时直接返回 `[]`，否则返回变更明细数组。 |
| `diffFingerprints` | `(fingerprint1: Fingerprint, fingerprint2: Fingerprint) => FingerprintDiffItem[]` | 支持。纯函数对比两份已排序的 `Fingerprint` 对象，输出 `added` / `removed` / `changed` 差异列表。 |

### Constants

| 常量 | 类型 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `DEFAULT_IGNORE_PATHS` | `string[]` | **HarmonyOS 差异层扩展**（`overlay/src/Options.ts`）：在保留上游 Android / iOS / `node_modules` 默认忽略规则基础上，新增 3 条 HarmonyOS 默认忽略模式，避免本地编译缓存与签名证书污染指纹：<br>- `'**/harmony/**/{build,oh_modules,.hvigor,.cxx,.deps,signing}/**/*'`<br>- `'**/harmony/**/local.properties'`<br>- `'**/harmony/**/*.{p12,p7b,cer,hap}'` |
| `DEFAULT_SOURCE_SKIPS` | `SourceSkips` | 默认为 `SourceSkips.PackageJsonAndroidAndIosScriptsIfNotContainRun`（`512`），与上游一致。 |

### HarmonyOS 指纹采集与工作流扩展细节

当 `options.platforms` 包含 `'harmony'` 时，伴生差异层执行以下采集与判定逻辑：

| 模块 / 阶段 | 实现文件 | HarmonyOS 真实行为 |
| --- | --- | --- |
| 宿主原生目录采集 | `overlay/src/sourcer/Expo.ts`（`getHarmonySourcesAsync`） | 若项目存在 `harmony/` 目录，作为目录哈希源加入（`reasons: ['bareNativeDir']`），自动应用 `DEFAULT_IGNORE_PATHS`、`.fingerprintignore` 与 `options.ignorePaths` 过滤。注：`normalizeOptionsAsync` 不会像 Android / iOS 那样在 managed 模式下自动追加 `'harmony/**/*'` 忽略规则，如不需要对 `harmony/` 哈希可通过 `.fingerprintignore` 或 `ignorePaths` 排除。 |
| HarmonyOS 自动链接模块采集 | `overlay/src/sourcer/Expo.ts`（`getHarmonySourcesAsync`） | 若项目已安装 `expo-modules-autolinking`，则通过子进程执行 `expo-modules-autolinking resolve --platform harmony --json`，按 `packageName` 排序遍历各模块：若存在源码检出目录 `library/` 则采集为目录源，若存在 `.har` 产物文件则采集为文件源（`reasons: ['expoAutolinkingHarmony']`）；两者均不存在时抛出 `Error('Missing HarmonyOS library for <packageName>')`。随后将剔除绝对路径（`harPath`、`sourceDir`）后的模块元数据序列化为内容源 `id: 'expoAutolinkingConfig:harmony'`（`reasons: ['expoAutolinkingHarmony']`）。 |
| Expo 配置外部文件采集 | `overlay/src/sourcer/Expo.ts`（`getExpoConfigSourcesAsync`） | 除上游通用资源外，额外收集 `expoConfig.harmony?.icon` 与 `expoConfig.experiments?.inlineModules?.watchedDirectories` 中的文件/目录作为外部文件源（`reasons: ['expoConfigExternalFile']`，`overrideHashKey: 'expoConfigExternalFile:contentsOnly'`）。 |
| 项目工作流判定 | `overlay/src/ProjectWorkflow.ts`（`resolveProjectWorkflowAsync` / `resolveProjectWorkflowPerPlatformAsync`） | 新增 `'harmony'` 平台工作流检测，检查 `harmony/AppScope/app.json5` 与 `harmony/entry/src/main/module.json5`：任一文件存在且未被 `.fingerprintignore` / `ignorePaths` 与 Git（或无 Git 时的 `.gitignore`）忽略时返回 `'generic'`，否则返回 `'managed'`。`resolveProjectWorkflowPerPlatformAsync` 同步返回 `{ android, ios, harmony }`。 |

### Enums

#### `SourceSkips`

位掩码枚举，可通过按位或（`\|`）组合跳过特定指纹源（或在 `fingerprint.config.js` 中使用枚举名字符串数组）。

| 枚举成员 | 值 | HarmonyOS 说明 |
| --- | --- | --- |
| `None` | `0` | 不跳过任何源。 |
| `ExpoConfigVersions` | `1` | 跳过 `app.json` 中的 `version`、`android.versionCode`、`ios.buildNumber`（不单独剔除 `harmony` 子字段）。 |
| `ExpoConfigRuntimeVersionIfString` | `2` | 当 `runtimeVersion`、`android.runtimeVersion`、`ios.runtimeVersion`、`web.runtimeVersion` 为字符串时跳过。 |
| `ExpoConfigNames` | `4` | 跳过 `name`、`description` 及 `web` 名称/描述字段。 |
| `ExpoConfigAndroidPackage` | `8` | 跳过 `android.package`。 |
| `ExpoConfigIosBundleIdentifier` | `16` | 跳过 `ios.bundleIdentifier`。 |
| `ExpoConfigSchemes` | `32` | 跳过 `scheme` 与 `slug`。 |
| `ExpoConfigEASProject` | `64` | 跳过 `owner`、`extra.eas`、`updates.url`。 |
| `ExpoConfigAssets` | `128` | 跳过 `icon`、`android.icon`、`android.adaptiveIcon`、`ios.icon`、`web.favicon`、`web.splash`（注：不会自动剥离 `expoConfig.harmony.icon`）。 |
| `ExpoConfigAll` | `256` | 跳过全部 `ExpoConfig` 相关指纹源（含 `expoConfig`、外部文件与 Config Plugins）。 |
| `PackageJsonAndroidAndIosScriptsIfNotContainRun` | `512` | 默认值；跳过 `package.json` 中不含 `run` 的 `android` / `ios` 脚本字段。 |
| `PackageJsonScriptsAll` | `1024` | 跳过 `package.json` 整个 `scripts` 字段。 |
| `GitIgnore` | `2048` | 跳过 `.gitignore` 指纹源。 |
| `ExpoConfigExtraSection` | `4096` | 跳过 `app.json` 中的 `extra` 字段。 |

### Types

| 类型名 | 定义 / 核心字段 | HarmonyOS 说明 |
| --- | --- | --- |
| `Platform` | `'android' \| 'ios' \| 'harmony'` | **HarmonyOS 差异层扩展**：新增 `'harmony'` 平台字面量。 |
| `ProjectWorkflow` | `'generic' \| 'managed' \| 'unknown'` | 项目工作流判定结果类型。 |
| `Options` | `{ platforms?: Platform[]; concurrentIoLimit?: number; hashAlgorithm?: string; dirExcludes?: string[]; ignorePaths?: string[]; extraSources?: HashSource[]; sourceSkips?: SourceSkips; enableReactImportsPatcher?: boolean; useRNCoreAutolinkingFromExpo?: boolean; silent?: boolean; debug?: boolean; fileHookTransform?: FileHookTransformFunction }` | 指纹生成选项。`platforms` 默认 `['android', 'ios']`，`hashAlgorithm` 默认 `'sha1'`，`concurrentIoLimit` 默认 CPU 核心数。 |
| `Config` | `Pick<Options, 'concurrentIoLimit' \| 'hashAlgorithm' \| 'ignorePaths' \| 'extraSources' \| 'enableReactImportsPatcher' \| 'useRNCoreAutolinkingFromExpo' \| 'debug' \| 'fileHookTransform'> & { sourceSkips?: SourceSkips \| (keyof typeof SourceSkips)[] }` | `fingerprint.config.js` 支持导出的配置类型。 |
| `Fingerprint` | `{ sources: FingerprintSource[]; hash: string }` | 项目指纹结果对象。 |
| `FingerprintSource` | `HashSource & { hash: string \| null; debugInfo?: DebugInfo }` | 单个指纹源及其哈希值（被排除时 `hash` 为 `null`）。 |
| `FingerprintDiffItem` | `{ op: 'added'; addedSource: FingerprintSource } \| { op: 'removed'; removedSource: FingerprintSource } \| { op: 'changed'; beforeSource: FingerprintSource; afterSource: FingerprintSource }` | 指纹差异条目联合类型。 |
| `HashSource` | `HashSourceFile \| HashSourceDir \| HashSourceContents` | 文件源（`{ type: 'file', filePath, reasons, overrideHashKey? }`）、目录源（`{ type: 'dir', filePath, reasons, overrideHashKey? }`）或内容源（`{ type: 'contents', id, contents, reasons }`）。 |
| `HashResult` / `DebugInfo` | `HashResultFile \| HashResultDir \| HashResultContents` 与 `DebugInfoFile \| DebugInfoDir \| DebugInfoContents` | 内部哈希结果及开启 `debug: true` 时的调试详情类型。 |
| `FileHookTransformFunction` / `FileHookTransformSource` | `(source: FileHookTransformSource, chunk: Buffer \| string \| null, isEndOfFile: boolean, encoding: BufferEncoding) => Buffer \| string \| null` | 哈希计算前自定义转换文件流或内容源的钩子函数类型。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
