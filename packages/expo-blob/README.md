# @expo-rnoh/expo-blob

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-blob) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/blob/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-blob` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.ArkTS` 与 `@expo-rnoh/expo-modules-core` 的 `SharedObject` 机制实现符合 Web 标准的 `Blob` 二进制大对象存储、切片与编解码能力，与官方 `expo-blob` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-blob@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-blob
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { Blob } from 'expo-blob';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册模块 `ExpoBlob`（`BlobModule`）及其 `SharedObject` 类 `Blob`（`Blob.ets`），由上游 `expo-blob` JS 类直接继承并补齐 `arrayBuffer()`、`stream()`、`toString()` 与 `Blob.length`。

### Classes

#### `Blob`

符合 Web File API 规范的不可变原始二进制数据对象（继承自 `SharedObject`）。

| 成员 | 签名 / 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `new Blob` | `(blobParts?: BlobPart[] \| Iterable<BlobPart>, options?: BlobPropertyBag) => Blob` | 支持。按顺序将 `string`、`ArrayBuffer`、`TypedArray`、嵌套 `Blob`（以及其他经 `String(...)` 转换的值）拆分为原生 `StringBlobPart` / `BufferBlobPart` / `NestedBlobPart` 存储；支持传入任意可迭代 `blobParts`。`options.type` 仅允许可见 ASCII 字符（`0x20`–`0x7E`）并转为小写，非法值回退为空字符串 `''`；`options.endings` 支持 `'transparent'`（默认）与 `'native'`（HarmonyOS 原生层将 `\r\n` 与独立 `\r` 统一规范化为 `\n`），传入其他值抛出 `TypeError`。未使用 `new` 调用或传入非法 `blobParts` 时抛出 `TypeError`。 |
| `Blob.length` | `number`（静态只读） | 支持。固定返回 `0`（对齐 Web 标准 `Blob.length`）。 |
| `size` | `number`（只读） | 支持。返回 `Blob` 包含的总字节数（累加各内部片段字节长度并缓存；字符串片段按 UTF-8 字节计数）。 |
| `type` | `string`（只读） | 支持。返回归一化后的 MIME 类型字符串，未指定或非法时为 `''`。 |
| `slice` | `(start?: number, end?: number, contentType?: string) => Blob` | 支持。按字节范围 `[start, end)` 创建新的 `Blob` 实例并设置归一化后的 `contentType`（默认 `''`）；支持负索引（从末尾偏移）与省略参数。对完整落入范围内的片段直接复用内部片段引用，对跨边界片段执行子区域拷贝。 |
| `bytes` | `() => Promise<Uint8Array>` | 支持。异步将所有内部片段合并写入并返回一个完整的 `Uint8Array`。 |
| `text` | `() => Promise<string>` | 支持。异步合并字节后通过 `@kit.ArkTS` `util.TextDecoder.create('utf-8')` 解码为 UTF-8 字符串（空 `Blob` 返回 `''`）。 |
| `arrayBuffer` | `() => Promise<ArrayBuffer>` | 支持。调用原生 `bytes()` 后切分并返回一个全新的 `ArrayBuffer` 副本。 |
| `stream` | `() => ReadableStream` | 支持。由上游 JS 实现，返回支持 BYOB 读取的字节 `ReadableStream`（默认每块 `65536` 字节 / 64 KiB）。与上游一致，首次读取时会将完整字节载入内存后再分块输出。 |
| `toString` | `() => string` | 支持。固定返回 `'[object Blob]'`。 |
| `release` | `() => void` | 支持（继承自 `SharedObject`）。主动释放原生侧 `Blob` 对象持有的片段缓冲区并重置内存计数（`sharedObjectDidRelease`）。 |

#### 原生内存与切片行为说明

- 原生 `Blob` 在内存中按 `InternalBlobPart[]` 持有数据：字符串通过 `util.TextEncoder` 惰性编码并缓存，二进制缓冲区在构造时复制为独立的 `Uint8Array`（支持 `ArrayBuffer`、所有 `TypedArray` 及 `DataView`），嵌套 `Blob` 直接复用子对象引用。
- 原生对象通过 `getAdditionalMemoryPressure()` 向运行时上报字节占用并在销毁时清理分段引用；但与流式磁盘落盘方案不同，读取 `bytes()` / `text()` / `arrayBuffer()` / `stream()` 时会在内存中物化完整字节缓冲区。处理超大二进制数据时，建议在使用完毕后显式调用 `blob.release()` 及时回收原生内存。

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `BlobPart` | `string \| ArrayBuffer \| ArrayBufferView \| Blob` | 可用于构造 `Blob` 的单个数据片段类型。 |
| `BlobPropertyBag` | `{ type?: string; endings?: 'transparent' \| 'native' }` | 标准 `Blob` 构造选项字典类型。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
