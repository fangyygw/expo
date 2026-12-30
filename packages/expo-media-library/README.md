# @expo-rnoh/expo-media-library

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-media-library) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/media-library/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-media-library` 的 HarmonyOS 伴生实现（ArkTS 原生模块 HAR 与 Config Plugin），基于 HarmonyOS `@kit.MediaLibraryKit`（`photoAccessHelper`）、`@kit.ImageKit`、`@kit.CoreFileKit` 与 `@kit.ArkData` 提供媒体库读取、查询、保存、删除、相册成员管理、EXIF/位置解析及变更监听能力，与官方 `expo-media-library` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-media-library@57.0.6`，当前伴生包版本 `57.0.6-oh.8`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**（注：修改资产收藏状态 `asset.setFavorite()` 需要 **API 26+**）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-media-library
```

Expo SDK 57 中的 `expo-media-library` 提供以下模块入口，代码导入方式与上游完全一致：

- **默认入口 `expo-media-library`**（与别名 `expo-media-library/next` 等价）：新一代面向对象 API（`Asset`、`Album`、`Query` 及权限/监听函数），对应原生模块 `ExpoMediaLibraryNext`（`MediaLibraryNextModule`）。
- **传统入口 `expo-media-library/legacy`**：经典函数式 API（`getAssetsAsync`、`createAssetAsync`、`getAlbumsAsync` 等），对应原生模块 `ExpoMediaLibrary`（`MediaLibraryModule`）。

```ts
// 推荐：使用新版面向对象 API
import {
  Album,
  Asset,
  AssetField,
  MediaType,
  Query,
  requestPermissionsAsync,
} from 'expo-media-library';

// 兼容旧代码：使用传统函数式 API
import * as LegacyMediaLibrary from 'expo-media-library/legacy';
```

### Config Plugin 与权限配置

在 `app.json` / `app.config.js` 中配置插件后，执行 `expo prebuild -p harmony` 会自动向 `harmony/entry/src/main/module.json5` 写入相应的 `requestPermissions` 声明（自动检测 `mainElement` 或首个 Ability 名称作为 `usedScene.abilities`，且保留已有自定义权限项不重复覆盖），并在传入自定义文案时同步写入 `harmony/entry/src/main/resources/base/element/string.json`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-media-library",
        {
          "photosPermission": "允许 $(PRODUCT_NAME) 读取您的图片和视频",
          "savePhotosPermission": "允许 $(PRODUCT_NAME) 保存图片和视频到图库",
          "isAccessMediaLocationEnabled": true
        }
      ]
    ]
  }
}
```

| 插件选项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `photosPermission` | `string \| false` | 默认启用 | 非 `false` 时向 `module.json5` 注入 `ohos.permission.READ_IMAGEVIDEO`（`reason` 为 `$string:expo_media_library_read`，`when: "inuse"`）；传入字符串时会替换 `$(PRODUCT_NAME)` 为应用名并写入 `string.json`。设为 `false` 则不声明读权限。 |
| `savePhotosPermission` | `string \| false` | 默认启用 | 非 `false` 时向 `module.json5` 注入 `ohos.permission.WRITE_IMAGEVIDEO`（`reason` 为 `$string:expo_media_library_write`，`when: "inuse"`）；传入字符串时会替换 `$(PRODUCT_NAME)` 并写入 `string.json`。设为 `false` 则不声明写权限。 |
| `isAccessMediaLocationEnabled` | `boolean` | `false` | 设为 `true` 时额外注入 `ohos.permission.MEDIA_LOCATION`（`reason` 为 `$string:expo_media_library_location`，`when: "inuse"`），用于读取图片 GPS 位置信息；需确保应用资源中存在对应的 `expo_media_library_location` 字符串。 |
| `preventAutomaticLimitedAccessAlert` / `granularPermissions` | — | — | 上游 iOS / Android 专属选项，HarmonyOS 插件忽略。 |

> **提示**：HarmonyOS 中 `ohos.permission.READ_IMAGEVIDEO` 与 `ohos.permission.WRITE_IMAGEVIDEO` 属于受限权限，上架或真机调试需按华为应用市场/开发文档配置相应权限签名；未获 `WRITE_IMAGEVIDEO` 权限时，保存资产会自动回退弹出系统 `showAssetsCreationDialog` 授权保存对话框。

## API 对照表

### Permissions 与 Hooks（主入口、`/next` 与 `/legacy` 通用）

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `getPermissionsAsync` | `(writeOnly?: boolean, granularPermissions?: GranularPermission[]) => Promise<PermissionResponse>` | 查询媒体库权限状态。`writeOnly = true` 检查 `ohos.permission.WRITE_IMAGEVIDEO`，默认（`false`）检查 `ohos.permission.READ_IMAGEVIDEO`；若目标权限未在 `module.json5` 中声明，返回 `{ granted: false, canAskAgain: false, accessPrivileges: 'none' }`。已授权时 `accessPrivileges` 为 `'all'`，未授权为 `'none'`。`granularPermissions` 为 Android 13+ 专属参数，HarmonyOS 上忽略。 |
| `requestPermissionsAsync` | `(writeOnly?: boolean, granularPermissions?: GranularPermission[]) => Promise<PermissionResponse>` | 请求媒体库权限。`writeOnly = true` 仅申请已声明的 `WRITE_IMAGEVIDEO`；默认（`false`）申请已声明的 `READ_IMAGEVIDEO`、`WRITE_IMAGEVIDEO`，若同时声明了 `MEDIA_LOCATION` 也会一并请求。授权完成后若已有事件监听但尚未成功注册系统观察者，会自动补注册。`granularPermissions` 在 HarmonyOS 上忽略。 |
| `usePermissions` | `(options?: PermissionHookOptions<{ writeOnly?: boolean; granularPermissions?: GranularPermission[] }>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | React Hook，基于 `getPermissionsAsync` 与 `requestPermissionsAsync` 封装。 |
| `presentPermissionsPicker` / `presentPermissionsPickerAsync` | `(mediaTypes?: MediaTypeFilter[]) => Promise<void>` | **平台差异（不支持）**。Android 14+ 与 iOS 专属的受限图库授权选择器；在 HarmonyOS 上原生抛出 `ExpoError('ERR_UNAVAILABLE', ...)`。 |

### Events（主入口、`/next` 与 `/legacy` 通用）

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `addListener` | `(listener: (event: MediaLibraryAssetsChangeEvent) => void) => EventSubscription` | 订阅媒体库变更事件（底层事件名 `mediaLibraryDidChange`）。HarmonyOS 通过 `photoAccessHelper.registerChange(DEFAULT_PHOTO_URI, true, callback)` 监听系统图库变更；若启动监听时尚未获读权限，应用内执行写操作时仍会主动派发事件。回调载荷固定为 `{ hasIncrementalChanges: false }`（无增量资产数组）。 |
| `removeAllListeners` | `() => void` | 移除所有 `mediaLibraryDidChange` 监听器并注销系统变更观察者。 |
| `removeSubscription` | `(subscription: EventSubscription) => void` | 仅在 `expo-media-library/legacy` 中可用（调用 `subscription.remove()`）；主入口与 `/next` 中为已弃用桩函数，调用会在运行时抛错，请直接调用 `subscription.remove()`。 |

### 新版面向对象 API（`expo-media-library` / `expo-media-library/next`）

底层通过 `ExpoMediaLibraryNext` 的原生 `SharedObject` 类实现。注意：主入口和 `/next` 中仍保留的旧版顶层函数名（如 `getAssetsAsync`、`createAssetAsync`、`saveToLibraryAsync` 等 19 个函数）均为上游弃用警告桩，调用时会打印警告并直接抛出错误；如需旧版函数式 API 请改从 `expo-media-library/legacy` 导入。

#### `Asset` 类

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `new Asset(id)` | `constructor(id: string)` | 使用资产 ID（HarmonyOS 上为 `PhotoAsset.uri`）重建 `Asset` 实例；空字符串抛出 `ERR_INVALID_ARGUMENT`。 |
| `asset.id` | `string` | 资产唯一标识（`PhotoAsset.uri`）。 |
| `Asset.create` | `(filePath: string, album?: Album) => Promise<Asset>` | 将本地图片或视频文件（支持 `file:///...`、绝对路径或文件 URI，必须含扩展名）写入系统图库并返回 `Asset`。已授 `WRITE_IMAGEVIDEO` 时优先使用 `MediaAssetChangeRequest.createAssetRequest` 静默保存，否则或遇特定系统错误时回退弹出 `showAssetsCreationDialog`；传入 `album` 时会先校验相册存在并加入该相册。不支持音频文件（抛出 `ERR_UNSUPPORTED_MEDIA_TYPE`）。 |
| `Asset.delete` | `(assets: Asset[]) => Promise<void>` | 批量删除多个资产。底层调用 `MediaAssetChangeRequest.deleteAssets`，自动按每批最多 300 条分片执行。 |
| `asset.delete` | `() => Promise<void>` | 删除当前资产（同 `Asset.delete([asset])`）。 |
| `asset.getInfo` | `() => Promise<AssetInfo>` | 查询资产完整信息（`id`、`uri`、`filename`、`mediaType`、`width`、`height`、`duration`、`creationTime`、`modificationTime`、`isFavorite`）。若图片在媒体库中的宽高为 `0`，会通过 `@kit.ImageKit` 解码获取真实尺寸。 |
| `asset.getUri` / `getFilename` | `() => Promise<string>` | 获取资产 URI / 显示文件名。 |
| `asset.getWidth` / `getHeight` | `() => Promise<number>` | 获取图片/视频像素宽度与高度（支持图片解码回退）。 |
| `asset.getShape` | `() => Promise<Shape \| null>` | 返回 `{ width, height }`；当宽高不可用（`<= 0`）时返回 `null`。 |
| `asset.getMediaType` | `() => Promise<MediaType>` | 返回媒体类型：图片返回 `'image'`，视频返回 `'video'`。 |
| `asset.getDuration` | `() => Promise<number \| null>` | 返回视频时长（**单位：毫秒**，四舍五入）；图片或无时长时返回 `null`。 |
| `asset.getCreationTime` / `getModificationTime` | `() => Promise<number \| null>` | 返回创建/修改 UNIX 毫秒时间戳（优先读取 `DATE_ADDED_MS` / `DATE_MODIFIED_MS`，回退秒级字段乘以 1000）；不可用时返回 `null`。 |
| `asset.getFavorite` | `() => Promise<boolean>` | 读取 `PhotoKeys.FAVORITE` 收藏标记。 |
| `asset.setFavorite` | `(isFavorite: boolean) => Promise<void>` | 通过 `MediaAssetChangeRequest.setFavorite` 设置/取消收藏。**要求 HarmonyOS API 26+**，低于 API 26 抛出 `ERR_MEDIA_FAVORITE_API`。 |
| `asset.getExif` | `() => Promise<{ [key: string]: any }>` | 仅对图片有效（视频返回 `{}`）。使用 `fileIo.open` 与 `image.createImageSource().getImageProperties()` 读取 `ImageWidth`、`ImageLength`、`Make`、`Model`、`Orientation`、`DateTimeOriginal`、`ExposureTime`、`FNumber`、`ISOSpeedRatings`、`GPSLatitude`、`GPSLongitude`、`GPSLatitudeRef`、`GPSLongitudeRef`（自动过滤默认值）。读取 GPS 需声明并授予 `ohos.permission.MEDIA_LOCATION`。 |
| `asset.getLocation` | `() => Promise<Location \| null>` | 解析 EXIF GPS 字段（支持十进制度与度分秒/分数格式及 `S`/`W` 半球参考）返回 `{ latitude, longitude }`，无有效坐标时返回 `null`。 |
| `asset.getAlbums` | `() => Promise<Album[]>` | 遍历用户相册（`AlbumType.USER`），返回包含当前资产的 `Album[]`。 |
| `asset.getMediaSubtypes` / `getLivePhotoVideoUri` / `getIsInCloud` / `getOrientation` | 见上游签名 | **iOS 专属（不支持）**。在 HarmonyOS 上抛出 `UnavailabilityError`（原生侧同步注册为 `ERR_UNAVAILABLE`）。 |

#### `Album` 类

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `new Album(id)` | `constructor(id: string)` | 使用相册 ID（HarmonyOS 上为 `Album.albumUri`）重建 `Album` 实例；空字符串抛出 `ERR_INVALID_ARGUMENT`。 |
| `album.id` | `string` | 相册唯一标识（`Album.albumUri`）。 |
| `Album.getAll` | `() => Promise<Album[]>` | 获取全部用户相册（`AlbumType.USER` / `AlbumSubtype.USER_GENERIC`）。 |
| `Album.get` | `(title: string) => Promise<Album \| null>` | 按名称精确匹配相册（先查用户相册，再查系统相册），未找到返回 `null`。 |
| `album.getTitle` | `() => Promise<string>` | 获取相册显示名称（在用户相册与系统相册中按 `id` 匹配）；未找到抛出 `ERR_ALBUM_NOT_FOUND`。 |
| `album.getAssets` | `() => Promise<Asset[]>` | 获取该相册内的全部资产。 |
| `album.add` | `(assets: Asset \| Asset[]) => Promise<void>` | 通过 `MediaAlbumChangeRequest.addAssets` 将一个或多个资产添加到该相册（自动去重）。 |
| `album.removeAssets` | `(assets: Asset[]) => Promise<void>` | 通过 `MediaAlbumChangeRequest.removeAssets` 将指定资产从该相册移除（仅移除相册成员关系，不删除图库原文件）。 |
| `Album.create` | `(name: string, assetsRefs: string[] \| Asset[], moveAssets?: boolean) => Promise<Album>` | **功能缺口（不支持）**。HarmonyOS 公开 `PhotoAccessHelper` 不允许三方非系统应用创建用户相册，调用抛出 `ExpoError('ERR_UNAVAILABLE', ...)`。 |
| `Album.delete` / `album.delete` | `(albums: Album[], deleteAssets?: boolean) => Promise<void>` / `() => Promise<void>` | **功能缺口（不支持）**。HarmonyOS 公开 `PhotoAccessHelper` 不允许三方非系统应用删除用户相册，调用抛出 `ExpoError('ERR_UNAVAILABLE', ...)`。 |

#### `Query` 类

| 成员 | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `new Query()` | `constructor()` | 创建新的查询构建器实例。 |
| `query.eq` | `<T extends AssetField>(field: T, value: AssetFieldValueMap[T]) => Query` | 添加相等过滤条件，支持链式调用。 |
| `query.within` | `<T extends AssetField>(field: T, value: AssetFieldValueMap[T][]) => Query` | 添加集合包含过滤条件，支持链式调用。 |
| `query.gt` / `gte` / `lt` / `lte` | `(field: AssetField, value: number) => Query` | 添加数值比较过滤条件（`value` 须为有限数值，否则抛 `ERR_INVALID_ARGUMENT`）。 |
| `query.album` | `(album: Album) => Query` | 限定仅查询指定 `Album` 内的资产。 |
| `query.orderBy` | `(sortDescriptors: SortDescriptor \| AssetField) => Query` | 按字段或 `{ key, ascending }` 排序（传入字段名或省略 `ascending` 时默认升序），支持多次调用组合多级排序。 |
| `query.limit` / `offset` | `(n: number) => Query` | 设置返回上限 / 偏移量（须为非负安全整数，否则抛 `RangeError`）。 |
| `query.exe` | `() => Promise<Asset[]>` | 执行查询并返回 `Asset[]`（自动对缺失宽高的图片进行解码尺寸补全）。 |
| `query.exeForMetadata` | `() => Promise<AssetMetadata[]>` | 轻量级查询，直接返回 `AssetMetadata[]`，跳过图片解码尺寸补全以提升大批量遍历性能。 |

### 传统函数式 API（`expo-media-library/legacy`）

对应原生模块 `ExpoMediaLibrary`（`MediaLibraryModule`）。与新版 API 的主要数据格式差异：传统 API 中图片 `mediaType` 为 `'photo'`（新版为 `'image'`），视频 `duration` 单位为**秒**（新版为**毫秒**），缺失时间戳返回 `0`（新版为 `null`）。

| API | 签名 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 检查媒体库原生模块是否可用，在 HarmonyOS 上返回 `true`。 |
| `createAssetAsync` | `(localUri: string, album?: AlbumRef) => Promise<Asset>` | 保存本地图片/视频到系统图库并返回 `Asset`；若传入 `album`（相册对象或 ID）则会校验其存在并将资产加入该相册。不支持音频文件。 |
| `saveToLibraryAsync` | `(localUri: string) => Promise<void>` | 保存本地图片/视频到系统图库，不返回资产对象（保存策略与 `createAssetAsync` 相同）。 |
| `getAssetsAsync` | `(assetsOptions?: AssetsOptions) => Promise<PagedInfo<Asset>>` | 分页查询图库资产。支持 `first`（默认 `20`）、`after`（整数偏移字符串游标）、`album`、`mediaType`（默认 `['photo']`，仅请求 `audio`/`unknown` 时直接返回空页）、`sortBy`（通过 `DataSharePredicates` 排序，默认按 `DATE_ADDED` 降序）、`createdAfter` / `createdBefore`（毫秒级开区间过滤）。`mediaSubtypes`（iOS）与 `resolveWithFullInfo`（Android）忽略。 |
| `getAssetInfoAsync` | `(asset: AssetRef, options?: MediaLibraryAssetInfoQueryOptions) => Promise<AssetInfo>` | 查询单个资产详情，包含 `localUri`（等于 `asset.uri`）、`exif`、`location` 与 `isFavorite`；未找到返回 `null`。`options.shouldDownloadFromNetwork`（iOS 专属）忽略。 |
| `deleteAssetsAsync` | `(assets: AssetRef \| AssetRef[]) => Promise<boolean>` | 删除单个或多个资产，每批最多 300 条分片执行，成功返回 `true`。 |
| `getAlbumsAsync` | `(options?: AlbumsOptions) => Promise<Album[]>` | 查询相册列表（返回 `{ id, title, assetCount }`）。默认仅返回用户相册；`includeSmartAlbums: true` 时追加系统相册并去重。 |
| `getAlbumAsync` | `(title: string) => Promise<Album>` | 按标题精确查找相册（先用户相册后系统相册），未找到返回 `null`。 |
| `addAssetsToAlbumAsync` | `(assets: AssetRef \| AssetRef[], album: AlbumRef, copy?: boolean) => Promise<boolean>` | 向已有相册添加资产，成功返回 `true`。`copy` 为 Android 专属参数，HarmonyOS 忽略。 |
| `removeAssetsFromAlbumAsync` | `(assets: AssetRef \| AssetRef[], album: AlbumRef) => Promise<boolean>` | 从已有相册移除资产（不删除原文件），成功返回 `true`。 |
| `createAlbumAsync` | `(albumName: string, asset?: AssetRef, copyAsset?: boolean, initialAssetLocalUri?: string) => Promise<Album>` | **功能缺口（不支持）**。HarmonyOS 公开 API 不支持创建相册，调用抛出 `UnavailabilityError`。 |
| `deleteAlbumsAsync` | `(albums: AlbumRef \| AlbumRef[], assetRemove?: boolean) => Promise<boolean>` | **功能缺口（不支持）**。HarmonyOS 公开 API 不支持删除相册，调用抛出 `UnavailabilityError`。 |
| `albumNeedsMigrationAsync` | `(album: AlbumRef) => Promise<boolean>` | **平台差异（Android 专属）**。Android 分区存储迁移检测不适用于 HarmonyOS，固定返回 `false`。 |
| `migrateAlbumIfNeededAsync` | `(album: AlbumRef) => Promise<void>` | **平台差异（Android 专属）**。HarmonyOS 上为空操作，直接 resolve `undefined`。 |
| `getAssetContentUriAsync` | `(asset: AssetRef) => Promise<string>` | **平台差异（Android 专属）**。HarmonyOS 上抛出 `UnavailabilityError`。 |
| `getMomentsAsync` | `() => Promise<Album[]>` | **平台差异（iOS 专属）**。HarmonyOS 上抛出 `UnavailabilityError`。 |
| `setAssetFavoriteAsync` | `(asset: AssetRef, isFavorite: boolean) => Promise<boolean>` | **平台差异（iOS 专属）**。上游 JS 限制仅 iOS 可用，HarmonyOS 上抛出 `UnavailabilityError`；如需在 HarmonyOS API 26+ 修改收藏状态，请改用新版 API `asset.setFavorite()`。 |

### Constants、Enums 与 Types

| 名称 | 所在入口 | 值 / 说明 |
| --- | --- | --- |
| `MediaType`（Enum） | 主入口、`/next` | `IMAGE = 'image'`、`VIDEO = 'video'`、`AUDIO = 'audio'`、`UNKNOWN = 'unknown'`（HarmonyOS `PhotoAccessHelper` 实际仅返回 `image` 与 `video`）。 |
| `MediaType`（常量对象） | `/legacy` | `{ audio: 'audio', photo: 'photo', video: 'video', unknown: 'unknown' }`。 |
| `SortBy`（常量对象） | `/legacy` | `{ default: 'default', creationTime: 'creationTime', modificationTime: 'modificationTime', mediaType: 'mediaType', width: 'width', height: 'height', duration: 'duration' }`。 |
| `AssetField`（Enum） | 主入口、`/next` | `CREATION_TIME = 'creationTime'`、`MODIFICATION_TIME = 'modificationTime'`、`MEDIA_TYPE = 'mediaType'`、`WIDTH = 'width'`、`HEIGHT = 'height'`、`DURATION = 'duration'`、`IS_FAVORITE = 'isFavorite'`。 |
| `MediaSubtype`（Enum / Type） | 主入口、`/next`、`/legacy` | iOS 专属媒体子类型定义（如 `livePhoto`、`hdr`、`panorama` 等），HarmonyOS 不返回子类型。 |
| `PermissionStatus` | 全部入口 | 复用自 `expo`（`'granted'` \| `'denied'` \| `'undetermined'`）。 |
| 核心类型 | 全部入口 | `PermissionResponse`、`GranularPermission`、`MediaTypeFilter`、`MediaLibraryAssetsChangeEvent`、`Location`、`AssetInfo`、`AssetMetadata`、`Shape`、`SortDescriptor`、`AssetFieldValueMap`、`PagedInfo<T>`、`AssetsOptions`、`AlbumsOptions`、`MediaLibraryAssetInfoQueryOptions`、`AssetRef`、`AlbumRef`、`EventSubscription`。 |

### Error codes

HarmonyOS 原生模块可能抛出的主要 `ExpoError` 错误码如下：

| 错误码 | 触发场景 |
| --- | --- |
| `E_NO_PERMISSIONS` | 系统返回权限拒绝（底层错误码 `201` 或 `13900012`）。 |
| `ERR_INVALID_URI` | 保存的媒体 URI 为空、格式非法、缺少文件扩展名、无法打开或不是普通文件。 |
| `ERR_UNSUPPORTED_MEDIA_TYPE` | 尝试保存音频文件（HarmonyOS `PhotoAccessHelper` 仅支持图片和视频）。 |
| `ERR_MEDIA_LIBRARY_SAVE` | 系统创建或写入媒体资产失败。 |
| `ERR_MEDIA_LIBRARY_CANCELED` | 用户取消了系统保存确认弹窗（`showAssetsCreationDialog`）。 |
| `ERR_ASSET_NOT_FOUND` | 指定的媒体资产不存在或不可读。 |
| `ERR_ALBUM_NOT_FOUND` | 指定的相册不存在。 |
| `ERR_MEDIA_PAGE` | `getAssetsAsync` 的 `first` 或 `after` 分页参数非法。 |
| `ERR_MEDIA_FAVORITE_API` | 调用 `asset.setFavorite()` 时设备系统版本低于 HarmonyOS API 26。 |
| `ERR_INVALID_ARGUMENT` | 新版 API 传入了非法参数（如空 ID、非数组、非布尔值、非有限数字或无效排序描述符）。 |
| `ERR_UNAVAILABLE` | 当前平台不支持或受系统限制的接口（如 `presentPermissionsPicker`、`Album.create`、`Album.delete`、`album.delete` 及 iOS 专属方法）。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
