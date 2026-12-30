# @expo-rnoh/expo-dev-launcher

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-dev-launcher) | [官方文档](https://docs.expo.dev/develop/development-builds/introduction/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-dev-launcher` 的 HarmonyOS 伴生实现（原生 HAR 模块与 ArkUI 启动器视图），基于 HarmonyOS `@kit.AbilityKit`、`@kit.ArkData`（`preferences`）与 `@expo-rnoh/expo-dev-menu-interface` 为 Development Builds（`--dev-client`）提供 Metro 开发服务器连接界面、URL 校验与补全、最近连接记录持久化以及 `expo-development-client` 深链拉起能力，与官方 `expo-dev-launcher` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-dev-launcher@57.0.23`，当前伴生包版本 `57.0.23-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **无公开 JS 入口说明**：上游 `expo-dev-launcher@57.0.23` 不再提供公开 JS/TS 包入口（`package.json` 无 `main`/`exports`），通常随 `expo-dev-client` 自动引入。在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**；执行 `npx expo install expo-dev-client` 后，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony --dev-client` 或 `expo start` 时，自动同步本伴生包及其依赖的 `@expo-rnoh/expo-dev-menu-interface` 至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-dev-client
```

### 在 JS 侧调用原生模块（可选）

仅在需要通过脚本或调试页面主动切换开发服务器时，可通过 `expo-modules-core` 获取原生模块：

```ts
import { requireOptionalNativeModule } from 'expo-modules-core';

const devLauncher = requireOptionalNativeModule<{
  loadApp: (url: string) => Promise<void>;
}>('ExpoDevLauncher');

await devLauncher?.loadApp('http://127.0.0.1:8081');
```

### 在 HarmonyOS 宿主 ArkTS 页面集成 `LauncherView`

使用 `expo prebuild -p harmony` / `expo run:harmony --dev-client` 时，Expo CLI 会自动生成集成 `LauncherView` 与 `registerLauncher` 的宿主页面；自定义宿主也可直接导入本包 HAR 导出的组件与工具函数：

```ts
import { LauncherView } from '@expo-rnoh/expo-dev-launcher';

LauncherView({
  defaultUrl: 'http://127.0.0.1:8081',
  open: (targetUrl: string): void => {
    // targetUrl 为规范化后的 Metro Bundle URL，或 'embedded'（表示加载 rawfile/index.js）
  },
});
```

## API 对照表

原生层注册模块 `ExpoDevLauncher`（`DevLauncherModule`），并在 HAR 入口 `harmony/library/Index.ets` 中导出 ArkUI 启动器组件 `LauncherView` 及 URL/历史管理函数。

### 原生模块接口（`ExpoDevLauncher`）

| 成员 / 钩子 | 签名 / 机制 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `loadApp` | `(url: string) => Promise<void>` | ✅ 支持。使用 `metroURL(url)` 校验并补全目标地址，通过 `requireLauncher(ability)` 获取当前 `UIAbility` 注册的 `Launcher` 实例（非 `--dev-client` 构建或宿主未注册时抛出 `ERR_DEV_CLIENT_DISABLED`），将不含 query 的基础地址写入最近历史（最多 5 条），并延迟 `10ms` 调用 `launcher.load(target)` 切换加载目标应用。 |
| `OnURL`（深链监听） | 自动拦截应用冷/热启动传入的深链 | ✅ 支持。匹配 `<scheme>://expo-development-client/?...&url=<encoded>` 格式；仅当当前 `UIAbility` 已通过 `getLauncher` 注册 `Launcher` 时，自动解析目标 Metro 地址、记录历史并延迟 `10ms` 调用 `launcher.load(target)`。非 dev-client 深链、格式非法或非 Dev Client 宿主时静默忽略，不干扰业务路由。 |

### ArkTS 原生组件与函数（`harmony/library/Index.ets`）

| 导出项 | 签名 / 类型 | HarmonyOS 实现说明 |
| --- | --- | --- |
| `LauncherView` | `@Component struct`（参数 `defaultUrl?: string`、`open: (url: string) => void`） | 原生 Expo Development Client 启动页组件。挂载时通过 `resourceManager.getRawFileListSync('')` 检测是否存在 `index.js`（离线包）；支持手动输入 Metro 地址并连接、一键加载内置离线包（回调 `open('embedded')`）、展示最多 5 条 `RECENTLY OPENED` 历史记录并点击重连，以及实时显示地址校验错误。 |
| `metroURL` | `(value: string) => string` | 校验并规范化 Metro Bundle URL。支持 `http(s)://host[:port][/path][?query]`、`host:port[/path][?query]`（自动补 `http://`）以及嵌套的 `<scheme>://expo-development-client/?url=...`；无路径或路径为 `/` 时默认补全为 `/.expo/.virtual-metro-entry.bundle`，无查询参数时默认附加 `?platform=harmony&dev=true&minify=false&hot=true&transform.engine=hermes`（已有 query 但缺少 `platform=` 时自动追加 `&platform=harmony`）。拒绝空白、`..` 或超出 `1..65535` 的端口并抛出 `ERR_DEV_SERVER_URL`。 |
| `extractDevClientUrl` | `(incoming: string) => string \| null` | 解析 `<scheme>://expo-development-client/?...&url=<encoded>` 中的 `url` 查询参数并执行 `decodeURIComponent`；不匹配、为空或解码失败时返回 `null`。 |
| `recentServers` | `(context: common.UIAbilityContext) => string[]` | 从 ArkData `preferences`（库名 `'expo-dev-launcher'`，键名 `'history'`）同步读取最近连接列表（过滤非字符串项，最多返回 5 条）。 |
| `rememberServer` | `(context: common.UIAbilityContext, value: string) => Promise<void>` | 将服务器地址去重并置顶写入 `preferences`（保留最近 5 条）后异步调用 `flush()` 落盘。 |

### 与上游平台的差异说明

- 上游 iOS / Android 版 `expo-dev-launcher` 包含完整的原生启动器界面、EAS 账号登录、EAS Updates 分支列表及 `app.plugin.js` 配置插件。
- HarmonyOS 伴生包当前聚焦于本地开发调试核心闭环（`LauncherView` 手动连接与历史记录、离线 `rawfile/index.js` 启动、`expo-development-client` 深链跳转及 `ExpoDevLauncher.loadApp`），不包含 HarmonyOS 侧 Config Plugin、EAS 账号认证与云端更新列表 UI。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_DEV_SERVER_URL` | `metroURL` / `loadApp` 收到非字符串、空字符串、包含空白或 `..`、端口不在 `1..65535` 或不符合 `http(s)://` / `host:port` 格式的地址。 |
| `ERR_DEV_CLIENT_DISABLED` | 调用 `loadApp` 时当前 `UIAbility` 未通过 `@expo-rnoh/expo-dev-menu-interface` 注册 `Launcher`（常见于未启用 `--dev-client` 的普通构建包）。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 允许开发客户端连接本地或局域网 Metro 开发服务器拉取 JS Bundle。 | 已在伴生包 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明，自动合入应用权限清单。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
