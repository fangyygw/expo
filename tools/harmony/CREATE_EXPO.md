# create-expo 鸿蒙脚手架验收

2026-12-14 在 macOS 上使用本地 Expo SDK 57 发行包、Node.js 24.23.0、pnpm 10.28.2 和 DevEco Studio 验证。脚手架版本为 `create-expo-rnoh@5.0.5-oh.1`。

## 已执行

| 检查 | 结果 |
| --- | --- |
| 脚手架原有测试 | 15 个套件、113 项单测和 1 个快照通过 |
| 鸿蒙 CLI 黑盒测试 | 19 项通过。覆盖模板选择、离线生成、注册表别名、本地包校验、目录冲突和选项组合 |
| 宿主命令测试 | 18 项通过。覆盖原生工程准备、共享宿主、签名清理和设备选择 |
| 发行包外部项目 | 六种模板均已从打包后的 CLI 生成，安装依赖，执行原生自动链接、Metro 打包和 ohpm install。TypeScript 模板均通过类型检查 |
| 默认 Router 模板 | 构建未签名及签名 HAP，在手机上验证首页、点击计数、详情跳转和边缘滑动返回 |
| 空白 TypeScript 模板与开发客户端 | 构建未签名开发版 HAP，本地 Metro 的鸿蒙开发包请求返回 HTTP 200 |
| npm CLI 压缩包 | 使用 npm exec 离线调用本地 tarball，生成 tabs 项目 |

真机项目名为 HarmonyStarter。启动后显示计数 0，点击加一并进入详情页，使用边缘返回后仍显示计数 1，应用进程未重启。本次沿用示例签名和包名，验证后已原位恢复原有示例包，并核对了 92 个模块的可见首页。签名文件和屏幕截图未放入发行归档。

## 统一模板与 Expo Prebuild

- 五个原始 npm 模板均经离线打包检查。鸿蒙专用文件已排除，Android、iOS 入口保留。
- 五个独立鸿蒙模板包与 CLI 内置模板已逐文件比对。默认 Router 项目从 `@expo-rnoh/expo-template-default` 生成，在仓库外运行预构建、签名构建和真机导航检查。
- Expo CLI 预构建 5 个测试套件共 81 项通过。真实临时工程验证了 `expo prebuild -p harmony`、`--platform harmony` 和纯鸿蒙项目自动选择。验证了 `--clean --no-install` 备份旧工程、按配置生成包名、中文名称、启动颜色，及非托管工程保护。

## 复核方法

在解压出的发行目录运行以下命令。将示例包名替换为测试应用自己的标识。

```sh
node create-expo.cjs ../my-app --bundle-name com.example.myapp
cd ../my-app
pnpm run typecheck
pnpm run build:harmony
```

若要测试其他模板，可使用 `--template tabs`、`blank`、`blank-typescript`、`bare-minimum`、`battery`。默认模板为 `default`，也接受 `harmony`。需要开发选择页时加 `--dev-client`。配置自己的签名后使用 `pnpm run harmony` 安装和启动。

## 验证边界

其余模板完成了预构建，未逐个签名安装。手机与远程 Metro 的热更新、任意第三方示例或旧版 Expo 模板的迁移未在本轮验收。CLI 和 SDK 尚未上传公共注册表。
