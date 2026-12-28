# Expo SDK 57 鸿蒙适配顺序与验收清单

按本工作区 2026-12-15 的状态整理，基线为 `14616b4ffe6`。范围是 [工作区配置](../../../pnpm-workspace.yaml) 中 `packages/*` 和 `packages/@expo/*` 的 140 个包，按原始导入名列示。每个包只列一次，点击包名可查看实际源码目录。

## 现在先做什么

1. **保住已经跑通的路径。** 用仓库外最小应用检查安装、自动链接和 HAP 构建。用真机检查首页、三个原生页面实例和逐级返回。将这两项作为每批变更的回归检查。
2. **先补开发和验证工具。** 重点复核第 6 阶段的开发启动器、开发客户端、模块模板和脚手架。新项目应能加载本地模块、连接 Metro、刷新、断开后重连，并构建离线包。
3. **同时补用户能直接感知的行为。** 第 7 至 9 阶段可以并行。优先验收文件传输、拍照录像、视频播放和定位。第 10 阶段先解决后台加载，再验证调度和通知。第 11 阶段的远程更新要单独验证下载、失败和回滚。
4. **每批都做发包回归。** 对照 [原生声明差异](ANDROID.md)、[真机用例](DEVICE.md) 和 [发行说明](DISTRIBUTION.md)，跟踪权限、服务配置、异常和平台差异。

## 如何读这份顺序

- 编号给出一种可执行的先后顺序。按当前 `dependencies`、`optionalDependencies` 和 HAR 清单的直接依赖去重，依赖编号沿用最初的审查顺序。没有前置关系的包可以同时推进。
- 表中前置编号用于查找直接依赖。未纳入开发依赖、同伴依赖和仓库外依赖。例如运行时要先选定 RNOH、Hermes 及配套原生库版本，原生导航还要验证 Screens 和安全区组件。
- 对通用 JS 与 Node 工具先跑兼容性测试，按失败点改动。对 Apple、Android 或 macOS 专用能力先确认适用范围。第 1 阶段的 plist 和 osascript 等包需要检查依赖能否正常加载，鸿蒙设备无须运行这些系统工具。
- **交付**取自本地发行清单。84 个包有 HAR，另 52 个包只打了 npm 包。保留 4 个平台专用依赖的上游实现，包括 `@expo/osascript`、`@expo/plist`、`pod-install` 和 Swift 绑定 `expo-modules-jsi`。另有 5 个独立模板。鸿蒙构建功能由 `@expo-rnoh/cli` 提供，发行包共计 141 个 npm 包。
- **通过/总数**指真机报告中该入口已通过的自动断言数与用例文件数。横线代表没有独立入口。本轮应用内断言汇总为 274/1348。前台界面和公开接口目录单独统计，详见[验证范围](../../../apps/expo-example/SDK_SCOPE.md)。

## 阶段总览

| 阶段 | 编号 | 包数 | 含 HAR | 通过/总数 | 阶段验收目标 |
| --- | --- | ---: | ---: | ---: | --- |
| [01 工程配置与依赖解析](#stage-01) | 001–012 | 12 | 0 | — | 验证工作区和仓库外安装均能解析同一组本地包，生成的配置能被构建工具读取。 |
| [02 原生运行时与自动链接](#stage-02) | 013–020 | 8 | 5 | 21/73 | 在独立应用中只引入基础依赖与电池模块，验证注册、同步和异步调用、事件、资源释放以及无关模块未被引入。 |
| [03 资源与应用启动](#stage-03) | 021–029 | 9 | 7 | 36/106 | 离线冷启动可看到文字、字体、图标和本地图片，缓存失效后能够恢复。 |
| [04 编译、CLI 与 Expo 主包](#stage-04) | 030–041 | 12 | 1 | 4/36 | 在仓库外完成 Metro 打包、HAP 构建和真机冷启动，单独检查开发服务器和生产包。 |
| [05 页面、系统 UI 与原生导航](#stage-05) | 042–057 | 16 | 13 | 34/204 | 启动后必须看见首页。验证三个 NavDestination 实例、逐级返回、深链、弹窗和交互取消。 |
| [06 开发客户端与项目工具](#stage-06) | 058–078 | 21 | 8 | 7/14 | 用全新项目验证开发服务器连接、重载、错误恢复和新增本地模块。测试工具从第一阶段开始使用，本阶段验收其自身适配。 |
| [07 数据、网络与身份](#stage-07) | 079–093 | 15 | 12 | 47/210 | 在沙箱中测试持久化、重启、异常恢复和授权结果。认证流程需单独配置回调和服务端。 |
| [08 图像、音视频与图形](#stage-08) | 094–107 | 14 | 13 | 69/272 | 真机完成预览、拍摄、保存、编辑、播放和资源释放。覆盖授权拒绝与前后台切换。 |
| [09 硬件、位置与系统应用](#stage-09) | 108–122 | 15 | 15 | 33/342 | 分别验收许可、拒绝、取消和返回。涉及用户数据或对外发送的动作单独安排验收。 |
| [10 后台任务、通知与卡片](#stage-10) | 123–126 | 4 | 4 | 14/61 | 先验收任务执行环境，再验证进程回收后调度、推送到达与点击、桌面卡片交互。 |
| [11 更新与可观测性](#stage-11) | 127–132 | 6 | 6 | 9/30 | 验证离线启动、更新失败回退和版本兼容，按测试环境核对事件接收。 |
| [12 诊断、迁移和发布前复核](#stage-12) | 133–140 | 8 | 0 | — | 验收项目诊断及版本迁移，明确平台专属工具范围，再用仓库外项目安装发布包。 |

<a id="stage-01"></a>

## 01 工程配置与依赖解析

验证工作区和仓库外安装均能解析同一组本地包，生成的配置能被构建工具读取。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 001 | [`@expo/require-utils`](../../../packages/@expo/require-utils/) | — | npm | — | 检查别名、包导出与 pnpm 符号链接解析 |
| 002 | [`@expo/json-file`](../../../packages/@expo/json-file/) | — | npm | — | 检查 JSON 读写和错误位置 |
| 003 | [`@expo/env`](../../../packages/@expo/env/) | — | npm | — | 验证构建环境变量的加载和隔离 |
| 004 | [`@expo/config-types`](../../../packages/@expo/config-types/) | — | npm | — | 核对 harmony 字段类型及配置示例 |
| 005 | [`@expo/schema-utils`](../../../packages/@expo/schema-utils/) | — | npm | — | 校验平台字段及无效配置的诊断 |
| 006 | [`@expo/schemer`](../../../packages/@expo/schemer/) | — | npm | — | 核对旧版配置校验的使用范围 |
| 007 | [`@expo/plist`](../../../packages/@expo/plist/) | — | 未单列 | — | 保留 Apple 配置解析，避免鸿蒙流程依赖本机 Apple 工具 |
| 008 | [`@expo/config-plugins`](../../../packages/@expo/config-plugins/) | 001、002、004、007 | npm | — | 设计并验证鸿蒙配置修改、重复生成幂等性 |
| 009 | [`@expo/config`](../../../packages/@expo/config/) | 001、002、004、008 | npm | — | 检查 app.json 和动态配置的合并及公开配置过滤 |
| 010 | [`@expo/package-manager`](../../../packages/@expo/package-manager/) | 002 | npm | — | 验证本地 tarball 安装、别名和锁文件 |
| 011 | [`@expo/image-utils`](../../../packages/@expo/image-utils/) | 001 | npm | — | 校验图标和启动图的预处理 |
| 012 | [`@expo/osascript`](../../../packages/@expo/osascript/) | — | 未单列 | — | 限定 macOS 调用范围，确认其他系统构建不执行 |

<a id="stage-02"></a>

## 02 原生运行时与自动链接

在独立应用中只引入基础依赖与电池模块，验证注册、同步和异步调用、事件、资源释放以及无关模块未被引入。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 013 | [`expo-modules-jsi`](../../../packages/expo-modules-jsi/) | — | 未单列 | — | 核对现有 Swift 绑定的使用边界及鸿蒙 C++ JSI 对应能力 |
| 014 | [`expo-modules-core`](../../../packages/expo-modules-core/) | 013 | HAR + npm | 4/36 | 核对模块注册、线程、错误、共享对象、视图、权限和生命周期 |
| 015 | [`expo-modules-autolinking`](../../../packages/expo-modules-autolinking/) | 001 | npm | — | 验证按应用依赖生成原生注册表，拒绝重复类和缺失依赖 |
| 016 | [`@expo/inline-modules`](../../../packages/@expo/inline-modules/) | 008 | npm | — | 验证内联模块发现、编译和开发期刷新 |
| 017 | [`expo-constants`](../../../packages/expo-constants/) | 003、014 | HAR + npm | 1/7 | 验证内嵌配置、运行环境与会话 |
| 018 | [`expo-application`](../../../packages/expo-application/) | 014 | HAR + npm | 4/8 | 读取正确的包名、版本和安装信息 |
| 019 | [`expo-device`](../../../packages/expo-device/) | 014 | HAR + npm | 4/8 | 核对设备类型、内存、系统能力及不可用接口 |
| 020 | [`expo-battery`](../../../packages/expo-battery/) | 014 | HAR + npm | 8/14 | 用最小原生包验证事件订阅、取消和单独打包 |

<a id="stage-03"></a>

## 03 资源与应用启动

离线冷启动可看到文字、字体、图标和本地图片，缓存失效后能够恢复。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 021 | [`expo-blob`](../../../packages/expo-blob/) | — | npm | 2/7 | 验证二进制切片、编码与流读取 |
| 022 | [`expo-file-system`](../../../packages/expo-file-system/) | 014 | HAR + npm | 12/55 | 验证目录、句柄、监听、取消下载和中断续传 |
| 023 | [`expo-asset`](../../../packages/expo-asset/) | 011、014、017 | HAR + npm | 1/6 | 核对多倍率资源、包内路径和缓存校验 |
| 024 | [`expo-font`](../../../packages/expo-font/) | 014 | HAR + npm | 8/11 | 验证字体加载、并发和错误码 |
| 025 | [`expo-keep-awake`](../../../packages/expo-keep-awake/) | 014 | HAR + npm | 3/8 | 验证多标签常亮和前后台恢复 |
| 026 | [`expo-splash-screen`](../../../packages/expo-splash-screen/) | 008、011、014 | HAR + npm | 7/10 | 检查冷启动、隐藏幂等性、首帧和异常恢复 |
| 027 | [`@expo/dom-webview`](../../../packages/@expo/dom-webview/) | 014 | HAR + npm | 1/7 | 验证 DOM 内容挂载、消息和销毁 |
| 028 | [`@expo/log-box`](../../../packages/@expo/log-box/) | 014、027 | HAR + npm | 2/2 | 验证错误浮层能显示和关闭 |
| 029 | [`@expo/metro-runtime`](../../../packages/@expo/metro-runtime/) | 028 | npm | — | 验证开发环境和生产环境模块加载 |

<a id="stage-04"></a>

## 04 编译、CLI 与 Expo 主包

在仓库外完成 Metro 打包、HAP 构建和真机冷启动，单独检查开发服务器和生产包。

### 040 · 三端构建与本地模块联编（2026-12-16）

- [x] `pnpm run harmony` 和 `--variant debug` 走开发流程，启动 Metro 并通过 USB 转发。真机保存 TSX 后能够刷新并保留计数。
- [x] `pnpm run harmony --variant release --no-bundler` 走原生 Release 流程，内置生产 JS。已检查 CMake Release、HAP 的 `debug: false` 及 JS 资源，验证了签名安装、关闭 Metro 后的真机冷启动、详情页和手势返回。测试保留了 USB 连接以读取界面。
- [x] 本地库直接参与 Hvigor 构建。临时副本在没有 HAR 时显示了 ArkTS 返回值 Native-v1。放回旧 HAR 后只改 ArkTS，再次构建显示 Native-v2。
- [x] 独立库的示例通过 Expo Autolinking 引用父库。Android 编译了父库 Kotlin，iOS 自动安装 Pods 并通过模拟器构建，HarmonyOS 直接从源码构建 HAP。
- [ ] 完整的商店签名、脱离 USB 的独立设备验收和不同厂商设备回归仍需单独执行。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 030 | [`@expo/metro-file-map`](../../../packages/@expo/metro-file-map/) | — | npm | — | 检查增量文件监听及构建目录排除 |
| 031 | [`babel-preset-expo`](../../../packages/babel-preset-expo/) | — | npm | — | 检查鸿蒙平台常量、Worklets 和卡片闭包转换 |
| 032 | [`@expo/metro-config`](../../../packages/@expo/metro-config/) | 001、002、003、009 | npm | — | 验证 .harmony 优先级、别名去重、资源和 Screens 绑定 |
| 033 | [`@expo/prebuild-config`](../../../packages/@expo/prebuild-config/) | 002、004、008、009、011、015 | npm | — | 检查预构建配置能生成鸿蒙应用结构 |
| 034 | [`expo-build-properties`](../../../packages/expo-build-properties/) | 005 | npm | — | 检查 SDK 版本、构建参数和覆盖规则 |
| 035 | [`@expo/fingerprint`](../../../packages/@expo/fingerprint/) | 003 | npm | — | 验证鸿蒙原生依赖变化会改变指纹 |
| 036 | [`@expo/local-build-cache-provider`](../../../packages/@expo/local-build-cache-provider/) | 009 | npm | — | 验证缓存命中和原生变更失效 |
| 037 | [`@expo/devtools`](../../../packages/@expo/devtools/) | — | npm | — | 验证开发工具插件的连接与断开 |
| 038 | [`expo-server`](../../../packages/expo-server/) | — | npm | — | 验证服务端路由的构建和请求响应 |
| 039 | [`@expo/router-server`](../../../packages/@expo/router-server/) | — | npm | — | 验证 CLI 的服务端路由入口，导航完成后复验 |
| 040 | [`@expo/cli`](../../../packages/@expo/cli/) | 001、002、003、005、007、008、009、010、011、012、016、028、030、032、033、038、039 | npm | — | 补齐平台参数、开发服务、设备选择与编译安装流程 |
| 041 | [`expo`](../../../packages/expo/) | 008、009、014、015、017、022、023、024、025、027、028、031、032、035、036、037、040 | HAR + npm | 4/36 | 验证入口注册、运行时初始化、网络请求和独立宿主集成 |

<a id="stage-05"></a>

## 05 页面、系统 UI 与原生导航

启动后必须看见首页。验证三个 NavDestination 实例、逐级返回、深链、弹窗和交互取消。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 042 | [`expo-linking`](../../../packages/expo-linking/) | 014、017 | HAR + npm | 2/18 | 验证冷启动和热启动深链、URL 解析与事件 |
| 043 | [`expo-system-ui`](../../../packages/expo-system-ui/) | 014 | HAR + npm | 4/6 | 验证窗口背景色、主题切换和恢复 |
| 044 | [`expo-status-bar`](../../../packages/expo-status-bar/) | — | npm | 5/9 | 核对状态栏样式、隐藏及页面切换恢复 |
| 045 | [`expo-navigation-bar`](../../../packages/expo-navigation-bar/) | 014 | HAR + npm | 1/4 | 核对系统导航区域、沉浸模式和不支持的行为 |
| 046 | [`expo-screen-orientation`](../../../packages/expo-screen-orientation/) | 014 | HAR + npm | 4/11 | 验证旋转、方向锁、监听和恢复 |
| 047 | [`expo-screen-capture`](../../../packages/expo-screen-capture/) | 014 | HAR + npm | 4/17 | 验证截屏监听、窗口保护和多标签释放 |
| 048 | [`expo-haptics`](../../../packages/expo-haptics/) | 014 | HAR + npm | 1/6 | 真机检查反馈类型、系统关闭振动与异常输入 |
| 049 | [`@expo/ui`](../../../packages/expo-ui/) | 014 | HAR + npm | 1/18 | 核对基础布局、控件、属性和回调 |
| 050 | [`expo-checkbox`](../../../packages/expo-checkbox/) | — | npm | 2/8 | 验证受控输入、禁用状态与无障碍 |
| 051 | [`@expo/html-elements`](../../../packages/html-elements/) | — | npm | 0/5 | 验证语义组件、样式和可访问性 |
| 052 | [`expo-symbols`](../../../packages/expo-symbols/) | 014 | HAR + npm | 3/9 | 验证系统符号、缺失图标回退和颜色 |
| 053 | [`expo-blur`](../../../packages/expo-blur/) | 014 | HAR + npm | 1/9 | 真机对比模糊、透明度和滚动叠层 |
| 054 | [`expo-glass-effect`](../../../packages/expo-glass-effect/) | 014 | HAR + npm | 2/11 | 区分系统能力与近似渲染，验证可用性返回值 |
| 055 | [`expo-linear-gradient`](../../../packages/expo-linear-gradient/) | 014 | HAR + npm | 1/9 | 核对渐变角度、端点、色标和透明度 |
| 056 | [`expo-mesh-gradient`](../../../packages/expo-mesh-gradient/) | 014 | HAR + npm | 1/8 | 核对网格、颜色插值和重绘 |
| 057 | [`expo-router`](../../../packages/expo-router/) | 005、014、028、029、038、049、052、054 | HAR + npm | 2/56 | 验证原生栈、显式 JS 栈、标签页、嵌套导航、返回和路由状态 |

<a id="stage-06"></a>

## 06 开发客户端与项目工具

用全新项目验证开发服务器连接、重载、错误恢复和新增本地模块。测试工具从第一阶段开始使用，本阶段验收其自身适配。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 058 | [`expo-json-utils`](../../../packages/expo-json-utils/) | — | HAR + npm | 1/1 | 验证原生清单所需的 JSON 类型与空值 |
| 059 | [`expo-manifests`](../../../packages/expo-manifests/) | 058 | HAR + npm | 1/1 | 核对清单字段、缺失字段和版本兼容 |
| 060 | [`expo-updates-interface`](../../../packages/expo-updates-interface/) | — | HAR + npm | 1/1 | 验证可选更新模块接口及缺失时的行为 |
| 061 | [`expo-dev-menu-interface`](../../../packages/expo-dev-menu-interface/) | 014 | HAR + npm | 1/1 | 确定开发菜单接口和注册方式 |
| 062 | [`expo-dev-menu`](../../../packages/expo-dev-menu/) | 014、061 | HAR + npm | 1/2 | 验证菜单唤起、重载、调试开关和回调 |
| 063 | [`expo-dev-launcher`](../../../packages/expo-dev-launcher/) | 005、014、059、061、062 | HAR + npm | 1/2 | 验证项目选择、开发服务器连接、重连和异常恢复 |
| 064 | [`expo-dev-client`](../../../packages/expo-dev-client/) | 014、059、060、061、062、063 | HAR + npm | 0/2 | 验证开发包首次启动、深链打开项目和热刷新 |
| 065 | [`expo-type-information`](../../../packages/expo-type-information/) | — | npm | — | 评估 Swift 类型提取与鸿蒙类型生成的边界 |
| 066 | [`expo-modules-test-core`](../../../packages/expo-modules-test-core/) | 065 | npm | — | 核对原生测试运行和断言结果传回 |
| 067 | [`expo-test-runner`](../../../packages/expo-test-runner/) | — | npm | — | 验证测试选择、超时和结果收集 |
| 068 | [`jest-expo`](../../../packages/jest-expo/) | — | npm | — | 验证鸿蒙平台解析、模拟模块与快照 |
| 069 | [`eslint-config-universe`](../../../packages/eslint-config-universe/) | — | npm | — | 验证仓库内部 lint 规则 |
| 070 | [`eslint-plugin-expo`](../../../packages/eslint-plugin-expo/) | — | npm | — | 核对平台分支规则和误报 |
| 071 | [`eslint-config-expo`](../../../packages/eslint-config-expo/) | 070 | npm | — | 验证应用工程 lint 配置 |
| 072 | [`expo-module-scripts`](../../../packages/expo-module-scripts/) | 068、069 | npm | — | 验证模块构建、测试、打包脚本 |
| 073 | [`expo-module-template`](../../../packages/expo-module-template/) | — | npm | — | 验证生成完整鸿蒙库工程 |
| 074 | [`create-expo-module`](../../../packages/create-expo-module/) | — | npm | — | 验证新建模块、自动链接和第一次构建 |
| 075 | [`create-expo`](../../../packages/create-expo/) | — | npm | — | 验证鸿蒙项目生成、自动链接、构建和真机启动 |
| 076 | [`install-expo-modules`](../../../packages/install-expo-modules/) | — | npm | — | 验证现有 RNOH 项目接入 Expo |
| 077 | [`patch-project`](../../../packages/patch-project/) | 003、008、009 | npm | — | 核对重复预构建后自定义修改的保留 |
| 078 | [`expo-brownfield`](../../../packages/expo-brownfield/) | 003、014、034、059 | HAR + npm | 1/4 | 验证已有原生应用嵌入 Expo 页面及退出回收 |

<a id="stage-07"></a>

## 07 数据、网络与身份

在沙箱中测试持久化、重启、异常恢复和授权结果。认证流程需单独配置回调和服务端。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 079 | [`expo-network`](../../../packages/expo-network/) | 014 | HAR + npm | 2/6 | 验证联网状态、网络切换和离线异常 |
| 080 | [`expo-network-addons`](../../../packages/expo-network-addons/) | 014 | HAR + npm | 1/1 | 检查网络压缩等 Android 特有机制的等效能力 |
| 081 | [`expo-cellular`](../../../packages/expo-cellular/) | 014 | HAR + npm | 1/9 | 核对网络制式、双卡及无卡状态 |
| 082 | [`expo-localization`](../../../packages/expo-localization/) | 014 | HAR + npm | 3/7 | 验证语言、地区、日历、时区和运行时变化 |
| 083 | [`expo-crypto`](../../../packages/expo-crypto/) | 014 | HAR + npm | 11/27 | 验证加密摘要、随机数、密钥和异常路径 |
| 084 | [`expo-standard-web-crypto`](../../../packages/expo-standard-web-crypto/) | — | npm | 1/3 | 检查 Web Crypto 兼容层及依赖 |
| 085 | [`expo-local-authentication`](../../../packages/expo-local-authentication/) | 014 | HAR + npm | 3/9 | 真机验证生物认证、用户取消和回退 |
| 086 | [`expo-secure-store`](../../../packages/expo-secure-store/) | 014 | HAR + npm | 5/12 | 检查读写删除、重启持久化和认证保护 |
| 087 | [`expo-sqlite`](../../../packages/expo-sqlite/) | 014 | HAR + npm | 13/105 | 验证事务、二进制、备份、变更集及并发 |
| 088 | [`expo-web-browser`](../../../packages/expo-web-browser/) | 014 | HAR + npm | 1/9 | 验证打开、关闭、重定向和取消 |
| 089 | [`expo-auth-session`](../../../packages/expo-auth-session/) | 014、017、018、042、083、088 | npm | 1/5 | 验证授权回调、取消和进程恢复 |
| 090 | [`expo-apple-authentication`](../../../packages/expo-apple-authentication/) | — | npm | 1/5 | 确认 Apple 专属功能及可用性约定 |
| 091 | [`@expo/app-integrity`](../../../packages/expo-app-integrity/) | 014 | HAR + npm | 1/4 | 核对签名、可用性和服务端验证前提 |
| 092 | [`expo-tracking-transparency`](../../../packages/expo-tracking-transparency/) | 014 | HAR + npm | 2/4 | 核对系统隐私授权差异与拒绝行为 |
| 093 | [`expo-age-range`](../../../packages/expo-age-range/) | 014 | HAR + npm | 1/4 | 核对年龄范围能力与不可用时的表现 |

<a id="stage-08"></a>

## 08 图像、音视频与图形

真机完成预览、拍摄、保存、编辑、播放和资源释放。覆盖授权拒绝与前后台切换。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 094 | [`expo-image-loader`](../../../packages/expo-image-loader/) | 014 | HAR + npm | 6/7 | 验证原生图片解码、像素、URI 和错误处理 |
| 095 | [`expo-image`](../../../packages/expo-image/) | 014、094 | HAR + npm | 19/46 | 验证加载、缓存、动画、尺寸和释放 |
| 096 | [`expo-image-manipulator`](../../../packages/expo-image-manipulator/) | 014、094 | HAR + npm | 1/11 | 验证缩放、裁剪、旋转和导出 |
| 097 | [`expo-document-picker`](../../../packages/expo-document-picker/) | 014 | HAR + npm | 1/1 | 验证文件选择、取消和临时访问权限 |
| 098 | [`expo-media-library`](../../../packages/expo-media-library/) | 014 | HAR + npm | 2/63 | 验证相册授权、查询、保存和分页 |
| 099 | [`expo-image-picker`](../../../packages/expo-image-picker/) | 014、094 | HAR + npm | 4/12 | 验证选图、选视频、多选、取消和返回 URI |
| 100 | [`expo-camera`](../../../packages/expo-camera/) | 014、096 | HAR + npm | 6/27 | 验证预览、拍照、录像、扫码和相机释放 |
| 101 | [`expo-audio`](../../../packages/expo-audio/) | 014 | HAR + npm | 5/55 | 验证录放音、音频焦点、中断和设备切换 |
| 102 | [`expo-video`](../../../packages/expo-video/) | 014、094 | HAR + npm | 10/20 | 验证播放、暂停、进度、全屏、切源和释放 |
| 103 | [`expo-video-thumbnails`](../../../packages/expo-video-thumbnails/) | 014、094、102 | HAR + npm | 1/1 | 验证多时间点、旋转视频和异常资源 |
| 104 | [`expo-live-photo`](../../../packages/expo-live-photo/) | 014 | HAR + npm | 1/10 | 核对动图资源配对、可用性和播放生命周期 |
| 105 | [`expo-speech`](../../../packages/expo-speech/) | 014 | HAR + npm | 2/5 | 验证语音、队列、停止与完成回调 |
| 106 | [`expo-gl`](../../../packages/expo-gl/) | 014、094 | HAR + npm | 11/12 | 验证屏幕与离屏绘制、截图、纹理和上下文恢复 |
| 107 | [`expo-processing`](../../../packages/expo-processing/) | 106 | npm | 0/2 | 检查图形封装对 GL 的兼容性 |

<a id="stage-09"></a>

## 09 硬件、位置与系统应用

分别验收许可、拒绝、取消和返回。涉及用户数据或对外发送的动作单独安排验收。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 108 | [`expo-brightness`](../../../packages/expo-brightness/) | 014 | HAR + npm | 2/13 | 验证窗口亮度设置和退出恢复 |
| 109 | [`expo-sensors`](../../../packages/expo-sensors/) | 014 | HAR + npm | 10/81 | 核对各传感器的单位、订阅、频率与释放 |
| 110 | [`unimodules-app-loader`](../../../packages/unimodules-app-loader/) | — | HAR + npm | 1/1 | 核对无界面启动和 JS 运行时加载 |
| 111 | [`expo-task-manager`](../../../packages/expo-task-manager/) | 014、110 | HAR + npm | 2/9 | 验证任务注册、持久化、执行、注销和进程恢复 |
| 112 | [`expo-location`](../../../packages/expo-location/) | 011、014、111 | HAR + npm | 4/32 | 验证前台定位、连续定位和地理编码，后台定位在下一阶段复验 |
| 113 | [`expo-maps`](../../../packages/expo-maps/) | 014 | HAR + npm | 1/19 | 验证地图展示、标记、定位、手势及服务配置 |
| 114 | [`expo-contacts`](../../../packages/expo-contacts/) | 014 | HAR + npm | 2/111 | 验证联系人授权、查询和测试数据读写 |
| 115 | [`expo-calendar`](../../../packages/expo-calendar/) | 014 | HAR + npm | 2/35 | 验证日历授权、时区、重复事件和提醒 |
| 116 | [`expo-clipboard`](../../../packages/expo-clipboard/) | 014 | HAR + npm | 1/13 | 验证复制粘贴、权限和前台限制 |
| 117 | [`expo-intent-launcher`](../../../packages/expo-intent-launcher/) | 014 | HAR + npm | 1/4 | 核对 Android Intent 与鸿蒙 Want 的参数映射 |
| 118 | [`expo-sharing`](../../../packages/expo-sharing/) | 004、007、008、014 | HAR + npm | 2/7 | 验证文件分享、接收和 URI 授权 |
| 119 | [`expo-mail-composer`](../../../packages/expo-mail-composer/) | 014 | HAR + npm | 1/4 | 验证邮件应用可用性、草稿和附件 |
| 120 | [`expo-sms`](../../../packages/expo-sms/) | 014 | HAR + npm | 2/3 | 验证短信能力、收件人与取消 |
| 121 | [`expo-print`](../../../packages/expo-print/) | 014 | HAR + npm | 1/6 | 验证 HTML、PDF、打印和资源清理 |
| 122 | [`expo-store-review`](../../../packages/expo-store-review/) | 014 | HAR + npm | 1/4 | 核对应用市场评价能力与回退 |

<a id="stage-10"></a>

## 10 后台任务、通知与卡片

先验收任务执行环境，再验证进程回收后调度、推送到达与点击、桌面卡片交互。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 123 | [`expo-background-task`](../../../packages/expo-background-task/) | 014、111 | HAR + npm | 2/5 | 验证系统调度、后台执行和重试 |
| 124 | [`expo-background-fetch`](../../../packages/expo-background-fetch/) | 014、111 | HAR + npm | 2/4 | 明确旧接口兼容范围，复验后台拉取 |
| 125 | [`expo-notifications`](../../../packages/expo-notifications/) | 011、014、017、018、111 | HAR + npm | 5/43 | 验证本地通知、推送令牌、送达和点击回调 |
| 126 | [`expo-widgets`](../../../packages/expo-widgets/) | 007、014、049 | HAR + npm | 5/9 | 验证桌面添加、刷新、按钮事件和移除 |

<a id="stage-11"></a>

## 11 更新与可观测性

验证离线启动、更新失败回退和版本兼容，按测试环境核对事件接收。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 127 | [`expo-structured-headers`](../../../packages/expo-structured-headers/) | — | HAR + npm | 1/1 | 验证更新协议头的解析和序列化 |
| 128 | [`expo-eas-client`](../../../packages/expo-eas-client/) | 014 | HAR + npm | 1/2 | 验证安装标识与会话关联 |
| 129 | [`expo-updates`](../../../packages/expo-updates/) | 007、014、058、059、060、127、128 | HAR + npm | 2/6 | 验证远端更新、校验、缓存、回滚和离线启动 |
| 130 | [`expo-app-metrics`](../../../packages/expo-app-metrics/) | 014、060 | HAR + npm | 2/15 | 核对会话、耗时和生命周期统计 |
| 131 | [`expo-insights`](../../../packages/expo-insights/) | 014、128 | HAR + npm | 1/1 | 验证启动数据、采样和传输条件 |
| 132 | [`expo-observe`](../../../packages/expo-observe/) | 014、128、130 | HAR + npm | 2/5 | 验证事件采集、传输、失败重试及禁用 |

<a id="stage-12"></a>

## 12 诊断、迁移和发布前复核

验收项目诊断及版本迁移，明确平台专属工具范围，再用仓库外项目安装发布包。

| 序号 | 包名 | 前置编号 | 交付 | 通过/总数 | 重点检查 |
| ---: | --- | --- | --- | ---: | --- |
| 133 | [`expo-env-info`](../../../packages/expo-env-info/) | — | npm | — | 检查环境信息中 SDK、工具链和设备识别 |
| 134 | [`expo-doctor`](../../../packages/expo-doctor/) | — | npm | — | 验证版本冲突、缺失依赖和签名环境诊断 |
| 135 | [`uri-scheme`](../../../packages/uri-scheme/) | — | npm | — | 协议增删查、预构建保留、HDC 唤起及冷启动和热启动验证 |
| 136 | [`expo-codemod`](../../../packages/expo-codemod/) | — | npm | — | 检查升级脚本保留鸿蒙配置和包名 |
| 137 | [`@expo/pkcs12`](../../../packages/@expo/pkcs12/) | — | npm | — | 核对证书工具的适用范围及构建工具依赖 |
| 138 | [`pod-install`](../../../packages/pod-install/) | — | 未单列 | — | 保留 CocoaPods 专用行为，鸿蒙构建无需触发 |
| 139 | [`create-expo-nightly`](../../../packages/create-expo-nightly/) | — | npm | — | 复核 nightly 脚手架是否需要支持鸿蒙 |
| 140 | [`submit-expo-feedback`](../../../packages/submit-expo-feedback/) | — | npm | — | 检查反馈工具是否需要扩展鸿蒙平台信息 |
