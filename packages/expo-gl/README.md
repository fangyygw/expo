# @expo-rnoh/expo-gl

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-gl) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/gl-view/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-gl` 的 HarmonyOS 伴生实现（ArkTS 原生视图与模块、C++/JSI OpenGL ES 3.0 渲染层及 JS 平台差异适配层），基于 HarmonyOS `XComponent`、`OHNativeWindow`、EGL / OpenGL ES 3.0 与 `@kit.ImageKit` 提供硬件加速 WebGL 渲染、离屏无头上下文与帧缓冲截图能力，与官方 `expo-gl` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-gl@57.0.4`，当前伴生包版本 `57.0.4-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-gl
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';

export default function App() {
  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0.5, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.flush();
    gl.endFrameEXP();
  };

  return <GLView style={{ width: 300, height: 300 }} onContextCreate={onContextCreate} />;
}
```

本包不包含 Config Plugin，本身也无需在 `module.json5` 中声明额外系统权限。原生 HAR 依赖 `@expo-rnoh/expo-image-loader`（用于 `takeSnapshotAsync` 将像素编码保存到应用缓存目录）与 `@expo-rnoh/expo-modules-core`。若搭配 `expo-camera` 使用 `createCameraTextureAsync`，需按 `expo-camera` 要求声明并申请相机权限（`ohos.permission.CAMERA`）。

## API 对照表

原生层注册 `ExpoGL` 模块（`GLModule`）与 `ExpoGL` 原生视图（`GLSurface`，底层基于 ArkUI `XComponentType.SURFACE`），并在 C++ 侧通过 JSI 向 `globalThis.expo.__glInvoke` 注入原生上下文创建、像素回读与销毁能力，为每个上下文启动独立的 EGL / OpenGL ES 3.0 渲染线程。JS 差异层位于 `overlay/src/GLView.tsx`、`overlay/src/GLBindings.harmony.ts` 与 `overlay/src/GLBindings.ts`。

### Components & Classes

#### `GLView`

继承自 `React.Component<GLViewProps>` 的 OpenGL ES 渲染视图组件，挂载后创建基于 `XComponent` 的渲染表面与 OpenGL ES 3.0 上下文。

##### Props（`GLViewProps`）

| 属性 | 类型 | 默认值 | HarmonyOS 行为与说明 |
| --- | --- | --- | --- |
| `onContextCreate` | `(gl: ExpoWebGLRenderingContext) => void` | 必填 | 支持。`GLSurface` 的 `XComponent` 触发 `onLoad` 获得 `surfaceId` 后，C++ 侧通过 `OH_NativeWindow_CreateNativeWindowFromSurfaceId` 绑定 EGL 窗口表面并创建 OpenGL ES 3.0 上下文（优先 RGBA8888 + Depth16 + Stencil8，失败回退至 RGBA8888 + Depth16），初始化 WebGL 绑定后回调该函数。组件卸载或 `onSurfaceDestroy` 触发时自动销毁对应上下文。 |
| `msaaSamples` | `number` | `4` | **iOS 专属属性**。JS 适配层仅在 `Platform.OS === 'ios'` 时透传该属性，HarmonyOS 上忽略。 |
| `enableExperimentalWorkletSupport` | `boolean` | `false` | 支持（需项目集成 `react-native-reanimated`）。为 `true` 时在上下文创建阶段通过 `executeOnUIRuntimeSync` 调用原生 `installOnUI()`，将 WebGL 绑定安装到 Reanimated UI Worklet 运行时，且 C++ 命令队列已启用多线程互斥保护。不支持在挂载后动态更改该属性（修改仅输出警告）。 |
| `nativeRef_EXPERIMENTAL` | `(callback: ComponentOrHandle \| null) => void` | — | 支持。接收底层原生视图引用的回调。 |
| `...viewProps` | `ViewProps` | — | 支持全部标准 React Native `ViewProps`，外层由 `View` 容器承载，内部 `NativeView` 占满 `flex: 1`。 |

##### Static Methods & Fields

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `GLView.createContextAsync` | `() => Promise<ExpoWebGLRenderingContext>` | 支持。向原生传入空 `surfaceId`，创建 `1×1` EGL Pbuffer 无头上下文（初始视口为 `300×150`）并安装 WebGL 绑定。使用完毕须手动调用 `GLView.destroyContextAsync()` 释放线程与 EGL 资源。 |
| `GLView.destroyContextAsync` | `(exgl?: ExpoWebGLRenderingContext \| number) => Promise<boolean>` | 支持。注销全局 `__EXGLContexts` 与 Worklet 注册，停止该上下文关联的所有相机纹理轮询流，优雅退出 C++ GL 渲染线程并销毁 EGL 上下文、表面与 `OHNativeWindow`。上下文存在并成功销毁返回 `true`，否则返回 `false`。 |
| `GLView.takeSnapshotAsync` | `(exgl?: ExpoWebGLRenderingContext \| number, options?: SnapshotOptions) => Promise<GLSnapshot>` | 支持。校验 `rect`（默认 `{ x: 0, y: 0, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight }`，像素总数上限 `16,777,216`，即 64 MiB RGBA）、`compress`（`0..1`）与 `format`（`'jpeg' \| 'png' \| 'webp'`）；在 GL 线程保存/恢复 `GL_PIXEL_PACK_BUFFER` 及 `GL_PACK_*` 状态后通过 `glReadPixels` 读取像素（`flip` 默认 `false` 时自动垂直翻转以匹配常规图像坐标系），交由 `GLModule.saveFrame` 经 `@kit.ImageKit` 创建 `PixelMap` 并通过 `ImageLoader.save` 编码写入缓存目录，最后在 `finally` 中释放 `PixelMap` 并恢复原 `GL_READ_FRAMEBUFFER` 绑定。返回对象同时提供 `uri` 与 `localUri`（二者值相同）、`width`、`height`。 |
| `GLView.getWorkletContext` | `(contextId: number) => ExpoWebGLRenderingContext \| undefined` | `@deprecated`，请改用顶层导出函数 `getWorkletContext(contextId)`。 |
| `GLView.NativeView` | `any` | 支持。指向 `requireNativeViewManager('ExpoGL')` 的原生视图管理器组件。 |

##### Instance Methods & Properties

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `takeSnapshotAsync` | `(options?: SnapshotOptions) => Promise<GLSnapshot>` | 支持。使用当前实例的 `exglCtxId` 委托调用 `GLView.takeSnapshotAsync()`。 |
| `createCameraTextureAsync` | `(cameraRefOrHandle: ComponentOrHandle) => Promise<WebGLTexture>` | 支持（需配合 `@expo-rnoh/expo-camera` 已挂载的 `CameraView`）。HarmonyOS 通过 `GLBindings.harmony.ts` 从全局 `__expoCameraReaders` 查找对应节点句柄的预览帧读取器，创建 `WebGLTexture` 并每 100ms 将 RGBA 预览帧经 `gl.texImage2D` 上传至纹理（同时保护并恢复原 `TEXTURE_BINDING_2D` 绑定）。返回含数字 `id` 的纹理对象；若视图表面尚未创建或未找到已挂载的 `CameraView` 将抛错。 |
| `destroyObjectAsync` | `(glObject: WebGLObject) => Promise<boolean>` | 支持。用于释放由 `createCameraTextureAsync` 创建的相机纹理：停止对应轮询定时器并调用 `gl.deleteTexture` 销毁纹理。匹配到活跃相机纹理流并释放成功返回 `true`，否则返回 `false`。 |
| `exglCtxId` | `number \| undefined` | 支持。当前 `GLView` 关联的原生 EXGL 上下文 ID；表面创建后赋值，销毁后重置为 `undefined`。 |
| `nativeRef` | `ComponentOrHandle` | 支持。底层原生视图组件引用。 |

### Functions

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getWorkletContext` | `(contextId: number) => ExpoWebGLRenderingContext \| undefined` | 支持（支持作为 Reanimated worklet 调用）。HarmonyOS 侧直接从 `global.__EXGLContexts?.[String(contextId)]` 读取对应的 `ExpoWebGLRenderingContext`。 |

### WebGL 上下文与平台差异说明

`onContextCreate` 与 `GLView.createContextAsync()` 返回的 `ExpoWebGLRenderingContext` 扩展自标准 `WebGL2RenderingContext`，基于 OpenGL ES 3.0 提供 WebGL 1.0 / WebGL 2.0 绑定：

- **Expo 扩展方法**：
  - `contextId: number`：当前上下文的唯一数字 ID。
  - `endFrameEXP(): void`：提交当前批处理命令并标记下一帧需要调用 `eglSwapBuffers` 上屏。
  - `flushEXP(): void`：立即将当前 JS 侧批处理命令队列提交至 GL 渲染线程执行。
  - `__expoSetLogging(option: GLLoggingOption): void`：启用或关闭 WebGL 调用日志与错误检查。
- **本地图片纹理路径兼容**：在 `texImage2D` / `texSubImage2D` 传入含 `{ localUri }` 的图片对象时，HarmonyOS 在 `EXGLImageUtils.cpp` 中自动剥离 `fileUri.getUriFromPath()` 生成的 `file://<bundleName>/data/...` 形式的包名 authority，解码本地 JPEG / PNG 文件作为纹理像素源。
- **上游共享 C++ 层的未实现方法（与 Android / iOS 一致）**：
  - 缓冲与帧缓冲/渲染缓冲相关：`getBufferSubData`、`getFramebufferAttachmentParameter`、`getRenderbufferParameter`、`renderbufferStorageMultisample`。
  - 压缩纹理与纹理参数查询相关：`compressedTexImage2D`、`compressedTexSubImage2D`、`getTexParameter`、`compressedTexImage3D`、`compressedTexSubImage3D`。
  - `getParameter(pname)` 以下绑定查询枚举尚未实现（调用会抛出异常）：`GL_COPY_READ_BUFFER_BINDING`、`GL_COPY_WRITE_BUFFER_BINDING`、`GL_RENDERBUFFER_BINDING`、`GL_SAMPLER_BINDING`、`GL_TEXTURE_BINDING_2D_ARRAY`、`GL_TEXTURE_BINDING_3D`、`GL_TEXTURE_BINDING_CUBE_MAP`、`GL_TRANSFORM_FEEDBACK_BINDING`、`GL_TRANSFORM_FEEDBACK_BUFFER_BINDING`、`GL_UNIFORM_BUFFER_BINDING`、`GL_VERTEX_ARRAY_BINDING`。

### Enums & Types

| 名称 | 定义 / 值 | HarmonyOS 说明 |
| --- | --- | --- |
| `GLLoggingOption` | `DISABLED = 0`, `METHOD_CALLS = 1`, `GET_ERRORS = 2`, `RESOLVE_CONSTANTS = 4`, `TRUNCATE_STRINGS = 8`, `ALL = 15` | 全部支持，可按位组合传入 `gl.__expoSetLogging()`。启用 `GET_ERRORS` 会在每次 GL 调用后执行阻塞式 `getError()`，显著影响性能。 |
| `SnapshotOptions` | `{ flip?: boolean; framebuffer?: WebGLFramebuffer; rect?: { x: number; y: number; width: number; height: number }; format?: 'jpeg' \| 'png' \| 'webp'; compress?: number }` | 全部选项均支持。`format` 默认 `'jpeg'`，HarmonyOS 原生支持 `'jpeg'`、`'png'` 与 `'webp'`；`compress` 默认 `1.0`；`flip` 默认 `false`。 |
| `GLSnapshot` | `{ uri: string \| Blob \| null; localUri: string; width: number; height: number }` | HarmonyOS 返回本地缓存文件 URI（`uri` 与 `localUri` 均为 `file://...` 字符串）及快照宽高。 |
| `ExpoWebGLRenderingContext` | 扩展 `WebGL2RenderingContext`，增加 `contextId`、`endFrameEXP()`、`flushEXP()`、`__expoSetLogging()` | WebGL 渲染上下文接口。 |
| `GLViewProps` | `ViewProps & { onContextCreate(gl: ExpoWebGLRenderingContext): void; msaaSamples?: number; enableExperimentalWorkletSupport?: boolean; nativeRef_EXPERIMENTAL?(callback: ComponentOrHandle \| null): void }` | `GLView` 组件属性类型。 |
| `SurfaceCreateEvent` | `{ nativeEvent: { exglCtxId: number } }` | 原生表面创建事件类型（HarmonyOS 原生视图通过 `surfaceId` 在 JS 适配层桥接并换取 `exglCtxId`）。 |
| `WebGLObject` | `{ id: number }` | GL 对象句柄类型，用于 `destroyObjectAsync`。 |
| `ComponentOrHandle` | `null \| number \| Component<any, any> \| ComponentClass<any>` | 视图组件引用或原生节点句柄类型。 |

### Error codes

| 错误码 / 异常 | 触发条件 |
| --- | --- |
| `ERR_GL_NOT_AVAILABLE` | 全局 `__EXGLContexts` 未初始化（例如原生 JSI 绑定未就绪或处于不支持的远程调试环境）。 |
| `ERR_GL_FRAME_SIZE` | 原生 `saveFrame` 收到的快照宽高非正安全整数，或 `width * height * 4` 超过 64 MiB 限制。 |
| `ERR_GL_FRAME_DATA` | 原生 `saveFrame` 收到的像素字节数与 `width * height * 4` 不匹配。 |
| `ERR_IMAGE_OPTIONS` / `ERR_IMAGE_WRITE` | 快照编码落盘阶段（`@expo-rnoh/expo-image-loader`）检测到非法输出格式/压缩比或写文件失败。 |
| `RangeError` / `TypeError` / `Error` | 快照 `rect` 越界或像素总数超过 `16,777,216`、`compress` 超出 `[0, 1]`、`format` 非 `'jpeg' \| 'png' \| 'webp'`、EGL 上下文/帧缓冲不完整、上下文已关闭或相机预览未就绪。 |

### Permissions

本包本身无需任何 HarmonyOS 系统权限；使用 `createCameraTextureAsync` 联动 `expo-camera` 时需遵循 `expo-camera` 的相机权限要求。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
