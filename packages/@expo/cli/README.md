# @expo-rnoh/cli

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/cli) | [官方文档](https://docs.expo.dev/more/expo-cli/)

Expo CLI 的 HarmonyOS 适配版（配对上游 `@expo/cli@57.0.35`，当前版本 `57.0.35-oh.16`）。本包在完整保留上游 Android / iOS / Web 开发服务器、预构建、打包导出与依赖管理命令的基础上，新增 `run:harmony` 与 `build:harmony` 命令，扩展 `prebuild`、`start`、`install`、`export`、`export:embed` 支持 HarmonyOS，并内置伴生包同步、设备/模拟器调度、调试签名引导、HDC Metro 端口转发与 HAR 模块构建能力。

## 安装与使用

本包由 `@expo-rnoh/expo` 通过 npm 别名依赖自动引入。业务项目只需将 `package.json` 中的 `expo` 替换为 `npm:@expo-rnoh/expo@<version>` 即可自动生效，**无需单独手动安装本包**。

通过本地项目直接执行命令：

```sh
npx expo prebuild -p harmony
npx expo build:harmony --sign
npx expo run:harmony
npx expo start --harmony
```

此外，本包通过子路径导出 `@expo/cli/harmony`（对应 `build/src/run/harmony/build-hap.cjs`，导出 `buildHap`、`hostDirectory`、`signedHapPath`），供 `patch-project` 等配套工具集成调用。

## 命令与配置对照表

### 新增与扩展的 HarmonyOS 命令

| 命令 | 说明与 HarmonyOS 行为 |
| --- | --- |
| `npx expo run:harmony [path]` | 同步伴生依赖、自动识别已连接真机或拉起 DevEco ARM64 模拟器（API ≥ 21），编译/安装 HAP 并启动 `EntryAbility`。默认 `debug` 模式自动启动 HarmonyOS Metro、通过 `hdc rport` 建立反向隧道并保活监听；`release` 或 `--embedded` 模式使用内嵌 JS 包 |
| `npx expo build:harmony [path]` | 编译 HarmonyOS 应用 HAP（支持签名、构建变体、本地缓存、仅准备宿主）或通过 `--module <name>` 单独编译原生模块的 release HAR |
| `npx expo prebuild -p harmony` | 在项目根目录 `harmony/` 生成或更新受管 HarmonyOS 原生工程（写入 `.expo-rnoh-generated` 标记）。未显式传入 `-p` 时，若配置包含 `platforms: ['harmony']` 或 `harmony.bundleName` 也会自动执行鸿蒙预构建 |
| `npx expo start` | 新增 `--harmony` 选项；启动时自动同步伴生包；检测到项目配置了 `harmony.bundleName` 或 `EXPO_METRO_TARGET=harmony` 时自动对已连接设备维护 `hdc rport` 反向隧道；Metro 多平台服务同时支持 `harmony` 平台请求 |
| `npx expo install` | 伴生模式下按 `@expo-rnoh/expo` 内置的 `harmony/catalog.json` 安装兼容的官方包版本并同步伴生包；`--check` 只读检查依赖与 `harmony-lock.json` 状态，`--fix` 一并修复依赖与伴生缓存；同时兼容旧版 `@expo-rnoh/*` 别名工程的版本更新查询 |
| `npx expo export -p harmony` | `-p, --platform` 扩展支持 `harmony`（可选 `android` \| `ios` \| `web` \| `harmony` \| `all`），导出目标含 `harmony` 时自动同步伴生包并支持 Hermes 字节码生成 |
| `npx expo export:embed --platform harmony` | 面向原生构建脚本的内嵌打包命令，`--platform` 新增 `"harmony"` 支持，自动设置 `EXPO_METRO_TARGET=harmony` 并输出可用于宿主 `rawfile/` 的 JS bundle、SourceMap 与静态资源 |

### `run:harmony` 常用选项

| 选项 | 说明 |
| --- | --- |
| `--variant <name>` | 构建变体：`debug`（默认）、`debugOptimized` 或 `release`（`release` 不可与 `--dev-client` 同用） |
| `-d, --device [id]` | 选择目标设备，支持交互式列表、HDC 设备 ID 或 DevEco 模拟器名称 |
| `--binary <path>` | 直接安装并启动已有 `.hap` 文件，跳过伴生同步与原生编译 |
| `--app-id <id>` | 指定待启动的应用包名（默认读取 `harmony.bundleName` 或 `android.package`） |
| `-p, --port <port>` | 指定 Metro 端口（`1–65535`，默认从 `8081` 起选择首个空闲端口；离线内嵌构建不可指定） |
| `--no-bundler` | 连接已运行的 HarmonyOS Metro 服务，不启动新的 bundler |
| `--embedded` | 以内嵌离线 bundle 模式构建并运行（不连接 Metro） |
| `--dev-client` | 包含开发客户端（`expo-dev-launcher` / `expo-dev-client` 等） |
| `--reset-cache` | 启动 Metro 前重置缓存（不可与 `--no-bundler` 同用） |
| `--no-build-cache` | 禁用 Hvigor 增量编译（`--no-incremental`） |
| `--no-install` | 跳过 `ohpm install` |

### `build:harmony` 常用选项

| 选项 | 说明 |
| --- | --- |
| `--sign` | 使用项目签名配置生成已签名 HAP（`entry-default-signed.hap`），不可与 `--build-cache` 或 `--prepare-only` 同用 |
| `--variant <name>` | 构建变体：`debug`（默认）、`debugOptimized` 或 `release` |
| `--build-cache` | 未签名构建时复用本地 HAP 构建缓存（依赖 `@expo/local-build-cache-provider`） |
| `--no-build-cache` | 禁用 Hvigor 增量编译 |
| `--no-install` | 跳过 OHPM 依赖安装 |
| `--dev-client` | 构建开发客户端宿主 |
| `--reset-cache` | 重置 Metro 缓存 |
| `--module <name>` | 单独编译指定原生模块的 release HAR（不可与应用构建选项混用） |
| `--prepare-only` | 仅准备 HarmonyOS 宿主目录而不调用 Hvigor 编译（仅支持搭配 `--bundle` 与 `--dev-client`） |
| `--bundle` | 配合 `--prepare-only` 生成内嵌 JS bundle 与资源 |

### `prebuild -p harmony` 选项与限制

| 选项 | 说明 |
| --- | --- |
| `--clean` | 重新生成受管 `harmony/` 工程前自动备份旧工程至 `.expo/harmony-backup-*` 并保留 `signing/` 及内联签名，失败时自动回滚；拒绝清理无 `.expo-rnoh-generated` 标记的非受管目录 |
| `--no-clean` | 在现有原生目录上就地应用更新 |
| `--no-install` | 跳过内嵌 JS 打包与 `ohpm install` |
| `--dev-client` | 生成包含开发客户端的鸿蒙宿主 |
| 不支持的选项 | `--template`、`--skip-dependency-update`、`--npm`、`--pnpm`、`--yarn`、`--bun` 在鸿蒙预构建中不可用（鸿蒙固定使用已安装 SDK 与 OHPM） |

## 伴生包同步、宿主目录与签名机制

- **伴生包同步（`src/run/harmony/companion.cjs`）**：
  - 自动遍历应用可达依赖树并与 `@expo-rnoh/expo` 内置的 `harmony/catalog.json` 配对，校验官方包版本、React Native 版本及伴生归档的 SHA-512 完整性。
  - 将匹配的伴生包与 `@react-native-oh/react-native-harmony` 同步至应用私有目录 `.expo/node_modules`，写入解析索引 `.expo/harmony/resolution.json`、生成 TypeScript 声明 `.expo/types/expo-harmony.d.ts` / `.expo/types/expo-harmony-modules.d.ts`，并在根目录维护可提交的 `harmony-lock.json`。
  - 同步过程使用目录锁防并发冲突并原子切换；CI 环境（`CI` 非 `0`/`false`）按 `harmony-lock.json` 执行严格只读冻结校验，漂移时直接报错；离线环境（`EXPO_OFFLINE=1`）走本地离线恢复。
- **宿主目录保护（`hostDirectory`）**：
  - 项目不存在 `harmony/`、目录为空或带有 `.expo-rnoh-generated` 标记时，直接在 `harmony/` 生成工程。
  - 若根目录已有非空且无生成标记的手工 `harmony/` 目录，显式 `prebuild` 会拒绝覆盖；`run:harmony` 与 `build:harmony` 会自动改用隔离宿主 `.expo/harmony-host/` 避免覆盖手工原生代码。
- **签名查找与引导（`signing.cjs` / `prepareDeviceSigning.ts`）**：
  - 按优先级查找签名配置：`EXPO_HARMONY_SIGNING_CONFIG_FILE` → 宿主/项目内联 `build-profile.json5` → `harmony/signing/signing-config.json5` / `<host>/signing/signing-config.json5` / `<app>/signing/signing-config.json5` → `.expo/harmony-signing/<bundleName>/build-profile.json5`（仅调试构建）。
  - 交互式执行 `run:harmony` 连接真机且尚无调试签名时，支持通过 `devecocli` 自动引导生成调试签名（配置保留在 `.expo/`）、切换至免签名模拟器，或输出 DevEco Studio 手动配置说明。

### 常用环境变量

| 环境变量 | 说明 |
| --- | --- |
| `DEVECO_STUDIO_HOME` / `DEVECO_SDK_HOME` / `HARMONYOS_SDK_HOME` | 指定 DevEco Studio 与 HarmonyOS SDK / 模拟器工具链路径 |
| `EXPO_HARMONY_SIGNING_CONFIG_FILE` | 显式指定签名配置文件路径（适用于 CI 签名构建） |
| `EXPO_METRO_TARGET` | 设为 `harmony` 时让 Metro 按 HarmonyOS 平台目标解析模块 |
| `EXPO_RNOH_ROOT` | 覆盖 `@react-native-oh/react-native-harmony` 目录（用于 `build:harmony --module`） |
| `EXPO_KEEP_HAR_PROJECT` | 设为非空值时保留模块 HAR 批量编译的临时 Hvigor 工程以便排查 |
| `EXPO_OFFLINE` / `CI` | 控制离线依赖恢复与 CI 冻结锁校验行为 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
