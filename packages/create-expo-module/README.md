# create-expo-module-oh

为 Expo SDK 57 创建一个同时支持 Android、iOS 和 HarmonyOS 的原生模块。

```sh
npx create-expo-module-oh
```

在 Expo 应用根目录或子目录运行时，先选择模块类型。

- **Local module** 在应用的 `modules/<模块名>/` 中生成代码，使用宿主应用的依赖和构建环境。自定义目录读取应用 `package.json` 中的 `expo.autolinking.nativeModulesDir`。
- **Standalone module** 在当前目录下创建可独立发布的 npm 库，默认附带 `example/` 应用。

在 Expo 应用外运行时，直接进入独立库创建流程。已被现有 pnpm workspace 匹配的独立库使用该 workspace 的配置。两种模式默认都勾选 Android、iOS 和 HarmonyOS。按空格可以切换平台，按回车确认。iOS 在 `expo-module.config.json` 中使用 Expo 的 `apple` 标识。

## 指定模式

```sh
npx create-expo-module-oh --local my-sensor
npx create-expo-module-oh --standalone my-sensor
```

`--barrel` 为本地模块额外生成根目录的 `index.ts`。

`--yes` 跳过交互，默认在应用内创建本地模块，在应用外创建独立库。可加 `--no-install` 跳过依赖安装和预构建，`--no-git` 跳过 Git 初始化，`--no-example` 跳过独立库的示例应用。用 `--full-example` 加入常量、函数、事件、原生视图和共享对象示例。

## 验证模块

生成的 `android/` 包含 Kotlin 实现，`ios/` 包含 Swift 实现和 Podspec。本地模块的 `harmony/` 只有一层，直接在 `harmony/src/main/ets/MySensorModule.ets` 编辑 ArkTS。三端共用 TypeScript 接口。在应用根目录的入口文件中引用本地模块。

```ts
import MySensor from './modules/my-sensor';

const message = await MySensor.helloAsync();
```

本地模块会随应用编译。修改 Kotlin、Swift 或 ArkTS 后，重新运行对应平台的应用命令。独立库的 `example/package.json` 通过 `expo.autolinking.nativeModulesDir` 指向父库，Metro 直接加载父库的 TypeScript 源码。macOS 上选择 iOS 会自动安装 Pods 并生成 Xcode workspace。

`pnpm run harmony` 会自动发现新旧目录。新版单层模块的源码在构建时同步到应用的 `.expo/harmony-local/`，与应用一起编译。请在 `modules/` 下编辑源文件。需要在 DevEco Studio 直接编辑时，先运行 `npx expo prebuild -p harmony`，此时 IDE 可在模块内生成已忽略的构建文件。

只有需要单独导出本地模块的 HAR 时，才在应用根目录运行 `npx expo build:harmony --module my-sensor`。产物位于模块的 `harmony/build/default/outputs/default/`。独立库保留完整的 `harmony/library/` 工程，在库根目录运行 `pnpm run build:harmony`。这两条命令需要 DevEco 的 `ohpm` 和 `hvigorw`。

## 为旧模块补平台

如果旧版脚手架生成的模块只有 `harmony/`，在模块根目录运行以下命令补充 Android 和 iOS 骨架。

```sh
npx create-expo-module-oh add-platform-support --platform android ios
```

命令保留已有的鸿蒙实现和 JS 入口。已自行添加的业务逻辑需要在新平台分别实现。

脚手架打包时内置工作区的 `@expo-rnoh/expo-module-template`。正常使用无需指定模板名或作用域。
