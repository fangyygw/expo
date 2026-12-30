# @expo-rnoh/expo-print

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-print) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/print/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-print` 的 HarmonyOS 伴生实现（原生 HAR 模块与离屏打印渲染组件），基于 HarmonyOS `@kit.BasicServicesKit`（系统打印服务）、`@kit.ArkWeb`、`@kit.CoreFileKit` 与 `@kit.NetworkKit` 提供 HTML 转 PDF 及系统打印能力，与官方 `expo-print` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-print@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-print
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Print from 'expo-print';
```

### 原生集成与 `PrintRenderer` 说明

- **自动挂载（CNG 推荐）**：本包在 HarmonyOS 上通过隐藏的 `1×1` `@kit.ArkWeb` 组件 `PrintRenderer` 完成 HTML 排版与 PDF 生成。使用 `expo prebuild -p harmony` 或 `expo run:harmony` 构建项目时，Expo CLI 会自动在宿主入口页面 `harmony/entry/src/main/ets/pages/Index.ets` 中导入并挂载 `PrintRenderer()`，无需手动修改。
- **手动原生工程**：如果你自行维护原生 `Index.ets`，需从 `@expo-rnoh/expo-print` 导入并在根 `Stack()` 中挂载 `PrintRenderer()`，否则调用 `printToFileAsync()` 或 `printAsync({ html })` 时将抛出 `ERR_PRINT_UNAVAILABLE`：

```ts
import { PrintRenderer } from '@expo-rnoh/expo-print';

// 在入口页面的根 Stack() 中挂载：
PrintRenderer()
```

- **权限声明**：本包已在 HAR 的 `module.json5` 与 `expo-module.config.json` 中声明 `ohos.permission.PRINT`，随构建自动合并。

## API 对照表

原生层注册了 `ExpoPrint`（`PrintModule`），并导出离屏渲染组件 `PrintRenderer`；无 JS 差异层与 Config Plugin。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `printAsync` | `(options: PrintOptions) => Promise<void>` | 支持。调用 `@kit.BasicServicesKit` 的 `print.print([doc.uri], ability)` 拉起系统打印面板。<br>- `options.uri` 与 `options.html` 必须且只能提供其一，同时不可并发调用。<br>- 传入 `uri`（PDF）支持四种来源：`data:...;base64,...`（解码写入 `cacheDir` 临时 PDF）、`http://` / `https://`（经 `@kit.NetworkKit` 下载至 `cacheDir` 临时 PDF）、`file:///` 或 `/` 绝对路径（转为鸿蒙 `fileUri`）以及其他有效文件 URI。<br>- 传入 `html` 时先经 `PrintRenderer` 渲染为临时 PDF（支持 `width`、`height`、`orientation`、`margins`），再提交给系统打印；在 `PrintTask` 的 `succeed` / `cancel` / `fail` 事件或调用失败时自动删除临时 PDF。<br>- `printerUrl`、`useMarkupFormatter`、`markupFormatterIOS` 为 iOS 专属选项，HarmonyOS 忽略。 |
| `printToFileAsync` | `(options?: FilePrintOptions) => Promise<FilePrintResult>` | 支持。通过 `PrintRenderer` 持有的 ArkWeb（`javaScriptAccess(false)`、`fileAccess(false)`）加载 `options.html`（超时 15 秒），调用 `web.createPdf()`（开启 `shouldPrintBackground: true`）生成 PDF 并保存至 `${ability.cacheDir}/<uuid>.pdf`。<br>- 返回 `{ uri, numberOfPages, base64? }`：`uri` 为 `fileUri.getUriFromPath()` 生成的本地 URI；`numberOfPages` 由原生扫描 PDF `/Type /Page` 对象计数（至少为 `1`）；当 `options.base64` 为 truthy 时附带不含前缀的 Base64 字符串。<br>- 页面默认尺寸为 US Letter（纵向 `612 × 792 pt`，横向 `792 × 612 pt`，按 `72 pt/inch` 换算），支持 `width`、`height` 与 `margins`（边距自动限制在页面对应宽高的 `49%` 以内，负值归零）；原生也识别 `orientation: 'landscape'`。<br>- `useMarkupFormatter`（iOS）与 `textZoom`（Android）在 HarmonyOS 上被忽略。<br>- 因离屏 WebView 禁用本地文件访问，HTML 中的本地图片建议使用 Base64 Data URI 内联。 |
| `selectPrinterAsync` | `() => Promise<Printer>` | 不支持（iOS 专属）。原生未注册 `selectPrinter`，调用将抛出 `UnavailabilityError`。 |

### Constants

| API | 类型 / 值 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `Orientation` | `{ portrait: 'portrait', landscape: 'landscape' }` | 支持。提供 `Orientation.portrait` 与 `Orientation.landscape` 常量。 |

### Types

上游导出的类型均与 `expo-print@57.0.2` 保持一致：`PrintOptions`、`FilePrintOptions`、`FilePrintResult`、`PageMargins`、`OrientationType`、`Printer`。

### ArkTS 导出组件

| 符号 | 导出包 | 说明 |
| --- | --- | --- |
| `PrintRenderer` | `@expo-rnoh/expo-print` | 隐藏的 `1×1`（`opacity(0)`、`HitTestMode.None`）ArkWeb 渲染组件，用于在宿主页面挂载 WebView 控制器以支持 HTML 转 PDF；卸载时自动释放控制器引用。 |

### Error codes

| 错误码 / 异常 | 触发条件 |
| --- | --- |
| `ERR_PRINT_UNAVAILABLE` | 宿主页面尚未挂载 `PrintRenderer`（或组件已销毁），导致渲染 WebView 不可用。 |
| `ERR_PRINT_BUSY` | 已有 HTML 转 PDF 渲染任务正在执行。 |
| `ERR_PRINT_HTML` | 调用 `printToFileAsync()` 时未提供 `html` 内容。 |
| `ERR_PRINT_OPTIONS` | 调用 `printAsync()` 时既未提供 `html` 也未提供 `uri`，或 `width` / `height` 不是有限正数。 |
| `ERR_PRINT_TIMEOUT` | ArkWeb 加载 HTML 内容超过 15 秒超时。 |
| `ERR_PRINT_EMPTY` | 生成的 PDF 或待写入的临时 PDF 字节长度为 0。 |
| `ERR_PRINT_WRITE` | 将 PDF 写入应用 `cacheDir` 失败。 |
| `ERR_PRINT_URI` | `printAsync()` 收到的 `data:` URI 缺少 `;base64,` 标记。 |
| `ERR_PRINT_DOWNLOAD` | `printAsync()` 下载远程 HTTP/HTTPS PDF 失败（非 2xx 状态码或空响应体）。 |
| `ERR_PRINT_FAILED` | 调用 `@kit.BasicServicesKit` 的 `print.print()` 失败。 |
| `UnavailabilityError` | 调用 iOS 专属的 `selectPrinterAsync()`。 |

### Permissions

| 权限名 | 声明方式与说明 |
| --- | --- |
| `ohos.permission.PRINT` | 已在伴生包 HAR 的 `module.json5` 与 `expo-module.config.json` 中自动声明，用于调用 HarmonyOS 系统打印框架。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
