# create-expo-oh

创建支持 Android、iOS、HarmonyOS 的 Expo SDK 57 应用。默认使用 TypeScript 和 Expo Router。应用沿用 `expo`、`expo-router` 等导入名，依赖指向鸿蒙发行包。

发布后直接用 `create-expo-oh` 创建工程。默认读取内置的 `@expo-rnoh/expo-template-default`，使用 `-t tabs` 可切换到 `@expo-rnoh/expo-template-tabs`。鸿蒙运行优先使用真机，未连接时自动启动已配置的 DevEco 模拟器。

```sh
npx create-expo-oh my-app
cd my-app
npx expo install expo-video @expo/ui
npx expo install --check
npx expo-doctor
pnpm run harmony
```

在已安装依赖的应用中，执行 `npx create-expo-module-oh --local my-sensor` 会生成 `modules/my-sensor`。项目代码使用 `import { VideoView } from 'expo-video'`。注册表模式将依赖保存为 npm 别名，例如 `"expo-video": "npm:@expo-rnoh/expo-video@57.0.5-oh.1"`。本地 SDK 模式使用对应归档的相对路径。

## 更新已安装的 SDK 包

在通过 npm 创建的项目中，`npx expo install --check` 查询可用修复，`npx expo install --fix` 应用更新。只更新一个模块时可以执行 `npx expo install expo-video`。模板限制上游基线，例如 `57.0.5-oh.1` 可升级到 `57.0.5-oh.2`，不会跨到 `57.0.6-oh.1`。请保留锁文件，升级原生库后重新编译。

现有项目需要安装包含这项功能的 `@expo-rnoh/cli`。新版 CLI 兼容旧版精确别名和 pnpm 覆盖项。使用本地 SDK 或工作区依赖时，依赖检查不会将本地路径切换为注册表版本。

## 使用本地 SDK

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

`--sdk-dir` 优先于 `EXPO_HARMONY_SDK_DIR`。本地模式按 manifest.json 核对归档 SHA-256，写入相对路径依赖和 pnpm overrides。保留发行包目录，移动应用时保持两者的相对位置。首次安装第三方 JS 包、OHPM 依赖仍可能联网。已缓存 JS 依赖时可用 `EXPO_OFFLINE=1` 启动脚手架。

## 模板来源

五个项目模板的共用应用源文件位于 `templates/expo-template-*/harmony-app/`。额外的电量示例位于 `templates/expo-template-blank/harmony-examples/battery/`。原生工程来自 `templates/expo-template-bare-minimum/` 下的 `android/`、`ios/`、`harmony/`。应用包名、名称、版本和启动颜色由 `template-files/harmony-paths.json` 指定的模板生成。使用应用自己的签名文件。

每个官方模板均生成独立的 `@expo-rnoh/expo-template-*` npm 包。本地 SDK 优先读取经过校验的对应模板归档。未指定 SDK 目录时，CLI 使用同一来源生成的内置文件。两种方式均支持 `--template tabs` 和 `--template @expo-rnoh/expo-template-tabs` 等名称。`bare-minimum` 直接包含三端工程，其他模板按需生成 Android、iOS 工程。

## 模板与选项

| 选项 | 作用 |
| --- | --- |
| `--harmony` | 兼容旧命令，和默认选项一样生成三端应用 |
| `-t default` 或 `-t harmony` | Router 首页、计数器、详情页和返回 |
| `-t tabs` | Router 双标签页 |
| `-t blank` 或 `-t blank-typescript` | 单屏 JavaScript 或 TypeScript |
| `-t bare-minimum` | 单文件入口和原生工程 |
| `-t battery` | 使用 expo-battery 读取电量 |
| `--dev-client` | 安装开发启动器，构建时加入开发客户端 |
| `--no-install` | 只生成应用文件和原生工程骨架，延后安装与自动链接 |
| `--no-git`、`--no-agents-md` | 分别跳过 Git 初始化和代理配置文件 |
| `-y` | 采用默认值。没有路径参数时使用当前空目录 |
| `--upstream` | 使用原 Expo 的 npm、本地压缩包或 GitHub 模板流程 |
| `--example` | 使用原 Expo 示例，未自动适配任意第三方示例 |

`-t` 不带模板名时可交互选择。鸿蒙 CLI 固定使用 SDK 57，可以使用 `blank@57` 和 `expo-template-tabs@sdk-57` 等别名。不提供 SDK 目录时使用有版本范围的 npm 别名，需注册表中已有相应版本。本地发行包无需预先发布。

## 生成与运行

准备 Node.js、pnpm 10.28.2、DevEco Studio、ohpm、hvigorw、hdc 和相应的 SDK。使用项目的 `packageManager` 版本。CLI 安装时跳过第三方生命周期脚本。使用 `--no-install` 后可执行 `pnpm install --ignore-scripts`。

- `pnpm android` 和 `pnpm ios` 分别编译运行 Android 和 iOS。保留 `.pnpmfile.cjs` 使鸿蒙动画组件加载与 HAR 一致的 JS 依赖。
- `pnpm exec expo prebuild -p harmony` 生成模块注册、JS 资源和 OHPM 依赖。可在 DevEco Studio 打开应用的 `harmony/`。三端应用执行 `pnpm exec expo prebuild` 会依次准备 Android、iOS 和鸿蒙工程。
- `--no-install` 复用已安装的 JS 依赖，跳过 JS 打包与 OHPM 安装。`--clean` 将已托管的旧工程备份到 `.expo/harmony-backup-*/harmony/`，生成失败时恢复。未托管的现有工程不会被接管。
- `pnpm run build:harmony` 构建未签名调试包，输出在 `harmony/entry/build/default/outputs/default/`。
- `pnpm run harmony` 优先使用真机。没有连接真机时复用或启动 DevEco 中的 ARM64 模拟器，免签安装。通过 `pnpm run harmony --device` 手动选择设备或模拟器。
- `pnpm start` 启动 Metro。运行命令默认已启动 Metro。

首次真机调试可以在提示中选择华为自动签名并登录开发者账号，调试配置保存在 `.expo/harmony-signing/<bundleName>/` 下。已使用 DevEco Studio 的项目会自动读取 `harmony/build-profile.json5` 中的签名。手动配置可用项目的 `signing/signing-config.json5`，CI 可设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`。请勿将签名材料或含密钥的工程配置提交到版本库。

`harmony/.expo-rnoh-generated` 表示该目录由工具管理。重新准备或构建会更新自动生成的文件。把业务逻辑、配置和自定义模块保留在托管工程之外。没有标识文件的现有项目仍使用 `.expo/harmony-host`。

## 在源码工作区验证

```sh
cd packages/create-expo
npm run build:prod
npm run test:harmony
node bin/create-expo.js --help
```

在仓库根目录运行 `node tools/harmony/pack.cjs create-expo @expo/cli` 可刷新已有发行包中的脚手架和宿主工具。首次创建完整发行包时执行 `node tools/harmony/pack.cjs`。使用 `node tools/harmony/verify-release.cjs` 复核打包内容。
