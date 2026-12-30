# @expo-rnoh/expo-status-bar

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-status-bar) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/status-bar/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-status-bar` 的 HarmonyOS 伴生实现（配置插件），与官方 `expo-status-bar` 配套使用。本包不包含独立 ArkTS 原生模块：运行时直接复用官方 `expo-status-bar` 及 `@react-native-oh/react-native-harmony` 的 `StatusBar` 能力，构建期由本伴生包 Config Plugin 将启动初始状态栏配置注入至 `EntryAbility.ets`。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-status-bar@57.0.1`，当前伴生包版本 `57.0.1-oh.4`）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-status-bar
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { StatusBar } from 'expo-status-bar';

export default function App() {
  return <StatusBar style="auto" />;
}
```

### 配置插件（`app.json`）

在 `app.json` / `app.config.js` 中配置 `expo-status-bar` 插件后，执行 `expo prebuild -p harmony` 会将启动初始状态栏样式与显隐逻辑自动注入到 `harmony/entry/src/main/ets/EntryAbility.ets` 的 `onWindowSetup` 方法中：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-status-bar",
        {
          "hidden": false,
          "style": "dark"
        }
      ]
    ]
  }
}
```

| 配置项 | 类型 | 默认值 | HarmonyOS 行为说明 |
| --- | --- | --- | --- |
| `hidden` | `boolean` | `undefined` | 启动时是否隐藏状态栏。配置后在 `EntryAbility.onWindowSetup` 中调用 `@kit.ArkUI` 的 `win.setSpecificSystemBarEnabled('status', !hidden)`。 |
| `style` | `'light' \| 'dark'` | `undefined` | 启动时状态栏图标与文字颜色风格。配置后调用 `win.setWindowSystemBarProperties({ statusBarContentColor })`，映射关系为：`'dark'` -> `'#000000'`，`'light'` -> `'#E5FFFFFF'`。 |

**插件注入细节**：
- 当 `style` 与 `hidden` 均未配置时，插件直接透传配置，不改动 `EntryAbility.ets`。
- 若配置生效，插件会将有效值同步写入 `config.extra['@expo-rnoh/expo-status-bar']`。
- 自动检测 `EntryAbility.ets` 是否已导入 `window`（支持 `@kit.ArkUI` 或 `@ohos.window`），缺省时自动补充 `import { window } from '@kit.ArkUI';`。
- 若 `EntryAbility` 已有自定义 `onWindowSetup` 方法，则保留现有逻辑并在 `await super.onWindowSetup(...)` 之后插入受管代码块（以 `// @generated begin expo-status-bar - expo prebuild (DO NOT MODIFY)` 与 `// @generated end expo-status-bar` 界定）；若无则自动生成 `onWindowSetup` 方法。重复 prebuild 幂等更新，若文件不存在则静默跳过。
- 注入的窗口 API 调用均包裹在 `try / catch` 中，防止启动阶段窗口异常导致应用崩溃。

### 手动配置（未使用 `expo prebuild` 时）

若直接维护 `harmony/` 原生工程，可在 `harmony/entry/src/main/ets/EntryAbility.ets` 中按需覆写 `onWindowSetup`：

```ts
import { window } from '@kit.ArkUI';
import { ExpoAbility } from '@expo-rnoh/expo';

export default class EntryAbility extends ExpoAbility {
  protected override async onWindowSetup(win: window.Window): Promise<void> {
    await super.onWindowSetup(win);
    await win.setSpecificSystemBarEnabled('status', true);
    await win.setWindowSystemBarProperties({
      statusBarContentColor: '#000000',
    });
  }
}
```

## API 对照表

### Components

| 组件 / 属性 | 类型 / 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `<StatusBar />` | `(props: StatusBarProps) => JSX.Element` | **支持**。基于 React Native（HarmonyOS 上为 `@react-native-oh/react-native-harmony`）的 `StatusBar` 组件封装；支持多页面/弹窗同时挂载并按挂载顺序压栈合并（后挂载者位于栈顶优先生效，卸载后自动恢复下层配置）。 |
| `style` | `StatusBarStyle`（默认 `'auto'`） | **支持**。支持 `'auto'`、`'inverted'`、`'light'`、`'dark'`。`'auto'` 与 `'inverted'` 会结合 `useColorScheme()` 自动折算为 `'dark-content'` 或 `'light-content'`（系统色系为空时按 `'light'` 处理）。 |
| `hidden` | `boolean \| undefined` | **支持**。控制顶部系统状态栏显示或隐藏。 |
| `animated` | `boolean \| undefined` | **支持**。将过渡动画开关透传给底层 React Native `StatusBar`。 |
| `hideTransitionAnimation` | `StatusBarAnimation \| undefined`（默认 `'fade'`，`@platform ios`） | **iOS 专属（安全降级）**。接受 `'none'` / `'fade'` / `'slide'`（`'none'` 内部转为 `undefined` 透传给 `showHideTransition`）。HarmonyOS 与 Android 均不区分 `fade` / `slide` 隐藏过渡动画，传入任意合法值均安全接收不崩溃，状态栏显隐正常切换。 |

### Static Methods

| 方法 | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `StatusBar.setStyle` | `(style: StatusBarStyle, animated?: boolean) => void` | **支持**。命令式设置状态栏文字/图标颜色，通过 `Appearance.getColorScheme()` 折算 `'auto'` / `'inverted'` 后调用底层 `StatusBar.setBarStyle`。 |
| `StatusBar.setHidden` | `(hidden: boolean, animation?: StatusBarAnimation) => void` | **支持**。命令式控制状态栏隐藏或显示，调用底层 `StatusBar.setHidden`；HarmonyOS 上 `animation` 参数安全接收但不区分 `fade` / `slide` 动画样式。 |

### Deprecated Functions

| 方法 | 签名 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `setStatusBarStyle` | `(style: StatusBarStyle, animated?: boolean) => void` | **支持（已废弃）**。`StatusBar.setStyle` 的直接别名，建议迁移至 `StatusBar.setStyle`。 |
| `setStatusBarHidden` | `(hidden: boolean, animation?: StatusBarAnimation) => void` | **支持（已废弃）**。`StatusBar.setHidden` 的直接别名，建议迁移至 `StatusBar.setHidden`。 |

### Types

| 类型名 | 定义 | 说明 |
| --- | --- | --- |
| `StatusBarStyle` | `'auto' \| 'inverted' \| 'light' \| 'dark'` | 状态栏文字/图标明暗风格。 |
| `StatusBarAnimation` | `'none' \| 'fade' \| 'slide'` | 状态栏显隐过渡动画类型（`fade` / `slide` 区分效果仅 iOS 生效）。 |
| `StatusBarProps` | `{ style?: StatusBarStyle; animated?: boolean; hidden?: boolean; hideTransitionAnimation?: StatusBarAnimation }` | `<StatusBar />` 组件属性类型。 |

### Config Plugin 导出工具（`plugin/build/withStatusBarHarmony.js`）

| 导出成员 | 类型 / 签名 | 说明 |
| --- | --- | --- |
| `withHarmonyStatusBar` | `ConfigPlugin<Props>` | HarmonyOS 平台 `withDangerousMod` 插件，用于更新 `EntryAbility.ets`。 |
| `setHarmonyStatusBarEntryAbility` | `(contents: string, props: Props) => string` | 纯函数，将状态栏初始配置幂等注入或清理出 `EntryAbility.ets` 源码文本。 |
| `HARMONY_ENTRY_ABILITY_PATH` | `'entry/src/main/ets/EntryAbility.ets'` | HarmonyOS 工程中 `EntryAbility.ets` 的相对路径常量。 |
| `HARMONY_BAR_STYLE_COLOR_MAP` | `{ dark: '#000000', light: '#E5FFFFFF' }` | `style` 配置值到 HarmonyOS `statusBarContentColor` 色值的映射表。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
