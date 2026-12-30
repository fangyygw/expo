# @expo-rnoh/expo-module-scripts

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-module-scripts) | [官方文档](https://docs.expo.dev/modules/overview/)

`@expo-rnoh/expo-module-scripts` 是 Expo 模块开发的统一构建、类型检查、代码规范、单元测试与 HarmonyOS 本地模块构建工具包，统一封装 Babel、TypeScript、ESLint、Jest（关联 `@expo-rnoh/jest-expo`）以及 `expo-module` CLI（配对上游 `expo-module-scripts@56.0.3`，当前版本 `56.0.3-oh.3`）。

## 安装与使用

本包以开发依赖方式安装到 Expo 模块包中（通过 npm 别名保持与上游 `expo-module-scripts` 路径完全兼容）：

```json
{
  "devDependencies": {
    "expo-module-scripts": "npm:@expo-rnoh/expo-module-scripts@56.0.3-oh.3"
  },
  "scripts": {
    "build": "expo-module build",
    "clean": "expo-module clean",
    "lint": "expo-module lint",
    "typecheck": "expo-module typecheck",
    "test": "expo-module test",
    "prepublishOnly": "expo-module prepublishOnly",
    "expo-module": "expo-module"
  }
}
```

> **注意**：不支持在运行时直接 `import` / `require('expo-module-scripts')`（主入口 `index.js` 会主动抛错），请仅通过 `expo-module` 命令行工具以及下方列出的子路径配置预设使用。

### 构建本地 HarmonyOS 模块

在 Expo 应用工程中可使用新增的 `harmony` 子命令编译指定本地鸿蒙模块：

```sh
npx expo-module harmony <module-name>
```

该命令内部调用 `expo build:harmony --module <module-name>` 执行原生模块编译。

### 配置插件与 Jest 示例

在模块根 `tsconfig.json` 中继承 TypeScript 预设，在 `plugin/tsconfig.json` 中继承插件专用预设：

```json
{
  "extends": "expo-module-scripts/tsconfig.plugin",
  "compilerOptions": {
    "outDir": "build",
    "rootDir": "src"
  },
  "include": ["./src"],
  "exclude": ["**/__mocks__/*", "**/__tests__/*"]
}
```

在 `package.json` 或 `jest.config.js` 中启用 Jest 预设（底层使用 `@expo-rnoh/jest-expo` 与 `ts-jest`）：

```json
{
  "jest": {
    "preset": "expo-module-scripts"
  }
}
```

若模块同时包含 `src` 与 `plugin` / `cli` / `utils` 等子目录测试，可在 `jest.config.js` 中使用复合预设：

```js
module.exports = require('expo-module-scripts/createCompositeJestPreset')(__dirname, ['plugin']);
```

## API / 命令 / 配置对照表

### `expo-module` CLI 子命令

| 命令 | 参数 / 子目标 | 说明 |
| --- | --- | --- |
| `expo-module harmony <name>` | `<name>`（必填） | **HarmonyOS 新增命令**：调用 `expo build:harmony --module <name>` 构建当前 Expo 应用中的本地 HarmonyOS 模块 |
| `expo-module configure` | — | 生成或同步标准模块配置文件（`README.md`、`tsconfig.json`、`.eslintrc.js`、`.npmignore`、`babel.config.js`；存在且含 `@generated` 标记时同步 `eslint.config.js` 与 `scripts/with-node.sh`） |
| `expo-module readme` | — | 按 `package.json` 与平台目录自动生成默认 `README.md`（若已存在则不覆盖） |
| `expo-module typecheck` | 透传 `tsc` 参数 | 执行 `tsc --noEmit` 进行类型检查；非 CI 交互式终端下自动附加 `--watch` |
| `expo-module build` | `[plugin \| cli \| utils \| scripts \| shared]` | 调用 `tsc` 编译源码；指定子目标时查找 `<target>/tsconfig.json` 并执行 `tsc --build` |
| `expo-module lint` | `[plugin \| cli \| utils \| scripts \| shared]` | 调用 ESLint 检查 `src` 或 `<target>/src`（包含禁止引入 `fbjs` 等规则） |
| `expo-module test` | `[plugin \| cli \| utils \| scripts]` | 调用 Jest 运行单元测试；指定子目标时自动切换 `--rootDir` 与 `<target>/jest.config.js`（或 `jest-preset-<target>.js`） |
| `expo-module clean` | `[dir]` | 删除 `build/` 目录，或删除 `<dir>/build/`（如 `expo-module clean plugin`） |
| `expo-module prepare` | — | npm 生命周期占位脚本（现为空操作并提示手动执行 `expo-module configure`） |
| `expo-module prepublishOnly` | — | 设置 `EXPO_NONINTERACTIVE=1` 后依次执行 `clean` 与 `build` |
| `expo-module babel` | 透传参数 | 按当前包管理器（`yarn` / `pnpm` / `bunx` / `npx`）执行 Babel CLI |
| `expo-module eslint` | 透传参数 | 按当前包管理器执行 ESLint |
| `expo-module jest` | 透传参数 | 按当前包管理器执行 Jest |
| `expo-module tsc` | 透传参数 | 按当前包管理器执行 TypeScript 编译器 `tsc` |

### 导出预设与配置文件（`package.json#exports`）

| 导出子路径 | 类别 | 说明 |
| --- | --- | --- |
| `expo-module-scripts/tsconfig.base` | TypeScript | 模块源码基础 TSConfig（`moduleResolution: "bundler"`、`strict: true`、输出 `.d.ts` 与 source map） |
| `expo-module-scripts/tsconfig.node` | TypeScript | Node.js 目标 TSConfig（`target: "es2022"`、`module: "nodenext"`、`moduleResolution: "node16"`） |
| `expo-module-scripts/tsconfig.plugin` | TypeScript | Config Plugin 专用 TSConfig（继承 `tsconfig.node`，关闭 `sourceMap`） |
| `expo-module-scripts/tsconfig` | TypeScript | 继承 `tsconfig.base` 并清空全局 `types` |
| `expo-module-scripts/jest-preset` | Jest | 默认多平台 Jest 预设（聚合 `jest-expo` 的 `ios`、`android`、`web`、`node` 预设，集成 `ts-jest` 与 React 19 setup） |
| `expo-module-scripts/createCompositeJestPreset` | Jest | 函数 `(rootDir, subdirs?, { srcProjects?, rsc? }?) => Config`，将主 `src` 与子目录及可选 RSC 测试合并为单一 Jest 多项目配置 |
| `expo-module-scripts/jest-preset-plugin` | Jest | Node 环境下的 Config Plugin 测试预设（使用 `babel.config.base.cjs`） |
| `expo-module-scripts/jest-preset-cli` | Jest | CLI 测试预设（Node 环境，使用 `babel.config.cli.cjs`） |
| `expo-module-scripts/jest-preset-utils` | Jest | 工具包测试预设（Node 环境，使用 `babel.config.cli.cjs`） |
| `expo-module-scripts/jest-preset-scripts` | Jest | 脚本测试预设（复用 `jest-preset-cli.cjs`） |
| `expo-module-scripts/eslint.config.base` | ESLint | ESLint 9 Flat Config 基础配置（基于 `eslint-config-universe/flat/native` 与 `node`） |
| `expo-module-scripts/eslintrc.base.js` | ESLint | 传统 `.eslintrc` 格式基础配置 |
| `expo-module-scripts/babel.config.*` | Babel | 提供 `base`、`cli`、`plugin`、`utils`、`scripts` 五套 Babel 配置 |
| `expo-module-scripts/types/*` | 类型声明 | 提供 `expo-metro-augmentations.d.ts`、`react-server-dom-webpack.d.ts` 辅助声明 |

> 兼容旧预设：`expo-module-scripts/universal/jest-preset` 与 `expo-module-scripts/ios/jest-preset` 仍保留但已标记弃用，推荐迁移至 `expo-module-scripts`。

### 环境变量

| 环境变量 | 说明 |
| --- | --- |
| `CI` | 设置后禁用 `build` / `typecheck` / `test` 的自动 `--watch` 参数 |
| `EXPO_NONINTERACTIVE` | 设置后强制非交互执行（禁用自动 `--watch`，`prepublishOnly` 会自动设为 `1`） |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
