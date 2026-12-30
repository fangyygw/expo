# @expo-rnoh/expo-image-manipulator

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-image-manipulator) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/imagemanipulator/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-image-manipulator` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.ImageKit`（`PixelMap`）与 `@expo-rnoh/expo-image-loader` 实现图像的缩放、旋转、翻转、裁剪、内存引用链式渲染与本地编码保存，与官方 `expo-image-manipulator` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-image-manipulator@57.0.23`，当前伴生包版本 `57.0.23-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`（含本包原生依赖的 `@expo-rnoh/expo-image-loader`）。

```bash
npx expo install expo-image-manipulator
```

代码导入方式与上游 Expo 完全一致：

```ts
import {
  ImageManipulator,
  useImageManipulator,
  manipulateAsync,
  FlipType,
  SaveFormat,
} from 'expo-image-manipulator';
```

## API 对照表

原生层注册模块 `ExpoImageManipulator`（`ImageManipulatorModule`），提供 `Image` 共享对象类以及 `renderAsync`、`saveAsync` 异步方法；JS 差异层位于 `overlay/src/NativeImageManipulatorModule.harmony.ts`，实现可链式编排的 `Context`（继承 `SharedObject`）并与原生模块桥接。

> **共享引用安全持有机制**：当传入 `SharedRef<'image'>` 创建 `ImageManipulatorContext` 时，HarmonyOS JS 差异层会在构造期通过原生 `renderAsync(source, [])` 克隆并保留一份独立的 `ExpoImageRef`，保证源 `ImageRef` 被提前释放后上下文仍可正常渲染，并在 `Context.release()` 时自动释放该保留引用。

### Methods & Hooks

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ImageManipulator.manipulate` | `(source: string \| SharedRef<'image'>) => ImageManipulatorContext` | ✅ 支持。根据图片 URI 或原生 `SharedRef<'image'>` 创建新的图像处理上下文实例。 |
| `useImageManipulator` | `(source: string \| SharedRef<'image'>) => ImageManipulatorContext` | ✅ 支持。基于 `useReleasingSharedObject` 自动管理上下文生命周期，组件卸载或 `source` 变更时自动调用 `release()` 释放原生资源。 |
| `manipulateAsync` | `(uri: string, actions?: Action[], saveOptions?: SaveOptions) => Promise<ImageResult>` | ✅ 支持（上游已标记 `@deprecated`，推荐改用面向对象 API）。内部依次执行上下文变换、渲染、保存（默认 `SaveFormat.JPEG`）并自动释放临时 `Context` 与 `ImageRef`。若 `actions` 中包含仅限 Web 的 `extent` 动作，在 HarmonyOS 上会被跳过忽略。 |

### Classes

#### `ImageManipulatorContext`

继承自 `SharedObject`，提供同步链式接口记录待执行的图像变换操作，最终由 `renderAsync()` 在原生侧按顺序执行。

| 成员 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `resize` | `(size: { width?: number \| null; height?: number \| null }) => ImageManipulatorContext` | ✅ 支持。至少须提供 `width` 或 `height` 中的一个正有限数；仅提供单边时按原图比例自动推算另一边（至少为 `1px`）。原生使用 `PixelMap.scale(..., image.AntiAliasingLevel.HIGH)` 高质量缩放，并在浮点舍入导致输出与目标像素差 `1px` 时自动补缩放与裁剪以确保精确尺寸。 |
| `rotate` | `(degrees: number) => ImageManipulatorContext` | ✅ 支持。`degrees` 须为有限数值，正值顺时针旋转、负值逆时针旋转；当 `degrees % 360 !== 0` 时调用 `PixelMap.rotate(degrees)`。 |
| `flip` | `(flipType: 'vertical' \| 'horizontal') => ImageManipulatorContext` | ✅ 支持。仅接受 `'horizontal'` 或 `'vertical'`，底层调用 `PixelMap.flip(horizontal, vertical)`；传入其他方向值时抛出 `ERR_IMAGE_MANIPULATOR_FLIP`。 |
| `crop` | `(rect: { originX: number; originY: number; width: number; height: number }) => ImageManipulatorContext` | ✅ 支持。四个字段须为有限数值，原生通过 `Math.trunc` 取整并校验 `x >= 0`、`y >= 0`、`width >= 1`、`height >= 1` 且 `x + width <= size.width`、`y + height <= size.height`，越界时抛出 `ERR_IMAGE_MANIPULATOR_CROP`；底层调用 `PixelMap.crop`。 |
| `extent` | `(options: ActionExtent['extent']) => ImageManipulatorContext` | ❌ 不支持（上游标注 `@platform web`）。HarmonyOS 差异层 `Context` 未实现该方法（成员为 `undefined`）。 |
| `reset` | `() => ImageManipulatorContext` | ✅ 支持。清空当前上下文中已排队的全部变换操作，恢复为原始源图。 |
| `renderAsync` | `() => Promise<ImageRef>` | ✅ 支持。通过 `@expo-rnoh/expo-image-loader` 的 `ImageLoader.load` 加载并解码源图（支持本地路径/`file://`、`http(s)://`、`data:*;base64,*`、`rawfile://` / `asset://` / `resource://rawfile/` 及 `SharedRef<'image'>`，解码时自动按 EXIF 方向校正），顺序执行全部操作后返回新的 `ImageRef`。若上下文已释放则抛出 `Error('Context has been released')`；传入非法源对象则抛出 `Error('Invalid image reference')`。 |
| `release` | `() => void` | ✅ 支持。释放上下文状态及其内部克隆保留的源图引用，支持幂等重复调用。 |

#### `ImageRef`

继承自 `SharedRef<'image'>`，封装原生侧 `ExpoImageRef`（持有可编辑 `image.PixelMap`）。

| 成员 | 类型 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `width` | `number` | ✅ 支持。只读属性，返回渲染后图像的像素宽度。 |
| `height` | `number` | ✅ 支持。只读属性，返回渲染后图像的像素高度。 |
| `nativeRefType` | `string` | ✅ 支持。只读属性，固定为 `'image'`。 |
| `saveAsync` | `(options?: SaveOptions) => Promise<ImageResult>` | ✅ 支持。通过 `ImageLoader.save` 调用 `image.createImagePacker()` 编码写入 `${ability.cacheDir}/<uuid>.<format>`。支持 `format` 为 `'jpeg'`（默认，兼容 `'jpg'`）、`'png'`、`'webp'`；`compress` 取值 `[0, 1]`（默认 `1`，换算为 `Math.round(compress * 100)`）；`base64: true` 时在结果中附加无前缀的 Base64 字符串。 |
| `release` | `() => void` | ✅ 支持。释放底层原生 `PixelMap` 内存；若仍有并发保存操作在途，则等待操作完成后安全释放。 |

### Enums

| 枚举名称 | 成员 | 说明 |
| --- | --- | --- |
| `FlipType` | `Vertical = 'vertical'`、`Horizontal = 'horizontal'` | 图像翻转方向枚举。 |
| `SaveFormat` | `JPEG = 'jpeg'`、`PNG = 'png'`、`WEBP = 'webp'` | 图像保存编码格式与输出文件扩展名枚举。 |

### Types

| 类型名称 | 说明 |
| --- | --- |
| `ImageResult` | `{ uri: string; width: number; height: number; base64?: string }`，保存结果对象（`uri` 为 `file://` URI）。 |
| `SaveOptions` | `{ base64?: boolean; compress?: number; format?: SaveFormat }`，图像保存配置项。 |
| `Action` | `ActionResize \| ActionRotate \| ActionFlip \| ActionCrop \| ActionExtent`（供 `manipulateAsync` 使用的联合动作类型；`ActionExtent` 仅 Web 平台支持）。 |

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_IMAGE_MANIPULATOR_ROTATE` | `rotate` 传入非数字或非有限数值的角度。 |
| `ERR_IMAGE_MANIPULATOR_FLIP` | `flip` 传入 `'horizontal'` 与 `'vertical'` 之外的翻转方向。 |
| `ERR_IMAGE_MANIPULATOR_CROP` | `crop` 参数包含非数字、非有限值，或裁剪矩形尺寸小于 `1` / 超出当前图像边界。 |
| `ERR_IMAGE_MANIPULATOR_SIZE` | `resize` 未提供 `width` 与 `height`，或提供的目标尺寸非正有限数、源图尺寸无效。 |
| `ERR_IMAGE_MANIPULATOR_ACTION` | 原生 `renderAsync` 收到未知操作类型。 |
| `ERR_IMAGE_SOURCE` / `ERR_IMAGE_LOAD` / `ERR_IMAGE_DECODE` | 底层 `@expo-rnoh/expo-image-loader` 加载或解码源图失败（URI 为空、协议不支持、HTTP 非 `2xx`、非 Base64 `data:` URI、非普通文件等）。 |
| `ERR_IMAGE_OPTIONS` / `ERR_IMAGE_WRITE` | `saveAsync` 传入非法 `format` 或超出 `[0, 1]` 的 `compress`，或缓存文件编码落盘失败。 |
| `ERR_SHARED_OBJECT_RELEASED` / `ERR_INVALID_SHARED_OBJECT` | 操作已释放的 `ImageRef` 或传入非法的共享对象引用。 |

### Permissions

本包自身不声明额外的 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。如需直接传入远程 `http://` / `https://` 图片地址交由原生加载，请确保应用已具备 `ohos.permission.INTERNET` 权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
