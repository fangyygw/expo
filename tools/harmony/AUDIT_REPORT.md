# Expo SDK 57 鸿蒙化适配全量审查报告

- **审查基线（上游）**：`14616b4ffe6167019952be745310f563d15bf68a`（`origin/sdk-57`，对应 `expo@57.0.34`）
- **审查目标（当前）**：`68c2629d851`（分支 `rnoh/expo-57`）
- **差异规模**：约 3,100+ 文件变更（新增 ~2,289、修改 ~836、删除 4）
- **审查日期**：2026-12-16
- **审查目标**：
  1. 不影响上游 Expo 的所有能力，Android / iOS / Web 与上游 Expo 57 一致；
  2. 鸿蒙化适配所有模块，对外可访问的 API 100% 覆盖；
  3. 鸿蒙化后使用方式与上游一致（含当前已发布的 npm 预览版质量检查）。

---

## 总览评估

| 维度 | 结论 | 关键风险摘要 |
|---|---|---|
| **已发布 npm 预览版质量** | **存在线上阻塞缺陷** | `pack.cjs` 与 `pnpm publish` 逻辑不一致导致 4 个 CLI 包开箱即崩；6 个核心包的 `peerDependencies` 存在 12 处 `workspace:@expo-rnoh/*`；`@expo-rnoh/expo` 未升版导致 `-oh.2`/`-oh.3` 修复清单无法对外生效；78 个包仍声明旧版 `expo-modules-core@57.0.26-oh.1`。 |
| **目标 1：上游三端兼容性** | **未达标（有阻塞回归）** | `expo-dev-client` 通过 `"react-native"` 字段劫持 Android/iOS 入口导致启动崩溃；`npx expo start` 全局写死 `EXPO_METRO_TARGET=harmony` 破坏 Android/iOS/Web Metro；`bundledNativeModules.json` 降级了 RN 生态库；10 个业务包多加了上游不存在的原生依赖。 |
| **目标 2：全模块与 API 覆盖** | **未达标（存在未记录的高危缺口）** | 140 个包中 84 个已建 `harmony/` 目录，125 项鸿蒙单测和 126 入口组件审计通过；但独立源码审计查出 `expo-media-library`、`expo-file-system`、`expo-router`、`@expo/ui` 通用组件、`expo-audio`、`expo-cellular`、`expo-notifications`、`expo-observe` 等多处未记录的 API 崩溃、死代码和 `Platform.OS` 漏判。 |
| **目标 3：使用方式与上游一致** | **未达标（存在明显割裂）** | `npx expo export` 默认多端导出产出损坏的鸿蒙包；`npx expo start` 缺 `--harmony` 且无法同时服务三端；`harmony` 平台隐藏在 `experiments.outOfTreePlatforms: true` 下；项目强锁 `pnpm@10.28.2` + `.pnpmfile.cjs` + 130+ `pnpm.overrides`；模板覆盖丢失上游 `app.json` 插件与 Web 配置；多个辅助 CLI 必须显式传 `--harmony`。 |

---

## 一、已发布 npm 预览版的紧急阻塞问题

以下问题直接影响外部用户通过 npm 安装和使用当前预览版，建议**优先于所有其他改动修复**。

### 1.1 [Critical] `pack.cjs` 与 `pnpm publish` 不一致，4 个已发布到 npm 的 CLI 包开箱即崩

本地离线验包脚本 [`tools/harmony/pack.cjs`](./pack.cjs) 会在临时目录中改写 `package.json` 并注入文件，但真实发布流水线 [`tools/src/publish-packages/tasks/publishPackages.ts`](../../tools/src/publish-packages/tasks/publishPackages.ts#L76) 直接在 `packages/<pkg>` 下运行 `pnpm publish .`，导致本地 `verify-release.cjs` 绿灯但线上 npm 包缺失依赖或文件：

| 包名 | 问题位置 | 线上表现 | 根因 |
|---|---|---|---|
| `@expo-rnoh/expo-doctor` | [`packages/expo-doctor/bin/harmony.cjs`](../../packages/expo-doctor/bin/harmony.cjs#L4-L8)<br>[`packages/expo-doctor/package.json`](../../packages/expo-doctor/package.json) | 执行 `expo-doctor --harmony` 直接报 `MODULE_NOT_FOUND: expo-env-info/bin/harmony.cjs` | `package.json` 中完全没有 `dependencies` 字段（仅 `pack.cjs:116` 临时注入了 `expo-env-info`）。 |
| `@expo-rnoh/install-expo-modules` | [`packages/install-expo-modules/bin/harmony.cjs`](../../packages/install-expo-modules/bin/harmony.cjs#L15-L21)<br>[`packages/install-expo-modules/package.json`](../../packages/install-expo-modules/package.json#L16-L31) | 执行 `install-expo-modules --harmony` 报 `MODULE_NOT_FOUND` / `ENOENT` | `packages/install-expo-modules/bin/` 下缺少 `sdk-aliases.json` 和 `metro.config.js`（仅 `pack.cjs:233-239` 临时复制）。 |
| `@expo-rnoh/expo-test-runner` | [`packages/expo-test-runner/bin/harmony.cjs`](../../packages/expo-test-runner/bin/harmony.cjs#L6-L10)<br>[`packages/expo-test-runner/package.json`](../../packages/expo-test-runner/package.json#L36-L41) | 执行 `expo-test-runner --harmony` 报 `MODULE_NOT_FOUND: expo-modules-test-core/harmony.cjs` | `dependencies` 遗漏 `expo-modules-test-core`（仅 `pack.cjs:117` 临时注入）。 |
| `@expo-rnoh/create-expo-nightly` | [`packages/create-expo-nightly/package.json`](../../packages/create-expo-nightly/package.json#L14-L21) | 文档承诺的 `--sdk-dir` 鸿蒙能力在 npm 包中不存在 | `files` 仅含 `["src", "patches"]`，`harmony.cjs` 未被打包也未接入 `bin`（仅 `pack.cjs:110-115,191-203` 改写）。 |

### 1.2 [Critical] 6 个核心包的 `peerDependencies` 存在 12 处 `workspace:@expo-rnoh/*`

`pnpm publish` 会把 `peerDependencies` 里的 `workspace:@expo-rnoh/foo@*` 转写为 `npm:@expo-rnoh/foo@57.x.y-oh.1`：
1. `npm` / `yarn` 均不认可 `peerDependencies` 中使用 `npm:` 协议别名，会产生非法 semver 报错或校验失败；
2. 该写法会死锁精确的 `-oh.1` 补丁号，任意 peer 升级到 `-oh.2` / `-oh.3` 都会触发 peer 依赖冲突。

受影响的 12 处清单：
- [`packages/expo-router/package.json`](../../packages/expo-router/package.json#L99-L104)：`@expo/log-box`、`@expo/metro-runtime`、`expo-constants`、`expo-linking`
- [`packages/@expo/router-server/package.json`](../../packages/@expo/router-server/package.json)：`@expo/metro-runtime`、`expo-constants`、`expo-font`、`expo-server`
- [`packages/babel-preset-expo/package.json`](../../packages/babel-preset-expo/package.json#L46)：`expo-widgets`
- [`packages/expo-standard-web-crypto/package.json`](../../packages/expo-standard-web-crypto/package.json)：`expo-crypto`
- [`packages/@expo/log-box/package.json`](../../packages/@expo/log-box/package.json)：`@expo/dom-webview`
- [`packages/@expo/metro-runtime/package.json`](../../packages/@expo/metro-runtime/package.json)：`@expo/log-box`

### 1.3 [Critical] `@expo-rnoh/expo` 未升版，npm 用户无法获取 `-oh.2` / `-oh.3` 修复

在 `HEAD` 中，已有 10 个包升级至 `-oh.2` / `-oh.3`（包括 [`COMPONENT_AUDIT.md`](./COMPONENT_AUDIT.md) 修复的 `expo-router@57.0.32-oh.3`、`metro-config@57.0.14-oh.2`、`expo-symbols@57.0.3-oh.2`、`ui@57.0.26-oh.2`、`expo-modules-core@57.0.26-oh.2` 等），且 [`packages/expo/bundledNativeModules.json`](../../packages/expo/bundledNativeModules.json) 已同步更新到这些范围。
但 [`packages/expo/package.json`](../../packages/expo/package.json#L3) 的版本仍停留在 `57.0.34-oh.1`（已发布过，npm 不允许覆盖）。外部用户安装 `@expo-rnoh/expo` 后，读到的仍是旧版 `bundledNativeModules.json` 和旧版 `template.tgz`。

### 1.4 [High] 78 个原生包与模块模板仍声明旧版 `expo-modules-core@57.0.26-oh.1`

- `packages/expo-modules-core/package.json` 已升至 `57.0.26-oh.2`，但 78 个原生包（含 `expo`、`expo-router`、`expo-ui`、`expo-symbols`、`expo-camera` 等）的 `harmony/library/oh-package.json5` 及已打包 `harmony/library.har` 仍声明 `"@expo-rnoh/expo-modules-core": "57.0.26-oh.1"`。
- [`packages/expo-module-template/harmony/library/oh-package.json5`](../../packages/expo-module-template/harmony/library/oh-package.json5#L6) 同样写死 `57.0.26-oh.1`，且 [`packages/create-expo-module/src/harmony.ts`](../../packages/create-expo-module/src/harmony.ts#L85-L95) 仅在 `type === 'local'` 时替换版本，跳过 `standalone` 模式。

### 1.5 [High] `@expo-rnoh/expo-modules-core` 依赖了未鸿蒙化发布的 `expo-modules-jsi`

- [`packages/expo-modules-core/package.json`](../../packages/expo-modules-core/package.json#L68)：`"expo-modules-jsi": "workspace:~57.1.3"`。
- [`DISTRIBUTION.md`](./DISTRIBUTION.md#L95) 明确声明不随鸿蒙发行包交付 Swift JSI 绑定，但 `pnpm publish` 会将其发布为 `"expo-modules-jsi": "~57.1.3"`，在公网安装时若上游未发该版本会直接 `ETARGET`/404。

### 1.6 [Medium] 其他打包元数据卫生问题

- [`packages/@expo/cli/package.json`](../../packages/@expo/cli/package.json#L14-L24) 的 `exports` 声明了 `./ts-declarations/react-server-dom-webpack` 与 `./ts-declarations/*`，但 `ts-declarations` 目录既不存在也未写入 `files`。
- `templates/expo-template-default/expo-template-default-57.0.10.tgz`（1.4 MB）及多个 `.DS_Store` 文件滞留在模板目录中。

---

## 二、目标 1 审查：不影响上游 Android / iOS / Web 能力

### 2.1 Critical（直接导致 Android / iOS / Web 崩溃或运行错误）

#### C1. `expo-dev-client` 将 `"react-native"` 指向鸿蒙入口，导致 Android / iOS 启动即崩
- **位置**：[`packages/expo-dev-client/package.json`](../../packages/expo-dev-client/package.json#L6)（`types`）、[`L62`](../../packages/expo-dev-client/package.json#L62)（`react-native`）、[`packages/expo-dev-client/src/DevClient.harmony.ts`](../../packages/expo-dev-client/src/DevClient.harmony.ts#L4-L8)
- **差异**：
  ```json
  - "types": "build/DevClient.d.ts",
  + "types": "build/DevClient.harmony.d.ts",
  + "react-native": "build/DevClient.harmony.js"
  ```
- **影响**：Metro 默认 `resolverMainFields` 为 `['react-native', 'browser', 'main']`，Android 与 iOS 都会优先解析 `build/DevClient.harmony.js`。该文件在模块顶层直接调用 `requireNativeModule('ExpoDevClient')`，而 Android/iOS 原生端并未注册名为 `ExpoDevClient` 的模块，导致所有使用 `expo-dev-client` 的 Android/iOS 应用启动即抛 `Cannot find native module 'ExpoDevClient'` 崩溃。同时所有平台的 TS 类型也指向了鸿蒙 `.d.ts`。

#### C2. `npx expo start` 全局强制 `EXPO_METRO_TARGET=harmony`，污染或崩溃 Android / iOS / Web Metro
- **位置**：[`packages/@expo/cli/src/start/index.ts`](../../packages/@expo/cli/src/start/index.ts#L92-L95)、[`packages/@expo/metro-config/src/ExpoMetroConfig.ts`](../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L236-L244)
- **影响**：
  1. 只要项目安装了 `@expo-rnoh/expo`，不带 `--ios`/`--android`/`--web` 运行标准 `npx expo start` 就会将进程级 `process.env.EXPO_METRO_TARGET` 设为 `'harmony'`。
  2. 若项目未安装 `@react-native-oh/react-native-harmony`（纯 Android/iOS/Web 项目），`ExpoMetroConfig.ts:238-243` 会直接 `require` 失败并抛出 `MODULE_NOT_FOUND`。
  3. 若已安装该包，`ExpoMetroConfig.ts` 会将整个 Metro 服务实例的 `InitializeCore`（`:386-388`）、`assetRegistryPath`（`:458-459`）和 `resolveRequest`（`:335`）全部切换为 RNOH 实现，导致按 `i`/`a`/`w` 启动 iOS/Android/Web 时加载错误的运行时和资源注册表。

#### C3. `bundledNativeModules.json` 与模板降级/锁死了上游 RN 生态库版本
- **位置**：[`packages/expo/bundledNativeModules.json`](../../packages/expo/bundledNativeModules.json)、`templates/expo-template-default/package.json`、`templates/expo-template-tabs/package.json`
- **差异**：
  - `react-native-gesture-handler`：`~2.32.0` → `2.30.0`（降级 2 个次版本并精确锁定）
  - `react-native-safe-area-context`：`~5.7.0` → `5.6.2`（降级 1 个次版本并精确锁定）
  - `react-native-screens`：`~4.26.0` → `4.26.2`（精确锁定）
- **影响**：破坏 Android/iOS 与上游 SDK 57 的依赖一致性，丢失 RN 0.86 适配修复，且 `npx expo install --fix` 会反向降级 Android/iOS 依赖。同时所有 Expo 条目被改写为 `npm:@expo-rnoh/...` 协议字符串，可能破坏依赖标准 semver 解析的外部工具（如 EAS CLI）。

### 2.2 High（功能回归、依赖污染与构建影响）

| 编号 | 模块与位置 | 问题描述与对 Android / iOS / Web 的影响 |
|---|---|---|
| **H1** | [`packages/expo-network-addons/package.json`](../../packages/expo-network-addons/package.json#L7) / [L53](../../packages/expo-network-addons/package.json#L53) | 同样设置了 `"react-native": "build/index.harmony.js"` 与 `"types": "build/index.harmony.d.ts"`，导致 Android/iOS 导出变为 `{ inspectEncodingAsync }`（调用抛找不到原生模块）并改变全平台 TS 类型。 |
| **H2** | [`packages/expo-dev-launcher/package.json`](../../packages/expo-dev-launcher/package.json#L45-L46)<br>[`packages/expo-dev-launcher/index.js`](../../packages/expo-dev-launcher/index.js#L1-L6) | 上游本无 JS `main` 入口，新增 `index.js` 在顶层执行 `requireNativeModule('ExpoDevLauncher')`，Web 导入直接崩溃，Android/iOS 导出的是鸿蒙专属方法名。 |
| **H3** | 10 个业务包 + 69 个包的 `package.json` | 新增上游不存在的运行时 `dependencies`：`expo-camera`(+`expo-image-manipulator`)、`expo-video-thumbnails`(+`expo-video`,+`expo-image-loader`)、`expo-gl`/`expo-image`/`expo-video`(+`expo-image-loader`)、`expo-location`/`expo-notifications`(+`expo-task-manager`)、`expo-updates`(+`expo-json-utils`)、`expo-dev-launcher`(+`expo-dev-menu-interface`)，另有 69 个包新增直接依赖 `expo-modules-core`。会强制把额外原生模块自动链接进 Android/iOS 包，增大包体并引入额外权限与冲突风险。 |
| **H4** | [`packages/create-expo/src/cli.ts`](../../packages/create-expo/src/cli.ts#L14-L49) | 默认执行 `createHarmonyAsync`，上游标准建项目流程必须传 `--upstream`。 |
| **H5** | [`packages/@expo/cli/src/prebuild/resolveTemplate.ts`](../../packages/@expo/cli/src/prebuild/resolveTemplate.ts#L343-L346) | Android/iOS `prebuild` 模板回退名从 `expo-template-bare-minimum@sdk-57` 改为 `@expo-rnoh/expo-template-bare-minimum@sdk-57`，若 npm 缺少对应 `sdk-57` dist-tag 会失败。 |
| **H6** | ~80 个包的 `prepack` 脚本<br>[`tools/harmony/build-library.cjs`](../../tools/harmony/build-library.cjs#L12) | `prepack` 无条件调用 `ohpm`/`hvigorw` 且有修改 `bundledNativeModules.json` 的副作用，无 DevEco 环境的机器/CI 无法执行 `npm pack` / `pnpm pack`。 |
| **H7** | [`packages/expo-gl/src/GLView.tsx`](../../packages/expo-gl/src/GLView.tsx#L27-L30) | `getWorkletContext()` 无条件跳过 `workletContextManager.getContext()` 直接读 `global.__EXGLContexts`，未装 Reanimated 时 Android/iOS 不再按上游抛 `Worklet runtime is not available`。 |

### 2.3 Medium / Low（细微行为差异与信息性变更）

- **M1 [`packages/expo-sqlite/src/SQLiteStatement.ts`](../../packages/expo-sqlite/src/SQLiteStatement.ts#L500-L678)**：未按平台隔离，修改了 Android/iOS/Web 上 `getFirstSync` 连续调用及 `resetAsync`/`resetSync` 的游标状态机行为。
- **M2 [`packages/expo-module-template/`](../../packages/expo-module-template/)**：向 `.kt`/`.swift`/`.web.ts` 注入了 `helloAsync`；`.podspec` 将 `type === 'remote'` 改为 `'standalone'`（不兼容上游 `create-expo-module`）；[`src/index.ts`](../../packages/expo-module-template/src/index.ts#L3-L4) 无条件导出 `helloAsync`（未选 Web 平台时调用报 `TypeError`）。
- **M3 [`packages/expo-camera/src/CameraView.tsx`](../../packages/expo-camera/src/CameraView.tsx#L159-L163)**：使用 `String(Platform.OS) === 'harmony'`，无法被 Babel/Metro 常量折叠消除，`PictureRef.harmony.ts` 会被静态打进 Android/iOS/Web bundle。
- **M4 [`packages/patch-project/app.plugin.js`](../../packages/patch-project/app.plugin.js#L1-L11)**：无条件为所有使用 `patch-project` 的项目附加 `harmony` finalized mod，并直接 `require('expo/config-plugins')`（仅在 peerDependencies 中声明）。
- **M5 `-oh.N` 版本后缀**：82 个 `android/build.gradle` 和 141 个 `package.json` 的 `-oh.N` 后缀会导致开启 `EXPO_USE_PRECOMPILED_MODULES=1` 时无法命中上游 `57.x.y` 预编译 AAR / XCFramework。
- **M6 [`packages/expo-gl/common/`](../../packages/expo-gl/common/)**：新增纹理与帧缓冲绑定跟踪未用 `#ifdef __OHOS__` 隔离，会直接编译进 Android/iOS（属于良性补齐 `gl.getParameter`，但改变了上游行为）。
- **Low 项**：`expo-video` 抑制了 Android 上 `VideoPlayer.replace` 的废弃警告（[`VideoPlayer.tsx:13`](../../packages/expo-video/src/VideoPlayer.tsx#L13)）；`expo-symbols` 在 Android/Web React 树中多了一层 `<MaterialSymbol>` 包装（[`SymbolView.tsx:414-437`](../../packages/expo-symbols/src/SymbolView.tsx#L414-L437)）；`expo-router/package.json` 移除了 `!src`；`@expo/fingerprint` 在 `resolveProjectWorkflowPerPlatformAsync` 返回对象中新增了 `harmony` 键；4 个被删文件（`@expo/dev-server` 与 `@unimodules/*` 的 3 行废弃 README）**无任何影响**。
- **已验证隔离良好的核心模块**：`babel-preset-expo`、`jest-expo`、`@expo/config-plugins`、`@expo/prebuild-config`、`expo-modules-autolinking`（85 个 `expo-module.config.json` 的非鸿蒙键完全一致）、`expo/src/winter/runtime.native.ts`、`expo-modules-core/src/Platform.ts`、`expo-router` 链接解析等。

---

## 三、目标 2 审查：鸿蒙化全模块 & 对外 API 100% 覆盖

### 3.1 全仓库 140 个包盘点

| 分类 | 数量 | 说明 |
|---|---:|---|
| **A. 已建 `harmony/` 原生工程的包** | **84** | 覆盖绝大部分 Expo 原生 SDK（含 `expo`、`expo-modules-core`、`expo-router`、`@expo/ui`、`@expo/dom-webview`、`@expo/log-box` 等 105 个注册原生模块）。 |
| **B. 含 `android/` 或 `ios/` 但无 `harmony/`** | **7** | `expo-blob`（纯 JS `.harmony.ts`）、`expo-apple-authentication`（iOS 独占）、`expo-status-bar`（JS 包装 RN `StatusBar`）、`expo-modules-jsi`（Apple 独占）、`expo-modules-test-core`（原生测试基座）、`expo-modules-autolinking`（CLI + Gradle 插件）、`expo-module-scripts`。 |
| **C. 纯 JS 运行时包** | **7** | `expo-auth-session`（⚠️ 存在 `Platform.select` 漏判）、`expo-processing`（⚠️ 未适配浏览器 `window`）、`expo-checkbox`、`expo-standard-web-crypto`、`@expo/html-elements`、`@expo/devtools`、`@expo/metro-runtime`。 |
| **D. CLI / 构建 / 配置 / 服务端 / ESLint / 脚手架** | **42** | `@expo/cli`、`@expo/config*`、`@expo/metro-config`、`babel-preset-expo`、`create-expo*`、`expo-doctor`、`uri-scheme` 等。 |

### 3.2 新发现（`PARITY.md` / `ANDROID.md` / `COMPONENT_AUDIT.md` 均未记录）的高危缺口

1. **`expo-media-library`（Legacy & Next）：常量全 `undefined` 导致基础 API 崩溃 + 方法名错配 + Next Album 缺方法** `[High]`
   - [`MediaLibraryModule.ets`](../../packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets) 从未填充 `this.constants`，导致 [`src/legacy/MediaLibrary.ts`](../../packages/expo-media-library/src/legacy/MediaLibrary.ts#L437) 导出的 `MediaType`、`SortBy`、`CHANGE_LISTENER_NAME` 全为 `undefined`：
     - 调用 `getAssetsAsync()`（默认参数）会在 [`L874`](../../packages/expo-media-library/src/legacy/MediaLibrary.ts#L874) 读取 `MediaType.photo` 直接抛出 `TypeError`；
     - `addListener` / `removeAllListeners` 订阅的是 `undefined` 事件名，变更监听完全失效。
   - 方法名不一致：JS [`L547-L550`](../../packages/expo-media-library/src/legacy/MediaLibrary.ts#L547-L550) 调用 `presentPermissionsPickerAsync`，但 ArkTS [`L124`](../../packages/expo-media-library/harmony/library/src/main/ets/MediaLibraryModule.ets#L124) 注册名为 `presentPermissionsPicker`，调用必抛 `UnavailabilityError`。
   - Next API [`ExpoMediaLibraryNext.harmony.ts`](../../packages/expo-media-library/src/ExpoMediaLibraryNext.harmony.ts#L144-L175) 缺失类型定义公开的 `Album.create`、`Album.delete`、`album.delete()`。

2. **`expo-file-system`（vNext）：`Directory.pickDirectoryAsync` 缺失导致 `TypeError`** `[High]`
   - [`src/Directory.ts`](../../packages/expo-file-system/src/Directory.ts#L106-L109) 调用 `ExpoFileSystem.pickDirectoryAsync(initialUri)`，但 [`ExpoFileSystem.harmony.ts`](../../packages/expo-file-system/src/ExpoFileSystem.harmony.ts#L308-L337) 仅实现了 `pickFileAsync`，调用 `Directory.pickDirectoryAsync()` 直接报 `TypeError: ExpoFileSystem.pickDirectoryAsync is not a function`。
   - `FileSystemDirectory.createFile`（[`L229`](../../packages/expo-file-system/src/ExpoFileSystem.harmony.ts#L229)）忽略了传入的 `mimeType`。

3. **`expo-router`：原生 `RouterModule.ets` 为死代码 + Toolbar / JS Stack 手势 / MaskedView 退化为空实现** `[High]`
   - [`RouterModule.ets`](../../packages/expo-router/harmony/library/src/main/ets/RouterModule.ets#L19-L40) 实现了 `Material3Color` / `Material3DynamicColor`（仅映射 8/46 个 token），但因缺少 `materialColor.harmony.ts`，鸿蒙加载 [`src/color/materialColor.ts`](../../packages/expo-router/src/color/materialColor.ts#L48-L54) 恒返回 `null`，ArkTS 代码从未被调用。
   - `Stack.Toolbar.*`（[`processHeaderItemsForPlatform.tsx`](../../packages/expo-router/src/layouts/stack-utils/toolbar/processHeaderItemsForPlatform.tsx#L11-L17)、5 个 `StackToolbar*/native.tsx`、[`toolbar/native.tsx`](../../packages/expo-router/src/toolbar/native.tsx#L3-L9)）缺少 `.harmony.tsx`，全部落入 `() => null`。
   - `expo-router/js-stack` 的 [`GestureHandler.tsx`](../../packages/expo-router/src/react-navigation/stack/views/GestureHandler.tsx#L5-L9) 与 [`MaskedView.tsx`](../../packages/expo-router/src/react-navigation/elements/MaskedView.tsx#L10-L12) 有 `.ios.tsx`/`.android.tsx` 而无 `.harmony.tsx`，导致滑动手势与遮罩均退化为占位空组件。
   - `TabSlot.tsx:57`、`BottomTabView.tsx:73`、`DrawerView.tsx:59`、`CardStack.tsx:587` 的 `detachInactiveScreens` 判断漏掉 `'harmony'`。

4. **`@expo/ui` 顶层通用组件（`src/universal/*`）：9 个组件缺 `.harmony.*`，回退到 Web CSS** `[High]`
   - [`List/index.tsx`](../../packages/expo-ui/src/universal/List/index.tsx#L16-L22)（渲染不可滚动 `<View>` + Web CSS `overflowX/overflowY: 'auto'`）
   - [`TextInput/index.tsx`](../../packages/expo-ui/src/universal/TextInput/index.tsx#L13-L24)（`StyleSheet.create` 中使用 Web 专属属性 `boxSizing`、`outlineStyle`、`transitionProperty`、`boxShadow`）
   - 其余 7 个：`ListItem`、`FieldGroup`、`FieldSection`、`RNHostView`、`Spacer`、`State.ts`、`transformStyle.ts`。

5. **`expo-observe`：纯内存桩，`dispatchEvents` 恒抛异常** `[High]`
   - [`ObserveModule.ets`](../../packages/expo-observe/harmony/library/src/main/ets/ObserveModule.ets#L111-L113) 恒抛 `ERR_OBSERVE_TRANSPORT: 'No telemetry transport configured for HarmonyOS'`，无原生遥测/崩溃上报通道。

6. **`expo-modules-core` 核心能力缺口** `[Medium–High]`
   - [`ensureNativeModulesAreInstalled.harmony.ts`](../../packages/expo-modules-core/src/ensureNativeModulesAreInstalled.harmony.ts#L36-L38)：`expoModulesCoreVersion` 为 `undefined`；`reloadAppAsync` 仅调 `DevSettings.reload()`（release 包不可用且忽略 `reason`）。
   - 缺少 `ExpoModulesCoreJSLogger` 原生模块（[`NativeJSLogger.ts:3`](../../packages/expo-modules-core/src/sweet/NativeJSLogger.ts#L3)）。
   - [`HarmonyRuntime.ts`](../../packages/expo-modules-core/src/worklets/HarmonyRuntime.ts#L29-L86) UI Worklet 仅支持白名单 fire-and-forget 异步指令，不支持同步 JSI 调用、返回值或任意 `SharedObject` 方法。

7. **`expo-processing` 未适配鸿蒙** `[Medium]`
   - [`packages/expo-processing/index.js`](../../packages/expo-processing/index.js#L4-L6) 直接访问浏览器 `window` / `document.createElement('canvas')`。

### 3.3 `Platform.OS` / `Platform.select` 漏判 `'harmony'` 汇总表

| 包名 | 文件与行号 | 问题表现 |
|---|---|---|
| `expo-audio` | [`src/utils/options.ts:38-55`](../../packages/expo-audio/src/utils/options.ts#L38-L55) | `createRecordingOptions()` 仅判 `ios`/`android`，鸿蒙落入 `web` 分支，静默丢弃 `options.directory` 等原生录音配置；另 `metering` 未上报、`setAudioModeAsync` 仅存 JS 状态。 |
| `expo-cellular` | [`src/Cellular.ts:55,178,194`](../../packages/expo-cellular/src/Cellular.ts#L178-L194) | `CellularModule.ets` 已实现权限方法，但 JS 仅在 `android` 调用原生，鸿蒙硬编码返回 `GRANTED`（原生权限代码成死代码）；`allowsVoipAsync()` 抛 `UnavailabilityError`。 |
| `expo-notifications` | [`src/scheduleNotificationAsync.ts:140-151`](../../packages/expo-notifications/src/scheduleNotificationAsync.ts#L140-L151) | `Platform.select({ default: null, android: ... })` 静默丢弃 `channelId` trigger，尽管鸿蒙原生已实现 `ChannelManager.ets`。 |
| `expo-store-review` | [`src/StoreReview.ts:55-62`](../../packages/expo-store-review/src/StoreReview.ts#L55-L62) | `storeUrl()` 仅判 `ios`/`android`，鸿蒙恒返回 `null`。 |
| `expo-auth-session` | [`Facebook.ts:124-128`](../../packages/expo-auth-session/src/providers/Facebook.ts#L124-L128)、[`Google.ts:191-195`](../../packages/expo-auth-session/src/providers/Google.ts#L191-L195) | `Platform.select` 漏 `'harmony'`，回退使用 `webClientId`。 |
| `expo-linking` | [`src/Schemes.ts:39-50,82-92`](../../packages/expo-linking/src/Schemes.ts#L82-L92) | `EXPO_CLIENT_SCHEMES` 为 `undefined`；`getNativeAppIdScheme()` 未读取 `harmony.bundleName`，恒返回 `null`。 |
| `expo-web-browser` | [`src/WebBrowser.ts:61,82,108,132`](../../packages/expo-web-browser/src/WebBrowser.ts#L61) | `getCustomTabsSupportingBrowsersAsync` / `warmUpAsync` / `mayInitWithUrlAsync` / `coolDownAsync` 仅放行 `android`。 |
| `expo-camera` | [`src/CameraView.tsx:246`](../../packages/expo-camera/src/CameraView.tsx#L246) | `pictureRef` 路径仅放行 `Platform.OS === 'ios'`。 |

### 3.4 已有文档登记的实质功能缺口（代码复核确认）

- **`expo/fetch`**：无原生 `ExpoFetchModule`，退化为 RN `globalThis.fetch`（无原生流式 `ReadableStream` 响应体）。
- **`expo-sqlite`**：`loadExtensionSync/Async` 恒抛禁用错、`bundledExtensions` 为 `{}`、嵌入式 libSQL 副本与 `syncLibSQL` 未实现。
- **`expo-crypto`**：AES-GCM 仅接受 `tagLength === 16`，拒绝 12~15 字节（[`ExpoCryptoAES.harmony.ts:74`](../../packages/expo-crypto/src/aes/ExpoCryptoAES.harmony.ts#L74)）。
- **`expo-media-library` / `expo-calendar` / `expo-contacts`**：缺失 `createAlbumAsync`、`deleteAlbumsAsync`、`openEventInCalendar`、`presentPicker`、`shareContactAsync`、`writeContactToFileAsync`、`presentFormAsync`。
- **`expo-sensors` / `expo-device` / `expo-battery` / `expo-camera` / `expo-sms` / `expo-video` / `expo-blob`**：缺失 `Pedometer.getStepCountAsync`、`deviceYearClass`、`isRootedExperimentalAsync`、`isSideLoadingEnabledAsync`、`getPlatformFeaturesAsync`、`isBatteryOptimizationEnabledAsync`、`dismissScanner`、MMS 附件、`TextureVideoView`、`expo-blob` 原生 `SharedObject` 后端；后台任务不支持进程回收后的独立 JS 冷启动；`expo-updates` 不支持单文件二进制差分包与动态证书链。
- **OS 独占表面（预期无法 1:1 覆盖）**：`@expo/ui/swift-ui`（96 文件）、`@expo/ui/jetpack-compose`（68 文件）、`expo-apple-authentication`、`expo-app-integrity`（App Attest / Play Integrity）、`expo-widgets` Live Activities、`expo-glass-effect` Liquid Glass、`expo-maps` AppleMaps/StreetView、`expo-router` iOS LinkPreview/ZoomTransition 等。

---

## 四、目标 3 审查：鸿蒙化后使用方式与上游一致

### 4.1 Critical（核心工作流割裂或静默损坏）

1. **`npx expo export` 默认多端导出静默产出不可用的鸿蒙 Bundle**
   - 位置：[`packages/@expo/cli/src/export/index.ts`](../../packages/@expo/cli/src/export/index.ts#L87-L89)
   - 代码仅在 `options.platforms.length === 1 && options.platforms[0] === 'harmony'` 时设置 `EXPO_METRO_TARGET = 'harmony'`。在多端项目里执行上游标准的 `npx expo export`（或 `-p all`）时，`platforms.length > 1`，Metro 会用非 RNOH 配置打包鸿蒙产物，静默生成坏包。
   - **架构建议**：彻底废除进程级 `EXPO_METRO_TARGET`，在 `@expo/metro-config` 中按单次打包请求的 `platform === 'harmony'` 隔离 RNOH `resolveRequest`、`InitializeCore` 与 `assetRegistryPath`。

2. **`npx expo start` 缺 `--harmony` 与交互快捷键，且无法同时服务三端**
   - 位置：[`packages/@expo/cli/src/start/index.ts`](../../packages/@expo/cli/src/start/index.ts#L9-L45)、[`L92-L95`](../../packages/@expo/cli/src/start/index.ts#L92-L95)。

### 4.2 High（开发者心智与项目结构明显偏离上游）

3. **`harmony` 平台被 `experiments.outOfTreePlatforms: true` 隐藏**
   - 位置：[`packages/@expo/config/src/Config.ts`](../../packages/@expo/config/src/Config.ts#L84-L114)。老项目迁移或执行 `install-expo-modules --harmony` 时未提示配置该开关，`exp.platforms` 会静默丢弃 `'harmony'`。

4. **强锁 `pnpm@10.28.2` + `.pnpmfile.cjs` + 130+ 项 `pnpm.overrides`，`npm`/`yarn`/`bun` 不可用**
   - 位置：[`packages/create-expo/src/harmony.ts`](../../packages/create-expo/src/harmony.ts#L63-L81)、[`template-files/harmony-app/pnpmfile.cjs`](../../template-files/harmony-app/pnpmfile.cjs)。脱离 `pnpm` 后 `pnpm.overrides` 和 `.pnpmfile.cjs` 全部失效，传递依赖会拉回上游包并触发 Reanimated/Worklets peer 冲突。

5. **应用模板被裁剪并破坏上游 CNG 默认体验**
   - [`tools/harmony/templates.cjs`](../../tools/harmony/templates.cjs#L156-L168) 覆盖上游 `app.json`，丢失了 `plugins`（连 `expo-router` 和 `expo-splash-screen` 都被删掉）、`icon`、`web` 平台配置、`experiments.typedRoutes`、`android.adaptiveIcon`、`ios.supportsTablet` 等。
   - [`template-files/harmony-app/sdk.json`](../../template-files/harmony-app/sdk.json#L3-L65) 删掉了 `"web"` 脚本，把 `@expo/cli`、`@expo/metro-config`、`babel-preset-expo`、`expo-modules-core` 等内部依赖塞进应用直接 `dependencies`，并要求同时安装 5 对 `react-native-*` + `@react-native-ohos/react-native-*`。
   - 创建托管模板时提前生成 `harmony/` 目录（上游托管模板不生成原生目录）。
   - [`ExpoMetroConfig.ts`](../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L349-L357) 默认 `blockList` 未排除 `harmony/` 构建目录，迫使每个项目必须维护自定义 `metro.config.js`。

6. **第三方 RNOH 原生包自动链接硬编码仅支持 5 个库**
   - 位置：[`packages/@expo/cli/src/run/harmony/rnoh-packages.cjs`](../../packages/@expo/cli/src/run/harmony/rnoh-packages.cjs#L5-L24)（仅写死 `worklets`/`reanimated`/`gesture-handler`/`safe-area-context`/`screens`，且只扫描直接 `dependencies`）。

### 4.3 Medium（CLI 参数与细节不一致）

- **4 个辅助工具必须显式传 `--harmony`**：`expo-doctor`、`expo-env-info`、`install-expo-modules`、`expo-test-runner` 不自动识别鸿蒙项目。
- **`expo prebuild -p harmony`**：默认不 clean（与上游相反）；会意外运行 Metro 打包；拒绝 `--npm/--pnpm/--yarn/--bun/--template/--skip-dependency-update`；`--dev-client` 不会根据依赖自动启用。
- **硬编码作用域与 macOS 路径**：[`build-hap.cjs`](../../packages/@expo/cli/src/run/harmony/build-hap.cjs#L273) 默认 SDK 路径仅 macOS；[`L345`](../../packages/@expo/cli/src/run/harmony/build-hap.cjs#L345) 与 [`L371`](../../packages/@expo/cli/src/run/harmony/build-hap.cjs#L371) 硬编码 `@expo-rnoh/`；`npx expo --help` 中 `build:harmony` 错位在第一组；`npx expo init` 提示仍指向 `create-expo-app`。
- **`create-expo-module-oh`**：standalone 模块写死 `@local/` OHPM scope；`prepack` 强依赖本机 DevEco；`build-harmony.js` 仅处理 2 个硬编码 override；缺少 `open:harmony` 脚本。

---

## 五、本地自动化测试验证记录

| 测试项 | 结果 | 说明 |
|---|---|---|
| `node --test tools/harmony/*.test.cjs`（16 个测试文件） | **125 / 125 通过** | 鸿蒙专项单元测试全部通过。 |
| `node tools/harmony/audit-components.cjs --check` | **通过（126 入口 0 命中）** | 覆盖 126 个目录入口的静态检查与合并打包。 |
| `@expo/config` / `uri-scheme` 上游 Jest | **全部通过** | `@expo/config` 122/122、`uri-scheme` 10/10。 |
| `@expo/cli` 鸿蒙与相关上游单测（4 套） | **69 / 69 通过** | `harmony-test`、`resolveOptions`、`resolvePlatform`、`createExpoAutolinkingResolver`。 |
| `@expo/fingerprint` / `@expo/config-plugins` / `@expo/prebuild-config` / `@expo/cli` 全量上游 Jest | **部分失败** | 主要原因为 monorepo 包改名为 `@expo-rnoh/*` 后部分测试内部直接 `require('@expo/...')` 解析失败，以及 `resolveCliFile` 依赖真实磁盘查找 `package.json`（与 `memfs` 冲突）；另无网沙箱导致 TV 版本检查与 autolinking `git fetch` 失败。 |

---

## 六、修复优先级路线图

### P0 — 下一版 npm 预览发布前必修（阻塞项）
- [x] **修复 `expo-dev-client` 与 `expo-network-addons`**：移除 `package.json` 中的 `"react-native": "build/*.harmony.js"`，恢复上游 `"types"`，改为由 Metro 按 `platform === 'harmony'` 解析 `.harmony.js`；清理 `expo-dev-launcher/index.js` 顶层强制 `requireNativeModule` 并隔离至 `index.harmony.js`。
- [x] **按请求 `platform` 隔离 Metro 鸿蒙配置**：移除 `start/index.ts` 与 `export/index.ts` 的全局 `EXPO_METRO_TARGET` 切换，改为在 `@expo/metro-config` 与 `withMetroMultiPlatform.ts` 中仅针对 `platform === 'harmony'` 应用 RNOH resolver / `InitializeCore` / `assetRegistryPath`，并将 `harmony/` 产物目录加入默认 `blockList`。
- [x] **修复 4 个 npm 崩溃包**：把 `pack.cjs` 的临时注入迁回真实包配置（`expo-doctor` 补 `expo-env-info` 依赖、`install-expo-modules` 通过 `scripts/prepare-harmony.cjs` 生成 `bin/sdk-aliases.json` 与 `bin/metro.config.js`、`expo-test-runner` 补 `expo-modules-test-core` 依赖、`create-expo-nightly` 打包并经 `bin/create-expo-nightly.cjs` 接入 `harmony.cjs`）。
- [x] **清理 12 处 `peerDependencies` 中的 `workspace:@expo-rnoh/*`**：改为纯 semver 范围（`>=57.x.y-oh.1 <57.x.y || ^57.x.y`）。
- [x] **升版 `@expo-rnoh/expo` 至 `57.0.34-oh.2`**：同步最新 `bundledNativeModules.json`、`expo/harmony/*.json5`、5 个应用模板及 `expo-module-template` 的 `expo-modules-core` 版本，并将 `expo-modules-core` 中的 `expo-modules-jsi` 移至 `optionalDependencies`。（注：78 个存量原生包 HAR 的 `57.0.26-oh.1` 最低版本声明经 `module-tools.test.cjs` 确认为按设计兼容 `-oh.2` 及以上修订版，无需强制重编。）

### P1 — 核心 API 补齐与三端一致性修复
- [x] **恢复上游依赖一致性**：恢复 `bundledNativeModules.json` 中 `react-native-gesture-handler`（`~2.32.0`）/ `safe-area-context`（`~5.7.0`）/ `screens`（`~4.26.0`）的上游版本并补回 `"web"` 脚本；按平台隔离 `expo-gl` `getWorkletContext`、`expo-camera` `PictureRef.harmony`、`patch-project/app.plugin.js` 与 `expo-module-template` `.podspec`。（注：10 个业务包的鸿蒙跨包 `dependencies` 为 OHPM HAR 传递依赖所需，暂予保留。）
- [x] **修复未记录的高危鸿蒙 API 缺陷**：
  - `expo-media-library`：在 `MediaLibraryModule.ets` 补齐 `MediaType`/`SortBy`/`CHANGE_LISTENER_NAME` 常量，同时注册 `presentPermissionsPickerAsync`；在 `ExpoMediaLibraryNext.harmony.ts` 补齐 `Album.create`/`Album.delete`/`album.delete()`。
  - `expo-file-system`：在 `FileSystemModule.ets` 与 `ExpoFileSystem.harmony.ts` 补齐 `pickDirectoryAsync` 并支持 `createFile` 的 `mimeType` 参数。
  - `expo-router`：补齐 `materialColor.harmony.ts`、`js-stack` 的 `GestureHandler.harmony.tsx`、`MaskedView.harmony.tsx`、`Stack.Toolbar` 鸿蒙实现及 4 处 `detachInactiveScreens` 的 `'harmony'` 判断。
  - `@expo/ui`：为 `List`、`TextInput`、`ListItem`、`RNHostView` 补齐 `.harmony.tsx` 实现，消除 Web CSS 回退。
  - 补齐 `Platform.OS` 漏判：`expo-audio`（`createRecordingOptions`）、`expo-cellular`（原生权限透传）、`expo-notifications`（`channelId` trigger）、`expo-store-review`、`expo-auth-session`、`expo-linking`。
- [x] **对齐开发者工作流**：解除 `@expo/config` 中 `harmony` 对 `experiments.outOfTreePlatforms` 的隐藏限制；在 `tools/harmony/templates.cjs` 保留模板上游 `app.json`（含已安装 `plugins`/`web`/`orientation` 等）；为 `expo-doctor`/`expo-env-info`/`install-expo-modules` 增加鸿蒙项目自动识别；为 `npx expo start` 增加 `--harmony` 选项并修正 `npx expo --help` 命令分组。

### P2 — 长期演进与体验打磨
- [ ] 推进 `expo/fetch` 原生流式实现、`expo-observe` 遥测通道、`expo-sqlite` 扩展/副本能力、`expo-modules-core` Release 重载与 `JSLogger` 等深度能力补齐。
- [ ] 将第三方 RNOH 包自动链接从硬编码 5 个库升级为基于元数据自动发现。
- [ ] 解耦包 `prepack` 对本机 DevEco 工具链的强依赖，并支持 `npm`/`yarn`/`bun` 下的依赖覆写方案。
