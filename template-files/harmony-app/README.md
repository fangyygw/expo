# Expo SDK 57 · HarmonyOS

使用 Node.js 22.13+、pnpm 10.28.2 和 DevEco Studio。将 ohpm、hvigorw、hdc 加入 PATH，按本机安装路径设置 DEVECO_SDK_HOME。

1. 如果创建时跳过安装，执行 `pnpm install --ignore-scripts`。本地 SDK 模式下，package.json 使用相对路径引用发行目录里的 npm 包。移动项目时请保留相对位置。
2. 执行 `pnpm run prebuild:harmony` 自动链接模块、打包 JS 并安装 OHPM 依赖。可在 DevEco Studio 打开生成的 harmony 目录。生成器会重新写入宿主模板，请把应用代码、配置和自定义模块保留在该目录外。
3. 执行 `pnpm run build:harmony` 生成未签名调试 HAP。应用名和包名在 app.json 里设置。
4. 真机运行时，用应用自己的签名配置文件设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`，或提供项目下的 `signing/signing-config.json5`。配置需包含 DevEco 的 app.signingConfigs，证书、私钥及描述文件路径相对该配置文件解析。仅连接一台目标设备并执行 `pnpm run harmony`，将以相同包名覆盖安装。请勿提交或分享签名文件。

使用开发客户端模板时，`pnpm start` 启动 Metro。打开应用后可选择内置项目或输入受信任且设备可访问的 Metro 主机和端口。
