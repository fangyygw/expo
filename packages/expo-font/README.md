# @expo-rnoh/expo-font

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-font) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/font/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-font` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），基于 HarmonyOS `@kit.ArkGraphics2D`、`@kit.ArkUI`、`@kit.ImageKit` 与 `@kit.CoreFileKit` 提供自定义字体运行时加载、构建期打包预注册及文本离屏渲染为 PNG 图片能力，与官方 `expo-font` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-font@57.0.4`，当前伴生包版本 `57.0.4-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-font
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { useFonts } from 'expo-font';
import * as Font from 'expo-font';
```

### Config Plugin 配置（推荐构建期打包字体）

可在 `app.json` / `app.config.js` 中通过 `expo-font` 插件在构建期将 `.ttf` / `.otf` 字体嵌入 HarmonyOS `rawfile`，应用启动时会自动注册，无需在运行时等待 `loadAsync`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-font",
        {
          "fonts": ["./assets/fonts/Inter-Regular.ttf"],
          "harmony": {
            "fonts": [
              {
                "fontFamily": "Source Serif 4",
                "fontDefinitions": [
                  {
                    "path": "./assets/fonts/SourceSerif4-Regular.otf",
                    "weight": 400
                  }
                ]
              }
            ]
          }
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会合并 `fonts` 与 `harmony.fonts`，解析文件、目录或 Node 模块路径，仅保留 `.ttf` 与 `.otf`（自动跳过 `.woff` / `.woff2`），并将去重后的字体文件与 `manifest.json` 写入 `harmony/entry/src/main/resources/rawfile/expo-fonts/`。应用启动初始化 `FontLoaderModule` 时，会自动将 `rawfile/expo-fonts/` 下的字体解包至应用沙箱 `filesDir/expo-fonts/` 并同步注册到全局字体集合与 RNOH。本包无需额外系统权限。

## API 对照表

原生层注册了 `ExpoFontLoader`（`FontLoaderModule`）与 `ExpoFontUtils`（`FontUtilsModule`）两个模块；JS 差异层位于 `overlay/src/ExpoFontLoader.ts`（在原生运行时直接绑定 `ExpoFontLoader`，在 `typeof window === 'undefined'` 的 SSR 环境下返回安全的空实现模拟对象）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `loadAsync` | `(fontFamilyOrFontMap: string \| Record<string, FontSource>, source?: FontSource) => Promise<void>` | 支持。经 `expo-asset` 将静态模块 ID、远程 URL、`Asset` 实例或 `FontResource` 下载到本地缓存文件后，调用原生 `ExpoFontLoader.loadAsync(family, localUri)`。原生层支持 `file://` URI（经 `fileUri.FileUri` 转为本地路径）或以 `/` 开头的绝对路径，校验文件存在且非空后，先同步调用 `text.FontCollection.getGlobalInstance().loadFontSync(family, 'file://' + path)`（确保紧随其后的 `renderToImageAsync` 立即可用），再调用 `appContext.registerFont(family, path)` 注册至 RNOH 文本渲染系统。若字体已在构建期或运行时注册则幂等返回。 |
| `getLoadedFonts` | `() => string[]` | 支持。同步返回当前已加载的所有字体族名称数组，包含通过 Config Plugin 构建期预注册的字体以及运行时经 `loadAsync` 加载的字体（自动去重）。 |
| `isLoaded` | `(fontFamily: string) => boolean` | 支持。先查 JS 侧内存缓存，未命中时同步查询原生 `ExpoFontLoader.getLoadedFonts()` 并回填缓存，判断字体是否已就绪。 |
| `isLoading` | `(fontFamily: string) => boolean` | 支持。同步判断 `fontFamily` 当前是否正处于 `loadAsync` 的加载中状态。 |
| `renderToImageAsync` | `(glyphs: string, options?: RenderToImageOptions) => Promise<RenderToImageResult>` | 支持。基于 `@kit.ArkUI` `OffscreenCanvasRenderingContext2D`（`LengthMetricsUnit.PX`）按当前屏幕密度 `display.getDefaultDisplaySync().densityPixels`（不可用时回退 `1`）将文本离屏绘制，再通过 `@kit.ImageKit` `image.createImagePacker()` 编码为 `image/png`（`quality: 100`）写入 `ability.cacheDir/<uuid>.png`。返回 `{ uri, width, height, scale }`，其中 `uri` 为 `file://` URI，`width` 与 `height` 为除以 `scale` 后的逻辑尺寸（dp/vp）。限制：禁止空文本、非正数 `size`/`lineHeight`、文本长度超过 `100000` 字符或渲染像素总面积超过 `16777216`（如 `4096 × 4096`）。 |
| `unloadAsync` | `(fontFamilyOrFontMap: string \| Record<string, UnloadFontOptions>, options?: UnloadFontOptions) => Promise<void>` | 支持（上游 `@hidden` 测试辅助接口）。清除 JS 缓存并调用原生 `text.FontCollection.getGlobalInstance().unloadFontSync(family)` 卸载指定字体。**仅卸载运行时经 `loadAsync` 加载的字体**，不会卸载构建期打包字体或宿主注册的字体。 |
| `unloadAllAsync` | `() => Promise<void>` | 支持（上游 `@hidden` 测试辅助接口）。在没有字体处于加载中状态时，清空 JS 缓存并卸载全部运行时加载的字体（保留构建期预注册字体）。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useFonts` | `(map: string \| Record<string, FontSource>) => [boolean, Error \| null]` | 支持。组件挂载时调用 `loadAsync(map)`，返回 `[loaded, error]`；后续动态修改 `map` 不会重新触发加载（与上游一致）。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `FontDisplay` | `AUTO = "auto"`, `SWAP = "swap"`, `BLOCK = "block"`, `FALLBACK = "fallback"`, `OPTIONAL = "optional"` | **Web 专属**（CSS `font-display`）。在 HarmonyOS 上可正常导入但不会生效。 |
| `FontSource` | `string \| number \| Asset \| FontResource` | 全部支持（静态 `require(...)`、本地/远程 URI、`Asset` 对象及 `{ uri }` 包装对象）。 |
| `FontResource` | `{ uri?: string \| number; display?: FontDisplay; default?: string; testString?: string }` | HarmonyOS 仅使用 `uri`；`display` 与 `testString` 为 Web 专属字段。 |
| `RenderToImageOptions` | `{ fontFamily?: string; size?: number; color?: string; lineHeight?: number }` | 全部支持。默认 `fontFamily = 'sans-serif'`、`size = 24`、`color = 'black'`（经 React Native `processColor` 转为 ARGB 数值传递）；含空格或引号的 `fontFamily` 会自动做 Canvas 字体名转义。 |
| `RenderToImageResult` | `{ uri: string; width: number; height: number; scale: number }` | `renderToImageAsync` 返回结构。 |
| `UseFontHook` | `(map: string \| Record<string, FontSource>) => [boolean, Error \| null]` | `useFonts` Hook 函数类型。 |
| `UnloadFontOptions` | `Pick<FontResource, 'display'>` | `@hidden` 测试卸载选项（HarmonyOS 忽略 `display`）。 |
| `ServerFontResourceDescriptor` | `{ type: 'style'; ... } \| { type: 'link'; ... }` | **Web SSR 专属**类型。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `fonts` | `(string \| FontObject)[]` | 通用字体路径（文件、目录或模块路径）或 `{ fontFamily, fontDefinitions: [{ path, weight, style? }] }` 列表。字符串形式以去除扩展名后的文件名作为 `fontFamily`；仅打包 `.ttf` / `.otf`，同名不同源自动添加 `_1`、`_2` 后缀去重。 |
| `harmony.fonts` | `(string \| FontObject)[]` | **HarmonyOS 专属扩展字段**，与顶层 `fonts` 合并后写入 `entry/src/main/resources/rawfile/expo-fonts/` 及 `manifest.json`。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_FONT_FAMILY` | `loadAsync` 传入空字符串或非字符串字体名，或 `unloadAsync` 传入空名称。 |
| `ERR_FONT_SOURCE` | `loadAsync` 字体资源为 `null`/`undefined`、非有效 `Asset`、非合法 `file://` URI 或本地字体文件不存在/为空文件。 |
| `ERR_FONT_API` | 以映射对象作为 `loadAsync` / `unloadAsync` 第一个参数时同时传入了第二个参数。 |
| `ERR_DOWNLOAD` | `expo-asset` 下载远程字体文件失败。 |
| `ERR_UNLOAD` | 在仍有字体处于加载中时调用 `unloadAllAsync`。 |
| `ERR_FONT_RENDER_EMPTY` | `renderToImageAsync` 传入空文本。 |
| `ERR_FONT_RENDER_OPTIONS` | `renderToImageAsync` 传入非正数或非有限值的 `size` 或 `lineHeight`。 |
| `ERR_FONT_RENDER_TOO_LARGE` | `renderToImageAsync` 文本长度超过 `100000` 字符，或渲染画布像素尺寸非法（`width < 1`、`height < 1` 或 `width * height > 16777216`）。 |
| `ERR_FONT_RENDER` | 离屏渲染生成的 PNG 写入缓存文件字节数不完整。 |

### Permissions

本包无需任何 HarmonyOS 系统权限（若运行时通过 `http(s)://` URL 下载远程字体，网络权限由底层依赖 `expo-asset` 自动声明）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
