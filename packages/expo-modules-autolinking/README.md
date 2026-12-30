# @expo-rnoh/expo-modules-autolinking

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-modules-autolinking) | [官方文档](https://docs.expo.dev/modules/autolinking/)

`@expo-rnoh/expo-modules-autolinking` 是 Expo SDK 57 原生模块自动链接引擎的 HarmonyOS 适配版本，新增 `harmony` 平台发现、伴生模块索引集成、`expo-module.config.json` 鸿蒙元数据解析，以及 ArkTS 原生模块注册器 `ExpoModulesProvider.ets` 与原生视图分发组件 `ExpoContent.ets` 的代码生成能力（配对上游 `expo-modules-autolinking@57.0.18`，当前版本 `57.0.18-oh.7`）。

## 安装与使用

### 在 Expo 业务项目中使用（自动生效）

`@expo-rnoh/expo-modules-autolinking` 已由核心入口包 `@expo-rnoh/expo` 通过 npm 别名（`"expo-modules-autolinking": "npm:@expo-rnoh/expo-modules-autolinking@..."`）自动引入，业务项目**无需单独安装**，只需确保项目中的 `expo` 指向 `@expo-rnoh/expo` 即可在 `npx expo prebuild -p harmony`、`npx expo build:harmony` 和 `npx expo run:harmony` 中自动生效。

### 独立 CLI 调用与编程式导入

在已安装 `@expo-rnoh/expo` 的项目中，可直接通过 `@expo-rnoh/expo` 暴露的 `expo-modules-autolinking` 可执行文件运行命令：

```sh
# 扫描项目中支持 HarmonyOS 的 Expo 模块（含伴生包与本地 ./modules）
npx expo-modules-autolinking search -p harmony --json

# 解析各 HarmonyOS 模块的 OHPM 包名、源码目录、模块类、视图与权限
npx expo-modules-autolinking resolve -p harmony --json

# 生成 HarmonyOS 宿主工程的 ExpoModulesProvider.ets 与 ExpoContent.ets
npx expo-modules-autolinking generate-modules-provider \
  -p harmony \
  -t harmony/entry/src/main/ets/expo/ExpoModulesProvider.ets
```

在工具或脚本中可通过子路径 `expo-modules-autolinking/exports` 导入编程式 API：

```ts
import {
  findModulesAsync,
  resolveModulesAsync,
  getSupportPackageForPlatform,
} from 'expo-modules-autolinking/exports';
```

## API / 命令 / 配置对照表

### CLI 子命令

| 命令 | 主要选项 | HarmonyOS 支持与行为说明 |
| --- | --- | --- |
| `search [searchPaths...]` | `-p, --platform [platform]`、`-e, --exclude <exclude...>`、`--project-root <dir>`、`-j, --json` | 支持 `-p harmony`。除扫描 `searchPaths`、`nativeModulesDir`（默认 `./modules`）和依赖树（含 `optionalDependencies`）外，还会加载 `expo/harmony/companion-index.cjs` 合并已同步的鸿蒙原生伴生模块，并将包名归一化为上游标准模块名 |
| `resolve [searchPaths...]` | `-p, --platform [platform]`、`-e, --exclude <exclude...>`、`--project-root <dir>`、`-j, --json` | 支持 `-p harmony`。输出 `{ extraDependencies, coreFeatures, modules }`，其中 `modules` 为按模块名排序的 `ModuleDescriptorHarmony[]`；`extraDependencies` 为空数组（OHPM 依赖来自各模块 `oh-package.json5`） |
| `generate-modules-provider [searchPaths...]` | `-p, --platform [platform]`、`-t, --target <path>`、`--packages <packages...>`、`--app-root <path>`、`--project-root <dir>` | 支持 `-p harmony`（要求 `--target` 以 `.ets` 结尾）。在目标目录生成 `<target>`（通常为 `ExpoModulesProvider.ets`）及同目录 `ExpoContent.ets`；传入 `--packages` 过滤时始终保留 `expo-modules-core` |
| `verify` | `-p, --platform [android \| ios \| web \| native \| all]`、`-v, --verbose`、`-j, --json` | 校验是否存在重复安装的原生模块依赖（上游默认平台集合为 `android`、`ios`、`web`） |
| `react-native-config [searchPaths...]` | `-p, --platform [android \| ios \| tvos \| macos]`、`--source-dir <dir>`、`-j, --json` | 生成 React Native CLI 格式配置，仅支持 `android`、`ios`、`tvos`、`macos` |
| `mirror-kotlin-inline-modules` | `--kotlin-files-mirror-directory`、`--inline-modules-list-directory`、`--watched-directories-serialized` | 仅用于 Android 内联 Kotlin 模块镜像与清单生成 |

### 模块清单配置（`expo-module.config.json` 中的 `harmony` 字段）

HarmonyOS 原生模块需在 `expo-module.config.json` 的 `platforms` 中包含 `"harmony"`，并在 `harmony` 字段中声明以下配置：

| 字段 | 类型 | 必填 | 说明与校验规则 |
| --- | --- | --- | --- |
| `platforms` | `SupportedPlatform[]` | 是 | 需包含 `"harmony"` 才会被 `harmony` 平台自动链接发现 |
| `harmony.modules` | `string[]` | 是 | ArkTS 原生模块类名列表（合法标识符），对应 `src/main/ets/<Name>.ets`，会在 `ExpoModulesProvider.createModules()` 中实例化并校验不重名 |
| `harmony.sources` | `string[]` | 否 | 额外 ArkTS 源码/视图组件名列表，解析时校验对应的 `src/main/ets/<Name>.ets` 文件真实存在 |
| `harmony.views` | `Record<string, string>` | 否 | 原生视图映射 `{ [viewKey]: ComponentName }`；组件名必须已列入 `harmony.sources`，且 `viewKey` 与跨包组件名不可冲突 |
| `harmony.permissions` | `string[]` | 否 | 模块声明所需的鸿蒙系统权限数组，每项须满足 `ohos.permission.[A-Z0-9_]+` 格式 |

> 模块源码目录自动兼容两种布局：扁平源码 HAR 模块（`harmony/src/main/module.json5` 且 `module.type === 'har'`）或嵌套库目录（`harmony/library/`）。两种布局均要求存在合法的 `oh-package.json5`（`name` 匹配 `@scope/pkg` 且含字符串 `version`）。

### 解析产物结构（`ModuleDescriptorHarmony`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `packageName` | `string` | 归一化后的模块包名（优先读取 `package.json` 的 `harmony.alias` 或 `harmony.upstream`） |
| `ohPackageName` | `string` | 来自 `oh-package.json5` 的 OHPM 包名（如 `@expo-rnoh/expo-camera`） |
| `ohPackageVersion` | `string` | 来自 `oh-package.json5` 的版本号 |
| `sourceModule` | `{ root: string; name: string } \| undefined` | 扁平源码 HAR 模块信息（由宿主 Hvigor 工程直接编译）；嵌套 `harmony/library/` 布局时为 `undefined` |
| `harPath` | `string` | HAR 产物路径（源码模块为 `harmony/build/default/outputs/default/<name>.har`，否则为 `harmony/library.har`） |
| `dependencies` | `Record<string, string>` | 来自 `oh-package.json5` 的 OHPM 依赖表 |
| `sourceDir` | `string` | ArkTS 源码目录路径（`<library>/src/main/ets`） |
| `modules` | `string[]` | 已校验存在的原生模块类名列表 |
| `sources` | `string[]` | 已校验存在的额外 ArkTS 源码/视图组件名列表 |
| `views` | `Record<string, string>` | 原生视图名称到 ArkTS 组件名的映射 |
| `permissions` | `string[]` | 模块声明的 HarmonyOS 权限列表 |

### 应用级自动链接配置（`package.json#expo.autolinking`）

可在项目 `package.json` 的 `expo.autolinking`（通用）或 `expo.autolinking.harmony`（鸿蒙专属覆盖）下配置：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `searchPaths` | `string \| string[]` | `[]` | 额外的模块搜索目录 |
| `nativeModulesDir` | `string` | `"./modules"` | 本地原生模块目录（优先于普通依赖，可覆盖同名模块） |
| `exclude` | `string[]` | `[]` | 从自动链接中排除的包名列表（对伴生模块同样生效） |
| `include` | `string[]` | `[]` | 需要额外校验去重的包名列表（平台级与顶层合并） |
| `buildFromSource` | `string[]` | `[]` | 选择从源码构建的包名正则列表（主要用于支持预编译产物的平台） |
| `legacy_shallowReactNativeLinking` | `boolean` | `false` | 是否仅扫描直接 `dependencies` 而不递归扫描传递依赖 |

### 编程式导出（`expo-modules-autolinking/exports`）

| 导出符号 | 说明 |
| --- | --- |
| `findModulesAsync` / `resolveModulesAsync` / `resolveExtraBuildDependenciesAsync` / `getConfiguration` | 模块发现、平台描述符解析、额外构建依赖解析与平台配置读取 |
| `getLinkingImplementationForPlatform` | 按平台返回底层链接实现（传入 `'harmony'` 返回 `platforms/harmony` 模块） |
| `getSupportPackageForPlatform` | 返回平台对应核心支持包名（`'harmony'` 返回 `'@react-native-oh/react-native-harmony'`） |
| `makeCachedDependenciesLinker` / `scanDependencyResolutionsForPlatform` / `scanExpoModuleResolutionsForPlatform` | 带缓存的依赖图扫描工具 |
| `isNativeModuleAsync` | 判断指定模块是否为原生模块 |
| 类型导出 | `SupportedPlatform`（含 `'harmony'`）、`ModuleDescriptorHarmony`、`ModuleDescriptor`、`RawExpoModuleConfig`、`PackageRevision` 等 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
