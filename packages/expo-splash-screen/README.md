# @expo-rnoh/expo-splash-screen

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-splash-screen) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-splash-screen` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），支持在应用启动阶段保持与隐藏启动屏、配置淡出动画参数，以及在 `prebuild` 阶段自动生成 HarmonyOS 浅色/深色启动窗背景色与启动图标资源，与官方 `expo-splash-screen` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-splash-screen@57.0.12`，当前伴生包版本 `57.0.12-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-splash-screen
```

代码导入方式与上游 Expo 完全一致（建议在应用顶层模块作用域调用 `preventAutoHideAsync()`，待首屏资源准备完成后再调用 `hide()` 或 `hideAsync()`）：

```ts
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });
```

### Config Plugin 配置

在 `app.json` / `app.config.js` 中配置 `expo-splash-screen` 插件以定制 HarmonyOS 启动窗资源：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#FFFFFF",
          "image": "./assets/splash.png",
          "dark": {
            "backgroundColor": "#111827",
            "image": "./assets/splash-dark.png"
          },
          "harmony": {
            "backgroundColor": "#F2F2F7",
            "image": "./assets/harmony-splash.webp"
          }
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会：
1. 将浅色与深色背景色写入 `harmony/entry/src/main/resources/base/element/color.json` 与 `dark/element/color.json` 中的 `expo_splash_background` 条目；
2. 将浅色与深色启动图标复制至 `base/media/expo_splash_icon.<ext>` 与 `dark/media/expo_splash_icon.<ext>`（若改回纯色模式，会自动清理旧图标文件并还原 `startWindowIcon` 为 `$media:app_icon`）；
3. 更新 `harmony/entry/src/main/module.json5` 中主 Ability 的 `startWindowBackground`（`$color:expo_splash_background`）与 `startWindowIcon`（`$media:expo_splash_icon`）。

本包无需额外 HarmonyOS 系统权限。

## API 对照表

原生层注册模块 `ExpoSplashScreen`（`SplashScreenModule`），通过 `@expo-rnoh/expo-modules-core` 提供的 `appContext.splash(visible, duration)` 回调控制宿主启动屏状态；JS 差异层位于 `overlay/src/SplashScreen.native.ts`。当模块销毁（`OnDestroy`）时，会自动以 `duration = 0` 强制关闭启动屏。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `preventAutoHideAsync` | `() => Promise<boolean>` | 支持。将模块标记为手动隐藏模式，若启动屏尚未隐藏则调用 `appContext.splash(true, 0)` 保持显示，并返回 `true`。 |
| `setOptions` | `(options: SplashScreenOptions) => void` | 支持。同步校验并保存淡出动画参数（跨实例静态保存）：`duration` 默认 `400` ms，须为 `[0, 2147483547]` 范围内的有限数字；`fade` 默认 `true`（布尔值）。**HarmonyOS 差异**：JS 差异层会提前拦截 `NaN` / `Infinity` 等非有限 `duration` 并抛出 `ERR_SPLASH_SCREEN_OPTIONS`（防止桥接 JSON 序列化为 `null` 被当作默认值）；此外原生默认 `fade` 为 `true`（上游类型标注 iOS 默认 `false`），如需立即隐藏无淡出效果可显式传入 `{ fade: false }`。 |
| `hide` | `() => void` | 支持。同步隐藏启动屏；首次调用时触发 `appContext.splash(false, fade ? duration : 0)`，之后重复调用安全幂等无副作用。 |
| `hideAsync` | `() => Promise<void>` | 支持。内部调用 `hide()` 并返回已解决的 `Promise<void>`，保持向后兼容。 |

> 注：原生模块还提供 `internalPreventAutoHideAsync` 与 `internalMaybeHideAsync` 供框架内部启动流程协同使用（仅在业务未调用 `preventAutoHideAsync` 时由框架自动隐藏）。

### Types

| 类型名称 | 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `SplashScreenOptions` | `{ duration?: number; fade?: boolean }` | `duration` 为淡出动画毫秒数（默认 `400`，范围 `0`–`2147483547`）；`fade` 控制是否启用淡出动画（HarmonyOS 原生默认 `true`，设为 `false` 时隐藏时长归零）。 |

### Config Plugin

| 配置项 | 类型 | 默认值 | 说明与 HarmonyOS 行为 |
| --- | --- | --- | --- |
| `backgroundColor` | `string` | `'#ffffff'` | 启动窗背景十六进制颜色（支持 `#RGB`、`#ARGB`、`#RRGGBB`、`#AARRGGBB`，自动标准化为大写；格式非法时在 prebuild 抛错）。写入 `base/element/color.json` 的 `expo_splash_background`。 |
| `image` | `string` | `undefined` | 启动窗图标路径（支持 `.png`、`.jpg`、`.jpeg`、`.webp`、`.svg`；扩展名不支持或文件不存在时在 prebuild 抛错）。复制到 `base/media/expo_splash_icon.<ext>` 并更新 `startWindowIcon`。 |
| `dark.backgroundColor` | `string` | `undefined` | 深色模式启动窗背景十六进制颜色，写入 `dark/element/color.json`；未提供时会清理旧的深色条目。 |
| `dark.image` | `string` | `undefined` | 深色模式启动窗图标路径（仅在同时配置了浅色 `image` 时生效），复制到 `dark/media/expo_splash_icon.<ext>`。 |
| `harmony` | `{ backgroundColor?: string; image?: string; imageWidth?: number; resizeMode?: 'contain' \| 'cover' \| 'native'; dark?: { backgroundColor?: string; image?: string } }` | `{}` | **HarmonyOS 专属覆盖配置**，字段优先级高于顶层通用配置（含 `harmony.dark` 合并覆盖 `dark`）。 |
| `imageWidth` | `number` | `100` | 配置解析保留字段。HarmonyOS 系统 `startWindowIcon` 尺寸由系统启动窗管理，prebuild 阶段不写入自定义宽度。 |
| `resizeMode` | `'contain' \| 'cover' \| 'native'` | `'contain'` | 配置解析保留字段。HarmonyOS 系统启动窗图标缩放策略由系统控制。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_SPLASH_SCREEN_OPTIONS` | `setOptions` 传入非对象参数（如数组、基础类型），或 `duration` 为 `NaN`/`Infinity`/负数/超过 `2147483547`，或 `fade` 非布尔值。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
