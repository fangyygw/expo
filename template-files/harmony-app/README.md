# Expo SDK 57 · Android、iOS、HarmonyOS

使用 Node.js 22.13+ 和 pnpm 10.28.2。Android 需要 Android SDK 和 JDK，iOS 需要 macOS、Xcode 和 CocoaPods。鸿蒙需要 DevEco Studio。将 ohpm、hvigorw、hdc 加入 PATH，按本机安装路径设置 DEVECO_SDK_HOME。

通过 `npx expo install expo-video` 安装三端 SDK 模块，代码中仍然从 `expo-video` 导入。`npx expo-doctor` 检查开发环境与依赖。

## 更新依赖

保留并提交 `pnpm-lock.yaml`。执行 `npx expo install --check` 可查看已安装的 SDK 依赖有哪些兼容修复，执行 `npx expo install --fix` 才会应用这些更新并修复其他不匹配的依赖。只更新视频库时执行 `npx expo install expo-video`。例如 `57.0.5-oh.1` 可以升级到 `57.0.5-oh.2`。自动检查不会把它升级到 `57.0.6-oh.1`。更新原生库后需要重新编译应用。

本地 SDK 归档、工作区和 `EXPO_OFFLINE=1` 模式不查询 npm 上的修复版。请通过更新本地 SDK 或工作区升级这些依赖。

## 构建与运行

1. 如果创建时跳过安装，执行 `pnpm install --ignore-scripts`。本地 SDK 模式下，package.json 使用相对路径引用发行目录里的 npm 包。移动项目时请保留相对位置。
2. 用 `pnpm android` 和 `pnpm ios` 编译并运行对应平台。需要重新生成工程时用 `npx expo prebuild -p android` 或 `npx expo prebuild -p ios`。
3. 执行 `npx expo prebuild -p harmony` 自动链接鸿蒙模块、打包 JS 并安装 OHPM 依赖。可在 DevEco Studio 打开生成的 harmony 目录。生成器会重新写入宿主模板，请把应用代码、配置和自定义模块保留在该目录外。
4. 执行 `pnpm run build:harmony` 生成未签名调试 HAP。应用名和包名在 app.json 里设置。
5. 执行 `pnpm run harmony`。有真机优先用真机。未连接真机时会复用或启动 DevEco 中已配置的 ARM64 模拟器，模拟器无需签名。首次使用可在 DevEco Studio 的 Device Manager 中创建 API 21 或更高版本的手机模拟器。运行 `pnpm run harmony --device` 可手动选择，也可以在后面指定名称，例如 `--device "Pura 90"`。

## 真机调试签名

首次调试时，按终端提示选择通过华为配置签名。CLI 优先使用本机的 `devecocli`，缺少时经确认通过 npm 按需调用官方 DevEco CLI。按提示登录华为开发者账号并授权设备注册。自动生成的调试配置保存在 `.expo/harmony-signing/<bundleName>/`，仅用于本应用的调试构建。

已有签名时可直接使用。在 DevEco Studio 中打开 `harmony/`，选择 File → Project Structure → Signing Configs，为 default 产品开启自动签名并保存，CLI 会读取 `harmony/build-profile.json5`。原有的 `signing/signing-config.json5` 也可继续使用。CI 可将 `EXPO_HARMONY_SIGNING_CONFIG_FILE` 指向包含 `app.signingConfigs` 的私有 JSON5 文件，材料路径相对于配置文件。显式环境变量优先。正式发布请单独配置发行签名。

不要提交签名材料或带有签名密钥的配置文件。更换设备、包名或遇到证书过期时，需在华为开发者账号中重新配置。

## 开发与离线运行

安装后保持终端中的 Metro 运行，修改并保存 JS 或 TS 代码即可触发 Fast Refresh。修改原生代码后需要重新构建。通过 `pnpm run harmony --port 8082` 指定端口，或通过 `pnpm run harmony --variant release --no-bundler` 安装不依赖 Metro 的原生 Release 版本。

使用 `npx create-expo-module-oh --local my-sensor` 创建本地库。在 `modules/my-sensor/harmony/src/main/ets/` 编辑 ArkTS，修改后重新运行 `pnpm run harmony`。CLI 自动将源码同步到 `.expo/harmony-local/`，与应用一起编译，无需手动打 HAR。需要用 DevEco Studio 直接编辑模块时，先执行 `npx expo prebuild -p harmony`。

默认 `npx expo prebuild` 处理配置中启用的三个平台。请保留 `.pnpmfile.cjs`，它让鸿蒙动画组件使用与 HAR 匹配的 Reanimated 和 Worklets，Android 与 iOS 使用 SDK 57 对应的版本。

使用开发客户端模板时，`npx expo start` 启动 Metro。打开应用后可选择内置项目或输入受信任且设备可访问的 Metro 主机和端口。
