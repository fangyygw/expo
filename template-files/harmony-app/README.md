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
5. 鸿蒙真机运行时，用应用自己的签名配置文件设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`，或提供项目下的 `signing/signing-config.json5`。配置需包含 DevEco 的 app.signingConfigs，证书、私钥及描述文件路径相对该配置文件解析。仅连接一台目标设备并执行 `npx expo run:harmony`，将以相同包名覆盖安装。请勿提交或分享签名文件。

默认 `npx expo prebuild` 处理配置中启用的三个平台。请保留 `.pnpmfile.cjs`，它让鸿蒙动画组件使用与 HAR 匹配的 Reanimated 和 Worklets，Android 与 iOS 使用 SDK 57 对应的版本。

使用开发客户端模板时，`npx expo start` 启动 Metro。打开应用后可选择内置项目或输入受信任且设备可访问的 Metro 主机和端口。
