# create-expo-oh

从 Expo SDK 57 官方模板创建支持 Android、iOS 和 HarmonyOS 的应用。

```sh
npx create-expo-oh@latest my-app
cd my-app
npm run harmony
```

使用 pnpm 时可运行 `pnpm dlx create-expo-oh@latest my-app`，进入项目后执行 `pnpm run harmony`。开发机需要 Node、npm、DevEco Studio 和可用的 HarmonyOS SDK。使用真机时，调试签名需要覆盖应用的 bundleName 和目标设备。

## 选择模板

| 参数 | 内容 |
| --- | --- |
| `-t default` | 默认的 TypeScript 和 Expo Router 工程 |
| `-t tabs` | 两个标签页和一个模态页面 |
| `-t blank`、`-t blank-typescript` | JavaScript 或 TypeScript 空白应用 |
| `-t bare-minimum` | 包含 Android、iOS 和鸿蒙原生工程 |
| `-t battery` | 基于空白模板的电量示例 |
| `--bundle-name com.example.myapp` | 指定鸿蒙应用包名 |
| `--dev-client` | 添加开发客户端 |
| `--no-install` | 离线解包，跳过依赖安装 |
| `--no-git`、`--no-agents-md` | 跳过 Git 初始化、开发助手配置 |
| `--upstream` | 使用原版 Expo 初始化流程 |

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

`--sdk-dir` 优先于 `EXPO_HARMONY_SDK_DIR`。本地模式按 manifest.json 核对归档 SHA-256，写入相对路径依赖和 pnpm overrides。保留发行包目录，移动应用时保持两者的相对位置。首次安装第三方 JS 包、OHPM 依赖仍可能联网。已缓存 JS 依赖时可用 `EXPO_OFFLINE=1` 启动脚手架。
