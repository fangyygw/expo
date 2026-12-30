# @expo-rnoh/inline-modules

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/inline-modules)

为 HarmonyOS 上的 React Native / Expo 项目提供 `@expo/inline-modules` 的 HarmonyOS 伴生实现（Node.js 构建期差异层），在保留上游 iOS `updateXcodeProject` 能力的基础上，新增 `updateHarmonyProject` 用于扫描应用内联 ArkTS Expo 模块并将其自动复制与注册到 HarmonyOS 宿主工程的 `ExpoModulesProvider.ets`，与官方 `@expo/inline-modules` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/inline-modules@0.1.10`，当前伴生包版本 `0.1.10-oh.4`）。本包为纯 Node.js 构建/预构建工具包，不包含原生 HAR 产物，也没有端上 JS 运行时 API。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。在执行 `expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，Expo CLI 会自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

### 在 `app.json` 中启用内联模块

在项目配置中通过 `expo.experiments.inlineModules.watchedDirectories` 声明包含内联 ArkTS 原生模块（`.ets` 文件）的目录：

```json
{
  "expo": {
    "experiments": {
      "inlineModules": {
        "watchedDirectories": ["./native"]
      }
    }
  }
}
```

执行 `expo run:harmony` 或准备 HarmonyOS 宿主工程时，Expo CLI 会在 `expo-modules-autolinking` 生成 `harmony/entry/src/main/ets/ExpoModulesProvider.ets` 之后自动调用 `updateHarmonyProject`，将匹配目录中的 `.ets` 源码同步至 `ExpoInline/` 并注册导出的 `Module` / `ExpoModule` 子类。

### 在 Node.js 构建脚本中调用

```ts
import { updateHarmonyProject, updateXcodeProject } from '@expo/inline-modules';
```

## API 对照表

本伴生包通过 `overlay/src/index.ts`（编译输出至 `overlay/build/index.js`）透传上游导出，并扩展提供 HarmonyOS 项目更新函数。

### Node API

| 函数 | 签名 | 平台与真实行为 |
| --- | --- | --- |
| `updateHarmonyProject` | `({ projectRoot, etsRoot, watchedDirectories }: { projectRoot: string; etsRoot: string; watchedDirectories: string[] }) => void` | ✅ **HarmonyOS 新增扩展**（同步函数）。应在 autolinking 生成全新的 `ExpoModulesProvider.ets` 后调用：递归扫描 `watchedDirectories` 下的 `.ets` 文件并识别导出的 `Module` / `ExpoModule` 子类；若存在模块类，将扫描到的 `.ets` 文件复制到 `${etsRoot}/ExpoInline/<relative>`，并自动向 `${etsRoot}/ExpoModulesProvider.ets` 注入对应的 `import` 语句与 `new <ClassName>(context)` 实例注册。若未发现任何模块类则直接返回，不改动工程文件。 |
| `updateXcodeProject` | `(projectRoot: string, inlineModulesXcodeParams: InlineModulesXcodeParams) => Promise<void>` | 沿用上游实现（iOS 专用）。将监听目录作为 `PBXFileSystemSynchronizedRootGroups` 写入 iOS `.pbxproj` 工程文件。 |

#### `updateHarmonyProject` 扫描与注入细则

- **目录遍历**：按文件名字典序递归访问 `watchedDirectories`（自动去重），跳过 `node_modules`、`oh_modules`、`build`、`harmony` 以及所有以 `.` 开头的隐藏目录/文件。
- **模块类识别**：使用正则 `/^\s*export\s+class\s+(\w+)\s+extends\s+(?:Expo)?Module\b/gm` 匹配所有导出的 ArkTS 模块类。
- **注入方式**：在 `${etsRoot}/ExpoModulesProvider.ets` 顶部追加 `import { <Name> } from './ExpoInline/<relativeWithoutExt>';`，并在唯一锚点 `'    return ['` 之后插入 `      new <Name>(context),`。

### Types

| 类型名 | 定义 | 说明 |
| --- | --- | --- |
| `InlineModulesXcodeParams` | `{ watchedDirectories: string[]; xcodeProjectTargets?: string[]; name: string }` | 上游透传的 iOS `updateXcodeProject` 入参类型。 |

### `updateHarmonyProject` 校验与异常说明

| 异常消息前缀 / 内容 | 触发场景 |
| --- | --- |
| `Expected an inline module directory inside the app: <dir>` | `watchedDirectories` 经 `realpathSync` 解析后越出 `projectRoot`，或等于/包含 `etsRoot`。 |
| `Invalid inline module path: <relative>` | `.ets` 文件相对 `projectRoot` 的路径包含 `[\w./-]` 之外的非法字符。 |
| `Duplicate Harmony module class: <name>` | 内联模块类名与 `ExpoModulesProvider.ets` 中已注册的模块（`new <Name>(context)`）或其他内联模块类名冲突。 |
| `Unexpected ExpoModulesProvider format` | `ExpoModulesProvider.ets` 中未能唯一匹配到注入锚点 `'    return ['`。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
