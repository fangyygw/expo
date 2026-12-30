# @expo-rnoh/expo-system-ui

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-system-ui) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/system-ui/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-system-ui` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），基于 HarmonyOS `@kit.ArkUI` 与 `@kit.AbilityKit` 提供应用根窗口背景色读写及启动期外观样式配置能力，与官方 `expo-system-ui` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-system-ui@57.0.4`，当前伴生包版本 `57.0.4-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-system-ui
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as SystemUI from 'expo-system-ui';
```

### 应用配置与 Config Plugin

在 `app.json` / `app.config.js` 中声明 `backgroundColor` 与 `userInterfaceStyle`（支持通过 `harmony` 字段覆盖顶层配置），并启用 `expo-system-ui` 插件后，执行 `expo prebuild -p harmony` 会自动将配置写入宿主 `harmony/entry/src/main/module.json5` 的主 `UIAbility` `metadata` 中：

```json
{
  "expo": {
    "backgroundColor": "#ffffff",
    "userInterfaceStyle": "automatic",
    "harmony": {
      "backgroundColor": "#1f6feb",
      "userInterfaceStyle": "dark"
    },
    "plugins": ["expo-system-ui"]
  }
}
```

如果不使用 CNG（`expo prebuild`），可在原生工程 `harmony/entry/src/main/module.json5` 的主 `UIAbility` 的 `metadata` 数组中手动添加以下条目：

```json5
{
  "name": "expo.harmony.rootViewBackgroundColor",
  "value": "#1f6feb" // 支持 #rrggbb 或 #aarrggbb
},
{
  "name": "expo.harmony.userInterfaceStyle",
  "value": "dark" // 可选：light | dark | automatic
}
```

本包无需在 `module.json5` 中声明额外 HarmonyOS 系统权限。

## API 对照表

原生层注册了 `ExpoSystemUI`（`SystemUIModule`）；JS 差异层位于 `overlay/src/SystemUI.ts`；Config Plugin 位于 `app.plugin.js` 与 `plugin/src/withHarmonySystemUI.ts`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `setBackgroundColorAsync` | `(color: ColorValue \| null) => Promise<void>` | 支持。调用 `@kit.ArkUI` 的 `window.getLastWindow(ability)` 与 `host.setWindowBackgroundColor()` 修改应用主窗口背景色。<br>- 传入 `ColorValue`：JS 差异层经 `processColor(color)` 转为整数颜色值并校验为有效整数（避免无效 CSS 颜色经桥接变成 `null` 误触发重置；非法颜色直接抛出 `TypeError`）。原生将不透明色格式化为 `#rrggbb`、半透明色格式化为 `#aarrggbb` 传给系统窗口，并在模块内缓存 6 位小写 `#rrggbb` 字符串。<br>- 传入 `null`（或 `undefined`）：按当前 `ability.config.colorMode` 重置窗口背景色，深色模式重置为 `#000000`，其余重置为 `#ffffff`。 |
| `getBackgroundColorAsync` | `() => Promise<ColorValue \| null>` | 支持。返回当前记录的窗口背景色（小写 6 位十六进制 `#rrggbb` 字符串）。若既未在 `module.json5` metadata 中配置 `expo.harmony.rootViewBackgroundColor`，也尚未调用过 `setBackgroundColorAsync()`，则返回 `null`。注意：即使通过配置或运行时设置了带透明通道的 `#aarrggbb` 颜色，此方法返回的仍是去掉透明通道的 6 位 `#rrggbb` 值。 |

### Config Plugin

| 配置项 | 写入目标（`module.json5` 主 Ability `metadata`） | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `harmony.backgroundColor` / `backgroundColor` | `expo.harmony.rootViewBackgroundColor` | 优先取 `harmony.backgroundColor`，否则取顶层 `backgroundColor`。构建期经 `@react-native/normalize-colors` 标准化为 `#rrggbb`（不透明）或 `#aarrggbb`（含透明通道）；无效颜色会在 prebuild 时抛出错误。运行期在 `SystemUIModule` 初始化时自动应用至主窗口（若在异步应用完成前业务已主动调用 `setBackgroundColorAsync`，则不会覆盖业务设置）。 |
| `harmony.userInterfaceStyle` / `userInterfaceStyle` | `expo.harmony.userInterfaceStyle` | 优先取 `harmony.userInterfaceStyle`，否则取顶层 `userInterfaceStyle`，仅允许 `'light'`、`'dark'` 或 `'automatic'`（非法值会在 prebuild 时断言失败）。运行期在 `SystemUIModule` 初始化时调用 `ability.getApplicationContext().setColorMode()` 分别映射为 `COLOR_MODE_LIGHT`、`COLOR_MODE_DARK` 或 `COLOR_MODE_NOT_SET`。 |

### Error codes

| 错误码 / 异常 | 触发条件 |
| --- | --- |
| `TypeError` | JS 差异层检测到传入 `setBackgroundColorAsync` 的非空颜色无法被 `processColor()` 解析为整数（例如非法 CSS 颜色字符串）。 |
| `ERR_SYSTEM_UI_COLOR` | 原生层 `setBackgroundColorAsync` 收到非整数且非 `null` 的颜色参数。 |
| `ERR_SYSTEM_UI_WINDOW` | 调用系统 `window.Window.setWindowBackgroundColor()` 失败。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
