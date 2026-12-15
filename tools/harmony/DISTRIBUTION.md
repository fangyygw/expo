# Expo SDK 57 for HarmonyOS

本目录是本地候选发行包，尚未上传 npm 或 OHPM。包含 102 个 npm 包，其中 84 个原生包分别附有 release HAR。默认作用域 `@expo-rnoh` 是本地构建标识，不代表已取得公共注册表的发布权限。

除独立脚手架 `create-expo-rnoh` 外，鸿蒙发行包使用 `@expo-rnoh` 作用域。鸿蒙版本保留本仓库包的基线，例如 `expo-video` 对应 `@expo-rnoh/expo-video@57.0.5-oh.1`。当前 DevEco Studio 的 Hvigor 在编译时会对这一预发布版本格式发出 SemVer 警告。本次已验证通过 npm 包内嵌本地 HAR 构建，未验证 OHPM 上架。

脚手架的 npm 包名是 `create-expo-rnoh`。对应版本发布后，可使用 `npx create-expo-rnoh my-app`。本地发行包使用下方命令，无需先发布。项目内的构建命令为 `expo-rnoh`，平台参数和脚本名仍使用 `harmony`。

## 在 SDK 仓库外试用

保留整个目录，进入本目录后运行以下命令。环境需要 Node.js、pnpm 10.28.2、DevEco Studio、`ohpm` 和 `hvigorw`。请设置 `DEVECO_SDK_HOME`。首次安装还要从注册表下载常规第三方依赖。

```sh
node create-expo.cjs ../my-app --bundle-name com.example.myapp
cd ../my-app
pnpm run build:harmony
```

入口会校验并执行 `create-expo-rnoh` 的本地 npm 包，默认生成带原生页面栈的 Router 应用。可指定 `--template tabs`、`blank`、`blank-typescript`、`bare-minimum` 或 `battery`。使用 `--no-install` 后再执行 `pnpm install --ignore-scripts` 和 `pnpm run prebuild:harmony`。保留 SDK 目录供本地相对路径引用。原电量示例命令 `node create-example.cjs ../battery-example` 仍可用。

`pnpm run prebuild:harmony` 会把自动链接代码、JS 和 OHPM 依赖准备到 `harmony/`，可以用 DevEco Studio 打开。该目录由标识文件 `.expo-rnoh-generated` 管理，重新构建会更新模板文件。普通未托管项目继续使用 `.expo/harmony-host`。

应用会从当前目录加载本地 npm 包，并通过 RNOH 0.86.2 构建 ARM64 HAP。默认不签名。提供应用自己的 `signing/signing-config.json5` 后可执行 `pnpm exec expo-rnoh build --sign`。请勿分发签名配置、证书或私钥。单独重编一个已安装的原生模块可用 `pnpm exec expo-rnoh module expo-battery`。重编结果位于应用的 `.expo/harmony-modules/expo_battery/library.har`，下次构建会优先使用该产物。移走该产物即可重新使用 npm 包内的 HAR。

脚手架的测试范围和真机操作记录见 [create-expo 验收](CREATE_EXPO.md)。

## 模板与原生工程

五个模板独立打包为 `@expo-rnoh/expo-template-default`、`expo-template-tabs`、`expo-template-blank`、`expo-template-blank-typescript` 和 `expo-template-bare-minimum`，均使用相同的 `@expo-rnoh` 作用域。CLI 校验后读取所选的本地模板包。电量示例是额外的内置示例。

安装依赖后，在应用目录执行 `pnpm exec expo prebuild -p harmony`。纯鸿蒙项目也支持不指定平台。加 `--no-install` 可跳过 Metro 和 OHPM。`--clean` 会备份已托管的原工程并重新生成。已有的非托管工程会受到保护。仅使用原生模板和公开应用配置，不读取 Expo Go 的密钥文件。

## 开发与设备运行

已提供签名配置且只连接一台目标设备时，`pnpm exec expo-rnoh run` 会构建、原位安装并启动该应用。使用 `--dev-client` 生成带项目选择页的开发版，需要安装 `expo-dev-client`、`expo-dev-launcher`、`expo-dev-menu-interface` 和 `@expo/log-box`。可以选择内置应用，也可以连接受信任的 Metro 主机。默认请求 Expo 虚拟入口的 Harmony bundle。开发版跳过远端更新加载。

- 更新默认使用内置资源。远程部署需要 HTTPS、匹配的运行时版本和签名证书，具体条件见 [更新说明](UPDATES.md)。
- 后台定位和 Push Kit 需要显式配置。工作调度扩展在没有 JS 运行时时持久化待处理事件，业务回调要等运行时恢复。详见[后台与通知](BACKGROUND.md)。
- 普通应用无需携带测试探针。发布包不含示例签名、私钥或 HAP。

## Expo Router 的原生栈

使用 `expo-router` 的应用请一并更新 Router、Metro 配置及 `harmony-tools`，然后重新构建 HAP。应用的直接依赖需要包含 RNOH 的 Screens 和安全区适配包。真机示例使用 `@react-native-ohos/react-native-screens@4.9.1`、`react-native-screens@4.26.2`、`@react-native-ohos/react-native-safe-area-context@5.6.5`、`react-native-safe-area-context@5.6.2`。这些版本与适配包声明的部分 peer 版本不同，升级时请复测。使用 `expo/metro-config` 的默认配置和 `expo-router` 的 Stack 即可。已有自建宿主还需按工具包的 `rnoh-packages.cjs` 补上内容组件注册，并在入口页转发系统返回。

## 产物

- `npm/` 存放可安装的 tarball。原生包包含 ArkTS 源码、模块工程和 `harmony/library.har`。
- `ohpm/` 存放可直接交给鸿蒙应用的 HAR。依赖版本在 HAR 的 `oh-package.json5` 中，使用本地文件时应把所需的直接和传递依赖都映射到本地 HAR。GL 与 SQLite 的 C++ 引擎由应用构建工具从对应 npm 包一起编译。
- `PUBLIC_API.md` 和 `api-cases.json` 记录声明目录和测试编号。功能执行情况见 `DEVICE.md`。
- `manifest.json` 记录每个包的名称、版本、相对路径和 SHA-256。`aliases.json` 记录发布后的 npm 别名映射。应用代码继续使用原来的 Expo 导入名。

若要对外发布，请先使用有发布权限的 npm 和 OHPM 命名空间，检查版本冲突、许可、公开文件和完整依赖图。若更改 OHPM 作用域，需同步修改 ArkTS 导入、依赖和宿主模板并重新编译。实际发布应先准备基础包，再按依赖发布业务包。当前构建和验包工具不会执行发布。

本次覆盖了原生独立构建、样例应用集成和部分真机行为。与 Android 的功能差距和未执行的用例请查阅随附的 ANDROID.md 与 DEVICE.md。

## URI Scheme 与深链

在应用目录执行 `pnpm exec uri-scheme list --harmony` 查看原生注册。在没有原生目录的纯鸿蒙项目中，命令可以先编辑静态 Expo 配置。使用 `pnpm exec uri-scheme add demo --harmony` 添加协议，或用 `remove` 删除。两者均支持 `--dry-run`。重新构建并安装后，通过 `pnpm exec uri-scheme open 'demo://details' --harmony` 验证设备是否按协议匹配到该应用。目标路由必须存在。

预构建和创建项目共用同一套注册逻辑。平台配置 `expo.harmony.scheme` 优先于 `expo.scheme`，支持字符串和数组。普通预构建保留额外的用户规则。手工修改动态应用配置后请重新生成工程。此 CLI 管理自定义协议，HTTP(S) App Links 的域名验证需单独完成。验收范围见 [URI Scheme 验收](URI_SCHEME.md)。
