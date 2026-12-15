# Expo SDK 57 · Android、iOS、HarmonyOS

本目录是本地候选发行包，尚未上传 npm 或 OHPM。包含 139 个作用域内的 npm 包和 2 个独立脚手架包，其中 84 个原生包分别附有 release HAR。默认作用域 `@expo-rnoh` 是本地构建标识，不代表已取得公共注册表的发布权限。

除两个脚手架以外，鸿蒙发行包统一使用 `@expo-rnoh` 作用域。上游的 `@expo/config` 对应 `@expo-rnoh/config`。鸿蒙版本保留本仓库包的基线，例如 `expo-video` 对应 `@expo-rnoh/expo-video@57.0.5-oh.1`。当前 DevEco Studio 的 Hvigor 在编译时会对这一预发布版本格式发出 SemVer 警告。本次已验证通过 npm 包内嵌本地 HAR 构建，未验证 OHPM 上架。

两个脚手架分别以 `create-expo-oh` 和 `create-expo-module-oh` 发布。发行目录 `cli/` 中的副本与 `npm/` 中的对应归档字节相同，每个包只需发布一次。校验信息见 `cli/manifest.json` 和 `cli/module-manifest.json`。发布后使用 `npx create-expo-oh my-app` 创建应用，使用 `npx create-expo-module-oh` 创建模块。应用内可选本地模块或独立库，应用外默认创建独立库。两个脚手架均内置三端模板，模板名无需手写作用域。

进入项目后直接使用 `npx expo start`、`npx expo prebuild`、`npx expo run:harmony`、`npx expo install expo-video`、`npx expo install --check` 和 `npx expo install --fix`。真机运行依赖签名和已连接的设备。安装和检查从项目安装的 `expo/bundledNativeModules.json` 读取鸿蒙版本，不会从 Expo 上游接口覆盖这些版本。工作区保留 workspace 链接，本地发行包保留 file 路径，注册表模式写入 npm 别名。

构建、预构建、安装和启动由 `@expo-rnoh/cli` 提供。升级原先的应用时，更新 `@expo/cli` 别名并清理旧版构建工具的依赖与 pnpm 覆盖项。应用构建脚本使用 `expo build:harmony`，单个原生模块使用 `expo build:harmony --module <模块名>`。

## 更新修复版

在 npm 项目中，`npx expo install --check` 查询已安装的 SDK 包，`npx expo install --fix` 应用同一上游版本的较新 `-oh.N` 修复并修复不匹配的依赖。执行 `npx expo install expo-video` 可以单独安装或升级视频库。请提交更新后的应用清单和锁文件，原生包升级后重新编译应用。通过本地 SDK 创建的项目继续使用校验过的本地归档。

## 在 SDK 仓库外试用

保留整个目录，进入本目录后运行以下命令。环境需要 Node.js、pnpm 10.28.2、DevEco Studio、`ohpm` 和 `hvigorw`。请设置 `DEVECO_SDK_HOME`。首次安装还要从注册表下载常规第三方依赖。

```sh
node create-expo.cjs ../my-app --bundle-name com.example.myapp
cd ../my-app
pnpm run build:harmony
```

入口会校验并执行 `create-expo-oh` 的本地 npm 包，默认生成带原生页面栈的 Router 应用。可指定 `--template tabs`、`blank`、`blank-typescript`、`bare-minimum` 或 `battery`。使用 `--no-install` 后再执行 `pnpm install --ignore-scripts` 和 `pnpm run prebuild:harmony`。保留 SDK 目录供本地相对路径引用。原电量示例命令 `node create-example.cjs ../battery-example` 仍可用。

`pnpm run prebuild:harmony` 会把自动链接代码、JS 和 OHPM 依赖准备到 `harmony/`，可以用 DevEco Studio 打开。该目录由标识文件 `.expo-rnoh-generated` 管理，重新构建会更新模板文件。普通未托管项目继续使用 `.expo/harmony-host`。

应用会从当前目录加载本地 npm 包，并通过 RNOH 0.86.2 构建 ARM64 HAP。默认不签名。提供应用自己的 `signing/signing-config.json5` 后可执行 `pnpm exec expo build:harmony --sign`。请勿分发签名配置、证书或私钥。单独重编一个已安装的原生模块可用 `pnpm exec expo build:harmony --module expo-battery`。重编结果位于应用的 `.expo/harmony-modules/expo_battery/library.har`，下次构建会优先使用该产物。移走该产物即可重新使用 npm 包内的 HAR。

脚手架的测试范围和真机操作记录见 [create-expo 验收](CREATE_EXPO.md)。

## 模板与原生工程

五个应用模板共用三端配置。在项目中运行 `pnpm android`、`pnpm ios` 或 `pnpm harmony` 启动对应平台。使用 `npx expo prebuild --no-install` 可以先生成三端工程。只有 `bare-minimum` 在创建时就包含 Android 和 iOS 工程，其他模板从 SDK 自带的 `expo/template.tgz` 生成。保留项目中的 `.pnpmfile.cjs`，确保鸿蒙动画库的 JS 与 HAR 版本一致。

五个模板独立打包为 `@expo-rnoh/expo-template-default`、`expo-template-tabs`、`expo-template-blank`、`expo-template-blank-typescript` 和 `expo-template-bare-minimum`，均使用相同的 `@expo-rnoh` 作用域。CLI 校验后读取所选的本地模板包。电量示例是额外的内置示例。

安装依赖后，在应用目录执行 `pnpm exec expo prebuild -p harmony`。纯鸿蒙项目也支持不指定平台。加 `--no-install` 可跳过 Metro 和 OHPM。`--clean` 会备份已托管的原工程并重新生成。已有的非托管工程会受到保护。仅使用原生模板和公开应用配置，不读取 Expo Go 的密钥文件。

## 开发与设备运行

`pnpm run harmony` 优先在已连接的真机上运行，未连接真机时自动选择或启动兼容的 DevEco 模拟器。可加 `--device` 选择目标。模拟器免签安装，真机优先读取环境变量指定的配置、DevEco 工程签名或项目私有签名，首次调试也可在终端选择通过华为生成签名。开发模式启动 Metro，通过 hdc 反向转发连接。编译安装后保持终端运行，保存 JS 或 TS 文件即可快速刷新。默认从 8081 起寻找空闲端口，避免复用 Android 的 Metro。可用 `--port 8082` 指定端口，或用 `--no-bundler --port 8082` 连接已运行的鸿蒙 Metro。按 Ctrl+C 结束服务。需要离线运行时用 `pnpm run harmony --variant release --no-bundler`。这会将生产 JS 打进原生 Release HAP，安装启动后命令退出。使用 `--dev-client` 生成带项目选择页的开发版，需要安装 `expo-dev-client`、`expo-dev-launcher`、`expo-dev-menu-interface` 和 `@expo/log-box`。可以选择内置应用，也可以连接受信任的 Metro 主机。默认请求 Expo 虚拟入口的 Harmony bundle。开发版跳过远端更新加载。

- 更新默认使用内置资源。远程部署需要 HTTPS、匹配的运行时版本和签名证书，具体条件见 [更新说明](UPDATES.md)。
- 后台定位和 Push Kit 需要显式配置。工作调度扩展在没有 JS 运行时时持久化待处理事件，业务回调要等运行时恢复。详见[后台与通知](BACKGROUND.md)。
- 普通应用无需携带测试探针。发布包不含示例签名、私钥或 HAP。

## Expo Router 的原生栈

使用 `expo-router` 的应用请一并更新 Router、Metro 配置及 `@expo-rnoh/cli`，然后重新构建 HAP。应用的直接依赖需要包含 RNOH 的 Screens 和安全区适配包。真机示例使用 `@react-native-ohos/react-native-screens@4.9.1`、`react-native-screens@4.26.2`、`@react-native-ohos/react-native-safe-area-context@5.6.5`、`react-native-safe-area-context@5.6.2`。这些版本与适配包声明的部分 peer 版本不同，升级时请复测。使用 `expo/metro-config` 的默认配置和 `expo-router` 的 Stack 即可。已有自建宿主还需按工具包的 `rnoh-packages.cjs` 补上内容组件注册，并在入口页转发系统返回。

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

## 模块和开发工具

以下命令在已安装对应工具的 HarmonyOS 项目中运行。使用本地发行目录时，从 `manifest.json` 查找上游名对应的 npm 文件，保留生成项目中的 pnpm 别名。工具包使用 `@expo-rnoh` 作用域，应用侧保留 Expo 的导入路径。

- `expo-env-info --harmony` 输出开发机、SDK 路径、Java、Hvigor、OHPM、hdc 及应用的依赖版本。`expo-doctor --harmony` 检查缺失和版本不匹配的依赖。
- `install-expo-modules --harmony --sdk-dir /path/to/harmony-release --dry-run` 预览 RNOH 工程的依赖和脚本变更。移除 `--dry-run` 后会备份原始 package.json，写入 pnpm 配置，缺少 Metro 配置时添加示例配置。已有自定义配置需要保留 Expo 的解析器。应用需要设置 `expo.harmony.bundleName` 并注册主入口。已有手写的原生工程不会被自动重写为 Expo 工程。
- `npx create-expo-module-oh sample-clock --local` 生成单层本地模块，ArkTS 位于 `modules/sample-clock/harmony/src/main/ets/`。运行 `pnpm run harmony` 时，CLI 将最新源码同步到 `.expo/harmony-local/`，使用宿主 Hvigor 工程编译。旧版嵌套目录和独立库继续使用 `harmony/library/`。单独导出 HAR 时运行 `expo build:harmony --module sample-clock`。若已安装 expo-module-scripts，也可以用 `expo-module harmony sample-clock`。
- `expo build:harmony --build-cache` 在预构建、Metro 与 OHPM 之后缓存未签名的 HAP。构建变体、SDK 路径、工具版本、工程文件、本地库源码或 HAR 变化会改变缓存键。加上 `--reset-cache` 可强制重建。签名构建不能复用该缓存。
- 将 `["expo-build-properties", {"harmony":{"compatibleSdkVersion":"6.0.1(21)","targetSdkVersion":"6.1.1(24)"}}]` 添加到 `expo.plugins` 可以设置构建版本。
- 将 `patch-project` 加入配置插件后，运行 `patch-project --platform harmony` 生成 `cng-patches/harmony.patch`。比较范围为 AppScope 与 entry/src/main，排除 rawfile、签名和构建文件。重新预构建时自动应用。
- `expo-test-runner --harmony --report results.json --expected 275` 检查当前示例的逐项报告。用 `--bundle <应用标识> --session <本次执行标识>` 可收集按示例日志格式输出的真机断言。报告校验本身不启动用例。
- `create-expo-nightly my-app --sdk-dir /path/to/harmony-release` 使用指定的配套 SDK 快照。不会单独下载未经 RNOH 兼容性验证的 React Native nightly。

## 本轮验证边界

签名测试包中的用例数、已执行的断言及未验证场景见 [真机记录](DEVICE.md)，源码比对线索见 [逐包核对表](PARITY.md)。本轮检查包含目录覆盖、只读资源、图像缓存、哈希、视频提帧、播放会话、共享对象和任务投递回执。系统数据检查仅使用合成快照及非法输入，没有读写真实通讯录、日历或媒体库。自动检查不等同于目检、权限交互或厂商服务联调。

音视频播放器可以接入 AVSession。要在后台持续播放，需要在项目中启用 `expo.harmony.backgroundAudio` 并重新构建，在应用中设置 `shouldPlayInBackground` 或视频播放器的 `staysActiveInBackground`。前台会话测试不覆盖锁屏、持续任务到期和系统音频焦点的切换。

SQLite 使用本地引擎。显式设置 `libSQLOptions.remoteOnly: true` 可通过异步 API 连接 libSQL 的 [HTTP 接口](https://docs.turso.tech/sdk/http/reference)。客户端先探测 [Hrana 3](https://github.com/tursodatabase/libsql/blob/main/docs/HRANA_3_SPEC.md)，支持时读取服务端事务状态。仅支持 v2 时按显式 BEGIN 和 COMMIT 等命令估算，保存点和复杂脚本可能不准确。本轮使用本地协议替身与 SQLite 测试参数、结果、事务和错误，没有连接外部数据库。仅支持 libsql 和 HTTPS 地址，远程模式不支持同步方法、嵌入式副本同步、会话和本地变更监听。认证信息不要写入应用源码或日志。

媒体收藏写入、系统日程编辑页需要 API 26。通讯录选取的复合字段在鸿蒙上按内容和重复项序号生成子项标识，修改字段后需重新获取子项。支持修改已有相册的成员，未提供用户相册的创建和删除。

Apple 登录在鸿蒙返回不可用。Swift JSI 绑定和 CocoaPods 安装工具不随鸿蒙发行包交付。开发机仍可用上游 plist 与 osascript 工具。
