# create-expo-oh

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/create-expo) | [官方文档](https://docs.expo.dev/get-started/create-a-project/)

`create-expo-oh` 是 Expo SDK 57 HarmonyOS 适配的应用创建脚手架，用于从 Expo SDK 57 官方模板一键初始化同时支持 Android、iOS 和 HarmonyOS 的应用工程（配对上游 `create-expo@5.0.5`，当前版本 `5.0.5-oh.22`）。

## 安装与使用

无需全局安装，直接通过 `npx` 或 `pnpm dlx` 运行：

```sh
npx create-expo-oh@latest my-app
cd my-app
npm run harmony
```

使用 pnpm 时可运行 `pnpm dlx create-expo-oh@latest my-app`，进入项目后执行 `pnpm run harmony`。

环境要求：
- 开发机需要 Node（`^22.13.0 || ^24.3.0 || ^26.0.0 || >=27.0.0`）、npm / pnpm、DevEco Studio 和可用的 HarmonyOS SDK。
- 使用真机时，调试签名需要覆盖应用的 `bundleName` 和目标设备。

## API / 命令 / 配置对照表

### 选择模板

| 参数 | 说明 |
| --- | --- |
| `-t default`（或 `-t harmony`） | 默认的 TypeScript 和 Expo Router 工程 |
| `-t tabs` | 两个标签页和一个模态页面（TypeScript 文件路由） |
| `-t blank`、`-t blank-typescript` | JavaScript 或 TypeScript 空白应用 |
| `-t bare-minimum` | 包含 Android、iOS 和鸿蒙原生工程 |
| `-t battery` | 基于空白模板的电量示例（预装 `expo-battery`） |

> 仅传入 `-t` / `--template` 而不带模板名时，在非 CI 终端下会弹出交互式模板选择列表。模板名也支持完整形式（如 `expo-template-default`、`@expo-rnoh/expo-template-tabs` 或带 `57.x.x` 后缀）。

### 命令行选项

| 选项 | 适用模式 | 说明 |
| --- | --- | --- |
| `--harmony` | 鸿蒙模式（默认） | 使用内置三端模板创建工程 |
| `-t, --template [name]` | 鸿蒙 / 上游模式 | 指定项目模板名称；省略值时进入交互式选择 |
| `--bundle-name <id>` | 鸿蒙模式 | 指定鸿蒙应用包名（反向域名格式，7~127 字符，如 `com.example.myapp`；默认按目录名生成 `com.example.<slug>`） |
| `--sdk-dir <path>` | 鸿蒙模式 | 指定包含 `manifest.json` 和 `npm/` 的本地离线 SDK 发行包目录（优先级高于 `EXPO_HARMONY_SDK_DIR`） |
| `--dev-client` | 鸿蒙模式 | 添加开发客户端（`expo-dev-client`）及 Harmony 开发启动器参数 |
| `--no-install` | 鸿蒙 / 上游模式 | 离线解包并生成项目文件，跳过依赖安装与链接 |
| `--no-git` | 鸿蒙模式 | 跳过 Git 仓库初始化 |
| `--no-agents-md` | 鸿蒙 / 上游模式 | 跳过生成 `AGENTS.md` 等开发助手配置文件 |
| `-y, --yes` | 鸿蒙 / 上游模式 | 接受默认选项（未传项目路径时直接使用当前目录） |
| `--upstream` | 上游模式 | 切换为原版 Expo 初始化流程（不可与 `--harmony`、`--sdk-dir`、`--bundle-name`、`--dev-client` 混用） |
| `-e, --example [name]` | 上游模式 | 使用 `https://github.com/expo/examples` 中的上游官方示例（不可与鸿蒙专属选项混用） |
| `-v, --version` | 通用 | 输出当前脚手架版本号 |
| `-h, --help` | 通用 | 输出命令行帮助信息 |

### 环境变量

| 环境变量 | 说明 |
| --- | --- |
| `EXPO_HARMONY_SDK_DIR` | 指定本地离线 SDK 发行包目录，优先级低于 `--sdk-dir` |
| `EXPO_OFFLINE` | 设为 `1` 时，在本地离线 SDK 模式下向 `pnpm install` 传入 `--offline`，直接使用本地缓存安装 |
| `EXPO_DEBUG` | 设为真值时启用 `expo:init:*` 调试日志 |
| `CI` | 设为 `1` 或 `true` 时进入非交互式 CI 模式（不触发交互式模板选择） |
| `EXPO_NO_CACHE` | 上游模式下禁用模板/接口缓存 |
| `EXPO_NO_TELEMETRY` | 上游模式下禁用匿名遥测上报 |

## 依赖和版本管理

五个内置模板取自 SDK 57.0.34 对应的官方模板 57.0.36。常规工程将 `expo` 指向 `@expo-rnoh/expo`，精确版本取自构建脚手架时的入口包 `package.json`。脚手架增加 `harmony` 命令和 `app.json` 中的 `expo.harmony.bundleName`，并补充鸿蒙构建产物与本地签名文件的 Git 忽略规则。其他库沿用上游依赖及版本范围。Android 和 iOS 运行命令与所选原始模板相同。

```sh
npx expo install expo-image
npx expo prebuild -p harmony
npx expo run:harmony
```

`expo install` 安装官方模块，并按版本匹配鸿蒙伴生包。直接用 npm 或 pnpm 装卸依赖后，在下一次鸿蒙预构建、构建、运行时同步。更改原生依赖后请重启 Metro 并重新构建应用。删除依赖时，也需移除不再使用的配置插件和导入。

提交应用的依赖锁文件及首次同步生成的 `harmony-lock.json`，将 `.expo/` 保留在本地。CI 以锁文件恢复依赖。首次同步请勿使用 `--no-install`。显式预构建在项目根目录生成 `harmony/`。

## 兼容原有离线 SDK

进入解压后的 `harmony-release` 目录，运行以下命令。选择空目录，使用与自己签名匹配的包名。

```sh
node create-expo.cjs ../my-app --bundle-name com.example.myapp
cd ../my-app
pnpm run build:harmony
```

`create-expo.cjs` 校验并运行发行包中的正式 CLI。也可以直接使用已构建的 CLI。下面的命令从 SDK 源码仓库根目录运行。

```sh
node packages/create-expo/bin/create-expo.js ../my-app --sdk-dir .expo/harmony-release --template tabs
```

`--sdk-dir` 优先于 `EXPO_HARMONY_SDK_DIR`。本地模式按 `manifest.json` 核对归档 SHA-256，写入相对路径依赖和 `pnpm.overrides`。保留发行包目录，移动应用时保持两者的相对位置。首次安装第三方 JS 包、OHPM 依赖仍可能联网。已缓存 JS 依赖时可用 `EXPO_OFFLINE=1` 启动脚手架。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
