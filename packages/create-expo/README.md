# create-expo-rnoh

在 macOS 上创建 Expo SDK 57 的鸿蒙应用。默认使用 TypeScript、Expo Router 和 RNOH Screens 原生页面栈。应用沿用 `expo`、`expo-router` 等导入名，依赖指向鸿蒙发行包。

包名为 `create-expo-rnoh`，在对应版本发布到目标注册表后可用 `npx create-expo-rnoh my-app` 创建应用。项目内的 `pnpm run harmony` 执行 `expo-rnoh run`。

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

五个项目模板的鸿蒙源文件位于 `templates/expo-template-*/harmony-app/`。额外的电量示例位于 `templates/expo-template-blank/harmony-examples/battery/`。原生宿主共用 `templates/expo-template-bare-minimum/harmony/`。应用包名、名称、版本和启动颜色由 `template-files/harmony-paths.json` 指定的模板生成。使用应用自己的签名文件。

每个官方模板均生成独立的 `@expo-rnoh/expo-template-*` npm 包。本地 SDK 优先读取经过校验的对应模板归档。未指定 SDK 目录时，CLI 使用同一来源生成的内置文件。两种方式均支持 `--template tabs` 和 `--template @expo-rnoh/expo-template-tabs` 等名称。原 Expo 的模板包排除鸿蒙目录。

## 模板与选项

| 选项 | 作用 |
| --- | --- |
| `--harmony` | 显式选择鸿蒙，省略时默认使用鸿蒙 |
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

`-t` 不带模板名时可交互选择。鸿蒙 CLI 固定使用 SDK 57，可以使用 `blank@57` 和 `expo-template-tabs@sdk-57` 等别名。不提供 SDK 目录时使用已锁定的 npm 别名，需注册表中已有相应版本。本地发行包无需预先发布。

## 生成与运行

准备 Node.js、pnpm 10.28.2、DevEco Studio、ohpm、hvigorw、hdc 和相应的 SDK。使用项目的 `packageManager` 版本。CLI 安装时跳过第三方生命周期脚本。使用 `--no-install` 后可执行 `pnpm install --ignore-scripts`。

- `pnpm exec expo prebuild -p harmony` 生成模块注册、JS 资源和 OHPM 依赖。可在 DevEco Studio 打开应用的 `harmony/`。纯鸿蒙项目也可执行 `pnpm exec expo prebuild`，混合项目需显式指定平台。
- `--no-install` 复用已安装的 JS 依赖，跳过 JS 打包与 OHPM 安装。`--clean` 将已托管的旧工程备份到 `.expo/harmony-backup-*/harmony/`，生成失败时恢复。未托管的现有工程不会被接管。
- `pnpm run build:harmony` 构建未签名调试包，输出在 `harmony/entry/build/default/outputs/default/`。
- `pnpm run harmony` 使用项目签名构建，在单台已连接的设备上原位安装并启动。使用 `signing/signing-config.json5` 或设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`。签名文件由应用自行提供，不包含在模板里。
- `pnpm start` 启动 Metro。需要开发服务器连接时，创建项目时加上 `--dev-client`。

`harmony/.expo-rnoh-generated` 表示该目录由工具管理。重新准备或构建会更新自动生成的文件。把业务逻辑、配置和自定义模块保留在托管工程之外。没有标识文件的现有项目仍使用 `.expo/harmony-host`。

## 在源码工作区验证

```sh
cd packages/create-expo
npm run build:prod
npm run test:harmony
node bin/create-expo.js --help
```

在仓库根目录运行 `node tools/harmony/pack.cjs create-expo @expo/cli` 可刷新已有发行包中的脚手架和宿主工具。首次创建完整发行包时执行 `node tools/harmony/pack.cjs`。使用 `node tools/harmony/verify-release.cjs` 复核打包内容。
