# @expo-rnoh/expo-sqlite

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-sqlite) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-sqlite` 的 HarmonyOS 伴生实现（包含 C++ JSI 内置 SQLite 引擎、ArkTS 沙箱文件管理原生模块、JS 差异层与远程 libSQL 客户端以及 Config Plugin），与官方 `expo-sqlite` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-sqlite@57.0.6`，当前伴生包版本 `57.0.6-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-sqlite
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as SQLite from 'expo-sqlite';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';

// KV 存储子入口（兼容 AsyncStorage）
import Storage, { AsyncStorage, SQLiteStorage } from 'expo-sqlite/kv-store';

// 全局 Web localStorage polyfill 子入口
import 'expo-sqlite/localStorage/install';
```

### Config Plugin 与原生构建配置

如需自定义 SQLite 编译选项或启用远程 libSQL 所需的网络权限，可在 `app.json` / `app.config.js` 中配置插件（支持顶层通用配置以及 `harmony` 平台专属覆盖，`harmony.*` 优先级高于顶层同名字段）：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-sqlite",
        {
          "enableFTS": true,
          "useLibSQL": false,
          "customBuildFlags": "-DSQLITE_ENABLE_DBSTAT_VTAB=1",
          "harmony": {
            "enableFTS": true,
            "customBuildFlags": "-DSQLITE_ENABLE_DBSTAT_VTAB=1"
          }
        }
      ]
    ]
  }
}
```

- **HarmonyOS 默认编译宏**：宿主工程 `entry/src/main/cpp/CMakeLists.txt` 中的静态库 `expo_sqlite_engine` 默认启用 `SQLITE_ENABLE_SESSION`、`SQLITE_ENABLE_PREUPDATE_HOOK`、`SQLITE_ENABLE_FTS4`、`SQLITE_ENABLE_FTS3_PARENTHESIS`、`SQLITE_ENABLE_FTS5`、`SQLITE_ENABLE_RTREE`、`SQLITE_ENABLE_BYTECODE_VTAB=1`、`SQLITE_ENABLE_MATH_FUNCTIONS=1` 与 `SQLITE_TEMP_STORE=2`。
- **权限说明**：纯本地 SQLite 数据库操作仅读写应用沙箱目录，**无需声明额外权限**；启用 `useLibSQL: true` 时插件会自动向 `module.json5` 注入 `ohos.permission.INTERNET`。

## API 对照表

> **架构与核心差异概览**：
> - 本地数据库通过 C++ JSI 宿主函数（`globalThis.expo.__sqliteInvoke`）直接驱动内置 `sqlite3` 引擎，以 `SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX | SQLITE_OPEN_NOFOLLOW` 模式打开，支持完整的同步/异步查询、参数绑定（含 `Uint8Array` / `ArrayBuffer`）、事务、序列化/反序列化、在线备份、Session 变更集、`update_hook` 变更监听以及自定义扩展加载。
> - 文件路径校验、目录创建、数据库及 `-wal`/`-shm`/`-journal` 附属文件删除与预置资源导入由 ArkTS 原生模块 `SQLiteModule`（注册名 `ExpoSQLite`）通过 `@kit.CoreFileKit` 实现。
> - 远程 libSQL 通过内置 Hrana HTTP Stream 客户端实现（仅支持 `libSQLOptions.remoteOnly: true` 的异步直连，自动协商 Hrana v3 并在 404/405/501 时回退至 v2）；**不支持本地嵌入式 libSQL 副本同步（`syncLibSQL()`）**。
> - 暂未内置 SQLCipher 加密库或 `sqlite-vec` 预打包扩展（`bundledExtensions` 为 `{}`）。

### Constants

| 常量 | 类型 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `defaultDatabaseDirectory` | `string` | 返回应用沙箱文件目录下的默认数据库路径：`ability.filesDir + '/SQLite'`。 |
| `bundledExtensions` | `Record<string, { libPath: string; entryPoint: string } \| undefined>` | 固定为空对象 `{}`。HarmonyOS 暂未预打包 `sqlite-vec` 等内置扩展，但仍可通过 `loadExtensionAsync` / `loadExtensionSync` 加载自定义编译的扩展库。 |

### Top-level Functions

| 方法 | 签名 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `openDatabaseAsync` | `(databaseName: string, options?: SQLiteOpenOptions, directory?: string) => Promise<SQLiteDatabase>` | 支持本地文件、`:memory:` 及远程 libSQL。本地模式按 `[resolvedPath, enableChangeListener, finalizeUnusedStatementsBeforeClosing]` 维护连接池复用（`:memory:` 与 `useNewConnection: true` 除外）。当传入 `options.libSQLOptions` 时，要求 `remoteOnly: true` 且不能同时开启 `enableChangeListener`，URL 仅接受无凭据/无查询参数/无 hash 的 `libsql://` 或 `https://` 地址；未设置 `remoteOnly: true` 会抛出嵌入式副本不支持错误。 |
| `openDatabaseSync` | `(databaseName: string, options?: SQLiteOpenOptions, directory?: string) => SQLiteDatabase` | 同步打开本地文件或 `:memory:` 数据库并校验/自动创建父目录。不支持远程 libSQL（传入 `libSQLOptions.url` 会抛出错误，提示改用 `openDatabaseAsync` 并启用 `remoteOnly`）。 |
| `deserializeDatabaseAsync` | `(serializedData: Uint8Array, options?: SQLiteOpenOptions) => Promise<SQLiteDatabase>` | 调用 `exsqlite3_deserialize` 将二进制快照反序列化为可扩容的内存数据库（`SQLITE_DESERIALIZE_FREEONCLOSE \| SQLITE_DESERIALIZE_RESIZEABLE`）。不支持远程 libSQL 连接。 |
| `deserializeDatabaseSync` | `(serializedData: Uint8Array, options?: SQLiteOpenOptions) => SQLiteDatabase` | `deserializeDatabaseAsync` 的同步版本，直接经 JSI 构造内存数据库实例。 |
| `deleteDatabaseAsync` | `(databaseName: string, directory?: string) => Promise<void>` | 校验路径在应用沙箱内且无活跃连接（若仍打开则抛错），清理已关闭的连接池记录，并通过 `@kit.CoreFileKit` 删除主库文件及 `-wal`、`-shm`、`-journal` 附属文件；目标文件不存在时抛 `ERR_SQLITE_NOT_FOUND`。 |
| `deleteDatabaseSync` | `(databaseName: string, directory?: string) => void` | `deleteDatabaseAsync` 的同步版本，执行相同的活跃连接检查与附属文件清理。 |
| `backupDatabaseAsync` | `(options: { sourceDatabase: SQLiteDatabase; sourceDatabaseName?: string; destDatabase: SQLiteDatabase; destDatabaseName?: string }) => Promise<void>` | 调用 `exsqlite3_backup_init` / `step(-1)` / `finish` 将源数据库（默认 `'main'`）完整备份到目标数据库（默认 `'main'`）。仅支持本地 SQLite 连接，远程 libSQL 连接会抛出错误。 |
| `backupDatabaseSync` | `(options: { sourceDatabase: SQLiteDatabase; sourceDatabaseName?: string; destDatabase: SQLiteDatabase; destDatabaseName?: string }) => void` | `backupDatabaseAsync` 的同步版本，仅支持本地 SQLite 连接。 |
| `addDatabaseChangeListener` | `(listener: (event: DatabaseChangeEvent) => void) => EventSubscription` | 订阅原生 `exsqlite3_update_hook` 上报的 `onDatabaseChange` 事件（需在打开数据库时设置 `enableChangeListener: true`）。每次 `exec`、`run`、`step`、`getAll` 或 `applyChangeset` 完成后批量派发变更记录（除上游字段外原生对象还包含 `typeId`：`'insert' \| 'update' \| 'delete' \| 'unknown'`）。不支持远程 libSQL。 |
| `importDatabaseFromAssetAsync` | `(databaseName: string, assetSource: SQLiteProviderAssetSource, directory?: string) => Promise<void>` | 内部/测试工具方法：借助 `expo-asset` 下载资源后，调用原生 `SQLiteModule.importAssetDatabaseAsync` 复制到目标数据库路径；`forceOverwrite: true` 时会校验目标库未打开并清除旧的 `-wal`/`-shm`/`-journal` 文件；禁止导入到 `:memory:`。 |
| `deepEqual` | `(a: Record<string, any> \| undefined, b: Record<string, any> \| undefined) => boolean` | 上游导出的对象深度相等判断工具函数，供 `SQLiteProvider` 复用。 |

### Components & Hooks

| API | 签名 / Props | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `SQLiteProvider` | `Props: { databaseName, directory?, options?, assetSource?, children, onInit?, onError?, useSuspense? }` | 完全兼容上游实现。支持通过 `assetSource` 导入预置数据库、通过 `onInit` 执行建表/迁移、通过 `useSuspense` 集成 `React.Suspense`（不可与 `onError` 同时使用），卸载时自动调用 `closeAsync()`。 |
| `useSQLiteContext` | `() => SQLiteDatabase` | 在 `<SQLiteProvider>` 子树内获取当前 `SQLiteDatabase` 实例，脱离 Provider 调用将抛出错误。 |

### Classes

#### `SQLiteDatabase`

实例属性：`readonly databasePath: string`、`readonly options: SQLiteOpenOptions`、`readonly nativeDatabase: NativeDatabase`。

| 方法 | 签名 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `execAsync` / `execSync` | `(source: string) => Promise<void>` / `void` | 本地模式调用 `exsqlite3_exec` 并派发变更事件；`execAsync` 在远程 libSQL 模式下通过 Hrana `sequence` 请求执行，并解析 `BEGIN`/`COMMIT`/`END`/`ROLLBACK` 更新本地事务状态。远程连接不支持 `execSync`。 |
| `runAsync` / `runSync` | `(source: string, params \| ...variadicParams) => Promise<SQLiteRunResult>` / `SQLiteRunResult` | 封装 `prepare` → `execute` → `finalize`，返回 `{ lastInsertRowId, changes }`。支持数组位置参数、可变位置参数与命名参数（`:name`、`@name`、`$name`），支持 `string \| number \| boolean \| null \| Uint8Array \| ArrayBuffer`。远程连接仅支持 `runAsync`。 |
| `getFirstAsync` / `getFirstSync` | `<T>(source: string, params \| ...variadicParams) => Promise<T \| null>` / `T \| null` | 返回结果集首行对象（无记录返回 `null`），`BLOB` 列统一转换为 `Uint8Array`。远程连接仅支持 `getFirstAsync`。 |
| `getAllAsync` / `getAllSync` | `<T>(source: string, params \| ...variadicParams) => Promise<T[]>` / `T[]` | 一次读取结果集全部行对象数组。远程连接仅支持 `getAllAsync`。 |
| `getEachAsync` / `getEachSync` | `<T>(source: string, params \| ...variadicParams) => AsyncIterableIterator<T>` / `IterableIterator<T>` | 按行懒迭代读取结果集，迭代结束或异常时自动释放预处理语句。远程连接仅支持 `getEachAsync`。 |
| `prepareAsync` / `prepareSync` | `(source: string) => Promise<SQLiteStatement>` / `SQLiteStatement` | 本地模式调用 `exsqlite3_prepare_v2`；`prepareAsync` 在远程 libSQL 模式下先发 Hrana `describe` 获取列信息并创建 `RemoteStatement`。远程连接不支持 `prepareSync`。 |
| `sql` | `<T = unknown>(strings: TemplateStringsArray, ...values: unknown[]) => SQLiteTaggedQuery<T>` | Bun 风格标签模板查询入口，自动转为参数化 `?` 占位符防 SQL 注入，返回 `SQLiteTaggedQuery<T>`。 |
| `isInTransactionAsync` / `isInTransactionSync` | `() => Promise<boolean>` / `boolean` | 本地模式调用 `!exsqlite3_get_autocommit(db)`；远程模式 `isInTransactionAsync` 在 Hrana v3 发送 `get_autocommit` 查询服务端状态，v2 返回本地事务追踪标记。 |
| `withTransactionAsync` / `withTransactionSync` | `(task: () => Promise<void>) => Promise<void>` / `(task: () => void) => void` | 自动执行 `BEGIN` / `COMMIT` / `ROLLBACK`（非独占事务）。远程连接仅支持 `withTransactionAsync`。 |
| `withExclusiveTransactionAsync` | `(task: (txn: Transaction) => Promise<void>) => Promise<void>` | 创建 `useNewConnection: true` 的独立连接执行 `BEGIN` / `COMMIT` / `ROLLBACK` 并在结束后关闭。支持本地及远程 libSQL 连接。 |
| `serializeAsync` / `serializeSync` | `(databaseName?: string) => Promise<Uint8Array>` / `Uint8Array` | 调用 `exsqlite3_serialize` 导出指定附加库（默认 `'main'`）的完整二进制字节。**仅支持本地连接**，远程 libSQL 会抛错。 |
| `createSessionAsync` / `createSessionSync` | `(dbName?: string) => Promise<SQLiteSession>` / `SQLiteSession` | 调用 `exsqlite3session_create` 创建 SQLite Session 变更追踪会话（默认 `'main'`）。**仅支持本地连接**，远程 libSQL 会抛错。 |
| `loadExtensionAsync` / `loadExtensionSync` | `(libPath: string, entryPoint?: string) => Promise<void>` / `void` | 启用 `exsqlite3_enable_load_extension(db, 1)` 并调用 `exsqlite3_load_extension` 动态加载自定义编译的 HarmonyOS SQLite 扩展库。**仅支持本地连接**。 |
| `closeAsync` / `closeSync` | `() => Promise<void>` / `void` | 递减连接池引用计数，归零时清理会话与未释放语句并关闭句柄；若 `finalizeUnusedStatementsBeforeClosing: false` 且存在未释放语句则抛错拒绝关闭。远程连接通过 `closeAsync` 发送 Hrana `close` 关闭远端流。 |
| `syncLibSQL` | `() => Promise<void>` | **不支持（功能缺口）**：HarmonyOS 未集成嵌入式 libSQL 本地副本后端，调用会直接抛出 `syncLibSQL is not supported in the current environment`。 |

#### `SQLiteStatement`

| 方法 | 签名 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `executeAsync` / `executeSync` | `<T>(params \| ...variadicParams) => Promise<SQLiteExecuteAsyncResult<T>>` / `SQLiteExecuteSyncResult<T>` | 绑定参数并执行预处理语句，返回兼具 `lastInsertRowId`、`changes`、`getFirstAsync/Sync()`、`getAllAsync/Sync()`、`resetAsync/Sync()` 及（异步）迭代器接口的结果对象。伴生包增强了单游标归属校验（重复执行语句会使旧结果集游标失效并明确抛错）以及 `resetAsync`/`resetSync` 对无结果写语句的防重复执行保护。远程模式仅支持异步方法。 |
| `executeForRawResultAsync` / `executeForRawResultSync` | `<T extends object>(params \| ...variadicParams) => Promise<SQLiteExecuteAsyncResult<ValuesOf<T>>>` / `SQLiteExecuteSyncResult<ValuesOf<T>>` | 与 `executeAsync` / `executeSync` 类似，但每行以按列顺序排列的值数组而非键值对象返回。 |
| `getColumnNamesAsync` / `getColumnNamesSync` | `() => Promise<string[]>` / `string[]` | 返回结果集列名数组（本地调用 `exsqlite3_column_name`，远程返回 Hrana `describe`/`execute` 列元数据）。 |
| `finalizeAsync` / `finalizeSync` | `() => Promise<void>` / `void` | 释放底层 `exsqlite3_stmt`（或标记 `RemoteStatement` 已销毁），释放后再次访问会抛出错误。 |

#### `SQLiteSession`

基于 SQLite Session Extension，**仅适用于本地数据库**。

| 方法 | 签名 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `attachAsync` / `attachSync` | `(table: string \| null) => Promise<void>` / `void` | 调用 `exsqlite3session_attach` 绑定要追踪的表；传 `null` 追踪当前库所有含主键的表。 |
| `enableAsync` / `enableSync` | `(enabled: boolean) => Promise<void>` / `void` | 调用 `exsqlite3session_enable` 开启或暂停变更记录。 |
| `createChangesetAsync` / `createChangesetSync` | `() => Promise<Changeset>` / `Changeset` | 调用 `exsqlite3session_changeset` 生成二进制 `Uint8Array` 变更集。 |
| `createInvertedChangesetAsync` / `createInvertedChangesetSync` | `() => Promise<Changeset>` / `Changeset` | 生成当前会话变更集并立即反转，返回 `Uint8Array`。 |
| `invertChangesetAsync` / `invertChangesetSync` | `(changeset: Changeset) => Promise<Changeset>` / `Changeset` | 调用 `exsqlite3changeset_invert` 反转已有变更集，返回 `Uint8Array`。 |
| `applyChangesetAsync` / `applyChangesetSync` | `(changeset: Changeset) => Promise<void>` / `void` | 调用 `exsqlite3changeset_apply` 应用变更集（遇到 `SQLITE_CHANGESET_DATA` 或 `SQLITE_CHANGESET_CONFLICT` 冲突时采用 `SQLITE_CHANGESET_REPLACE` 覆盖策略，其余冲突返回 `SQLITE_CHANGESET_ABORT`），应用完成后自动派发 `onDatabaseChange` 事件。 |
| `closeAsync` / `closeSync` | `() => Promise<void>` / `void` | 调用 `exsqlite3session_delete` 销毁会话句柄。 |

#### `SQLiteTaggedQuery<T>`

由 `db.sql\`...\`` 返回，兼容 Bun 风格模板查询 API（同步方法仅限本地连接，异步方法同时支持本地与远程 libSQL）。

| 方法 | 签名 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `then` | `(onfulfilled?, onrejected?) => PromiseLike<T[] \| SQLiteRunResult>` | 支持直接 `await`：`SELECT`/`PRAGMA`/`WITH`/`EXPLAIN` 或含 `RETURNING` 的语句返回行对象数组，其余写语句返回 `SQLiteRunResult`。 |
| `first` / `firstSync` | `() => Promise<T \| null>` / `T \| null` | 返回首行对象或 `null`。 |
| `values` / `valuesSync` | `() => Promise<any[][]>` / `any[][]` | 以二维值数组返回全部结果行。 |
| `each` / `eachSync` | `() => AsyncIterableIterator<T>` / `IterableIterator<T>` | 按行懒迭代读取结果。 |
| `allSync` | `() => T[] \| SQLiteRunResult` | `await` 的同步版本，按语句类型返回行数组或 `SQLiteRunResult`。 |

### 子入口（Subpath Exports）

#### `expo-sqlite/kv-store`

基于本地 SQLite 的持久化键值存储（完全复用上游纯 JS 实现并运行在 HarmonyOS SQLite 引擎上）。默认导出单例 `AsyncStorage`（同时具名导出为 `AsyncStorage` 与 `Storage`，底层数据库文件名为 `ExpoSQLiteStorage`），也支持通过 `new SQLiteStorage(databaseName)` 创建自定义存储实例。

| 分类 | API 列表 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| 异步 KV 方法 | `getItemAsync(key)`、`setItemAsync(key, value \| updater)`、`removeItemAsync(key)`、`getAllKeysAsync()`、`clearAsync()`、`closeAsync()`、`getLengthAsync()`、`getKeyByIndexAsync(index)` | 与上游完全一致；函数式 `updater` 在 `withExclusiveTransactionAsync` 独占事务内原子读写。 |
| 同步 KV 方法 | `getItemSync(key)`、`setItemSync(key, value \| updater)`、`removeItemSync(key)`、`getAllKeysSync()`、`clearSync()`、`closeSync()`、`getLengthSync()`、`getKeyByIndexSync(index)` | 与上游完全一致；底层走同步 JSI SQLite 调用。 |
| AsyncStorage 兼容方法 | `getItem`、`setItem`、`removeItem`、`getAllKeys`、`clear`、`mergeItem`、`multiGet`、`multiSet`、`multiRemove`、`multiMerge`、`close` | 可直接作为 `@react-native-async-storage/async-storage` 替代品；`mergeItem`/`multiMerge` 支持 JSON 深度合并。 |

#### `expo-sqlite/localStorage/install`

| 入口 | 说明 | HarmonyOS 实现与行为说明 |
| --- | --- | --- |
| `import 'expo-sqlite/localStorage/install'` | 副作用模块，向 `globalThis.localStorage` 注入同步 Web `Storage` 兼容实现 | 在 HarmonyOS 上正常生效，底层复用 `expo-sqlite/kv-store` 默认 `Storage` 的同步接口，支持 `getItem`、`setItem`、`removeItem`、`clear`、`key`、`length` 以及基于 `Proxy` 的属性访问（如 `localStorage.foo = 'bar'`、`delete localStorage.foo`）。 |

### Types

| 类型 | 定义说明 |
| --- | --- |
| `SQLiteOpenOptions` | `{ enableChangeListener?: boolean; useNewConnection?: boolean; finalizeUnusedStatementsBeforeClosing?: boolean; libSQLOptions?: { url: string; authToken: string; remoteOnly?: boolean } }` |
| `SQLiteBindValue` / `SQLiteBindParams` / `SQLiteVariadicBindParams` | 绑定值支持 `string \| number \| null \| boolean \| Uint8Array \| ArrayBuffer`；参数支持对象映射、数组或可变参数。 |
| `SQLiteRunResult` | `{ lastInsertRowId: number; changes: number }` |
| `SQLiteExecuteAsyncResult<T>` / `SQLiteExecuteSyncResult<T>` | 继承 `(Async)IterableIterator<T>`，附带 `lastInsertRowId`、`changes`、`getFirstAsync/Sync`、`getAllAsync/Sync`、`resetAsync/Sync`。 |
| `DatabaseChangeEvent` | `{ databaseName: string; databaseFilePath: string; tableName: string; rowId: number }` |
| `Changeset` | `Uint8Array` |
| `SQLiteProviderProps` / `SQLiteProviderAssetSource` | `SQLiteProvider` 组件属性及预置数据库资源描述 `{ assetId: number; forceOverwrite?: boolean }`。 |
| `SQLiteStorageSetItemUpdateFunction` | `(prevValue: string \| null) => string` |

### Error codes

由 ArkTS 原生模块 `SQLiteModule` 抛出的 `ExpoError` 错误码（底层 SQLite / JSI 错误直接以 SQLite 错误消息抛出 `Error`）：

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_SQLITE_ARGUMENT` | 原生模块调用缺少必填参数。 |
| `ERR_SQLITE_PATH` | 数据库路径为空、URI 解码失败、路径包含 `..` 或 `\0`、越出应用沙箱允许根目录（`filesDir` / `cacheDir` / `tempDir` / `databaseDir`）、父路径非目录、创建目录失败，或尝试导入资源数据库至 `:memory:`。 |
| `ERR_SQLITE_OPEN` | 导入预置数据库时资源 URI 无效、无法打开、非普通文件或复制失败。 |
| `ERR_SQLITE_NOT_FOUND` | 调用 `deleteDatabaseAsync` / `deleteDatabaseSync` 时目标数据库文件不存在。 |
| `ERR_SQLITE_DELETE` | 删除数据库主文件或 `-wal`、`-shm`、`-journal` 附属文件时发生 I/O 异常。 |

### Config Plugin

| 配置项 | 类型 | HarmonyOS 生效行为 |
| --- | --- | --- |
| `enableFTS` / `harmony.enableFTS` | `boolean` | 增删 `harmony/entry/src/main/cpp/CMakeLists.txt` 中 `expo_sqlite_engine` 的 `SQLITE_ENABLE_FTS3`、`SQLITE_ENABLE_FTS3_PARENTHESIS`、`SQLITE_ENABLE_FTS4`、`SQLITE_ENABLE_FTS5` 定义。 |
| `customBuildFlags` / `harmony.customBuildFlags` | `string` | 幂等写入 `target_compile_options(expo_sqlite_engine PRIVATE ...)`；每个标志须符合 `/^-[A-Za-z0-9_=.+-]+$/`，否则 prebuild 报错中断；移除配置后自动清理旧区块。 |
| `useLibSQL` / `harmony.useLibSQL` | `boolean` | 为 `true` 时自动向 `module.json5` 注入 `ohos.permission.INTERNET` 权限。 |
| `useSQLCipher` / `harmony.useSQLCipher` | `boolean` | **暂不支持**：prebuild 时通过 `WarningAggregator` 输出警告并忽略。 |
| `withSQLiteVecExtension` / `harmony.withSQLiteVecExtension` | `boolean` | **暂未预打包**：prebuild 时通过 `WarningAggregator` 输出警告并忽略。 |

### Permissions

| 权限名 | 必需性 | 说明 |
| --- | --- | --- |
| `ohos.permission.INTERNET` | 可选（使用远程 libSQL 时必需） | 仅在通过 `libSQLOptions` 访问远程服务时需要；在 Config Plugin 中开启 `useLibSQL: true` 会自动配置到 `module.json5`。本地数据库操作无需此权限。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
