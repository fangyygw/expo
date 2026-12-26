# create-expo 鸿蒙脚手架验收

2026-12-15 使用 SDK 57 的应用脚手架 在仓库外生成默认模板，安装依赖并运行预构建。加入配置插件、内联 ArkTS 类及脚手架生成的 sample-clock 后，独立 HAR 和未签名 HAP 均编译成功。另用 RNOH 测试项目核对了环境诊断、SDK 安装、构建参数以及补丁生成和重新应用。

## 合并后的 Expo CLI

已用 141 个包的本地发行清单在仓库外创建默认工程，无需单独安装鸿蒙构建工具。使用 `npx expo build:harmony --module my-sensor` 生成本地模块的 release HAR，`npx expo prebuild -p harmony` 写入模块注册表，`npx expo build:harmony --build-cache` 编译了包含该模块的未签名 HAP。新工程类型检查和依赖检查均通过。

工作区内以 `npx expo run:harmony --reset-cache` 启动 expo-example 普通签名包，设备显示 92 个入口，系统返回及左右边缘返回通过。最新结果见 [真机记录](DEVICE.md)。

## 发布命令与模板来源

`npx create-expo-oh my-app` 默认加载内置的 `@expo-rnoh/expo-template-default`，`-t tabs` 对应 `@expo-rnoh/expo-template-tabs`。`npx create-expo-module-oh` 在 Expo 应用内先询问创建本地模块还是独立库，在应用外直接创建独立库。可用 `--local my-module` 或 `--standalone my-module` 指定模式。两种模式都使用内置的 `@expo-rnoh/expo-module-template`，默认生成 Android、iOS 和 HarmonyOS 源码。

已用两个本地 npm 归档在仓库外测试上述命令。创建默认工程后，在其中用 `npx create-expo-module-oh --local my-sensor` 生成模块。应用类型检查和 `npx expo install --check` 均通过，`pnpm exec expo build:harmony --module my-sensor` 生成 release HAR。预构建后，宿主 `ExpoModulesProvider.ets` 导入并注册了 `MySensorModule`。另外验证了独立模块创建、模板损坏和作用域不匹配时停止创建。此次使用本地归档，未发布到公共注册表。

## 独立工程复测

从仓库外的发行目录直接执行本地 `create-expo-oh-5.0.5-oh.1.tgz`，创建默认 Router 项目 HarmonyStarter。使用隔离的 npm 配置和 pnpm 10.28.2 的本地缓存，完成依赖安装、预构建、类型检查和 `npx expo install --check`。签名构建通过 `EXPO_HARMONY_SIGNING_CONFIG_FILE` 引用示例已有的配置。

用同一应用标识原位安装后，`python3 tools/harmony/starter-device.py HarmonyStarter` 核对首页、计数 0 到 1、详情页、左边缘返回、计数保留和进程未重启。测试包 SHA-256 为 `2f000fac39a5c2df3e6d1135126b2e535e7a69be9d939bbbf1caeca7efbab911`。随后已原位恢复 expo-example。此次使用本地发行包，不包含从公开 npm 注册表首次下载的验收。

## 早期构建记录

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

若要测试其他模板，可使用 `--template tabs`、`blank`、`blank-typescript`、`bare-minimum`、`battery`。默认模板为 `default`，也接受 `harmony`。需要开发选择页时加 `--dev-client`。使用 `pnpm run harmony` 自动选择真机或免签模拟器。首次真机运行可按提示配置华为调试签名。

## 验证边界

其余模板完成了预构建，未逐个签名安装。手机与远程 Metro 的热更新、任意第三方示例或旧版 Expo 模板的迁移未在本轮验收。CLI 和 SDK 尚未上传公共注册表。
