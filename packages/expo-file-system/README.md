# @expo-rnoh/expo-file-system

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-file-system) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/filesystem/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-file-system` 的 HarmonyOS 伴生实现（包含 ArkTS 原生模块、JS 差异覆写与 Config Plugin），与官方 `expo-file-system` 配套使用，完整支持新版面向对象 API（`File`、`Directory`、`Paths`、`FileHandle`、`DownloadTask`、`UploadTask`）及旧版兼容入口 `expo-file-system/legacy`。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-file-system@57.0.7`，当前伴生包版本 `57.0.7-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-file-system
```

代码导入方式与上游 Expo 完全一致：

```ts
// 新版面向对象 API（推荐）
import { Directory, File, Paths, DownloadTask, UploadTask } from 'expo-file-system';

// 旧版函数式兼容 API
import * as LegacyFileSystem from 'expo-file-system/legacy';
```

### Config Plugin 与权限配置

本伴生包自带 HarmonyOS Config Plugin（`app.plugin.js`），并在 `expo-module.config.json` 与原生 HAR `module.json5` 中声明了 `ohos.permission.INTERNET` 权限（用于文件下载与上传）。

- 执行 `expo prebuild -p harmony` 时，伴生插件会自动调用 `withHarmonyPermissions(config, ['ohos.permission.INTERNET'])`，将 `ohos.permission.INTERNET` 写入宿主工程的 `harmony/entry/src/main/module.json5`（自动去重并保留已有权限）。
- 在 `app.json` / `app.config.js` 中按上游方式配置 `expo-file-system` 插件时，其 iOS 专属选项（`supportsOpeningDocumentsInPlace`、`enableFileSharing`）会被完整保留而不影响 HarmonyOS 构建：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-file-system",
        {
          "supportsOpeningDocumentsInPlace": true,
          "enableFileSharing": true
        }
      ]
    ]
  }
}
```

## HarmonyOS 实现架构与沙箱约束

| 模块 / 层次 | 实现位置与底层能力 | 说明 |
| --- | --- | --- |
| 原生文件系统与选择器 | `FileSystemModule`（原生模块名 `FileSystem`） | 基于 `@kit.CoreFileKit`（`fileIo`、`fileUri`、`picker`、`statfs`）、`@kit.CryptoArchitectureKit`（`cryptoFramework` MD5）、`@kit.ArkData`（`uniformTypeDescriptor` MIME 推断）与 `@kit.ArkTS`（`util` Base64 / UTF-8 / UUID）实现。 |
| 打包资源只读访问 | `BundleAssets` | 将 `asset:///` 映射到应用 `rawfile/assets/`（经 `ability.resourceManager` 读取），不暴露 `rawfile` 根目录下的宿主 JS、配置或证书文件。支持查询、列举、读取、MD5、只读句柄打开及作为 `copy`/`copySync` 源路径；不支持写入、创建、删除或移动。 |
| 原子复制 | `CopyOperation` | 在目标父目录下创建临时目录 `.expo-copy-XXXXXX` 完成文件/目录树复制后，再通过同文件系统 `renameSync` 原子提交；覆写失败时自动回滚原目标，避免破坏已有文件。 |
| 文件变更监听 | `FileWatcher`（`ExpoFileSystemWatcher`） | 基于 `fileIo.createWatcher(root, 0xfca, callback)` 实现，支持 `created`、`modified`、`deleted`、`renamed` 四类事件、按路径防抖以及 50ms 窗口内 `MOVED_FROM`/`MOVED_TO` 关联生成 `newTarget`。 |
| 网络下载与上传 | `overlay/src/internal/HarmonyTransfers.ts`、`HarmonyRange.ts` | 基于 `XMLHttpRequest` + 原生磁盘读写实现：下载默认采用 1 MiB HTTP `Range` 分片 + `.part` 临时文件 + 强 `ETag`/`Last-Modified` 校验实现断点续传与原子落盘；上传支持二进制与 `multipart/form-data`（自动将 `file://` URI 转为 POSIX 路径以适配鸿蒙 `@ohos.net.http`）。 |
| `Blob` / `FormData` 适配 | `overlay/src/File.ts`、`harmonyFormData.ts` | `File#slice()` 优先使用可选原生模块 `ExpoBlob` 构造 `Blob`；`File#formData()` 在 JS 侧直接解析 `application/x-www-form-urlencoded` 与带 `boundary` 的 `multipart/form-data`。 |
| 旧版 API 桥接 | `overlay/src/legacy/ExponentFileSystem.harmony.ts` | 通过 `LegacyStorage` 适配 `expo-file-system/legacy` 子路径，复用底层原生 `FileSystem` 与 `HarmonyTransfers`（替代上游 `ExponentFileSystem` 原生模块）。 |

> **路径与安全边界**：原生 `FileSystemRuntime` 默认仅允许访问 `ability.filesDir`（`Paths.document`）、`ability.cacheDir`（`Paths.cache`）、`asset:///`（只读）以及当前进程通过 `Directory.pickDirectoryAsync()` 由用户授权选中的目录。拒绝越界路径、`.`/`..`/空字节路径段、根目录自身删改，以及路径上的符号链接（抛出 `ERR_FILE_URI`）。

## API 对照表

### 主入口 `expo-file-system`

> 注：主入口同时导出了一组与 `expo-file-system/legacy` 同名的已废弃函数（如 `getInfoAsync`、`readAsStringAsync`、`writeAsStringAsync`、`deleteAsync`、`moveAsync`、`copyAsync`、`makeDirectoryAsync`、`readDirectoryAsync`、`downloadAsync`、`uploadAsync`、`createDownloadResumable`、`createUploadTask`、`getFreeDiskStorageAsync`、`getTotalDiskCapacityAsync`、`getContentUriAsync`、`deleteLegacyDocumentDirectoryAndroid`）。与上游 SDK 57 一致，直接从 `expo-file-system` 调用这些函数会在运行时抛出废弃异常，请使用新版类 API 或改从 `expo-file-system/legacy` 导入。

#### `Paths` 类（目录常量、磁盘空间与路径工具）

| 成员 | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `Paths.document` | `Directory` | **已支持**。指向 `fileUri.getUriFromPath(ability.filesDir)`（应用持久化文档目录）。 |
| `Paths.cache` | `Directory` | **已支持**。指向 `fileUri.getUriFromPath(ability.cacheDir)`（应用缓存目录）。 |
| `Paths.bundle` | `Directory` | **已支持**。指向只读打包资源根 `asset:///`（对应 `rawfile/assets/`）。 |
| `Paths.appleSharedContainers` | `Record<string, Directory>` | **平台差异（iOS 专属）**。HarmonyOS 无 Apple App Group 容器，固定返回空对象 `{}`。 |
| `Paths.totalDiskSpace` | `number` | **已支持**。调用 `statfs.getTotalSizeSync(ability.filesDir)` 返回内部存储总字节数。 |
| `Paths.availableDiskSpace` | `number` | **已支持**。调用 `statfs.getFreeSizeSync(ability.filesDir)` 返回内部存储可用字节数。 |
| `Paths.info` | `(...uris: string[]) => PathInfo` | **已支持**。返回 `{ exists: boolean, isDirectory: boolean \| null }`；路径不存在、越界或非法时返回 `{ exists: false, isDirectory: null }`。 |
| `Paths.join` / `relative` / `isAbsolute` / `normalize` / `dirname` / `basename` / `extname` / `parse` | 继承自 `PathUtilities` | **已支持**。纯 JS 跨平台实现，支持传入 `string \| File \| Directory`。 |

#### `File` 类（文件对象、读写、流、选择器与传输入口）

| 成员 | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `new File(...uris)` | `(...uris: (string \| File \| Directory)[]) => File` | **已支持**。拼接 URI 并校验路径类型（若目标已存在且为目录则抛出 `ERR_FILE_TYPE`）。 |
| `uri` / `name` / `extension` / `parentDirectory` | `string` / `string` / `string` / `Directory` | **已支持**。调用 `move`/`moveSync`/`rename` 后 `uri` 自动更新。 |
| `exists` | `boolean` | **已支持**。路径存在且为常规文件（或只读打包资源文件）时返回 `true`。 |
| `size` | `number` | **已支持**。返回文件字节数；不存在或非文件时返回 `0`。 |
| `lastModified` / `modificationTime` | `number \| null` | **已支持**。返回毫秒级修改时间戳（`stat.mtime * 1000`）；`asset://` 或不存在时返回 `null`（`modificationTime` 已废弃）。 |
| `creationTime` | `number \| null` | **已支持**。返回毫秒级创建时间戳（`stat.ctime * 1000`）；`asset://` 或不存在时返回 `null`。 |
| `md5` | `string \| null` | **已支持**。使用 `cryptoFramework.createMd('MD5')` 以 64 KiB 分块流式计算十六进制 MD5；支持 `asset://`；不存在返回 `null`。 |
| `type` | `string` | **已支持**。优先返回 `Directory#createFile()` 记录的显式 MIME，其次经 `uniformTypeDescriptor` 按扩展名查询；无法识别或不存在返回 `''`。 |
| `contentUri` | `string` | **平台差异（Android 专属）**。HarmonyOS 直接返回当前 `this.uri`（不生成 Android `content://` URI）。 |
| `create` | `(options?: FileCreateOptions) => void` | **已支持**。创建空文件，支持 `intermediates`（递归建父目录）与 `overwrite`；创建后会清除旧的显式 MIME 缓存。 |
| `write` | `(content: string \| Uint8Array, options?: FileWriteOptions) => void` | **已支持**。写入 UTF-8 文本、Base64 字符串或二进制 `Uint8Array`，支持 `encoding`（`'utf8' \| 'base64'`）与 `append`。 |
| `text` / `textSync` | `() => Promise<string>` / `() => string` | **已支持**。以 UTF-8 读取文件全部文本内容，支持 `asset://`。 |
| `base64` / `base64Sync` | `() => Promise<string>` / `() => string` | **已支持**。以 Base64 编码字符串读取文件内容，支持 `asset://`。 |
| `bytes` / `bytesSync` | `() => Promise<Uint8Array<ArrayBuffer>>` / `() => Uint8Array` | **已支持**。读取完整字节数组，支持 `asset://`。 |
| `arrayBuffer` / `json` | `() => Promise<ArrayBuffer>` / `() => Promise<any>` | **已支持**。分别基于 `bytes()` 与 `JSON.parse(await text())` 实现。 |
| `slice` | `(start?: number, end?: number, contentType?: string) => Blob` | **已支持（JS Overlay）**。截取字节片段并优先通过原生 `ExpoBlob` 构造 `Blob`（不可用时回退全局 `Blob`）。 |
| `formData` | `() => Promise<FormData>` | **已支持（JS Overlay）**。按文件 `type` 解析 `application/x-www-form-urlencoded` 或带 `boundary` 的 `multipart/form-data`，文件分片包装为 `Blob`。 |
| `open` | `(mode?: FileMode) => FileHandle` | **已支持**。默认 `FileMode.ReadWrite`（`'rw'`）；支持 `r`、`w`、`rw`、`wa`、`wt` 五种模式；`asset://` 仅允许 `'r'`。 |
| `readableStream` / `stream` / `writableStream` | `() => ReadableStream` / `() => WritableStream` | **已支持**。基于 `FileHandle` 提供标准 Web Streams 读写接口。 |
| `info` | `(options?: InfoOptions) => FileInfo` | **已支持**。返回 `{ exists, uri, isDirectory, size, modificationTime, creationTime, md5? }`；`options.md5` 为 `true` 时附加 MD5；不存在返回 `{ exists: false, uri }`。 |
| `copy` / `copySync` | `(destination: Directory \| File, options?: RelocationOptions) => Promise<void> \| void` | **已支持**。通过 `CopyOperation` 暂存并原子替换；支持 `options.overwrite` 与 `asset://` 源文件；目标为已存在目录时自动拼入原文件名。 |
| `move` / `moveSync` | `(destination: Directory \| File, options?: RelocationOptions) => Promise<void> \| void` | **已支持**。重命名/移动文件，更新 `this.uri` 并迁移显式 MIME 记录；支持 `options.overwrite`。 |
| `rename` | `(newName: string) => void` | **已支持**。同目录下重命名并更新 `this.uri`（不允许覆盖同名目标）。 |
| `delete` | `() => void` | **已支持**。删除文件并清理显式 MIME 记录。 |
| `watch` | `(callback: (event: WatchEvent<File>) => void, options?: WatchOptions) => WatchSubscription` | **已支持**。监听单文件变更，支持 `debounce`（默认 `100` ms）与 `events` 过滤；文件被删除或重命名时自动停止监听。 |
| `upload` | `(url: string, options?: UploadOptions) => Promise<UploadResult>` | **已支持**。创建 `UploadTask` 并立即执行上传。 |
| `createUploadTask` | `(url: string, options?: UploadOptions) => UploadTask` | **已支持**。创建未启动的 `UploadTask` 实例以便控制进度、状态与取消。 |
| `File.downloadFileAsync` | `(url: string, destination: Directory \| File, options?: DownloadOptions) => Promise<File>` | **已支持**。下载远程文件到本地文件或目录（目录目标按 URL 末段推导文件名），支持 `headers`、`idempotent`、`onProgress`、`signal`（`AbortSignal`），下载至 `.part` 临时文件完成后原子落盘。 |
| `File.createDownloadTask` | `(url: string, destination: Directory \| File, options?: DownloadTaskOptions) => DownloadTask` | **已支持**。创建支持暂停/恢复、进度监听与取消的 `DownloadTask` 实例。 |
| `File.pickFileAsync` | `(options?: PickSingleFileOptions \| PickMultipleFilesOptions) => Promise<PickSingleFileResult \| PickMultipleFilesResult>`（兼容旧重载 `(initialUri?, mimeType?)`） | **已支持**。拉起鸿蒙 `picker.DocumentViewPicker`：支持单选/多选（`multipleFiles`）、`initialUri`（映射至 `defaultFilePathUri`），并通过 `uniformTypeDescriptor` 与通配符表将 `mimeTypes` 转为 `fileSuffixFilters`。选中文件会自动复制到 `cacheDir/ExpoFileSystemPicker/<uuid>/<name>` 返回沙箱可读写 `File` 实例；新版选项重载取消时返回 `{ result: null, canceled: true }`，旧版位置参数重载取消时抛出 `ERR_FILE_PICKER_CANCELLED`。 |

#### `Directory` 类（目录对象、遍历、监听与目录选择器）

| 成员 | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `new Directory(...uris)` | `(...uris: (string \| File \| Directory)[]) => Directory` | **已支持**。拼接 URI 并校验路径类型（若路径已存在且为文件则抛出 `ERR_FILE_TYPE`）。 |
| `uri` / `name` / `parentDirectory` | `string` / `string` / `Directory` | **已支持**。 |
| `exists` | `boolean` | **已支持**。路径存在且为目录（含 `asset:///` 打包目录）时返回 `true`。 |
| `size` | `number \| null` | **已支持**。存在时递归统计目录内所有常规文件字节数总和（跳过符号链接）；不存在返回 `null`。 |
| `create` | `(options?: DirectoryCreateOptions) => void` | **已支持**。支持 `intermediates`（递归创建）、`overwrite`（先删后建）与 `idempotent`（已存在目录时静默成功）。 |
| `createFile` | `(name: string, mimeType: string \| null) => File` | **已支持**。在当前目录下创建空文件；若传入非空 `mimeType`，会在进程内记录供 `file.type` 返回。 |
| `createDirectory` | `(name: string) => Directory` | **已支持**。在当前目录下创建子目录。 |
| `list` | `() => (Directory \| File)[]` | **已支持**。列举直接子项并返回对应的 `Directory` / `File` 实例数组，支持 `asset:///`。 |
| `info` | `() => DirectoryInfo` | **已支持**。返回 `{ exists, uri, isDirectory, size, modificationTime, creationTime, files }`；不存在返回 `{ exists: false, uri }`。 |
| `copy` / `copySync` | `(destination: Directory \| File, options?: RelocationOptions) => Promise<void> \| void` | **已支持**。递归暂存并原子复制到目标目录（不可复制到 `File`，支持 `asset://` 目录源）。 |
| `move` / `moveSync` | `(destination: Directory \| File, options?: RelocationOptions) => Promise<void> \| void` | **已支持**。移动目录并更新 `this.uri` 及子文件显式 MIME 映射。 |
| `rename` / `delete` | `(newName: string) => void` / `() => void` | **已支持**。`delete()` 会递归删除目录及内部全部文件与子目录。 |
| `watch` | `(callback: (event: WatchEvent<Directory \| File>) => void, options?: WatchOptions) => WatchSubscription` | **已支持**。监听目录及直接子项变更，支持 `created`/`modified`/`deleted`/`renamed`、`newTarget` 关联与防抖。 |
| `Directory.pickDirectoryAsync` | `(initialUri?: string) => Promise<Directory>` | **已支持（依赖设备能力）**。先检查 `canIUse('SystemCapability.FileManagement.UserFileService.FolderSelection')`（不支持的设备抛出 `ERR_UNAVAILABLE`），再调用 `DocumentViewPicker` 的 `FOLDER` 模式选择目录，并动态将该目录加入本次会话的可访问根列表；取消时抛出 `ERR_DIRECTORY_PICKER_CANCELLED`。 |

#### `FileHandle` 类（随机读写文件句柄）

| 成员 | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `offset` | `number \| null`（可读写） | **已支持**。当前字节游标位置；关闭后为 `null`；传入非安全非负整数抛出 `ERR_FILE_OFFSET`，关闭后设置抛出 `ERR_FILE_HANDLE_CLOSED`。 |
| `size` | `number \| null`（只读） | **已支持**。返回文件当前字节大小；句柄关闭后返回 `null`。 |
| `readBytes` | `(length: number) => Uint8Array<ArrayBuffer>` | **已支持**。仅 `ReadOnly`（`'r'`）与 `ReadWrite`（`'rw'`）模式允许，读取后自动推进 `offset`。 |
| `writeBytes` | `(bytes: Uint8Array) => void` | **已支持**。非 `ReadOnly` 模式允许，从当前 `offset`（不超过当前文件大小）写入并推进 `offset`。 |
| `close` | `() => void` | **已支持**。关闭句柄并将 `offset` 置为 `null`。 |

#### `DownloadTask` 与 `UploadTask` 类（网络传输任务）

| 类与成员 | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `DownloadTask#state` | `'idle' \| 'active' \| 'paused' \| 'completed' \| 'cancelled' \| 'error'` | **已支持**。反映当前下载任务状态。 |
| `DownloadTask#downloadAsync` | `() => Promise<File \| null>` | **已支持**。启动下载；完成返回 `File`，暂停返回 `null`，失败或取消 reject（`AbortSignal` 中止抛出 `AbortError`）。`sessionType` 选项为 iOS 专属，HarmonyOS 接受并忽略。 |
| `DownloadTask#pause` / `pauseAsync` | `() => void` / `() => Promise<void>` | **已支持**。中止当前分片请求并保存已落盘字节断点；具备强 `ETag` 或 `Last-Modified` 时生成 v2 JSON 断点，否则记录重新下载标记 `'harmony-restart-v1'`。 |
| `DownloadTask#resumeAsync` | `() => Promise<File \| null>` | **已支持**。校验 `.part` 临时文件大小、资源指纹与校验器后发送 `Range` + `If-Range` 续传；若服务端不支持断点续传或无校验器则自动重新下载。 |
| `DownloadTask#savable` / `DownloadTask.fromSavable` | `() => DownloadPauseState` / `(state, options?) => DownloadTask` | **已支持**。导出/恢复可持久化断点状态（不序列化回调与 `AbortSignal`）。 |
| `DownloadTask#addListener` / `cancel` / `release` | `('progress', listener) => EventSubscription` / `() => void` / `() => void` | **已支持**。手动订阅下载进度、取消传输（同时清理 `.part` 文件）或释放资源。 |
| `UploadTask#state` | `'idle' \| 'active' \| 'completed' \| 'cancelled' \| 'error'` | **已支持**。反映当前上传任务状态。 |
| `UploadTask#uploadAsync` | `() => Promise<UploadResult>` | **已支持**。支持 `UploadType.BINARY_CONTENT`（`0`）与 `UploadType.MULTIPART`（`1`）、`httpMethod`（`POST`/`PUT`/`PATCH`）、`headers`、`fieldName`、`mimeType`、`parameters`、`onProgress`、`signal`；完成请求（含非 2xx）resolve `{ status, body, headers }`。`sessionType` 接受并忽略。 |
| `UploadTask#addListener` / `cancel` / `release` | `('progress', listener) => EventSubscription` / `() => void` / `() => void` | **已支持**。手动订阅上传进度、取消请求或释放资源。 |

#### 枚举与常量（主入口）

| 名称 | 成员 / 值 | 说明 |
| --- | --- | --- |
| `EncodingType` | `UTF8 = 'utf8'`、`Base64 = 'base64'` | 文件写入编码类型。 |
| `FileMode` | `ReadWrite = 'rw'`、`ReadOnly = 'r'`、`WriteOnly = 'w'`、`Append = 'wa'`、`Truncate = 'wt'` | `File#open()` 打开模式。 |
| `UploadType` | `BINARY_CONTENT = 0`、`MULTIPART = 1` | `UploadOptions.uploadType` 上传模式。 |
| `DEFAULT_DEBOUNCE_MS` | `100` | 文件监听器默认防抖间隔（毫秒）。 |

---

### 兼容入口 `expo-file-system/legacy`

在 HarmonyOS 上通过 `overlay/src/legacy/ExponentFileSystem.harmony.ts`（`LegacyStorage`）提供兼容实现，核心读写、目录管理、磁盘容量及上传下载均已完整适配。

#### 常量与文件/目录/磁盘方法

| API | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `documentDirectory` / `cacheDirectory` / `bundleDirectory` | `string \| null` | **已支持**。分别对应 `filesDir`、`cacheDir`（`file://.../`）与 `asset:///`，均已规范化为带尾部 `/`。 |
| `getInfoAsync` | `(fileUri: string, options?: InfoOptions) => Promise<FileInfo>` | **已支持**。不存在时返回 `{ exists: false, uri, isDirectory: false }`；存在时按 legacy 规范将 `modificationTime` 换算为**秒**，`options.md5` 为 `true` 时计算文件 MD5。 |
| `readAsStringAsync` | `(fileUri: string, options?: ReadingOptions) => Promise<string>` | **已支持**。支持 `utf8` / `base64` 编码，以及通过 `position`、`length` 按字节区间局部读取。 |
| `writeAsStringAsync` | `(fileUri: string, contents: string, options?: WritingOptions) => Promise<void>` | **已支持**。支持 `encoding`（`'utf8' \| 'base64'`）与 `append`。 |
| `deleteAsync` | `(fileUri: string, options?: DeletingOptions) => Promise<void>` | **已支持**。删除文件或递归删除目录；`options.idempotent` 为 `true` 时路径不存在不报错。 |
| `moveAsync` / `copyAsync` | `(options: RelocatingOptions) => Promise<void>` | **已支持**。支持文件与目录的移动/递归复制（覆盖已有同类型目标，拒绝文件与目录互覆）。 |
| `makeDirectoryAsync` | `(fileUri: string, options?: MakeDirectoryOptions) => Promise<void>` | **已支持**。支持 `options.intermediates` 递归创建父目录。 |
| `readDirectoryAsync` | `(fileUri: string) => Promise<string[]>` | **已支持**。返回目录下直接子项名称列表。 |
| `getFreeDiskStorageAsync` / `getTotalDiskCapacityAsync` | `() => Promise<number>` | **已支持**。返回内部存储可用/总容量字节数。 |
| `getContentUriAsync` | `(fileUri: string) => Promise<string>` | **平台差异（Android 专属）**。非 Android 平台由上游 JS 直接原样返回 `fileUri`，不转换为 Android `content://` URI。 |
| `deleteLegacyDocumentDirectoryAndroid` | `() => Promise<void>` | **平台差异（Android 专属）**。非 Android 平台为空操作，直接返回。 |

#### 旧版网络传输方法与类

| API | 签名 / 类型 | HarmonyOS 支持与实现说明 |
| --- | --- | --- |
| `downloadAsync` | `(uri: string, fileUri: string, options?: DownloadOptions) => Promise<FileSystemDownloadResult>` | **已支持**。下载至目标路径（允许覆盖），支持 `headers`、`md5`；返回 `{ uri, status, headers, mimeType, md5? }`。 |
| `uploadAsync` | `(url: string, fileUri: string, options?: FileSystemUploadOptions) => Promise<FileSystemUploadResult>` | **已支持**。支持 `FileSystemUploadType.BINARY_CONTENT` 与 `MULTIPART`、`httpMethod`、`headers`、`fieldName`、`mimeType`、`parameters`。 |
| `createDownloadResumable` / `DownloadResumable` | `(uri, fileUri, options?, callback?, resumeData?) => DownloadResumable` | **已支持**。支持 `downloadAsync()`、`pauseAsync()`、`resumeAsync()`、`savable()`、`cancelAsync()`、`fileUri` 属性及 `expo-file-system.downloadProgress` 进度回调。 |
| `createUploadTask` / `UploadTask` | `(url, fileUri, options?, callback?) => UploadTask` | **已支持**。继承 `FileSystemCancellableNetworkTask`，支持 `uploadAsync()`、`cancelAsync()` 与 `expo-file-system.uploadProgress` 进度回调。 |
| `FileSystemCancellableNetworkTask` | 抽象基类 | **已支持**。提供 `cancelAsync()` 与任务进度事件订阅管理。 |
| `EncodingType` / `FileSystemUploadType` / `FileSystemSessionType` | 枚举 | **已支持**（`FileSystemSessionType` 为 iOS 专属，HarmonyOS 忽略该配置）。 |

#### `StorageAccessFramework`（Android SAF 平台差异）

| API | HarmonyOS 支持与实现说明 |
| --- | --- |
| `StorageAccessFramework.requestDirectoryPermissionsAsync` | **不支持（Android 专属）**。Android SAF 与 `content://` URI 无法直接映射到鸿蒙沙箱路径，调用将抛出 `UnavailabilityError`。请改用新版 `Directory.pickDirectoryAsync()`。 |
| `StorageAccessFramework.readDirectoryAsync` / `makeDirectoryAsync` / `createFileAsync` | **不支持（Android 专属）**。未注册原生 SAF 桥接方法，调用将抛出 `UnavailabilityError`。 |
| `StorageAccessFramework.getUriForDirectoryInRoot` | **平台差异（Android 专属）**。仅做纯字符串拼接返回 Android SAF URI，在 HarmonyOS 文件系统上不可用。 |
| `StorageAccessFramework.readAsStringAsync` / `writeAsStringAsync` / `deleteAsync` / `moveAsync` / `copyAsync` | 为普通 legacy 对应方法的别名：传入 HarmonyOS 合法 `file://` URI 时可正常执行，不支持 Android SAF `content://` URI。 |

---

### Error codes（原生主要错误码）

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_FILE_URI` | 无效 URI、路径超出允许根目录、含非法分段（`.`/`..`/空字节）、路径包含符号链接、复制/移动路径重叠或无效 `asset://` 路径。 |
| `ERR_FILE_NAME` | `rename`、`createFile`、`createDirectory` 传入空名、`.`、`..` 或包含 `/`、`\` 的名称。 |
| `ERR_FILE_TYPE` | 文件与目录类型不匹配（例如以 `File` 指向目录、将目录复制/移动到文件等）。 |
| `ERR_FILE_EXISTS` | 目标已存在且未设置 `overwrite: true`（或目录 `idempotent: true`）。 |
| `ERR_FILE_NOT_FOUND` | 源文件/资源不存在，或 `copy`/`move` 目标目录不存在。 |
| `ERR_FILE_READ` / `ERR_FILE_WRITE` | 文件读写失败、读写不完整或读取偏移/长度参数非法。 |
| `ERR_FILE_MODE` / `ERR_FILE_HANDLE_CLOSED` / `ERR_FILE_OFFSET` / `ERR_FILE_READONLY` | `FileHandle` 打开模式非法、读写权限与模式不符、游标非法、句柄已关闭，或对只读 `asset://` 执行写操作。 |
| `ERR_FILE_DESTINATION` | `copy`/`move` 的目标参数不是 `File` 或 `Directory` 实例。 |
| `ERR_ASSET_READ` / `ERR_ASSET_LIST` | 通过 `resourceManager` 读取或列举 `asset://` 打包资源失败。 |
| `ERR_UNAVAILABLE` | 当前设备缺少 `SystemCapability.FileManagement.UserFileService.FolderSelection`，无法调用 `Directory.pickDirectoryAsync()`。 |
| `ERR_PICKER_IN_PROGRESS` | 已有文件或目录选择器处于打开状态时重复调用。 |
| `ERR_FILE_PICKER_CANCELLED` / `ERR_DIRECTORY_PICKER_CANCELLED` | 用户取消文件或目录选择。 |

### Permissions

| 权限名 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 执行文件下载（`File.downloadFileAsync`、`DownloadTask`、`downloadAsync`、`DownloadResumable`）与文件上传（`File#upload`、`UploadTask`、`uploadAsync`）。 | 已在伴生包 `app.plugin.js`、`expo-module.config.json` 与 HAR `module.json5` 中声明，随 `expo prebuild -p harmony` 自动合入。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
