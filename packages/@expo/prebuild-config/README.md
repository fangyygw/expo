# @expo-rnoh/prebuild-config

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/prebuild-config) | [官方文档](https://docs.expo.dev/workflow/prebuild/)

Expo SDK 57 HarmonyOS 适配版预构建配置组合器，用于在 `expo prebuild` 及鸿蒙构建阶段装配默认 Config Plugins、收集自动链接模块并编译原生平台 Mods，在保留完整 Android / iOS 预构建插件链路的同时，新增 HarmonyOS 伴生包自动插件与权限编译流程（配对上游 `@expo/prebuild-config@57.0.21`，当前版本 `57.0.21-oh.5`）。

## 安装与使用

`@expo-rnoh/prebuild-config` 是由 `@expo-rnoh/expo` 工具链（通过 `@expo/cli` 的 npm 别名依赖）自动引入的 8 个核心工具链包之一。

- **业务应用项目**：只需通过 `npx create-expo-oh@latest my-app` 创建项目，或在现有项目的 `package.json` 中将 `"expo"` 替换为 `@expo-rnoh/expo`，运行以下命令时即会自动生效，无需手工单独安装：

```sh
npx expo prebuild -p harmony
npx expo build:harmony
npx expo run:harmony
```

- **编程方式调用**（自定义构建工具或插件测试）：

```ts
import { getPrebuildConfigAsync, compileHarmonyModsAsync } from '@expo/prebuild-config';

// 仅获取带 HarmonyOS mods 的预构建配置
const { exp } = await getPrebuildConfigAsync(projectRoot, { platforms: ['harmony'] });

// 读取配置并将 HarmonyOS mods 编译写入指定 harmony 工程目录
await compileHarmonyModsAsync(projectRoot, harmonyProjectRoot);
```

- **独立安装使用**：在 `package.json` 中通过 npm 别名声明：

```json
{
  "dependencies": {
    "@expo/prebuild-config": "npm:@expo-rnoh/prebuild-config@57.0.21-oh.5"
  }
}
```

## API 与插件装配对照表

### 公开导出 API

| 导出成员 | 签名 / 参数 | 功能说明 | HarmonyOS 适配说明 |
| --- | --- | --- | --- |
| `compileHarmonyModsAsync` | `(projectRoot: string, harmonyProjectRoot: string) => Promise<ExportedConfig>` | **HarmonyOS 新增**：一步执行 `getPrebuildConfigAsync(projectRoot, { platforms: ['harmony'] })` 与 `compileModsAsync(exp, { projectRoot, harmonyProjectRoot, platforms: ['harmony'] })` | 由 `@expo/cli` 鸿蒙构建管线（`build-hap.cjs`）在设置 `EXPO_HARMONY_PLUGIN_ROOT` 后调用，用于将配置插件修改写入 `harmony/` 工程文件 |
| `getPrebuildConfigAsync` | `(projectRoot: string, props: { bundleIdentifier?: string; packageName?: string; platforms: ModPlatform[] }) => Promise<ProjectConfig>` | 通过 `expo-modules-autolinking` 扫描自动链接包列表（写入 `config._internal.autolinkedModules`），求值应用配置并按 `platforms` 装配对应内置插件与自动插件 | 当 `platforms` 包含 `'harmony'` 时启用鸿蒙伴生插件、权限注入与相机/麦克风权限元数据补全；若仅包含 `'harmony'`，直接返回而不触发 iOS / Android 插件链路 |
| `withIosExpoPlugins` | `ConfigPlugin<{ bundleIdentifier: string }>` | 装配 Expo 默认 iOS Config Plugins（Bundle ID、显示名、方向、Scheme、版本号、图标、隐私清单等） | 与上游一致，仅在 `platforms` 包含 `'ios'` 时生效 |
| `withAndroidExpoPlugins` | `ConfigPlugin<{ package: string; projectRoot: string }>` | 装配 Expo 默认 Android Config Plugins（Gradle、Manifest、权限、Intent Filter、Scheme、图标、Edge-to-Edge 等） | 与上游一致，仅在 `platforms` 包含 `'android'` 时生效 |
| `withVersionedExpoSDKPlugins` | `ConfigPlugin` | 装配版本化内置插件（`react-native-maps`、`expo-apple-authentication`、`expo-contacts`、`expo-notifications`、`expo-updates`、`expo-document-picker`、`expo-system-ui`、`expo-inline-modules`） | 与上游一致，用于 Android / iOS 预构建 |
| `withLegacyExpoPlugins` | `ConfigPlugin` | 按自动链接结果按需装配传统自动插件集合 | Android / iOS 沿用上游行为；HarmonyOS 通过伴生索引按需触发 |
| `getAutoPlugins` / `getLegacyExpoPlugins` | `() => string[]` | 返回所有自动插件名称列表 / 传统自动插件名称列表 | HarmonyOS 伴生自动插件筛选直接复用 `getLegacyExpoPlugins()` 列表 |

### HarmonyOS 预构建执行规则

当 `getPrebuildConfigAsync` 的 `platforms` 包含 `'harmony'` 时，按以下顺序执行鸿蒙适配逻辑：

| 步骤 | 触发条件 | 具体行为 |
| --- | --- | --- |
| 1. 伴生包自动插件注入 | `process.env.EXPO_HARMONY_PLUGIN_ROOT === projectRoot` 且存在 `expo/harmony/companion-index.cjs` | 遍历 `getLegacyExpoPlugins()`，对伴生索引中存在且同时具备 `plugin` 与 `native`、并在其 `expo-module.config.json` 中声明了非空 `harmony.permissions` 的模块，自动调用 `withStaticPlugin` 加载对应插件（显式配置的 run-once 插件优先；需要用户显式授权的受限权限如完整媒体库访问不会被强制注入） |
| 2. 相机/麦克风权限元数据补全 | 伴生索引包含 `expo-camera` 且配置存在 `mods.harmony.moduleJson5` | 包装 `moduleJson5` mod：在既有插件执行完毕后，仅为最终 `requestPermissions` 中实际保留的 `ohos.permission.CAMERA` 和 `ohos.permission.MICROPHONE` 补齐缺失的 `reason`（`$string:expo_camera` / `$string:expo_microphone`）与 `usedScene`（`{ abilities: [module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility'], when: 'inuse' }`），不会重新加回被用户显式关闭的权限 |
| 3. 应用配置权限合并 | `app.json` / `app.config.*` 中配置了 `harmony.permissions` | 调用 `@expo/config-plugins` 的 `withHarmonyPermissions(config, permissions)` 将声明的权限合并至 `module.json5` |
| 4. 单平台短路返回 | `platforms.length === 1`（即仅构建 `'harmony'`） | 立即返回配置与 HarmonyOS mods，跳过仅面向 Android / iOS 的 `withVersionedExpoSDKPlugins` 与 `withLegacyExpoPlugins` |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
