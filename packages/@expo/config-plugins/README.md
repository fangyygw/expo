# @expo-rnoh/config-plugins

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/config-plugins) | [官方文档](https://docs.expo.dev/config-plugins/introduction/)

Expo 配置插件库（Config Plugins）的 HarmonyOS 适配版（配对上游 `@expo/config-plugins@57.0.13`，当前版本 `57.0.13-oh.4`）。本包在完整保留上游 Android 与 iOS 配置插件、Base Mods 及 Mod 编译器的同时，扩展了 `harmony` 平台类型、6 个 HarmonyOS 专用 Mod 助手函数、`withHarmonyBaseMods` JSON5 读写提供器以及伴生插件隔离解析机制。

## 安装与使用

本包由 `@expo-rnoh/expo` 通过 npm 别名依赖自动引入。业务项目只需将 `package.json` 中的 `expo` 替换为 `npm:@expo-rnoh/expo@<version>` 即可自动生效，**无需单独手动安装本包**。

在自定义配置插件或原生模块的 `app.plugin.js` 中，推荐通过 `expo/config-plugins`（或 `@expo/config-plugins`）导入使用：

```ts
import {
  type ConfigPlugin,
  withHarmonyAppJson5,
  withHarmonyModuleJson5,
  withHarmonyPermissions,
} from 'expo/config-plugins';

const withCustomHarmonyConfig: ConfigPlugin = (config) => {
  config = withHarmonyPermissions(config, ['ohos.permission.CAMERA']);

  config = withHarmonyAppJson5(config, (mod) => {
    mod.modResults.app ??= {};
    mod.modResults.app.versionCode = 10001;
    return mod;
  });

  return withHarmonyModuleJson5(config, (mod) => {
    mod.modResults.module ??= {};
    // 修改 entry/src/main/module.json5
    return mod;
  });
};

export default withCustomHarmonyConfig;
```

## API / Mods / 配置对照表

### HarmonyOS 专用 Mods 与辅助函数

定义于 `src/plugins/harmony-plugins.ts` 并从包根入口直接导出：

| API | Mod 名称 | 目标文件（相对 `harmonyProjectRoot`） | 说明 |
| --- | --- | --- | --- |
| `withHarmonyModuleJson5` | `moduleJson5` | `entry/src/main/module.json5` | 读取并修改 `entry` 模块的 `module.json5`（JSON5 对象），支持 Introspection |
| `withHarmonyAppJson5` | `appJson5` | `AppScope/app.json5` | 读取并修改应用全局 `AppScope/app.json5`（JSON5 对象），支持 Introspection |
| `withHarmonyBuildProfile` | `buildProfile` | `build-profile.json5` | 读取并修改根级 `build-profile.json5`（JSON5 对象），支持 Introspection |
| `withHarmonyOhPackage` | `ohPackage` | `oh-package.json5` | 读取并修改根级 `oh-package.json5`（JSON5 对象），支持 Introspection |
| `withHarmonyEntryOhPackage` | `entryOhPackage` | `entry/oh-package.json5` | 读取并修改 `entry/oh-package.json5`（JSON5 对象），支持 Introspection |
| `withHarmonyPermissions` | `moduleJson5` | `entry/src/main/module.json5` | 向 `module.requestPermissions` 幂等追加权限字符串数组；遇到非字符串或空白权限名时抛出 `Invalid HarmonyOS permission`，已存在的同名权限不会重复写入 |
| `withHarmonyBaseMods` | 全部 Harmony Mods | 上述 5 个 JSON5 文件 + `dangerous` / `finalized` | 为 `harmony` 平台注册所有 Base Mod 提供器：基于 `@expo/json-file`（`json5: true`）读写 JSON5，并支持 `introspect` 与 `ignoreExistingNativeFiles` 选项 |

### 扩展的通用编译器与类型定义

| 导出 | 类型 / 签名 | HarmonyOS 适配说明 |
| --- | --- | --- |
| `HarmonyFile` | `type HarmonyFile = Record<string, any>` | HarmonyOS JSON5 配置文件的 `modResults` 对象类型 |
| `HarmonyMods` | `Partial<Record<'moduleJson5' \| 'appJson5' \| 'buildProfile' \| 'ohPackage' \| 'entryOhPackage', Mod<HarmonyFile>>> & { dangerous?: Mod<unknown>; finalized?: Mod<unknown> }` | `ModConfig.harmony` 字段类型 |
| `ModConfig` / `ModPlatform` | `ModPlatform = 'harmony' \| 'android' \| 'ios'` | 通用 `withMod`、`withDangerousMod`、`withFinalizedMod` 均可直接传入 `'harmony'` 平台 |
| `withDefaultBaseMods` | `(config, props?) => ExportedConfig` | 当 `config.mods?.harmony` 存在时自动追加 `withHarmonyBaseMods` |
| `withIntrospectionBaseMods` | `(config, props?) => ExportedConfig` | Introspection 模式下自动挂载 `withHarmonyBaseMods` 并保留全部 5 个可静态分析的 JSON5 Mods，移除 `dangerous` 与 `finalized` 等非幂等 Mod |
| `compileModsAsync` / `evalModsAsync` | 选项新增 `harmonyProjectRoot?: string` | 当目标平台为 `'harmony'` 时优先将 `modRequest.platformProjectRoot` 指向 `harmonyProjectRoot`（支持构建到 `.expo/harmony-host` 或临时目录），未传时默认为 `<projectRoot>/harmony` |

同时完整保留上游全部通用及 Android/iOS 导出：`withPlugins`、`withRunOnce`、`createRunOncePlugin`、`withDangerousMod`、`withFinalizedMod`、`withMod`、`withBaseMod`、`withStaticPlugin`、`IOSConfig`、`AndroidConfig`、`BaseMods`、`WarningAggregator`、`CodeGenerator`、`History`、`XML`、`PluginError` 以及全部 Android/iOS `with*` 插件。

## HarmonyOS 插件执行顺序与伴生解析机制

- **执行顺序**：在 `evalModsAsync` 中，HarmonyOS Mods 默认按以下顺序执行：
  1. `dangerous`（优先级 `-1`，最先执行，适合文件系统级前置操作）
  2. JSON5 文件 Mods：`moduleJson5`、`appJson5`、`buildProfile`、`ohPackage`、`entryOhPackage`（优先级 `0`）
  3. `finalized`（优先级 `1`，最后执行，例如 `patch-project` 在此阶段应用 `cng-patches/harmony.patch`）
- **伴生插件隔离解析（`src/utils/plugin-resolver.ts`）**：
  - 在 `@expo/cli` 触发的 HarmonyOS 独立插件编译进程（`process.env.EXPO_HARMONY_PLUGIN_ROOT === projectRoot`）中，`resolvePluginForModule` 会优先通过 `expo/harmony/companion-index.cjs` 查找已同步伴生包自带的 `app.plugin.js`，使上游官方包无需修改即可在鸿蒙预构建时执行鸿蒙配置逻辑。
  - 在 Android / iOS / Web 常规配置求值中，如果某个包仅有鸿蒙伴生插件而官方包本身不含 `app.plugin.js`，`resolveConfigPluginFunctionWithInfo` 会安全回退为无操作（no-op）插件，防止影响其他平台构建。

### 环境变量

| 环境变量 | 说明 |
| --- | --- |
| `EXPO_DEBUG` | 输出静态插件解析与 Mod 编译调试日志 |
| `EXPO_CONFIG_PLUGIN_VERBOSE_ERRORS` | 搭配 `EXPO_DEBUG` 输出完整的静态插件解析错误信息 |
| `EXPO_USE_UNVERSIONED_PLUGINS` | 强制使用未版本化的回退插件（仅用于 CLI 测试） |
| `EXPO_HARMONY_PLUGIN_ROOT` | 内部隔离标记，由 `@expo/cli` 调用 `@expo/prebuild-config` 编译 HarmonyOS Mods 时自动注入，用于启用伴生插件替换 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
