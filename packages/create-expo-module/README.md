# create-expo-module-oh

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/create-expo-module) | [官方文档](https://docs.expo.dev/modules/get-started/)

为 Expo SDK 57 创建一个同时支持 Android、iOS 和 HarmonyOS 的原生模块脚手架（配对上游 `create-expo-module@57.0.1`，当前版本 `57.0.1-oh.9`）。脚手架打包时内置工作区的 `@expo-rnoh/expo-module-template`，正常使用无需指定模板名或作用域。

## 安装与使用

直接使用 `npx` 运行即可，无需全局安装：

```sh
npx create-expo-module-oh
```

在 Expo 应用根目录或子目录运行时，先选择模块类型。

- **Local module** 在应用的 `modules/<模块名>/` 中生成代码，使用宿主应用的依赖和构建环境。自定义目录读取应用 `package.json` 中的 `expo.autolinking.nativeModulesDir`。
- **Standalone module** 在当前目录下创建可独立发布的 npm 库，默认附带 `example/` 应用。

在 Expo 应用外运行时，直接进入独立库创建流程。已被现有 pnpm workspace 匹配的独立库使用该 workspace 的配置。两种模式默认都勾选 Android、iOS 和 HarmonyOS。按空格可以切换平台，按回车确认。iOS 在 `expo-module.config.json` 中使用 Expo 的 `apple` 标识。

### 指定模式

```sh
npx create-expo-module-oh --local my-sensor
npx create-expo-module-oh --standalone my-sensor
```

`--barrel` 为本地模块额外生成根目录的 `index.ts`。

`--yes` 跳过交互，默认在应用内创建本地模块，在应用外创建独立库。可加 `--no-install` 跳过依赖安装和预构建，`--no-git` 跳过 Git 初始化，`--no-example` 跳过独立库的示例应用。用 `--full-example` 加入常量、函数、事件、原生视图和共享对象示例。

## 命令、选项与 API 对照表

### 主命令选项（`create-expo-module-oh [path]`）

| 选项 | 说明 | 默认值 / 可选值 |
| --- | --- | --- |
| `--local` | 在当前 Expo 应用中创建本地模块，跳过 `node_modules` 安装和 `example/` 生成 | `false` |
| `--standalone` | 创建可独立发布的 npm 模块库 | 在应用外时自动启用 |
| `--barrel` | 为本地模块额外生成根目录 `index.ts` 汇总导出文件 | `false` |
| `-y, --yes` | 跳过交互提示，使用默认值（应用内默认本地模块，应用外默认独立库） | `false` |
| `-p, --platform <platforms...>` | 指定目标平台（支持多选） | `apple`、`android`、`harmony`、`web` |
| `--features <features...>` | 指定要生成的特性示例，传入 `all` 包含全部核心特性 | `Constant`、`Function`、`AsyncFunction`、`Event`、`View`、`ViewEvent`、`SharedObject`、`SwiftUIView`、`SwiftUIModifier`、`ComposeView`、`ComposeModifier` |
| `--full-example` | 包含核心特性完整示例（`Constant`、`Function`、`AsyncFunction`、`Event`、`View`、`ViewEvent`、`SharedObject`） | `false` |
| `--harmony` | 使用内置 Expo RNOH 模板（默认即启用） | 默认启用 |
| `-s, --source <source_dir>` | 指定本地模板目录路径 | 内置 `@expo-rnoh/expo-module-template` |
| `--no-install` | 跳过依赖安装与示例应用预构建 | 安装并预构建 |
| `--no-git` | 跳过 Git 仓库初始化 | 初始化 Git |
| `--no-example` | 跳过生成独立库的 `example/` 示例应用 | 生成 `example/` |
| `--with-readme` / `--with-changelog` | 是否生成模块 `README.md` / `CHANGELOG.md` | `false` |
| `--ignore-compatibility-check` | 在旧版本 Expo 应用中仍强制使用 SDK 57 模板 | `false` |
| `--package-manager <manager>` | 指定包管理器 | `npm` \| `pnpm` \| `yarn` \| `bun` |
| `--name` / `--description` / `--package` / `--author-name` / `--author-email` / `--author-url` / `--repo` / `--license` / `--module-version` | 非交互式预设模块元数据，提供后跳过对应交互问答 | 交互推导默认值 |
| `-v, --version` | 输出当前版本号 | — |

### 补齐平台子命令（`add-platform-support [path]`）

| 选项 | 说明 | 可选值 |
| --- | --- | --- |
| `-p, --platform <platforms...>` | 指定要补充的平台 | `apple`、`android`、`harmony`、`web` |
| `--features <features...>` | 手动覆写自动特性探测结果 | 同主命令 `--features` |
| `-s, --source <source_dir>` | 指定本地模板目录路径 | 默认内置 `@expo-rnoh/expo-module-template` |
| `--ignore-compatibility-check` | 在旧版本 Expo 应用中强制添加原生平台骨架 | `false` |

### 兼容编程入口

包主入口 `create-expo-module-oh`（`bin/harmony.cjs`）保留早期 `-oh` 版本的编程式调用接口：

| 导出函数 | 签名 | 说明 |
| --- | --- | --- |
| `createModule` | `(app: string, name: string, local?: boolean) => string` | 非交互式在指定应用目录 `app` 中创建本地模块（`local = true`，自动加 `--barrel`、`--yes`、`--no-install`、`--no-git`）或独立库（`local = false`），返回生成的模块目录绝对路径 |

## 验证模块

生成的 `android/` 包含 Kotlin 实现，`ios/` 包含 Swift 实现和 Podspec。本地模块的 `harmony/` 只有一层，直接在 `harmony/src/main/ets/MySensorModule.ets` 编辑 ArkTS。三端共用 TypeScript 接口。在应用根目录的入口文件中引用本地模块。

```ts
import MySensor from './modules/my-sensor';

const message = await MySensor.helloAsync();
```

本地模块会随应用编译。修改 Kotlin、Swift 或 ArkTS 后，重新运行对应平台的应用命令。独立库的 `example/package.json` 通过 `expo.autolinking.nativeModulesDir` 指向父库，Metro 直接加载父库的 TypeScript 源码。macOS 上选择 iOS 会自动安装 Pods 并生成 Xcode workspace。

`pnpm run harmony` 会自动发现新旧目录。新版单层模块的源码在构建时同步到应用的 `.expo/harmony-local/`，与应用一起编译。请在 `modules/` 下编辑源文件。需要在 DevEco Studio 直接编辑时，先运行 `npx expo prebuild -p harmony`，此时 IDE 可在模块内生成已忽略的构建文件。

只有需要单独导出本地模块的 HAR 时，才在应用根目录运行 `npx expo build:harmony --module my-sensor`。产物位于模块的 `harmony/build/default/outputs/default/`。独立库保留完整的 `harmony/library/` 工程，在库根目录运行 `pnpm run build:harmony`。这两条命令需要 DevEco 的 `ohpm` 和 `hvigorw`。

## 为旧模块补平台

如果旧版脚手架生成的模块只有 `harmony/`，在模块根目录运行以下命令补充 Android 和 iOS 骨架。

```sh
npx create-expo-module-oh add-platform-support --platform android ios
```

命令保留已有的鸿蒙实现和 JS 入口。已自行添加的业务逻辑需要在新平台分别实现。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
