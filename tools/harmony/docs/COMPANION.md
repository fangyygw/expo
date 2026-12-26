# Expo SDK 57 鸿蒙伴生包实施方案

**93 个业务模块的鸿蒙实现位于上游原路径 [packages](../../../packages/README.md)，随 Expo 入口一同交付。** 以官方基线 `14616b4ffe6` 和适配分支 `rnoh/expo-57-companion` 的 `a55043b41f5` 为对照。官方 SDK 57 空白、Router 及全量工程用 npm、pnpm 均通过单项依赖替换、恢复和回退验证。[复现步骤和已验证范围](../companion/README.md)单独记录。下文仍包含待完成的验收条件，请以[当前构建说明](../companion/README.md)为准。

## 1. 先定义用户能看到的结果

已有官方 SDK 57 项目只需手动替换应用 `package.json` 里的 `expo` 依赖。以下示意对应上游 `57.0.34`，其他补丁版本按支持清单匹配。

```diff
- "expo": "~57.0.34",
+ "expo": "npm:@expo-rnoh/expo@57.0.34-oh.7",
```

打包时直接使用该包 `package.json` 的精确版本。旧工程的 `>=57.0.34-oh.6 <57.0.34` 范围可能匹配更高修订号，发布前须核对兼容性和版本占用。

沿用项目的包管理器安装，然后运行熟悉的命令。

```sh
npm install
npx expo run:harmony
```

pnpm 项目第一步换成 `pnpm install`。开发者无需逐个替换已有模块。后续执行 `npx expo install expo-image` 时，应用只新增官方 `expo-image`。代码仍然写 `import { Image } from 'expo-image'`。已有 `expo-router/entry`、插件声明、业务代码和 Android、iOS、Web 配置保持原样。

**一项依赖指用户的手工改动。** 正常安装会更新原有包管理器锁文件，首次同步另生成可提交的 `harmony-lock.json`。不要求手写 overrides、补丁、`.pnpmfile.cjs`、Metro、Babel 或 TypeScript 配置。老工程没有 `harmony` 脚本时使用 `npx expo run:harmony`，不静默修改 scripts。

首批支持标准 npm 和 pnpm 的 SDK 57 工程，含默认 Router 模板和空白模板。开发机仍需鸿蒙 SDK。应用标识、设备签名、受限权限及尚无鸿蒙实现的第三方原生库要单独核对。已有大量 `@expo-rnoh` 别名的旧适配工程走迁移流程，不能直接套用官方工程的一行示例。

## 2. 确定架构与边界

| 位置 | 负责内容 | 不可破坏的行为 |
| --- | --- | --- |
| 应用根目录 | 入口包、官方业务依赖、原主锁和鸿蒙锁 | 正常安装、升级和卸载仍由原包管理器处理 |
| `expo` 入口包 | 从对应上游发行物生成，保留公开入口、类型、资源、原生目录与 bin，加入 CLI 分发 | 应用内一套 Expo。Android、iOS、Web 沿用官方代码及版本表 |
| 鸿蒙 CLI | 依赖扫描、版本配对、下载、自动关联、配置编译、构建与设备调试 | npm 和 pnpm 共用同一套解析结果，不依赖安装脚本是否启用 |
| 伴生包 | 鸿蒙差异 JS、HAR、平台元数据、可选插件与类型 | 不重复携带官方 Android、iOS、Web 实现，不注册第二套 React 或原生模块 |
| `harmony/` | 应用根目录的鸿蒙原生工程，与 `android/`、`ios/` 同级，供 DevEco Studio 打开 | `npx expo prebuild -p harmony` 在此生成或更新工程。首次运行或构建时若目录不存在，也默认在此生成 |
| `.expo/node_modules/` | 每个应用一套鸿蒙运行时、适配库和按需安装的伴生包 | CLI 只管理带有自身标记的目录，不覆盖用户已有目录 |
| `.expo/harmony/`（伴生模式） | 解析索引、同步锁和暂存文件 | 不存放原生工程，不加入应用 workspaces，不提交 |

**已有工程的保护行为**　若根目录的 `harmony/` 非空且没有 CLI 的生成标记，当前 [prebuild](../../../packages/@expo/cli/src/run/harmony/prebuild.cjs) 会拒绝覆盖。[run 和 build 的目录选择逻辑](../../../packages/@expo/cli/src/run/harmony/build-hap.cjs) 在此情况下使用 `.expo/harmony-host/` 作为备用工程，根目录里的手工改动不会自动参与这次构建。正常项目只需要根目录的 `harmony/`。伴生方案应在使用备用工程前明确显示实际路径。

### 入口沿用现有包名，版本策略单独验证

[上游 expo 的 bin](../../../packages/expo/bin/cli) 调用 `@expo/cli`。[当前 CLI](../../../packages/@expo/cli/bin/cli.ts) 已增加鸿蒙命令，但[脚手架](../../../packages/create-expo/src/harmonySdk.ts) 仍批量替换业务依赖，[安装逻辑](../../../packages/@expo/cli/src/install/harmonyUpdates.ts) 仍管理旧别名。新架构由入口包显式加载适配 CLI，不依赖根目录碰巧提升了哪一版 CLI。

优先沿用 `@expo-rnoh/expo` 和 `上游版本-oh.N`。应用依赖键保持 `expo`。[SDK 识别逻辑](../../../packages/@expo/cli/src/start/doctor/dependencies/harmonyVersions.ts) 和脚手架都按 `@作用域/expo` 识别入口，[修订号解析器](../../../packages/@expo/cli/src/run/harmony/revisions.cjs) 要求正整数。伴生架构改变的是入口如何加载鸿蒙能力，业务库继续安装官方包。

上游 SDK 57 基线的 140 个工作区包中，90 个声明了 `expo` 的 peer 依赖，均为 `*`。隔离模拟包测试中，npm 11.21.3 与 pnpm 10.28.2 都能安装这一组合。但对要求 `expo@^57.0.0` 的模拟插件，npm 拒绝了 `57.0.34-oh.6` 并返回 ERESOLVE，pnpm 在该样例中通过。原因见 [node-semver 的预发布版本规则](https://github.com/npm/node-semver#prerelease-tags)。

同一模拟环境下，保留 `@expo-rnoh/expo` 包名并改用稳定版本 `57.0.34` 也能通过上述两项约束。仅改名不能消除预发布版本冲突。若真实工程受阻，再评估稳定版本与鸿蒙修订分离。独立包名 `@expo-rnoh/expo-entry` 仅作为必须隔离新旧发行线时的备选，需要同步改造脚手架和 CLI 的识别逻辑。

### 依赖怎样进入鸿蒙构建

```text
应用 package.json + 主锁 + 实际安装的依赖
                      ↓
       CLI 识别 SDK、模块、版本、工作区与目标平台
                      ↓
    兼容清单 + harmony-lock.json → 恢复鸿蒙依赖
                      ↓
          .expo/harmony/resolution.json
          ├─ Metro / Babel 解析 JS 和资源
          ├─ Autolinking 生成 HAR、源码模块及注册表
          └─ Prebuild 运行鸿蒙插件并生成宿主配置
```

三个消费者读取同一份索引。只扫描应用及其可达依赖，不扫描同仓库其他应用的所有模块。锁文件记录逻辑标识和版本，含本机绝对路径的索引只写入缓存。应用业务代码不直接引用伴生包。

### 以安装 expo-image 为例

1. CLI 让项目原有包管理器安装官方 `expo-image`。假设声明是 `~57.0.5`，实际安装为 `57.0.5`，按后者查表。若工程原本就已安装，首次运行也会走同一流程。
2. CLI 读取匹配记录，将鸿蒙实现安装在独立目录，记录其精确版本、依赖和校验值。模板中不预装整套业务模块。
3. Android、iOS、Web 继续解析原包。鸿蒙从原包的公共入口开始，只替换索引里列出的 `ImageModule`、`ExpoImage` 等文件。自动关联同时读取对应 HAR 的模块名和视图注册信息。
4. 原包更新后重算配对。JS 变化使 Metro 解析缓存失效，原生依赖、权限或 HAR 变化则提示需要重建开发包。删除原包时，确认没有其他引用后再移除索引和锁条目。

## 3. 按依赖顺序实施

### 第 0 步　用真实项目证明单行入口可行

- 建立仓库外的官方 SDK 57 空白和 Router 两种项目。各自使用 npm、pnpm，记录原始依赖树、CLI 路径、Expo 配置、原生模块清单和三端构建结果。
- 加入分别要求 `expo@*`、`^57.0.0`、`~57.0.34` 和精确版本的插件夹具。保留现有包名，对比数字鸿蒙修订号和稳定版本。检查安装、冻结恢复及应用与插件解析的 Expo 实例，记录不兼容范围并据此决定发行版本。
- 从固定的官方 `expo` 发行物制作候选入口，通过隔离测试仓库安装。只改 `expo` 一行。校验 `expo/bin/cli`、`expo/metro-config`、`expo/config-plugins`、`expo/tsconfig.base`、`Expo.podspec`、Gradle 脚本及 React Native 自动关联。验证按真实包名查找 `expo` 的工具。
- 最先跑 `npx expo --help`、`npx expo config`、`npx expo install --check`、`tsc --noEmit`、Android/iOS 编译与 Web 导出。检查 `expo`、React、React Native、`expo-modules-core` 的实际解析路径、peer 约束与原生注册次数。

**通过条件**　四个样例均能找到鸿蒙命令，原三端基线无回归，无需 `--force`、`--legacy-peer-deps` 或手写别名。若有冲突，先修入口分发或包身份，暂停批量迁移。此步不要求鸿蒙已能运行。

### 第 1 步　定伴生包格式和版本规则

- 增加独立的伴生包清单规范和校验器。至少记录格式版本、官方包名与已验证版本、SDK 和 RNOH 兼容范围、伴生包坐标、修订号、JS 文件映射、HAR 或源码入口、插件以及依赖关系。纯 JS 和纯原生包可省略不适用的字段。
- 以 `官方包名 + 实际版本 + SDK + RN/RNOH 组合` 选择经过验证的记录。首次解析用随工具链发布的兼容清单。已有锁优先，禁止按 `latest` 猜测。原包补丁升级未覆盖时给出具体模块、实际版本和支持范围。
- 将模块分为可直接复用、需要伴生包、尚不支持三类。对未知原生模块明确诊断，不能静默当成纯 JS。已发布的完整 Fork 必须与新伴生包在元数据和发行渠道上隔离。

**通过条件**　固定输入产生确定结果，覆盖版本不匹配、重复原生名、传递依赖冲突、缺失 HAR 和旧包混入。先为 `expo-blur`、`expo-image`、`expo-camera`、`expo-router` 建立样例。

### 第 2 步　实现独立依赖同步，先解决 npm 和 pnpm

- 在 [CLI 的 Harmony 目录](../../../packages/@expo/cli/src/run/harmony/) 内新增扫描、配对、锁文件和恢复逻辑。按应用上下文读取真实版本，支持 pnpm 隔离布局、工作区链接、包未导出 `package.json`、间接依赖和本地 `modules/`。
- 入口包自带最小启动逻辑。CLI 在 `.expo/harmony/` 内暂存变化的包，在 `.expo/node_modules/` 中按包切换，更新解析索引后清理暂存文件。首次安装、运行时或适配库变化、共享依赖失效时可整体重建。
- 应用自身仍可使用 npm 或 pnpm。Node 插件按索引从伴生包自身解析，宿主共享依赖从应用解析。对有 npm 锁的应用，CLI 只链接版本、完整性值及传递依赖均匹配的扁平依赖，带有 peer、可选依赖或独立嵌套依赖的包保留独立副本。
- `harmony-lock.json` 固定清单版本、工具链兼容版本、源包精确版本、伴生包及其传递依赖、RNOH 组合和发行物完整性值。存储相对路径或工作区标识，不写入机器路径、签名材料、鉴权信息。变更只影响相关条目。校验通过后原子切换，失败保留上一份可用缓存和锁。
- 同一项目并发同步加锁，重复执行无变化。离线命中直接恢复，缺包列出准确坐标。CI 只按已提交的锁恢复，遇到漂移直接失败。清理 `.expo/` 后应能由锁重建。

**通过条件**　npm 与 pnpm 都通过新增、升级、降级、删除、换机、冻结安装、断网和失败重试。测试时禁用生命周期脚本再跑一次。不得依赖 `npm install --no-save` 或 pnpm 专用依赖注入。

### 第 3 步　接管正确的 CLI 时机

改造 [installAsync](../../../packages/@expo/cli/src/install/installAsync.ts)、[依赖检查](../../../packages/@expo/cli/src/start/doctor/dependencies/)、[start](../../../packages/@expo/cli/src/start/)、[prebuild](../../../packages/@expo/cli/src/prebuild/harmony.ts) 和 [run:harmony](../../../packages/@expo/cli/src/run/harmony/index.ts)。按入口元数据区分新架构和旧别名架构，保留原有工程行为。

| 操作 | 用户应看到的行为 |
| --- | --- |
| `npx expo install expo-image` | 交给原包管理器安装官方版本，成功后按实际版本同步伴生包。官方插件仍使用原名 |
| `npm install`、`pnpm add`、直接升级或删除 | 不拦截用户包管理器。下次启动 Expo 或执行鸿蒙命令时读差异并同步 |
| `expo install --check` | 只读报告官方依赖问题和伴生缺口，不修改锁或自动下载 |
| `expo install --fix`、升级 Expo | 保留入口别名，先校验目标 SDK 的入口和配对清单。无可用映射时停止鸿蒙升级 |
| `expo start` | 启动时准备鸿蒙索引，共用 Metro。若伴生恢复失败，允许其他平台继续，鸿蒙请求显示可操作错误 |
| `expo prebuild -p harmony`、`expo run:harmony`、`expo build:harmony` | 构建前检查并恢复，支持原有设备、构建模式和 `--no-bundler` 语义。禁止安装时只校验 |
| `expo run:android`、`expo run:ios`、Web 导出 | 不要求 DevEco、鸿蒙签名或可访问的鸿蒙仓库。不下载无关伴生包 |

**通过条件**　普通应用依赖继续使用官方版本表。若官方安装成功而伴生同步失败，保留前者并说明下一次重试方式。不得把官方业务包替换成鸿蒙 Fork。原始 npm、pnpm 命令的即时同步不在承诺范围内。已有 Metro 服务时，索引变化要触发重新加载或给出明确的重启提示，不能继续静默使用旧解析结果。

### 第 4 步　打通最小鸿蒙宿主和 JS 解析

- 先从[现有模板](../../../template-files/harmony-app/sdk.json)提取 RN、RNOH、Screens、Gesture Handler、Reanimated 和 Worklets 的已验证组合。将必要的鸿蒙运行时、CLI、`expo-modules-core` 桥接和宿主资源放入独立依赖图。先跑通空白应用和一个只返回常量的模块。
- [Metro 配置](../../../packages/@expo/metro-config/src/ExpoMetroConfig.ts) 和 [Harmony resolver](../../../packages/@expo/metro-config/src/harmonyResolver.ts) 从 CLI 注入索引，按每个请求的目标平台生效。保留自定义 resolver、transformer、watchFolders 和资源扩展，不能用进程级环境变量切换整台服务器。
- 解析顺序为先按官方规则找到实际文件，再按所属包、版本和相对路径匹配鸿蒙覆盖项，未命中时复用官方文件。支持内部相对导入、公开子路径、条件导出和资源。伴生文件引用公共文件时防止再次映射到自身。显式统一 React、JSX runtime、RN 适配层、Expo Core 和 Router 的实例。
- Babel 按目标选择 Worklets 插件。分开缓存平台、工具链和解析索引版本。当项目使用自定义 Metro 或 Babel 时保留用户设置，无法安全合并就给出明确诊断。

**通过条件**　同一 8081 服务同时处理 Android、iOS、鸿蒙。改一个共享组件后三端 Fast Refresh，改鸿蒙文件不影响其他端。检查依赖图，Android、iOS、Web 的运行时代码均不得混入鸿蒙实现。

### 第 5 步　打通自动关联、配置插件和本地源码

- [Autolinking](../../../packages/expo-modules-autolinking/src/platforms/harmony.ts) 与 [CLI 模块解析](../../../packages/@expo/cli/src/run/harmony/modules.cjs) 读取同一索引，将官方包、伴生元数据和实际 HAR 关联。保留官方各平台的发现逻辑，确保每个原生名只注册一次。
- [预构建配置](../../../packages/@expo/prebuild-config/src/getPrebuildConfig.ts) 与 [Mods](../../../packages/@expo/config-plugins/src/plugins/mod-compiler.ts) 使用 Node 端配对表。复用同一份插件参数，鸿蒙只执行对应鸿蒙 mods。覆盖自动插件、显式插件、动态配置、重复 prebuild 和回滚。Metro 不能替代 Node 的插件解析。
- 保留用户声明的平台。鸿蒙命令在内存中补齐目标配置，优先使用 `harmony.bundleName`，其次验证 `android.package`。两者都不可用时明确提示配置，不能随意生成正式应用标识。沿用现有设备选择、模拟器和签名流程。
- 本地模块按已有工作区及源码声明发现，源码模式优先构建本地 HAR，只有内容变化才重编。检测同名冲突，不能静默使用远端旧 HAR。工作区中两个应用各自维护自己的锁及缓存。

**通过条件**　不修改官方业务包的 `expo-module.config.json` 即可关联。验证新增与移除模块、重复构建、源码修改、权限用途和构建目录保护。Android/iOS 原生依赖清单与官方对照一致。

### 第 6 步　用四个代表模块逐步验证

每个模块先在官方对照工程记录基线，再到只更换 `expo` 的工程重复操作。同一测试版本保留命令、实际解析路径、HAR 来源和界面结果。

| 顺序 | 模块 | 要证明的能力 | 验收动作 |
| --- | --- | --- | --- |
| 1 | `expo-blur` | 复用上游 JS、注册鸿蒙视图 | 官方包与鸿蒙 HAR 各一份。检查真实模糊、零强度对照及子控件点击 |
| 2 | `expo-image` | 模块内部相对导入和静态资源 | 业务只导入 `expo-image`。验证 `ExpoImage`、`ImageModule` 的鸿蒙映射、本地图片、网络、缓存及失败事件 |
| 3 | `expo-camera` | 原生视图、事件、引用对象与配置插件 | 只声明一次插件。检查权限、取消、预览、拍照引用和释放，按设备授权范围测试 |
| 4 | `expo-router` | 多入口与深层文件映射 | 验证 `expo-router/entry`、SDK 57 的 `expo-router/unstable-native-tabs`、文件路由、深链、预加载后前台触控和目标页激活 |

**通过条件**　四个试点均在同一个仓库外应用中通过安装、卸载、重装和四平台回归。第一个试点通过即可评审最小实现，独立源码和候选包可以先在本地验证。四个试点均通过后才切换正式发布链路。

### 第 7 步　补齐类型、脚手架和诊断

- 原有 TypeScript 工程无需修改 `paths`。核对编辑器跳转、类型检查、自动补全和声明文件解析。用 `ExpoConfig.platforms`、`harmony.bundleName` 和 `expo-symbols` 的 `name.harmony` 验证新增类型。现有联合类型或类型别名不能靠简单声明合并扩展。先验证随入口分发的类型适配，无法保持原导入时单列为阻塞项，不用 `any` 遮盖。
- [create-expo-oh](../../../packages/create-expo/src/harmonySdk.ts) 基于上游模板，只替换入口并为新项目提供便捷脚本。去掉批量 npm alias、项目级 overrides 和专属安装钩子，前提是 RNOH 依赖隔离已通过。
- [create-expo-module-oh](../../../packages/create-expo-module/src/) 验证 `--local`、独立模块、示例 workspace、源码联调和发布 HAR。对比官方创建结果，用户源码目录不出现构建缓存。
- `expo install --check` 和诊断输出列明官方包、实际版本、伴生版本、来源、失配原因和处理建议。独立的 `npx expo-doctor`、第三方 CLI 和自定义工程脚本单独验证，入口别名无法保证它们自动识别新机制。

### 第 8 步　分批迁移与发布

使用[逐包实施清单](../COMPANION_PACKAGES.csv)跟踪。迁移前扫描 140 个工作区包，其中 85 个模块清单显式声明鸿蒙配置，49 个包有上游既有 `src` 文件差异。两组存在重叠，差异数量不代表必须 Fork 的数量。五套应用模板单独按第 7 步验证。

| 批次 | 范围 | 放行依据 |
| --- | --- | --- |
| 基础与试点 | 步骤 0 至 7 涉及的工具链、宿主、四个代表模块及实际依赖闭包 | 官方项目一行接入、四平台构建、真机及回退均通过 |
| 第一批业务模块 | `expo-image-picker`、`expo-local-authentication`、`expo-secure-store` | 权限与取消、受保护操作、自动关联和清理 |
| 第二批业务模块 | `expo-splash-screen`、`expo-linking`、`expo-linear-gradient`、`expo-symbols` | 启动时序、URL、颜色、类型与视觉结果 |
| 第三批业务模块 | `expo-audio`、`expo-video`、`expo-media-library`、`expo-sqlite` | 生命周期、资源释放、权限和数据一致性 |
| 其余包 | 按原生依赖顺序迁移，优先复用官方包 | 每批独立验收、可单独回退。Yarn、Bun、特殊 workspace 布局通过实测后再声明支持 |

依赖被前一批使用时提前带入，例如 Router 依赖的 Linking 和启动屏。先完成最小可用依赖，再按表中批次做模块全量验收。

发布顺序为伴生发行物 → 校验兼容清单及所有下载坐标 → CLI 和入口候选包 → 仓库外消费测试 → 脚手架。首轮使用隔离仓库。沿用包名时先验证旧版本范围是否会自动选中新架构。例如 `>=57.0.34-oh.6 <57.0.34` 也会匹配后续的 `57.0.34-oh.7`。不能只靠更换 dist-tag 隔离。旧工程遇到新入口必须能继续按旧架构运行，否则禁止向该范围发布。应用和模块脚手架不得引用未发布版本。

## 4. 合并与发布验收清单

每个勾选项都要附项目、平台、版本和结果。仅在该项全部条件通过后勾选。

- [x] 官方空白模板和 Router 模板分别在 npm、pnpm 下通过。原工程只改 `expo` 依赖，其他直接依赖、业务导入和工具配置无额外手工改动。见 [SDK 57.0.34 本地候选验收记录](../companion/README.md#本地验收记录)。
- [ ] `expo install`、原生包管理器增删、升级降级、`--check` 和 `--fix` 均覆盖。应用 `package.json` 不出现逐库伴生包。
- [ ] 干净 CI 先执行 `npm ci` 或 `pnpm install --frozen-lockfile`，再执行鸿蒙构建。验证有锁无缓存、缓存命中、锁漂移、离线缺包及并发启动。构建过程不改两份锁。
- [ ] 验证 Android、iOS 和 Web 在无鸿蒙 SDK、鸿蒙仓库不可达时可独立运行。比较官方对照工程的原生注册、依赖版本、构建输出和关键行为。
- [ ] 一个 Metro 服务支持三台真机并行调试。覆盖断开重连、`--device`、无设备时的模拟器选择、`--no-bundler`、调试版和发行版构建。调试版保存刷新，发行版检查内嵌资源。
- [ ] 真机只操作当前前台控件。遇到权限、身份认证或系统弹窗时暂停该设备的后续步骤，处理弹窗并确认回到原页面后再继续。记录前台通过、失败、人工核验和缺少条件，不能用后台回调代替触控证明。
- [ ] 官方基线已有异常时保留复现步骤与证据，单独登记上游问题。鸿蒙差异只改伴生实现或平台分发。不能修改上游 Android/iOS/Web 行为来让用例通过。
- [ ] 验证本地模块、已有原生工程和两应用 monorepo。一个应用升级伴生版本，不影响其他应用或同仓库的官方 Expo 工程。
- [ ] 运行现有 [CLI](../cli.test.cjs)、[预构建](../prebuild.test.cjs)、[模块工具](../module-tools.test.cjs) 和[外部消费](../test-consumer.cjs)测试，补充入口包、双锁、冲突、平台解析及回退测试。单测不能替代真实项目验收。

## 5. 迁移失败和退出鸿蒙

| 场景 | 处理方式 |
| --- | --- |
| 伴生包下载中断或校验失败 | 不切换到不完整缓存。仅当上次结果与当前版本匹配时继续使用，否则停在构建前，报告缺失项 |
| 用户已安装旧版完整 Fork | 先只读列出别名、overrides、安装钩子、插件及本地改动。生成可预览的迁移差异，保留自定义规则。无法识别的规则不自动删除 |
| 某一批模块回归 | 恢复该批已验证的兼容清单及配套锁，按锁重建缓存，重跑受影响模块。不得混装同一模块的新旧实现 |
| 用户退出鸿蒙 | 恢复原 `expo` 依赖并正常安装。若要精确回到原依赖树，同时恢复匹配的主锁再冻结安装。停止读取鸿蒙锁，缓存可清理。保留用户维护的 `harmony/`、签名和业务改动 |

## 6. 首次交付范围

| 交付顺序 | 实施范围 | 评审时要看到的证据 |
| --- | --- | --- |
| 1 | 第 0 步，入口包样品和隔离安装夹具 | npm 与 pnpm 的依赖树对比、官方三端基线结果和回退记录 |
| 2 | 第 1、2 步，清单与同步器 | 安装、回退和冻结恢复测试，去掉本机缓存后能复现相同解析结果 |
| 3 | 第 3 至 5 步及首个视图试点 | 从官方空白项目到鸿蒙真机的 `expo-blur` 完整路径，原三端仍能独立构建 |
| 4 | 第 6 步其余试点和第 7 步 | 四个模块共存、老项目升级、新工程和本地模块联调 |
| 5 | 第 8 步，按批次迁移与候选发布 | 仓库外消费记录、每批兼容清单、已知限制和回滚演练 |

清单中的“既有 src 文件差异”按上述两个 Git 提交统计，限上游已有的 JS/TS 源文件，排除平台专用 `.harmony.*` 文件和测试。清单用于安排评审优先级，不代表兼容性认证。编译产物、脚手架入口、插件和包根文件仍要单独核对。
