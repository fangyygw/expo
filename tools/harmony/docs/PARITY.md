# SDK 57 鸿蒙源码与用例核对表

由 `node tools/harmony/parity.cjs` 生成。覆盖 140 个包，80 个有 Android 源文件。760 条静态线索。共匹配 1352 个示例文件，其中 1078 个没有应用内自动断言通过记录。

鸿蒙目录和鸿蒙专用文件命中的 77 条线索中，已逐项复核 77 条。各项结论附在相应代码旁。另有 683 条来自共用代码、平台分支和工具链，未全部复核。复核只说明代码的作用和限制，不代表真机已验收。

表中统计 android/src/main 下 Kotlin、Java 的文件数与不重复的字面量名称数。鸿蒙侧检查 ArkTS、C++、鸿蒙专用或含平台判断的 JS 文件。无原生工程时也扫描共用 JS。未命中表示在这些源文件中未找到同名标识符，匹配也不保证语义一致。动态注册、跨包实现、开发工具和第三方模块还需人工复核。

受限分支包含平台不支持和条件不满足时的异常。标记包含待办和未实现标注。空方法与固定返回也会列出可选生命周期钩子、错误清理回调和合法常量。音视频名称匹配包括共享的 HarmonyPlayer，静态线索只在核心包中计一次。测试样例和 e2e 目录不参与静态统计。

## 已复核的重点差异

共有 19 个包的 76 个 Android 名称未直接命中。按名称归类为平台差异 18 项、行为受限 7 项、替代实现 12 项、字段缺口 22 项、功能缺口 16 项、上游也受限 1 项。同一功能可能对应多个名称，逐项依据见下方各包。替代实现仍需验证实际行为。

| 范围 | 确认结果 | 验证边界 |
|---|---|---|
| 文件系统 | 对照 Android 目标路径规则，补充子目录、覆盖、只读资源及 legacy 复制 | 模拟 I/O 故障、符号链接与替换回滚另有本地测试 |
| 图像 | 补充多源选图、GIF 帧、内存淘汰、磁盘上限、BlurHash 和 ThumbHash | 回调与像素尺寸可断言，动效和视觉正确性仍需目检 |
| 视频 | 接入音轨、字幕轨与轨道事件，修复缩略图尺寸，复用手动页面的播放控制和全屏进入退出事件断言 | 多语言切换、字幕实际显示、公开网络、画中画及后台媒体另验 |
| 字体 | 通过 FontCollection 注销本模块注册的字体，并同步更新 Expo 的字体清单 | 验证指定字体注销后重载。全量注销仅在本地隔离测试，未验证 RNOH 内部字体缓存释放 |
| GL | 挂载原有 GLView 页面，运行着色器、像素回读、JPEG、WebP、PNG 截图和上下文卸载重建检查 | 相机实时纹理需要权限，图形外观另验 |
| 共享引用 | UI Worklet 传递和释放图片引用，给持有原生播放器的 RN 线程发送播放命令 | 仅开放明确声明的异步指令，未覆盖任意自定义原生方法 |
| 播放会话 | AVSession 绑定元数据、播放、暂停、跳转和后台任务 ID | 后台持续播放需开启 backgroundAudio。锁屏卡片、真实系统操作和音频采样仍需验证 |
| 联系人 | 数字 ID 和 key 双向查询，按变更字段更新，支持地址、关系、组织、电话、日期等 | 本地隔离数据和示例合成快照，未访问私人通讯录 |
| 日历与媒体库 | 日程重复规则、相对提醒、参会人、已有相册成员、图片 EXIF 和收藏 | 修改日程的系统页面和收藏写入要求 API 26，尚待授权数据实测 |
| 通知 | 使用系统时区数据库计算复合日期，保留原生周期限制 | 不支持的周期规则会显式报错，未验证厂商推送到达 |
| SQLite | remoteOnly 异步请求、游标处理、Hrana 3 事务查询和 v2 回退 | 仅本地协议测试，未验证真实服务。嵌入式副本同步和远程同步 API 未提供 |
| 热更新 | 验证单段与 multipart 签名，按新清单哈希复用已确认版本的相同资源 | 仍需真实更新服务。未提供单文件二进制差分包和动态证书链 |
| 后台与定位 | 持久化事件、前台重试、任务完成回执，结合静止信号和步频估算步行及跑步 | 未实现进程回收后的独立 JS 冷启动。跑步为低置信度估算，未实现骑行和车载分类 |
| 平台专属能力 | 日历提醒事项、Apple Live Activities 与 Google Play 依赖保留能力判断 | 明确不支持的接口不计为可用能力 |

## 逐包索引

自动断言采用 [真机报告](DEVICE.md) 中匹配用例编号的 PASS 记录。未记录表示尚未核验。API 目录数表示可查阅条目。只有真实断言覆盖的行为可以判为通过。

| 包 | Android 文件 / 声明 | 鸿蒙原生 / JS 文件 | 名称未命中 | 静态线索 | 通过 / 文件 | API 目录 |
|---|---:|---:|---:|---:|---:|---:|
| [babel-preset-expo](../../../packages/babel-preset-expo) | 0 / 0 | 0 / 41 | 0 | 23 | — | — |
| [create-expo-module](../../../packages/create-expo-module) | 0 / 0 | 0 / 27 | 0 | 4 | — | — |
| [create-expo-nightly](../../../packages/create-expo-nightly) | 0 / 0 | 0 / 12 | 0 | 0 | — | — |
| [create-expo](../../../packages/create-expo) | 0 / 0 | 0 / 37 | 0 | 7 | — | — |
| [eslint-config-expo](../../../packages/eslint-config-expo) | 0 / 0 | 0 / 14 | 0 | 0 | — | — |
| [eslint-config-universe](../../../packages/eslint-config-universe) | 0 / 0 | 0 / 21 | 0 | 3 | — | — |
| [eslint-plugin-expo](../../../packages/eslint-plugin-expo) | 0 / 0 | 0 / 8 | 0 | 0 | — | — |
| [expo-age-range](../../../packages/expo-age-range) | 4 / 5 | 3 / 2 | 2 | 0 | 1 / 4 | 6 |
| [@expo/app-integrity](../../../packages/expo-app-integrity) | 3 / 4 | 2 / 3 | 0 | 8 | 1 / 4 | 10 |
| [expo-app-metrics](../../../packages/expo-app-metrics) | 49 / 23 | 3 / 5 | 0 | 0 | 2 / 15 | 18 |
| [expo-apple-authentication](../../../packages/expo-apple-authentication) | 0 / 0 | 0 / 13 | 0 | 9 | 1 / 5 | 18 |
| [expo-application](../../../packages/expo-application) | 1 / 9 | 3 / 2 | 2 | 0 | 4 / 8 | 12 |
| [expo-asset](../../../packages/expo-asset) | 4 / 2 | 2 / 5 | 0 | 1 | 1 / 6 | 15 |
| [expo-audio](../../../packages/expo-audio) | 19 / 59 | 4 / 5 | 0 | 4 | 5 / 55 | 106 |
| [expo-auth-session](../../../packages/expo-auth-session) | 0 / 0 | 0 / 3 | 0 | 2 | 1 / 5 | 144 |
| [expo-background-fetch](../../../packages/expo-background-fetch) | 2 / 3 | 2 / 2 | 0 | 0 | 2 / 4 | 6 |
| [expo-background-task](../../../packages/expo-background-task) | 5 / 5 | 2 / 2 | 0 | 0 | 2 / 5 | 7 |
| [expo-battery](../../../packages/expo-battery) | 5 / 6 | 3 / 2 | 1 | 0 | 8 / 14 | 14 |
| [expo-blob](../../../packages/expo-blob) | 2 / 6 | 0 / 1 | 1 | 0 | 2 / 7 | 11 |
| [expo-blur](../../../packages/expo-blur) | 7 / 3 | 3 / 2 | 1 | 0 | 1 / 9 | 8 |
| [expo-brightness](../../../packages/expo-brightness) | 2 / 11 | 3 / 3 | 0 | 3 | 2 / 13 | 15 |
| [expo-brownfield](../../../packages/expo-brownfield) | 8 / 9 | 3 / 3 | 0 | 0 | 1 / 4 | 12 |
| [expo-build-properties](../../../packages/expo-build-properties) | 0 / 0 | 0 / 2 | 0 | 0 | — | — |
| [expo-calendar](../../../packages/expo-calendar) | 114 / 69 | 4 / 3 | 15 | 2 | 2 / 35 | 355 |
| [expo-camera](../../../packages/expo-camera) | 19 / 22 | 4 / 5 | 0 | 12 | 6 / 27 | 71 |
| [expo-cellular](../../../packages/expo-cellular) | 2 / 8 | 3 / 3 | 0 | 7 | 1 / 9 | 10 |
| [expo-checkbox](../../../packages/expo-checkbox) | 0 / 0 | 0 / 2 | 0 | 0 | 2 / 8 | 6 |
| [expo-clipboard](../../../packages/expo-clipboard) | 5 / 6 | 3 / 3 | 0 | 0 | 1 / 13 | 23 |
| [expo-codemod](../../../packages/expo-codemod) | 0 / 0 | 0 / 10 | 0 | 0 | — | — |
| [expo-constants](../../../packages/expo-constants) | 2 / 2 | 2 / 2 | 0 | 0 | 1 / 7 | 26 |
| [expo-contacts](../../../packages/expo-contacts) | 177 / 79 | 4 / 4 | 12 | 0 | 2 / 111 | 347 |
| [expo-crypto](../../../packages/expo-crypto) | 17 / 21 | 3 / 5 | 4 | 4 | 11 / 27 | 27 |
| [expo-dev-client](../../../packages/expo-dev-client) | 0 / 0 | 2 / 3 | 0 | 0 | 0 / 3 | 7 |
| [expo-dev-launcher](../../../packages/expo-dev-launcher) | 1 / 0 | 3 / 3 | 0 | 0 | 1 / 2 | 3 |
| [expo-dev-menu-interface](../../../packages/expo-dev-menu-interface) | 0 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [expo-dev-menu](../../../packages/expo-dev-menu) | 0 / 0 | 2 / 2 | 0 | 0 | 1 / 2 | 4 |
| [expo-device](../../../packages/expo-device) | 1 / 25 | 3 / 3 | 0 | 0 | 4 / 8 | 26 |
| [expo-doctor](../../../packages/expo-doctor) | 0 / 0 | 0 / 64 | 0 | 4 | — | — |
| [expo-document-picker](../../../packages/expo-document-picker) | 5 / 2 | 2 / 2 | 0 | 0 | 1 / 1 | 1 |
| [expo-eas-client](../../../packages/expo-eas-client) | 2 / 3 | 2 / 2 | 0 | 0 | 1 / 2 | 2 |
| [expo-env-info](../../../packages/expo-env-info) | 0 / 0 | 0 / 6 | 0 | 1 | — | — |
| [expo-file-system](../../../packages/expo-file-system) | 29 / 73 | 5 / 8 | 6 | 1 | 12 / 55 | 163 |
| [expo-font](../../../packages/expo-font) | 3 / 5 | 4 / 4 | 0 | 2 | 8 / 11 | 7 |
| [expo-gl](../../../packages/expo-gl) | 7 / 7 | 13 / 4 | 0 | 13 | 11 / 12 | 16 |
| [expo-glass-effect](../../../packages/expo-glass-effect) | 0 / 0 | 3 / 5 | 0 | 0 | 2 / 11 | 9 |
| [expo-haptics](../../../packages/expo-haptics) | 7 / 5 | 3 / 2 | 0 | 0 | 1 / 6 | 7 |
| [expo-image-loader](../../../packages/expo-image-loader) | 2 / 0 | 2 / 2 | 0 | 0 | 6 / 7 | 0 |
| [expo-image-manipulator](../../../packages/expo-image-manipulator) | 11 / 13 | 2 / 3 | 0 | 1 | 1 / 11 | 21 |
| [expo-image-picker](../../../packages/expo-image-picker) | 18 / 7 | 3 / 2 | 0 | 1 | 4 / 12 | 16 |
| [expo-image](../../../packages/expo-image) | 63 / 26 | 3 / 6 | 1 | 2 | 19 / 46 | 103 |
| [expo-insights](../../../packages/expo-insights) | 4 / 1 | 2 / 2 | 0 | 0 | 1 / 1 | 1 |
| [expo-intent-launcher](../../../packages/expo-intent-launcher) | 4 / 4 | 3 / 3 | 0 | 0 | 1 / 4 | 5 |
| [expo-json-utils](../../../packages/expo-json-utils) | 1 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [expo-keep-awake](../../../packages/expo-keep-awake) | 3 / 4 | 3 / 2 | 0 | 0 | 3 / 8 | 8 |
| [expo-linear-gradient](../../../packages/expo-linear-gradient) | 2 / 1 | 3 / 5 | 0 | 0 | 1 / 9 | 6 |
| [expo-linking](../../../packages/expo-linking) | 3 / 4 | 2 / 6 | 0 | 5 | 2 / 18 | 17 |
| [expo-live-photo](../../../packages/expo-live-photo) | 0 / 0 | 3 / 3 | 0 | 2 | 1 / 10 | 12 |
| [expo-local-authentication](../../../packages/expo-local-authentication) | 2 / 7 | 3 / 2 | 0 | 0 | 3 / 9 | 8 |
| [expo-localization](../../../packages/expo-localization) | 3 / 3 | 2 / 2 | 0 | 0 | 3 / 7 | 6 |
| [expo-location](../../../packages/expo-location) | 11 / 26 | 5 / 2 | 1 | 11 | 4 / 32 | 41 |
| [expo-mail-composer](../../../packages/expo-mail-composer) | 5 / 4 | 3 / 2 | 0 | 0 | 1 / 4 | 4 |
| [expo-manifests](../../../packages/expo-manifests) | 4 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [expo-maps](../../../packages/expo-maps) | 7 / 16 | 3 / 5 | 2 | 0 | 1 / 19 | 41 |
| [expo-media-library](../../../packages/expo-media-library) | 94 / 54 | 4 / 4 | 5 | 7 | 2 / 63 | 192 |
| [expo-mesh-gradient](../../../packages/expo-mesh-gradient) | 4 / 1 | 3 / 2 | 0 | 0 | 1 / 8 | 9 |
| [expo-module-scripts](../../../packages/expo-module-scripts) | 0 / 0 | 0 / 24 | 0 | 8 | — | — |
| [expo-module-template](../../../packages/expo-module-template) | 1 / 1 | 2 / 5 | 0 | 0 | — | — |
| [expo-modules-autolinking](../../../packages/expo-modules-autolinking) | 0 / 0 | 0 / 48 | 0 | 16 | — | — |
| [expo-modules-core](../../../packages/expo-modules-core) | 280 / 10 | 10 / 9 | 2 | 7 | 4 / 36 | 86 |
| [expo-modules-jsi](../../../packages/expo-modules-jsi) | 0 / 0 | 0 / 1 | 0 | 0 | — | — |
| [expo-modules-test-core](../../../packages/expo-modules-test-core) | 0 / 0 | 0 / 4 | 0 | 0 | — | — |
| [expo-navigation-bar](../../../packages/expo-navigation-bar) | 3 / 4 | 2 / 4 | 0 | 0 | 1 / 4 | 10 |
| [expo-network-addons](../../../packages/expo-network-addons) | 2 / 0 | 3 / 4 | 0 | 0 | 1 / 2 | 3 |
| [expo-network](../../../packages/expo-network) | 3 / 4 | 3 / 2 | 0 | 0 | 2 / 6 | 6 |
| [expo-notifications](../../../packages/expo-notifications) | 85 / 54 | 15 / 15 | 3 | 10 | 5 / 43 | 52 |
| [expo-observe](../../../packages/expo-observe) | 12 / 5 | 3 / 2 | 0 | 0 | 2 / 5 | 53 |
| [expo-print](../../../packages/expo-print) | 9 / 4 | 3 / 2 | 0 | 1 | 1 / 6 | 6 |
| [expo-processing](../../../packages/expo-processing) | 0 / 0 | 0 / 1 | 0 | 2 | 0 / 2 | 1 |
| [expo-router](../../../packages/expo-router) | 1 / 3 | 2 / 26 | 0 | 10 | 2 / 56 | 833 |
| [expo-screen-capture](../../../packages/expo-screen-capture) | 2 / 5 | 3 / 2 | 2 | 0 | 4 / 17 | 13 |
| [expo-screen-orientation](../../../packages/expo-screen-orientation) | 5 / 8 | 3 / 3 | 0 | 7 | 4 / 11 | 15 |
| [expo-secure-store](../../../packages/expo-secure-store) | 8 / 7 | 3 / 2 | 0 | 1 | 5 / 12 | 14 |
| [expo-sensors](../../../packages/expo-sensors) | 11 / 15 | 11 / 2 | 1 | 1 | 10 / 81 | 88 |
| [expo-server](../../../packages/expo-server) | 0 / 0 | 0 / 33 | 0 | 11 | — | — |
| [expo-sharing](../../../packages/expo-sharing) | 12 / 5 | 2 / 2 | 0 | 0 | 2 / 7 | 6 |
| [expo-sms](../../../packages/expo-sms) | 3 / 3 | 3 / 2 | 0 | 1 | 2 / 3 | 2 |
| [expo-speech](../../../packages/expo-speech) | 5 / 6 | 3 / 2 | 0 | 0 | 2 / 5 | 8 |
| [expo-splash-screen](../../../packages/expo-splash-screen) | 2 / 7 | 2 / 5 | 0 | 1 | 7 / 10 | 4 |
| [expo-sqlite](../../../packages/expo-sqlite) | 11 / 52 | 5 / 5 | 1 | 7 | 13 / 105 | 195 |
| [expo-standard-web-crypto](../../../packages/expo-standard-web-crypto) | 0 / 0 | 0 / 4 | 0 | 1 | 1 / 3 | 3 |
| [expo-status-bar](../../../packages/expo-status-bar) | 2 / 0 | 0 / 1 | 0 | 0 | 5 / 9 | 9 |
| [expo-store-review](../../../packages/expo-store-review) | 2 / 3 | 3 / 3 | 0 | 0 | 1 / 4 | 4 |
| [expo-structured-headers](../../../packages/expo-structured-headers) | 19 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [expo-symbols](../../../packages/expo-symbols) | 0 / 0 | 3 / 5 | 0 | 0 | 3 / 9 | 12 |
| [expo-system-ui](../../../packages/expo-system-ui) | 4 / 3 | 3 / 4 | 0 | 0 | 4 / 6 | 2 |
| [expo-task-manager](../../../packages/expo-task-manager) | 17 / 9 | 3 / 2 | 0 | 0 | 2 / 9 | 8 |
| [expo-test-runner](../../../packages/expo-test-runner) | 0 / 0 | 0 / 17 | 0 | 1 | — | — |
| [expo-tracking-transparency](../../../packages/expo-tracking-transparency) | 1 / 2 | 3 / 4 | 0 | 3 | 2 / 4 | 6 |
| [expo-type-information](../../../packages/expo-type-information) | 0 / 0 | 0 / 20 | 0 | 19 | — | — |
| [@expo/ui](../../../packages/expo-ui) | 78 / 17 | 4 / 34 | 14 | 0 | 1 / 18 | 1644 |
| [expo-updates-interface](../../../packages/expo-updates-interface) | 2 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [expo-updates](../../../packages/expo-updates) | 92 / 12 | 7 / 2 | 0 | 0 | 2 / 6 | 44 |
| [expo-video-thumbnails](../../../packages/expo-video-thumbnails) | 3 / 2 | 2 / 2 | 0 | 0 | 1 / 1 | 1 |
| [expo-video](../../../packages/expo-video) | 61 / 53 | 5 / 3 | 0 | 2 | 10 / 20 | 100 |
| [expo-web-browser](../../../packages/expo-web-browser) | 8 / 5 | 2 / 4 | 0 | 8 | 1 / 9 | 11 |
| [expo-widgets](../../../packages/expo-widgets) | 3 / 1 | 4 / 4 | 0 | 2 | 5 / 9 | 19 |
| [expo](../../../packages/expo) | 17 / 14 | 6 / 8 | 0 | 2 | 4 / 36 | 34 |
| [@expo/html-elements](../../../packages/html-elements) | 0 / 0 | 0 / 2 | 0 | 0 | 0 / 5 | 189 |
| [install-expo-modules](../../../packages/install-expo-modules) | 0 / 0 | 0 / 12 | 0 | 1 | — | — |
| [jest-expo](../../../packages/jest-expo) | 0 / 0 | 0 / 37 | 0 | 27 | — | — |
| [patch-project](../../../packages/patch-project) | 0 / 0 | 0 / 16 | 0 | 1 | — | — |
| [pod-install](../../../packages/pod-install) | 0 / 0 | 0 / 4 | 0 | 1 | — | — |
| [submit-expo-feedback](../../../packages/submit-expo-feedback) | 0 / 0 | 0 / 6 | 0 | 0 | — | — |
| [unimodules-app-loader](../../../packages/unimodules-app-loader) | 0 / 0 | 2 / 2 | 0 | 0 | 1 / 1 | 0 |
| [uri-scheme](../../../packages/uri-scheme) | 0 / 0 | 0 / 15 | 0 | 4 | — | — |
| [@expo/cli](../../../packages/@expo/cli) | 0 / 0 | 0 / 368 | 0 | 227 | — | — |
| [@expo/config-plugins](../../../packages/@expo/config-plugins) | 0 / 0 | 0 / 36 | 0 | 26 | — | — |
| [@expo/config-types](../../../packages/@expo/config-types) | 0 / 0 | 0 / 5 | 0 | 0 | — | — |
| [@expo/config](../../../packages/@expo/config) | 0 / 0 | 0 / 22 | 0 | 10 | — | — |
| [@expo/devtools](../../../packages/@expo/devtools) | 0 / 0 | 0 / 18 | 0 | 9 | — | — |
| [@expo/dom-webview](../../../packages/@expo/dom-webview) | 9 / 7 | 3 / 2 | 0 | 0 | 1 / 7 | 64 |
| [@expo/env](../../../packages/@expo/env) | 0 / 0 | 0 / 6 | 0 | 0 | — | — |
| [@expo/fingerprint](../../../packages/@expo/fingerprint) | 0 / 0 | 0 / 6 | 0 | 1 | — | — |
| [@expo/image-utils](../../../packages/@expo/image-utils) | 0 / 0 | 0 / 12 | 0 | 7 | — | — |
| [@expo/inline-modules](../../../packages/@expo/inline-modules) | 0 / 0 | 0 / 2 | 0 | 0 | — | — |
| [@expo/json-file](../../../packages/@expo/json-file) | 0 / 0 | 0 / 5 | 0 | 2 | — | — |
| [@expo/local-build-cache-provider](../../../packages/@expo/local-build-cache-provider) | 0 / 0 | 0 / 2 | 0 | 0 | — | — |
| [@expo/log-box](../../../packages/@expo/log-box) | 6 / 0 | 3 / 2 | 0 | 0 | 2 / 4 | 5 |
| [@expo/metro-config](../../../packages/@expo/metro-config) | 0 / 0 | 0 / 70 | 0 | 107 | — | — |
| [@expo/metro-file-map](../../../packages/@expo/metro-file-map) | 0 / 0 | 0 / 45 | 0 | 25 | — | — |
| [@expo/metro-runtime](../../../packages/@expo/metro-runtime) | 0 / 0 | 0 / 3 | 0 | 2 | — | — |
| [@expo/osascript](../../../packages/@expo/osascript) | 0 / 0 | 0 / 3 | 0 | 0 | — | — |
| [@expo/package-manager](../../../packages/@expo/package-manager) | 0 / 0 | 0 / 14 | 0 | 0 | — | — |
| [@expo/pkcs12](../../../packages/@expo/pkcs12) | 0 / 0 | 0 / 3 | 0 | 0 | — | — |
| [@expo/plist](../../../packages/@expo/plist) | 0 / 0 | 0 / 5 | 0 | 3 | — | — |
| [@expo/prebuild-config](../../../packages/@expo/prebuild-config) | 0 / 0 | 0 / 26 | 0 | 5 | — | — |
| [@expo/require-utils](../../../packages/@expo/require-utils) | 0 / 0 | 0 / 10 | 0 | 0 | — | — |
| [@expo/router-server](../../../packages/@expo/router-server) | 0 / 0 | 0 / 37 | 0 | 40 | — | — |
| [@expo/schema-utils](../../../packages/@expo/schema-utils) | 0 / 0 | 0 / 7 | 0 | 1 | — | — |
| [@expo/schemer](../../../packages/@expo/schemer) | 0 / 0 | 0 / 5 | 0 | 1 | — | — |

## 逐包复核

### babel-preset-expo

- 空方法 [common.ts L57](../../../packages/babel-preset-expo/src/common.ts#L57) `function assertExpoBabelCaller(caller?: any): asserts caller is ExpoBabelCaller | undefined {}`
- 标记 [expo.ts L148](../../../packages/babel-preset-expo/src/configs/expo.ts#L148) `// TODO(@kitten): Remove / deprecated`
- 标记 [expo.ts L341](../../../packages/babel-preset-expo/src/configs/expo.ts#L341) `// TODO(@kitten): Handle it in 'getInlineEnvVarsEnabled' during the env var refactor.`
- 标记 [client-module-proxy-plugin.ts L27](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L27) `// TODO: use server can be added to scopes inside of the file. https://github.com/facebook/react/blob/29fbf6f62625c`
- 标记 [client-module-proxy-plugin.ts L51](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L51) `// TODO: Replace with opaque paths in production.`
- 标记 [client-module-proxy-plugin.ts L91](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L91) `// TODO: What is this type?`
- 标记 [client-module-proxy-plugin.ts L104](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L104) `// TODO: What is this type?`
- 受限分支 [client-module-proxy-plugin.ts L181](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L181) `path.buildCodeFrameError( 'Re-exporting all modules is not supported in a "use server" file. Only async functions c`
- 标记 [client-module-proxy-plugin.ts L252](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L252) `// TODO: How to handle 'export * from './module''?`
- 标记 [client-module-proxy-plugin.ts L253](../../../packages/babel-preset-expo/src/plugins/client-module-proxy-plugin.ts#L253) `// TODO: How to handle module.exports, do we just assert that it isn't supported with server components?`
- 标记 [fix-hermes-v1-async-arrow-non-simple-params.ts L3](../../../packages/babel-preset-expo/src/plugins/fix-hermes-v1-async-arrow-non-simple-params.ts#L3) `// TODO(@kitten): Workaround for facebook/hermes#1761`
- 标记 [fix-hermes-v1-class-in-finally.ts L3](../../../packages/babel-preset-expo/src/plugins/fix-hermes-v1-class-in-finally.ts#L3) `// TODO(@kitten): Workaround for facebook/hermes 1e94fbe0e (Variable caching for legacy classes`
- 标记 [fix-hermes-v1-super-in-object-accessor.ts L3](../../../packages/babel-preset-expo/src/plugins/fix-hermes-v1-super-in-object-accessor.ts#L3) `// TODO(@kitten): Workaround for facebook/hermes 18a963465 (genFunctionExpression for a`
- 受限分支 [import-meta-transform-plugin.ts L33](../../../packages/babel-preset-expo/src/plugins/import-meta-transform-plugin.ts#L33) `path.buildCodeFrameError( ''import.meta' is not supported in Hermes. Enable the polyfill 'transformImportMeta' in b`
- 标记 [server-actions-plugin.ts L380](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L380) `// TODO: look for usages of the name (if present), that's technically possible`
- 标记 [server-actions-plugin.ts L496](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L496) `// TODO: Unclear when this happens.`
- 受限分支 [server-actions-plugin.ts L497](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L497) `path.buildCodeFrameError( 'Not implemented: 'export default' declarations in "use server" files. Try using 'export `
- 标记 [server-actions-plugin.ts L498](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L498) `'Not implemented: 'export default' declarations in "use server" files. Try using 'export { name as default }' inste`
- 受限分支 [server-actions-plugin.ts L540](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L540) `path.buildCodeFrameError( 'Namespace exports for server actions are not supported. Re-export named actions instead:`
- 标记 [server-actions-plugin.ts L590](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L590) `// TODO: insert 'typeof <identifier> === 'function'' check -- it's a variable, so it could be anything`
- 标记 [server-actions-plugin.ts L593](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L593) `// TODO`
- 标记 [server-actions-plugin.ts L594](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L594) `throw innerPath.buildCodeFrameError('Unimplemented');`
- 标记 [server-actions-plugin.ts L614](../../../packages/babel-preset-expo/src/plugins/server-actions-plugin.ts#L614) `throw innerPath.buildCodeFrameError('Unimplemented server action export');`

### create-expo-module

- 固定返回 [snippets.ts L300](../../../packages/create-expo-module/src/snippets.ts#L300) `) => copySnippetsInternal(snippetsDir, features, data, targetDir, () => true);`
- 标记 [fetch.ts L5](../../../packages/create-expo-module/src/utils/fetch.ts#L5) `* @todo(cedric): drop when supporting Node 24 as minimum.`
- 受限分支 [fetch.ts L11](../../../packages/create-expo-module/src/utils/fetch.ts#L11) `new Error( 'NODE_OPTIONS="--no-experimental-fetch" is not supported, Node.js built-in fetch is required to continue`
- 固定返回 [tar.ts L126](../../../packages/create-expo-module/src/utils/tar.ts#L126) `const stat = await fs.promises.lstat(target).catch(() => null);`

### create-expo

- 标记 [createAsync.ts L154](../../../packages/create-expo/src/createAsync.ts#L154) `// todo: check if git is installed, bail out`
- 标记 [createAsync.ts L243](../../../packages/create-expo/src/createAsync.ts#L243) `// todo: check if git is installed, bail out`
- 标记 [env.ts L8](../../../packages/create-expo/src/utils/env.ts#L8) `/** Enable the beta version of Expo (TODO: Should this just be in the beta version of expo releases?) */`
- 标记 [fetch.ts L5](../../../packages/create-expo/src/utils/fetch.ts#L5) `* @todo(cedric): drop when supporting a minimum Node version that does not disable 'fetch'.`
- 受限分支 [fetch.ts L11](../../../packages/create-expo/src/utils/fetch.ts#L11) `new Error( 'NODE_OPTIONS="--no-experimental-fetch" is not supported, Node.js built-in fetch is required to continue`
- 标记 [npm.ts L275](../../../packages/create-expo/src/utils/npm.ts#L275) `// TODO: This cache does not expire.`
- 固定返回 [tar.ts L126](../../../packages/create-expo/src/utils/tar.ts#L126) `const stat = await fs.promises.lstat(target).catch(() => null);`

### eslint-config-universe

- 标记 [core.js L276](../../../packages/eslint-config-universe/flat/shared/core.js#L276) `// TODO (Kadi): Enable this. Disabling for now because import/recommended adds it, but we didn't use to have it ena`
- 标记 [react.js L13](../../../packages/eslint-config-universe/flat/shared/react.js#L13) `// TODO: Const is a reserved word`
- 标记 [typescript.js L102](../../../packages/eslint-config-universe/flat/shared/typescript.js#L102) `// TODO (Kadi): Enable this. Disabling for now because import/recommended adds it, but we didn't use to have it ena`

### expo-age-range

**平台差异**　`requestAgeSignalsAccessAsync`、`setFakeAgeSignals`　使用鸿蒙未成年人保护信息，不能返回 Google Play 年龄信号或注入其测试结果

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-age-range/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-age-range/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-age-range/cases/F-02-002.tsx)


### @expo/app-integrity

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-app-integrity/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-app-integrity/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-app-integrity/cases/F-02-002.tsx)

- 受限分支 [AppIntegrity.ts L19](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L19) `new Error('generateAssertion is only available on iOS')`
- 受限分支 [AppIntegrity.ts L33](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L33) `new Error('generateAssertion is only available on iOS')`
- 受限分支 [AppIntegrity.ts L47](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L47) `new Error('generateAssertion is only available on iOS')`
- 受限分支 [AppIntegrity.ts L60](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L60) `new Error('prepareIntegrityTokenProvider is only available on Android')`
- 受限分支 [AppIntegrity.ts L73](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L73) `new Error('requestIntegrityCheck is only available on Android')`
- 受限分支 [AppIntegrity.ts L100](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L100) `new Error('generateHardwareAttestedKey is only available on Android')`
- 受限分支 [AppIntegrity.ts L114](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L114) `new Error('getAttestationCertificateChain is only available on Android')`
- 受限分支 [AppIntegrity.ts L122](../../../packages/expo-app-integrity/overlay/src/AppIntegrity.ts#L122) `throw new Error('HarmonyOS system integrity is unavailable on this platform');`

### expo-app-metrics

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-app-metrics/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-app-metrics/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-app-metrics/cases/F-01-004.tsx)、[F-02-001](../../../apps/expo-example/src/expo-app-metrics/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-app-metrics/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-app-metrics/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-app-metrics/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-app-metrics/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-app-metrics/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-app-metrics/cases/F-03-005.tsx)、[F-04-001](../../../apps/expo-example/src/expo-app-metrics/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-app-metrics/cases/F-04-002.tsx)、[F-11-001](../../../apps/expo-example/src/expo-app-metrics/cases/F-11-001.tsx)


### expo-apple-authentication

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-apple-authentication/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-apple-authentication/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-apple-authentication/cases/F-01-003.tsx)、[F-02-002](../../../apps/expo-example/src/expo-apple-authentication/cases/F-02-002.tsx)

- 受限分支 [AppleAuthentication.ts L51](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L51) `throw new UnavailabilityError('expo-apple-authentication', 'signInAsync');`
- 受限分支 [AppleAuthentication.ts L81](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L81) `throw new UnavailabilityError('expo-apple-authentication', 'refreshAsync');`
- 受限分支 [AppleAuthentication.ts L115](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L115) `throw new UnavailabilityError('expo-apple-authentication', 'signOutAsync');`
- 受限分支 [AppleAuthentication.ts L138](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L138) `throw new UnavailabilityError('expo-apple-authentication', 'getCredentialStateAsync');`
- 受限分支 [AppleAuthentication.ts L156](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L156) `throw new UnavailabilityError('expo-apple-authentication', 'formatFullName');`
- 标记 [AppleAuthentication.ts L166](../../../packages/expo-apple-authentication/src/AppleAuthentication.ts#L166) `// TODO(@kitten): Remove re-export from EMC`
- 固定返回 [ExpoAppleAuthentication.ts L7](../../../packages/expo-apple-authentication/src/ExpoAppleAuthentication.ts#L7) `isAvailableAsync(): Promise<boolean> {`
- 空方法 [ExpoAppleAuthentication.ts L13](../../../packages/expo-apple-authentication/src/ExpoAppleAuthentication.ts#L13) `addListener() {`
- 固定返回 [ExpoAppleAuthentication.ts L19](../../../packages/expo-apple-authentication/src/ExpoAppleAuthentication.ts#L19) `removeListeners() {`

### expo-application

**平台差异**　`androidId`、`getInstallReferrerAsync`　不生成 Android ID，也未接入 Play Install Referrer

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-application/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-application/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-application/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-application/cases/F-02-004.tsx)


### expo-asset

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-asset/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-asset/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-asset/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-asset/cases/F-01-005.tsx)、[F-02-001](../../../apps/expo-example/src/expo-asset/cases/F-02-001.tsx)

- 受限分支 [AssetModule.ets L159](../../../packages/expo-asset/harmony/library/src/main/ets/AssetModule.ets#L159) `throw new ExpoError('ERR_ASSET_URI', 'Unsupported asset URI');`　**输入限制**　下载器支持包内资源及 HTTP(S)，其他 URI 会报错

### expo-audio

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-audio/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-audio/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-audio/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-audio/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-audio/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-audio/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-audio/cases/F-02-007.tsx)、[F-02-008](../../../apps/expo-example/src/expo-audio/cases/F-02-008.tsx)、[F-02-009](../../../apps/expo-example/src/expo-audio/cases/F-02-009.tsx)、[F-03-001](../../../apps/expo-example/src/expo-audio/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-audio/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-audio/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-audio/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-audio/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-audio/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-audio/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-audio/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-audio/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-audio/cases/F-03-010.tsx)、[F-04-001](../../../apps/expo-example/src/expo-audio/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-audio/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-audio/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-audio/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-audio/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-audio/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-audio/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-audio/cases/F-04-008.tsx)、[F-04-009](../../../apps/expo-example/src/expo-audio/cases/F-04-009.tsx)、[F-04-010](../../../apps/expo-example/src/expo-audio/cases/F-04-010.tsx)、[F-04-011](../../../apps/expo-example/src/expo-audio/cases/F-04-011.tsx)、[F-05-001](../../../apps/expo-example/src/expo-audio/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-audio/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-audio/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-audio/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-audio/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-audio/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-audio/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-audio/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-audio/cases/F-05-009.tsx)、[F-06-001](../../../apps/expo-example/src/expo-audio/cases/F-06-001.tsx)、[F-06-002](../../../apps/expo-example/src/expo-audio/cases/F-06-002.tsx)、[F-07-001](../../../apps/expo-example/src/expo-audio/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-audio/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-audio/cases/F-07-003.tsx)、[F-07-004](../../../apps/expo-example/src/expo-audio/cases/F-07-004.tsx)、[F-07-005](../../../apps/expo-example/src/expo-audio/cases/F-07-005.tsx)、[F-07-006](../../../apps/expo-example/src/expo-audio/cases/F-07-006.tsx)、[F-07-007](../../../apps/expo-example/src/expo-audio/cases/F-07-007.tsx)、[F-07-008](../../../apps/expo-example/src/expo-audio/cases/F-07-008.tsx)、[F-11-001](../../../apps/expo-example/src/expo-audio/cases/F-11-001.tsx)

- 受限分支 [AudioRecorder.ets L112](../../../packages/expo-audio/harmony/library/src/main/ets/AudioRecorder.ets#L112) `throw new ExpoError('ERR_UNAVAILABLE', 'Audio input selection requires AudioSessionManager on API 21+');`　**设备条件**　指定输入设备需要 API 21+ 和 AudioSessionManager
- 空方法 [AudioModule.harmony.ts L162](../../../packages/expo-audio/overlay/src/AudioModule.harmony.ts#L162) `void this.stop().catch(() => {});`　**清理**　释放时异步停止，停止失败不会向调用者传播
- 标记 [ExpoAudio.ts L29](../../../packages/expo-audio/overlay/src/ExpoAudio.ts#L29) `// TODO: Temporary solution until we develop a way of overriding prototypes that won't break the lazy loading of th`
- 受限分支 [ExpoAudio.ts L559](../../../packages/expo-audio/overlay/src/ExpoAudio.ts#L559) `new Error( 'expo-audio: 'requestNotificationPermissionsAsync' is only available on Android and HarmonyOS.' )`

### expo-auth-session

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-auth-session/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-auth-session/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-auth-session/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-auth-session/cases/F-02-002.tsx)

- 标记 [Facebook.ts L72](../../../packages/expo-auth-session/overlay/src/providers/Facebook.ts#L72) `// TODO: maybe warn that you shouldn't store the client secret on the client`
- 标记 [Google.ts L105](../../../packages/expo-auth-session/overlay/src/providers/Google.ts#L105) `// TODO: maybe warn that you shouldn't store the client secret on the client`

### expo-background-fetch

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-background-fetch/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-background-fetch/cases/F-02-002.tsx)


### expo-background-task

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-background-task/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-background-task/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-background-task/cases/F-02-003.tsx)


### expo-battery

**行为受限**　`isBatteryOptimizationEnabledAsync`　JS 对缺少原生实现的设备返回 false，不能据此判断应用是否在省电白名单

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-battery/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-battery/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-battery/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-battery/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-battery/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-battery/cases/F-03-004.tsx)


### expo-blob

**替代实现**　`ExpoBlob`　ExpoBlob.harmony.ts 直接管理字节和切片，尚未证明大文件占用与 Android 相同

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-blob/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-blob/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-blob/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-blob/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-blob/cases/F-01-006.tsx)


### expo-blur

**行为受限**　`ExpoBlurTargetView`　使用 ExpoBlurView，未提供 Android 独立背景取样目标

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-blur/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-blur/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-blur/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-blur/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-blur/cases/F-02-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-blur/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-blur/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-blur/cases/F-03-003.tsx)


### expo-brightness

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-brightness/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-brightness/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-brightness/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-brightness/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-brightness/cases/F-01-007.tsx)、[F-01-008](../../../apps/expo-example/src/expo-brightness/cases/F-01-008.tsx)、[F-01-009](../../../apps/expo-example/src/expo-brightness/cases/F-01-009.tsx)、[F-02-001](../../../apps/expo-example/src/expo-brightness/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-brightness/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-brightness/cases/F-02-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-brightness/cases/F-03-001.tsx)

- 标记 [Brightness.ts L34](../../../packages/expo-brightness/overlay/src/Brightness.ts#L34) `// TODO(@kitten): Remove re-exports from EMC`
- 受限分支 [Brightness.ts L60](../../../packages/expo-brightness/overlay/src/Brightness.ts#L60) `throw new UnavailabilityError('expo-brightness', 'getBrightnessAsync');`
- 受限分支 [Brightness.ts L77](../../../packages/expo-brightness/overlay/src/Brightness.ts#L77) `throw new UnavailabilityError('expo-brightness', 'setBrightnessAsync');`

### expo-brownfield

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-brownfield/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-brownfield/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-brownfield/cases/F-02-002.tsx)


### expo-calendar

**字段缺口**　`accessLevel`、`allowedAttendeeTypes`、`allowedReminders`、`endTimeZone`、`guestsCanInviteOthers`、`guestsCanModify`、`guestsCanSeeGuests`、`isPrimary`、`isSynced`、`isVisible`、`organizerEmail`、`ownerAccount`　CalendarRecord 和 EventRecord 尚未映射这些账户、权限及事件属性

**功能缺口**　`instanceId`、`originalId`　支持写入重复规则，尚不能单独编辑序列中的一次事件

**替代实现**　`openEventInCalendar`　openInCalendar 转入 openEventInCalendarAsync，系统编辑入口要求 API 26

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-calendar/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-calendar/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-calendar/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-calendar/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-calendar/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-calendar/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-calendar/cases/F-02-007.tsx)、[F-02-008](../../../apps/expo-example/src/expo-calendar/cases/F-02-008.tsx)、[F-03-001](../../../apps/expo-example/src/expo-calendar/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-calendar/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-calendar/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-calendar/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-calendar/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-calendar/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-calendar/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-calendar/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-calendar/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-calendar/cases/F-03-010.tsx)、[F-03-011](../../../apps/expo-example/src/expo-calendar/cases/F-03-011.tsx)、[F-04-001](../../../apps/expo-example/src/expo-calendar/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-calendar/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-calendar/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-calendar/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-calendar/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-calendar/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-calendar/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-calendar/cases/F-04-008.tsx)、[F-04-009](../../../apps/expo-example/src/expo-calendar/cases/F-04-009.tsx)、[F-05-001](../../../apps/expo-example/src/expo-calendar/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-calendar/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-calendar/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-calendar/cases/F-05-004.tsx)、[F-11-001](../../../apps/expo-example/src/expo-calendar/cases/F-11-001.tsx)

- 受限分支 [ExpoCalendar.harmony.ts L76](../../../packages/expo-calendar/overlay/src/ExpoCalendar.harmony.ts#L76) `throw new UnavailabilityError('ExpoCalendarEvent', 'getOccurrenceSync');`　**功能受限**　事件对象不提供同步查询重复日程实例的接口
- 受限分支 [ExpoCalendar.harmony.ts L105](../../../packages/expo-calendar/overlay/src/ExpoCalendar.harmony.ts#L105) `throw new UnavailabilityError('Calendar', 'reminders');`　**平台专属**　提醒事项为 iOS API，不能用事件读写代替

### expo-camera

待核验用例　[F-01-004](../../../apps/expo-example/src/expo-camera/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-camera/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-camera/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-camera/cases/F-01-007.tsx)、[F-02-001](../../../apps/expo-example/src/expo-camera/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-camera/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-camera/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-camera/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-camera/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-camera/cases/F-02-006.tsx)、[F-03-001](../../../apps/expo-example/src/expo-camera/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-camera/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-camera/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-camera/cases/F-03-004.tsx)、[F-04-001](../../../apps/expo-example/src/expo-camera/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-camera/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-camera/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-camera/cases/F-04-004.tsx)、[F-05-001](../../../apps/expo-example/src/expo-camera/cases/F-05-001.tsx)、[F-11-001](../../../apps/expo-example/src/expo-camera/cases/F-11-001.tsx)、[F-11-002](../../../apps/expo-example/src/expo-camera/cases/F-11-002.tsx)

- 受限分支 [CameraModule.ets L68](../../../packages/expo-camera/harmony/library/src/main/ets/CameraModule.ets#L68) `throw new ExpoError('ERR_CAMERA_SCANNER_UNAVAILABLE', 'ScanKit is not available on this device');`　**设备条件**　文件与系统扫码先检查 ScanBarcode 能力
- 受限分支 [CameraModule.ets L87](../../../packages/expo-camera/harmony/library/src/main/ets/CameraModule.ets#L87) `throw new ExpoError('ERR_CAMERA_SCANNER_UNAVAILABLE', 'ScanKit is not available on this device');`　**设备条件**　文件与系统扫码先检查 ScanBarcode 能力
- 固定返回 [CameraModule.ets L109](../../../packages/expo-camera/harmony/library/src/main/ets/CameraModule.ets#L109) `AsyncFunction('dismissScanner', async (): Promise<null> => null);`　**功能受限**　dismissScanner 直接返回，无法主动关闭系统扫码界面
- 受限分支 [CameraScanner.ets L30](../../../packages/expo-camera/harmony/library/src/main/ets/CameraScanner.ets#L30) `if (type === undefined) throw new ExpoError('ERR_CAMERA_BARCODE_TYPE', 'Unsupported barcode type: ' + name);`　**输入限制**　未映射的条码类型被拒绝
- 受限分支 [CameraScanner.ets L151](../../../packages/expo-camera/harmony/library/src/main/ets/CameraScanner.ets#L151) `failure('ScanKit is not available on this device');`　**设备条件**　扫描依赖 Scan Kit
- 受限分支 [CameraSurface.ets L328](../../../packages/expo-camera/harmony/library/src/main/ets/CameraSurface.ets#L328) `if (!device) throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'Camera not found');`　**设备条件**　没有与请求匹配的相机
- 受限分支 [CameraSurface.ets L339](../../../packages/expo-camera/harmony/library/src/main/ets/CameraSurface.ets#L339) `throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'No camera profiles available');`　**设备条件**　当前场景必须同时有预览和拍照或录像配置
- 受限分支 [CameraSurface.ets L452](../../../packages/expo-camera/harmony/library/src/main/ets/CameraSurface.ets#L452) `throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'No video profiles available');`　**设备条件**　当前场景必须同时有预览和拍照或录像配置
- 受限分支 [CameraSurface.ets L644](../../../packages/expo-camera/harmony/library/src/main/ets/CameraSurface.ets#L644) `default: throw new ExpoError('ERR_CAMERA_COMMAND', 'Unsupported camera command');`　**参数校验**　未知视图命令
- 受限分支 [CameraView.tsx L91](../../../packages/expo-camera/overlay/src/CameraView.tsx#L91) `throw new UnavailabilityError('expo-camera', 'isAvailableAsync');`
- 受限分支 [CameraView.tsx L105](../../../packages/expo-camera/overlay/src/CameraView.tsx#L105) `throw new UnavailabilityError('Camera', 'getAvailableVideoCodecsAsync');`
- 受限分支 [PictureRef.harmony.ts L59](../../../packages/expo-camera/overlay/src/PictureRef.harmony.ts#L59) `if (!camera) throw new CodedError('ERR_CAMERA_UNAVAILABLE', 'The camera is not mounted');`　**生命周期**　访问已卸载相机时失败

### expo-cellular

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-cellular/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-cellular/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-cellular/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-cellular/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-cellular/cases/F-01-006.tsx)、[F-02-001](../../../apps/expo-example/src/expo-cellular/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-cellular/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-cellular/cases/F-02-003.tsx)

- 固定返回 [CellularModule.ets L133](../../../packages/expo-cellular/harmony/library/src/main/ets/CellularModule.ets#L133) `AsyncFunction('allowsVoipAsync', async (): Promise<null> => null);`　**功能受限**　未查询运营商 VoIP 能力，返回 null
- 受限分支 [Cellular.ts L30](../../../packages/expo-cellular/overlay/src/Cellular.ts#L30) `throw new UnavailabilityError('expo-cellular', 'getCellularGenerationAsync');`
- 受限分支 [Cellular.ts L59](../../../packages/expo-cellular/overlay/src/Cellular.ts#L59) `throw new UnavailabilityError('expo-cellular', 'allowsVoipAsync');`
- 受限分支 [Cellular.ts L87](../../../packages/expo-cellular/overlay/src/Cellular.ts#L87) `throw new UnavailabilityError('expo-cellular', 'getIsoCountryCodeAsync');`
- 受限分支 [Cellular.ts L113](../../../packages/expo-cellular/overlay/src/Cellular.ts#L113) `throw new UnavailabilityError('expo-cellular', 'getCarrierNameAsync');`
- 受限分支 [Cellular.ts L141](../../../packages/expo-cellular/overlay/src/Cellular.ts#L141) `throw new UnavailabilityError('expo-cellular', 'getMobileCountryCodeAsync');`
- 受限分支 [Cellular.ts L169](../../../packages/expo-cellular/overlay/src/Cellular.ts#L169) `throw new UnavailabilityError('expo-cellular', 'getMobileNetworkCodeAsync');`

### expo-checkbox

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-checkbox/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-checkbox/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-checkbox/cases/F-02-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-checkbox/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-checkbox/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-checkbox/cases/F-03-003.tsx)


### expo-clipboard

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-clipboard/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-clipboard/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-clipboard/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-clipboard/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-clipboard/cases/F-01-006.tsx)、[F-02-001](../../../apps/expo-example/src/expo-clipboard/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-clipboard/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-clipboard/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-clipboard/cases/F-02-004.tsx)、[F-03-001](../../../apps/expo-example/src/expo-clipboard/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-clipboard/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-clipboard/cases/F-03-003.tsx)


### expo-constants

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-constants/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-constants/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-constants/cases/F-02-001.tsx)、[F-03-001](../../../apps/expo-example/src/expo-constants/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-constants/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-constants/cases/F-03-003.tsx)


### expo-contacts

**字段缺口**　`addExtraName`、`deleteExtraName`、`getExtraNames`、`updateExtraName`　支持单个昵称，未支持多个附加姓名

**字段缺口**　`getDepartment`、`getIsFavourite`、`getPhoneticCompanyName`、`setDepartment`、`setIsFavourite`、`setPhoneticCompanyName`　没有对应的分部门、收藏、公司读音和缩略图访问器

**功能缺口**　`shareContactAsync`、`writeContactToFileAsync`　系统联系人选择器不覆盖编辑表单、分享和导出

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-contacts/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-contacts/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-contacts/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-contacts/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-contacts/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-contacts/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-contacts/cases/F-02-007.tsx)、[F-03-001](../../../apps/expo-example/src/expo-contacts/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-contacts/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-contacts/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-contacts/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-contacts/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-contacts/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-contacts/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-contacts/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-contacts/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-contacts/cases/F-03-010.tsx)、[F-03-011](../../../apps/expo-example/src/expo-contacts/cases/F-03-011.tsx)、[F-03-012](../../../apps/expo-example/src/expo-contacts/cases/F-03-012.tsx)、[F-03-013](../../../apps/expo-example/src/expo-contacts/cases/F-03-013.tsx)、[F-03-014](../../../apps/expo-example/src/expo-contacts/cases/F-03-014.tsx)、[F-03-015](../../../apps/expo-example/src/expo-contacts/cases/F-03-015.tsx)、[F-03-016](../../../apps/expo-example/src/expo-contacts/cases/F-03-016.tsx)、[F-03-017](../../../apps/expo-example/src/expo-contacts/cases/F-03-017.tsx)、[F-03-018](../../../apps/expo-example/src/expo-contacts/cases/F-03-018.tsx)、[F-03-019](../../../apps/expo-example/src/expo-contacts/cases/F-03-019.tsx)、[F-03-020](../../../apps/expo-example/src/expo-contacts/cases/F-03-020.tsx)、[F-03-021](../../../apps/expo-example/src/expo-contacts/cases/F-03-021.tsx)、[F-03-022](../../../apps/expo-example/src/expo-contacts/cases/F-03-022.tsx)、[F-03-023](../../../apps/expo-example/src/expo-contacts/cases/F-03-023.tsx)、[F-03-024](../../../apps/expo-example/src/expo-contacts/cases/F-03-024.tsx)、[F-03-025](../../../apps/expo-example/src/expo-contacts/cases/F-03-025.tsx)、[F-03-026](../../../apps/expo-example/src/expo-contacts/cases/F-03-026.tsx)、[F-03-027](../../../apps/expo-example/src/expo-contacts/cases/F-03-027.tsx)、[F-03-028](../../../apps/expo-example/src/expo-contacts/cases/F-03-028.tsx)、[F-03-029](../../../apps/expo-example/src/expo-contacts/cases/F-03-029.tsx)、[F-03-030](../../../apps/expo-example/src/expo-contacts/cases/F-03-030.tsx)、[F-03-031](../../../apps/expo-example/src/expo-contacts/cases/F-03-031.tsx)、[F-03-032](../../../apps/expo-example/src/expo-contacts/cases/F-03-032.tsx)、[F-03-033](../../../apps/expo-example/src/expo-contacts/cases/F-03-033.tsx)、[F-03-034](../../../apps/expo-example/src/expo-contacts/cases/F-03-034.tsx)、[F-03-035](../../../apps/expo-example/src/expo-contacts/cases/F-03-035.tsx)、[F-03-036](../../../apps/expo-example/src/expo-contacts/cases/F-03-036.tsx)、[F-03-037](../../../apps/expo-example/src/expo-contacts/cases/F-03-037.tsx)、[F-03-038](../../../apps/expo-example/src/expo-contacts/cases/F-03-038.tsx)、[F-03-039](../../../apps/expo-example/src/expo-contacts/cases/F-03-039.tsx)、[F-03-040](../../../apps/expo-example/src/expo-contacts/cases/F-03-040.tsx)、[F-03-041](../../../apps/expo-example/src/expo-contacts/cases/F-03-041.tsx)、[F-04-001](../../../apps/expo-example/src/expo-contacts/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-contacts/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-contacts/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-contacts/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-contacts/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-contacts/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-contacts/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-contacts/cases/F-04-008.tsx)、[F-04-009](../../../apps/expo-example/src/expo-contacts/cases/F-04-009.tsx)、[F-04-010](../../../apps/expo-example/src/expo-contacts/cases/F-04-010.tsx)、[F-04-011](../../../apps/expo-example/src/expo-contacts/cases/F-04-011.tsx)、[F-04-012](../../../apps/expo-example/src/expo-contacts/cases/F-04-012.tsx)、[F-04-013](../../../apps/expo-example/src/expo-contacts/cases/F-04-013.tsx)、[F-04-014](../../../apps/expo-example/src/expo-contacts/cases/F-04-014.tsx)、[F-04-015](../../../apps/expo-example/src/expo-contacts/cases/F-04-015.tsx)、[F-04-016](../../../apps/expo-example/src/expo-contacts/cases/F-04-016.tsx)、[F-04-017](../../../apps/expo-example/src/expo-contacts/cases/F-04-017.tsx)、[F-04-018](../../../apps/expo-example/src/expo-contacts/cases/F-04-018.tsx)、[F-04-019](../../../apps/expo-example/src/expo-contacts/cases/F-04-019.tsx)、[F-04-020](../../../apps/expo-example/src/expo-contacts/cases/F-04-020.tsx)、[F-04-021](../../../apps/expo-example/src/expo-contacts/cases/F-04-021.tsx)、[F-04-022](../../../apps/expo-example/src/expo-contacts/cases/F-04-022.tsx)、[F-04-023](../../../apps/expo-example/src/expo-contacts/cases/F-04-023.tsx)、[F-04-024](../../../apps/expo-example/src/expo-contacts/cases/F-04-024.tsx)、[F-04-025](../../../apps/expo-example/src/expo-contacts/cases/F-04-025.tsx)、[F-04-026](../../../apps/expo-example/src/expo-contacts/cases/F-04-026.tsx)、[F-04-027](../../../apps/expo-example/src/expo-contacts/cases/F-04-027.tsx)、[F-04-028](../../../apps/expo-example/src/expo-contacts/cases/F-04-028.tsx)、[F-04-029](../../../apps/expo-example/src/expo-contacts/cases/F-04-029.tsx)、[F-04-030](../../../apps/expo-example/src/expo-contacts/cases/F-04-030.tsx)、[F-04-031](../../../apps/expo-example/src/expo-contacts/cases/F-04-031.tsx)、[F-04-032](../../../apps/expo-example/src/expo-contacts/cases/F-04-032.tsx)、[F-04-033](../../../apps/expo-example/src/expo-contacts/cases/F-04-033.tsx)、[F-04-034](../../../apps/expo-example/src/expo-contacts/cases/F-04-034.tsx)、[F-04-035](../../../apps/expo-example/src/expo-contacts/cases/F-04-035.tsx)、[F-04-036](../../../apps/expo-example/src/expo-contacts/cases/F-04-036.tsx)、[F-05-001](../../../apps/expo-example/src/expo-contacts/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-contacts/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-contacts/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-contacts/cases/F-05-004.tsx)、[F-06-001](../../../apps/expo-example/src/expo-contacts/cases/F-06-001.tsx)、[F-06-002](../../../apps/expo-example/src/expo-contacts/cases/F-06-002.tsx)、[F-06-003](../../../apps/expo-example/src/expo-contacts/cases/F-06-003.tsx)、[F-06-004](../../../apps/expo-example/src/expo-contacts/cases/F-06-004.tsx)、[F-06-005](../../../apps/expo-example/src/expo-contacts/cases/F-06-005.tsx)、[F-06-006](../../../apps/expo-example/src/expo-contacts/cases/F-06-006.tsx)、[F-06-007](../../../apps/expo-example/src/expo-contacts/cases/F-06-007.tsx)、[F-06-008](../../../apps/expo-example/src/expo-contacts/cases/F-06-008.tsx)、[F-06-009](../../../apps/expo-example/src/expo-contacts/cases/F-06-009.tsx)、[F-06-010](../../../apps/expo-example/src/expo-contacts/cases/F-06-010.tsx)、[F-06-011](../../../apps/expo-example/src/expo-contacts/cases/F-06-011.tsx)、[F-06-012](../../../apps/expo-example/src/expo-contacts/cases/F-06-012.tsx)、[F-06-013](../../../apps/expo-example/src/expo-contacts/cases/F-06-013.tsx)、[F-06-014](../../../apps/expo-example/src/expo-contacts/cases/F-06-014.tsx)、[F-07-001](../../../apps/expo-example/src/expo-contacts/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-contacts/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-contacts/cases/F-07-003.tsx)、[F-07-004](../../../apps/expo-example/src/expo-contacts/cases/F-07-004.tsx)、[F-07-005](../../../apps/expo-example/src/expo-contacts/cases/F-07-005.tsx)、[F-07-006](../../../apps/expo-example/src/expo-contacts/cases/F-07-006.tsx)、[F-11-001](../../../apps/expo-example/src/expo-contacts/cases/F-11-001.tsx)


### expo-crypto

**替代实现**　`combined`、`combinedSize`、`ivSize`、`tagSize`　通过共享的 aes/SealedData.ts 读取组合密文和长度

待核验用例　[F-01-004](../../../apps/expo-example/src/expo-crypto/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-crypto/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-crypto/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-crypto/cases/F-01-007.tsx)、[F-02-001](../../../apps/expo-example/src/expo-crypto/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-crypto/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-crypto/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-crypto/cases/F-02-004.tsx)、[F-03-001](../../../apps/expo-example/src/expo-crypto/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-crypto/cases/F-03-002.tsx)、[F-04-001](../../../apps/expo-example/src/expo-crypto/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-crypto/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-crypto/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-crypto/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-crypto/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-crypto/cases/F-04-006.tsx)

- 受限分支 [CryptoModule.ets L16](../../../packages/expo-crypto/harmony/library/src/main/ets/CryptoModule.ets#L16) `throw new ExpoError('ERR_CRYPTO', 'Digest algorithm is not available');`　**输入限制**　摘要支持 SHA-1、SHA-256、SHA-384、SHA-512 和 MD5
- 受限分支 [Crypto.ts L47](../../../packages/expo-crypto/overlay/src/Crypto.ts#L47) `throw new UnavailabilityError('expo-crypto', 'getRandomBytes');`
- 受限分支 [Crypto.ts L66](../../../packages/expo-crypto/overlay/src/Crypto.ts#L66) `throw new UnavailabilityError('expo-crypto', 'getRandomBytesAsync');`
- 受限分支 [Crypto.ts L136](../../../packages/expo-crypto/overlay/src/Crypto.ts#L136) `throw new UnavailabilityError('expo-crypto', 'digestStringAsync');`

### expo-dev-client

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-dev-client/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-dev-client/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-dev-client/cases/F-02-001.tsx)


### expo-dev-launcher

待核验用例　[F-11-001](../../../apps/expo-example/src/expo-dev-launcher/cases/F-11-001.tsx)


### expo-dev-menu

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-dev-menu/cases/F-01-002.tsx)


### expo-device

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-device/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-device/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-device/cases/F-01-005.tsx)、[F-02-001](../../../apps/expo-example/src/expo-device/cases/F-02-001.tsx)


### expo-doctor

- 空方法 [doctor.ts L33](../../../packages/expo-doctor/src/doctor.ts#L33) `return { stop() {} };`
- 标记 [index.ts L51](../../../packages/expo-doctor/src/index.ts#L51) `// TODO: add offline flag`
- 受限分支 [explainAsync.ts L31](../../../packages/expo-doctor/src/utils/explainAsync.ts#L31) `new Error( 'Dependency tree validation for ${chalk.underline( packageName )} failed. This validation is only availa`
- 固定返回 [ignoreFiles.ts L11](../../../packages/expo-doctor/src/utils/ignoreFiles.ts#L11) `fs.promises.stat(path.resolve(targetPath)).catch(() => null);`

### expo-eas-client

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-eas-client/cases/F-01-002.tsx)


### expo-env-info

- 固定返回 [helpers.ts L25](../../../packages/expo-env-info/src/helpers.ts#L25) `.catch(() => {`

### expo-file-system

**替代实现**　`ExponentFileSystem`　legacy/ExponentFileSystem.harmony.ts 通过 LegacyStorage 调用鸿蒙存储模块

**平台差异**　`createSAFFileAsync`、`getContentUriAsync`、`makeSAFDirectoryAsync`、`readSAFDirectoryAsync`、`requestDirectoryPermissionsAsync`　Android SAF 和 content URI 不直接映射到鸿蒙沙箱路径

待核验用例　[F-11-001](../../../apps/expo-example/src/expo-file-system/cases/F-11-001.tsx)、[F-13-001](../../../apps/expo-example/src/expo-file-system/cases/F-13-001.tsx)、[F-13-002](../../../apps/expo-example/src/expo-file-system/cases/F-13-002.tsx)、[F-13-003](../../../apps/expo-example/src/expo-file-system/cases/F-13-003.tsx)、[F-13-004](../../../apps/expo-example/src/expo-file-system/cases/F-13-004.tsx)、[F-13-005](../../../apps/expo-example/src/expo-file-system/cases/F-13-005.tsx)、[F-13-006](../../../apps/expo-example/src/expo-file-system/cases/F-13-006.tsx)、[F-13-007](../../../apps/expo-example/src/expo-file-system/cases/F-13-007.tsx)、[F-13-008](../../../apps/expo-example/src/expo-file-system/cases/F-13-008.tsx)、[F-13-009](../../../apps/expo-example/src/expo-file-system/cases/F-13-009.tsx)、[F-13-010](../../../apps/expo-example/src/expo-file-system/cases/F-13-010.tsx)、[F-13-011](../../../apps/expo-example/src/expo-file-system/cases/F-13-011.tsx)、[F-14-001](../../../apps/expo-example/src/expo-file-system/cases/F-14-001.tsx)、[F-14-002](../../../apps/expo-example/src/expo-file-system/cases/F-14-002.tsx)、[F-14-003](../../../apps/expo-example/src/expo-file-system/cases/F-14-003.tsx)、[F-14-004](../../../apps/expo-example/src/expo-file-system/cases/F-14-004.tsx)、[F-14-005](../../../apps/expo-example/src/expo-file-system/cases/F-14-005.tsx)、[F-14-006](../../../apps/expo-example/src/expo-file-system/cases/F-14-006.tsx)、[F-14-007](../../../apps/expo-example/src/expo-file-system/cases/F-14-007.tsx)、[F-14-008](../../../apps/expo-example/src/expo-file-system/cases/F-14-008.tsx)、[F-14-009](../../../apps/expo-example/src/expo-file-system/cases/F-14-009.tsx)、[F-15-001](../../../apps/expo-example/src/expo-file-system/cases/F-15-001.tsx)、[F-15-002](../../../apps/expo-example/src/expo-file-system/cases/F-15-002.tsx)、[F-15-003](../../../apps/expo-example/src/expo-file-system/cases/F-15-003.tsx)、[F-15-004](../../../apps/expo-example/src/expo-file-system/cases/F-15-004.tsx)、[F-15-005](../../../apps/expo-example/src/expo-file-system/cases/F-15-005.tsx)、[F-15-006](../../../apps/expo-example/src/expo-file-system/cases/F-15-006.tsx)、[F-15-007](../../../apps/expo-example/src/expo-file-system/cases/F-15-007.tsx)、[F-15-008](../../../apps/expo-example/src/expo-file-system/cases/F-15-008.tsx)、[F-15-009](../../../apps/expo-example/src/expo-file-system/cases/F-15-009.tsx)、[F-15-010](../../../apps/expo-example/src/expo-file-system/cases/F-15-010.tsx)、[F-16-001](../../../apps/expo-example/src/expo-file-system/cases/F-16-001.tsx)、[F-16-002](../../../apps/expo-example/src/expo-file-system/cases/F-16-002.tsx)、[F-16-003](../../../apps/expo-example/src/expo-file-system/cases/F-16-003.tsx)、[F-17-001](../../../apps/expo-example/src/expo-file-system/cases/F-17-001.tsx)、[F-17-002](../../../apps/expo-example/src/expo-file-system/cases/F-17-002.tsx)、[F-18-001](../../../apps/expo-example/src/expo-file-system/cases/F-18-001.tsx)、[F-18-002](../../../apps/expo-example/src/expo-file-system/cases/F-18-002.tsx)、[F-18-003](../../../apps/expo-example/src/expo-file-system/cases/F-18-003.tsx)、[F-18-004](../../../apps/expo-example/src/expo-file-system/cases/F-18-004.tsx)、[F-19-001](../../../apps/expo-example/src/expo-file-system/cases/F-19-001.tsx)、[F-19-002](../../../apps/expo-example/src/expo-file-system/cases/F-19-002.tsx)、[F-19-003](../../../apps/expo-example/src/expo-file-system/cases/F-19-003.tsx)

- 受限分支 [FileSystemModule.ets L535](../../../packages/expo-file-system/harmony/library/src/main/ets/FileSystemModule.ets#L535) `throw new ExpoError('ERR_FILE_URI', 'Symbolic links are not supported');`　**输入限制**　递归复制拒绝符号链接

### expo-font

待核验用例　[F-03-003](../../../apps/expo-example/src/expo-font/cases/F-03-003.tsx)、[F-04-001](../../../apps/expo-example/src/expo-font/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-font/cases/F-04-002.tsx)

- 固定返回 [ExpoFontLoader.ts L21](../../../packages/expo-font/overlay/src/ExpoFontLoader.ts#L21) `getLoadedFonts() {`
- 固定返回 [ExpoFontLoader.ts L24](../../../packages/expo-font/overlay/src/ExpoFontLoader.ts#L24) `loadAsync() {`

### expo-gl

待核验用例　[F-03-004](../../../apps/expo-example/src/expo-gl/cases/F-03-004.tsx)

- 标记 [EXWebGLMethods.cpp L212](../../../packages/expo-gl/common/EXWebGLMethods.cpp#L212) `// Unimplemented...`
- 标记 [EXWebGLMethods.cpp L368](../../../packages/expo-gl/common/EXWebGLMethods.cpp#L368) `UNIMPL_NATIVE_METHOD(getBufferSubData);`
- 标记 [EXWebGLMethods.cpp L439](../../../packages/expo-gl/common/EXWebGLMethods.cpp#L439) `UNIMPL_NATIVE_METHOD(getFramebufferAttachmentParameter)`
- 标记 [EXWebGLMethods.cpp L541](../../../packages/expo-gl/common/EXWebGLMethods.cpp#L541) `UNIMPL_NATIVE_METHOD(getRenderbufferParameter)`
- 标记 [EXWebGLMethods.cpp L583](../../../packages/expo-gl/common/EXWebGLMethods.cpp#L583) `UNIMPL_NATIVE_METHOD(renderbufferStorageMultisample)`
- 标记 [EXWebGLMethodsTextures.cpp L24](../../../packages/expo-gl/common/EXWebGLMethodsTextures.cpp#L24) `UNIMPL_NATIVE_METHOD(compressedTexImage2D)`
- 标记 [EXWebGLMethodsTextures.cpp L26](../../../packages/expo-gl/common/EXWebGLMethodsTextures.cpp#L26) `UNIMPL_NATIVE_METHOD(compressedTexSubImage2D)`
- 标记 [EXWebGLMethodsTextures.cpp L50](../../../packages/expo-gl/common/EXWebGLMethodsTextures.cpp#L50) `UNIMPL_NATIVE_METHOD(getTexParameter)`
- 标记 [EXWebGLMethodsTextures.cpp L301](../../../packages/expo-gl/common/EXWebGLMethodsTextures.cpp#L301) `UNIMPL_NATIVE_METHOD(compressedTexImage3D)`
- 标记 [EXWebGLMethodsTextures.cpp L303](../../../packages/expo-gl/common/EXWebGLMethodsTextures.cpp#L303) `UNIMPL_NATIVE_METHOD(compressedTexSubImage3D)`
- 受限分支 [GLView.tsx L166](../../../packages/expo-gl/overlay/src/GLView.tsx#L166) `throw new UnavailabilityError('expo-gl', 'createCameraTextureAsync');`
- 受限分支 [GLView.tsx L183](../../../packages/expo-gl/overlay/src/GLView.tsx#L183) `throw new UnavailabilityError('expo-gl', 'destroyObjectAsync');`
- 受限分支 [GLView.tsx L198](../../../packages/expo-gl/overlay/src/GLView.tsx#L198) `throw new UnavailabilityError('expo-gl', 'takeSnapshotAsync');`

### expo-glass-effect

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-glass-effect/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-glass-effect/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-glass-effect/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-glass-effect/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-glass-effect/cases/F-02-005.tsx)、[F-03-001](../../../apps/expo-example/src/expo-glass-effect/cases/F-03-001.tsx)、[F-04-001](../../../apps/expo-example/src/expo-glass-effect/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-glass-effect/cases/F-04-002.tsx)、[F-05-001](../../../apps/expo-example/src/expo-glass-effect/cases/F-05-001.tsx)


### expo-haptics

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-haptics/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-haptics/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-haptics/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-haptics/cases/F-02-001.tsx)、[F-03-001](../../../apps/expo-example/src/expo-haptics/cases/F-03-001.tsx)


### expo-image-loader

待核验用例　[F-02-003](../../../apps/expo-example/src/expo-image-loader/cases/F-02-003.tsx)


### expo-image-manipulator

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-007.tsx)、[F-01-008](../../../apps/expo-example/src/expo-image-manipulator/cases/F-01-008.tsx)、[F-02-001](../../../apps/expo-example/src/expo-image-manipulator/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-image-manipulator/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-image-manipulator/cases/F-02-003.tsx)

- 受限分支 [ImageManipulatorModule.ets L37](../../../packages/expo-image-manipulator/harmony/library/src/main/ets/ImageManipulatorModule.ets#L37) `throw new ExpoError('ERR_IMAGE_MANIPULATOR_FLIP', 'Unsupported flip type');`　**参数校验**　翻转方向仅接受 horizontal 和 vertical

### expo-image-picker

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-image-picker/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-image-picker/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-image-picker/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-image-picker/cases/F-01-006.tsx)、[F-02-001](../../../apps/expo-example/src/expo-image-picker/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-image-picker/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-image-picker/cases/F-02-003.tsx)、[F-03-003](../../../apps/expo-example/src/expo-image-picker/cases/F-03-003.tsx)

- 固定返回 [ImagePickerModule.ets L166](../../../packages/expo-image-picker/harmony/library/src/main/ets/ImagePickerModule.ets#L166) `AsyncFunction('getPendingResultAsync', async (): Promise<null> => null);`　**平台专属**　公开接口仅在 Android 恢复 Activity 结果，其他平台约定返回 null

### expo-image

**替代实现**　`imageLoaded`　ExpoImage.harmony.tsx 从原生加载回调产生 JS 加载与显示事件

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-image/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-image/cases/F-01-003.tsx)、[F-01-009](../../../apps/expo-example/src/expo-image/cases/F-01-009.tsx)、[F-02-001](../../../apps/expo-example/src/expo-image/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-image/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-image/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-image/cases/F-02-004.tsx)、[F-03-001](../../../apps/expo-example/src/expo-image/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-image/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-image/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-image/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-image/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-image/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-image/cases/F-03-007.tsx)、[F-04-001](../../../apps/expo-example/src/expo-image/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-image/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-image/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-image/cases/F-04-004.tsx)、[F-06-002](../../../apps/expo-example/src/expo-image/cases/F-06-002.tsx)、[F-07-001](../../../apps/expo-example/src/expo-image/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-image/cases/F-07-002.tsx)、[F-08-001](../../../apps/expo-example/src/expo-image/cases/F-08-001.tsx)、[F-08-002](../../../apps/expo-example/src/expo-image/cases/F-08-002.tsx)、[F-08-003](../../../apps/expo-example/src/expo-image/cases/F-08-003.tsx)、[F-09-001](../../../apps/expo-example/src/expo-image/cases/F-09-001.tsx)、[F-11-001](../../../apps/expo-example/src/expo-image/cases/F-11-001.tsx)、[F-11-002](../../../apps/expo-example/src/expo-image/cases/F-11-002.tsx)

- 受限分支 [ImageModule.ets L278](../../../packages/expo-image/harmony/library/src/main/ets/ImageModule.ets#L278) `throw new ExpoError('ERR_IMAGE_UNSUPPORTED', 'SF Symbols are only supported on iOS');`　**平台专属**　拒绝 iOS 的 sf 资源协议
- 受限分支 [ExpoImage.harmony.tsx L261](../../../packages/expo-image/overlay/src/ExpoImage.harmony.tsx#L261) `throw new Error('Unsupported image URI scheme: ${uri}');`　**输入限制**　未匹配受支持协议的图片地址会抛错

### expo-intent-launcher

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-intent-launcher/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-intent-launcher/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-intent-launcher/cases/F-02-003.tsx)


### expo-keep-awake

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-keep-awake/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-keep-awake/cases/F-02-001.tsx)、[F-03-001](../../../apps/expo-example/src/expo-keep-awake/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-keep-awake/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-keep-awake/cases/F-03-003.tsx)


### expo-linear-gradient

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-linear-gradient/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-linear-gradient/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-linear-gradient/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-linear-gradient/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-linear-gradient/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-linear-gradient/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-linear-gradient/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-linear-gradient/cases/F-03-004.tsx)


### expo-linking

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-linking/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-linking/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-linking/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-linking/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-linking/cases/F-01-006.tsx)、[F-02-001](../../../apps/expo-example/src/expo-linking/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-linking/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-linking/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-linking/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-linking/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-linking/cases/F-02-006.tsx)、[F-03-001](../../../apps/expo-example/src/expo-linking/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-linking/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-linking/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-linking/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-linking/cases/F-03-005.tsx)

- 受限分支 [Linking.ts L61](../../../packages/expo-linking/overlay/src/Linking.ts#L61) `throw new UnavailabilityError('Linking', 'sendIntent');`
- 受限分支 [Linking.ts L70](../../../packages/expo-linking/overlay/src/Linking.ts#L70) `throw new UnavailabilityError('Linking', 'openSettings');`
- 标记 [Schemes.ts L93](../../../packages/expo-linking/overlay/src/Schemes.ts#L93) `// TODO: This may change to android.applicationId in the future.`
- 标记 [Schemes.ts L154](../../../packages/expo-linking/overlay/src/Schemes.ts#L154) `// TODO: Will this cause issues for things like Facebook or Google that use 'reversed-client-id://' or 'fb<FBID>:/'`
- 标记 [Schemes.ts L186](../../../packages/expo-linking/overlay/src/Schemes.ts#L186) `// i.e. 'scheme: ['foo', 'bar']' (unimplemented functionality).`

### expo-live-photo

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-live-photo/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-live-photo/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-live-photo/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-live-photo/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-live-photo/cases/F-03-003.tsx)、[F-04-001](../../../apps/expo-example/src/expo-live-photo/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-live-photo/cases/F-04-002.tsx)、[F-05-001](../../../apps/expo-example/src/expo-live-photo/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-live-photo/cases/F-05-002.tsx)

- 受限分支 [LivePhotoView.harmony.tsx L43](../../../packages/expo-live-photo/overlay/src/LivePhotoView.harmony.tsx#L43) `throw new UnavailabilityError('expo-live-photo', 'startPlayback');`　**设备条件**　原生模块探测为不可用时拒绝启动或停止播放
- 受限分支 [LivePhotoView.harmony.tsx L49](../../../packages/expo-live-photo/overlay/src/LivePhotoView.harmony.tsx#L49) `throw new UnavailabilityError('expo-live-photo', 'stopPlayback');`　**设备条件**　原生模块探测为不可用时拒绝启动或停止播放

### expo-local-authentication

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-local-authentication/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-local-authentication/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-local-authentication/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-local-authentication/cases/F-03-002.tsx)、[F-04-001](../../../apps/expo-example/src/expo-local-authentication/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-local-authentication/cases/F-04-002.tsx)


### expo-localization

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-localization/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-localization/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-localization/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-localization/cases/F-02-002.tsx)


### expo-location

**平台差异**　`enableNetworkProviderAsync`　Android 网络定位服务设置弹窗没有直接映射

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-location/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-location/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-location/cases/F-01-005.tsx)、[F-02-001](../../../apps/expo-example/src/expo-location/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-location/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-location/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-location/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-location/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-location/cases/F-02-006.tsx)、[F-03-001](../../../apps/expo-example/src/expo-location/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-location/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-location/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-location/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-location/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-location/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-location/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-location/cases/F-03-008.tsx)、[F-04-001](../../../apps/expo-example/src/expo-location/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-location/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-location/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-location/cases/F-04-004.tsx)、[F-05-001](../../../apps/expo-example/src/expo-location/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-location/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-location/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-location/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-location/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-location/cases/F-05-006.tsx)、[F-11-001](../../../apps/expo-example/src/expo-location/cases/F-11-001.tsx)

- 受限分支 [LocationModule.ets L314](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L314) `throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Cannot obtain current location');`　**运行错误**　当前位置和上次定位读取失败时转换系统异常并上报
- 受限分支 [LocationModule.ets L330](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L330) `throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Cannot obtain last known location');`　**运行错误**　当前位置和上次定位读取失败时转换系统异常并上报
- 受限分支 [LocationModule.ets L370](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L370) `throw toLocationError(error as Object, 'ERR_LOCATION_UNAVAILABLE', 'Failed to watch location');`　**运行错误**　定位监听注册失败时报告错误，不能当作获得位置
- 受限分支 [LocationModule.ets L397](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L397) `throw toLocationError(error as Object, 'ERR_LOCATION_HEADING_UNAVAILABLE', 'Heading updates not available');`　**设备条件**　方向传感器订阅失败时上报不可用
- 受限分支 [LocationModule.ets L418](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L418) `throw new ExpoError('ERR_NO_GEOCODER', 'Geocoder service is not available on this device');`　**设备条件**　地理编码和逆地理编码先检查系统服务可用性
- 受限分支 [LocationModule.ets L441](../../../packages/expo-location/harmony/library/src/main/ets/LocationModule.ets#L441) `throw new ExpoError('ERR_NO_GEOCODER', 'Geocoder service is not available on this device');`　**设备条件**　地理编码和逆地理编码先检查系统服务可用性
- 受限分支 [LocationTasks.ets L130](../../../packages/expo-location/harmony/library/src/main/ets/LocationTasks.ets#L130) `throw new ExpoError('ERR_LOCATION_UNAVAILABLE', err.message || 'Failed to start continuous location task');`　**设备条件**　持续定位依赖后台服务
- 受限分支 [LocationTasks.ets L154](../../../packages/expo-location/harmony/library/src/main/ets/LocationTasks.ets#L154) `if (!this.available()) throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'No continuous location service');`　**设备条件**　持续定位依赖后台服务
- 受限分支 [LocationTasks.ets L234](../../../packages/expo-location/harmony/library/src/main/ets/LocationTasks.ets#L234) `throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'No GNSS geofence capability');`　**设备条件**　围栏依赖 GNSS 能力
- 受限分支 [LocationTasks.ets L290](../../../packages/expo-location/harmony/library/src/main/ets/LocationTasks.ets#L290) `throw new ExpoError('ERR_LOCATION_UNAVAILABLE', 'GNSS geofencing is not supported on this device');`　**设备条件**　注册围栏时系统返回 801 表示设备不支持
- 受限分支 [MotionWatch.ets L122](../../../packages/expo-location/harmony/library/src/main/ets/MotionWatch.ets#L122) `if (!this.still) throw new ExpoError('ERR_LOCATION_MOTION_UNAVAILABLE', (error as Error).message);`　**功能受限**　静止和计步信号不可用时抛错，未实现完整运动分类

### expo-mail-composer

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-mail-composer/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-mail-composer/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-mail-composer/cases/F-02-002.tsx)


### expo-maps

**替代实现**　`ExpoGoogleMaps`　GoogleMapsView.harmony.tsx 将视图配置转到 HarmonyMaps，图层和事件需实机比对

**功能缺口**　`ExpoGoogleStreetView`　未接入 Google 街景

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-maps/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-maps/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-maps/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-maps/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-maps/cases/F-02-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-maps/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-maps/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-maps/cases/F-03-003.tsx)、[F-04-001](../../../apps/expo-example/src/expo-maps/cases/F-04-001.tsx)、[F-05-001](../../../apps/expo-example/src/expo-maps/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-maps/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-maps/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-maps/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-maps/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-maps/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-maps/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-maps/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-maps/cases/F-05-009.tsx)


### expo-media-library

**平台差异**　`albumNeedsMigrationAsync`、`getAssetContentUriAsync`、`migrateAlbumIfNeededAsync`　Android 存储迁移及 content URI 不直接适用

**功能缺口**　`createAlbumAsync`、`deleteAlbumsAsync`　仅能修改已有用户相册成员，尚未提供相册创建和删除

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-media-library/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-media-library/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-media-library/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-media-library/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-media-library/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-media-library/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-media-library/cases/F-02-007.tsx)、[F-03-001](../../../apps/expo-example/src/expo-media-library/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-media-library/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-media-library/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-media-library/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-media-library/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-media-library/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-media-library/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-media-library/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-media-library/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-media-library/cases/F-03-010.tsx)、[F-03-011](../../../apps/expo-example/src/expo-media-library/cases/F-03-011.tsx)、[F-03-012](../../../apps/expo-example/src/expo-media-library/cases/F-03-012.tsx)、[F-03-013](../../../apps/expo-example/src/expo-media-library/cases/F-03-013.tsx)、[F-03-014](../../../apps/expo-example/src/expo-media-library/cases/F-03-014.tsx)、[F-03-015](../../../apps/expo-example/src/expo-media-library/cases/F-03-015.tsx)、[F-03-016](../../../apps/expo-example/src/expo-media-library/cases/F-03-016.tsx)、[F-03-017](../../../apps/expo-example/src/expo-media-library/cases/F-03-017.tsx)、[F-03-018](../../../apps/expo-example/src/expo-media-library/cases/F-03-018.tsx)、[F-03-019](../../../apps/expo-example/src/expo-media-library/cases/F-03-019.tsx)、[F-03-020](../../../apps/expo-example/src/expo-media-library/cases/F-03-020.tsx)、[F-03-021](../../../apps/expo-example/src/expo-media-library/cases/F-03-021.tsx)、[F-03-022](../../../apps/expo-example/src/expo-media-library/cases/F-03-022.tsx)、[F-04-001](../../../apps/expo-example/src/expo-media-library/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-media-library/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-media-library/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-media-library/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-media-library/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-media-library/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-media-library/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-media-library/cases/F-04-008.tsx)、[F-04-009](../../../apps/expo-example/src/expo-media-library/cases/F-04-009.tsx)、[F-05-001](../../../apps/expo-example/src/expo-media-library/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-media-library/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-media-library/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-media-library/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-media-library/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-media-library/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-media-library/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-media-library/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-media-library/cases/F-05-009.tsx)、[F-05-010](../../../apps/expo-example/src/expo-media-library/cases/F-05-010.tsx)、[F-05-011](../../../apps/expo-example/src/expo-media-library/cases/F-05-011.tsx)、[F-05-012](../../../apps/expo-example/src/expo-media-library/cases/F-05-012.tsx)、[F-06-001](../../../apps/expo-example/src/expo-media-library/cases/F-06-001.tsx)、[F-07-001](../../../apps/expo-example/src/expo-media-library/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-media-library/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-media-library/cases/F-07-003.tsx)、[F-07-004](../../../apps/expo-example/src/expo-media-library/cases/F-07-004.tsx)、[F-07-005](../../../apps/expo-example/src/expo-media-library/cases/F-07-005.tsx)、[F-07-006](../../../apps/expo-example/src/expo-media-library/cases/F-07-006.tsx)、[F-07-007](../../../apps/expo-example/src/expo-media-library/cases/F-07-007.tsx)、[F-07-008](../../../apps/expo-example/src/expo-media-library/cases/F-07-008.tsx)、[F-07-009](../../../apps/expo-example/src/expo-media-library/cases/F-07-009.tsx)、[F-07-010](../../../apps/expo-example/src/expo-media-library/cases/F-07-010.tsx)

- 受限分支 [ExpoMediaLibraryNext.harmony.ts L171](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L171) `throw new UnavailabilityError('MediaLibrary', 'getMediaSubtypes is only available on iOS');`　**平台专属**　iOS 专属媒体元数据接口在 HarmonyOS 上按上游约定抛不可用错误
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L175](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L175) `throw new UnavailabilityError('MediaLibrary', 'getLivePhotoVideoUri is only available on iOS');`　**平台专属**　iOS 专属媒体元数据接口在 HarmonyOS 上按上游约定抛不可用错误
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L179](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L179) `throw new UnavailabilityError('MediaLibrary', 'getIsInCloud is only available on iOS');`　**平台专属**　iOS 专属媒体元数据接口在 HarmonyOS 上按上游约定抛不可用错误
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L183](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L183) `throw new UnavailabilityError('MediaLibrary', 'getOrientation is only available on iOS');`　**平台专属**　iOS 专属媒体元数据接口在 HarmonyOS 上按上游约定抛不可用错误
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L253](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L253) `throw new UnavailabilityError('expo-media-library', 'Album.create');`　**功能受限**　HarmonyOS 公开 PhotoAccessHelper 不支持非系统应用创建或删除用户相册
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L257](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L257) `throw new UnavailabilityError('expo-media-library', 'Album.delete');`　**功能受限**　HarmonyOS 公开 PhotoAccessHelper 不支持非系统应用创建或删除用户相册
- 受限分支 [ExpoMediaLibraryNext.harmony.ts L261](../../../packages/expo-media-library/overlay/src/ExpoMediaLibraryNext.harmony.ts#L261) `throw new UnavailabilityError('expo-media-library', 'Album.delete');`　**功能受限**　HarmonyOS 公开 PhotoAccessHelper 不支持非系统应用创建或删除用户相册

### expo-mesh-gradient

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-mesh-gradient/cases/F-03-002.tsx)


### expo-module-scripts

- 标记 [createJestPreset.cjs L35](../../../packages/expo-module-scripts/createJestPreset.cjs#L35) `// TODO: Account for react-server in the future.`
- 标记 [eslint.config.base.cjs L4](../../../packages/expo-module-scripts/eslint.config.base.cjs#L4) `// TODO(kudo,20250507): Workaround to use ESLint 9 from the eslint-config-universe.`
- 标记 [eslint.config.base.cjs L48](../../../packages/expo-module-scripts/eslint.config.base.cjs#L48) `// TODO(@kitten): Please move this to universe`
- 标记 [eslint.config.base.cjs L53](../../../packages/expo-module-scripts/eslint.config.base.cjs#L53) `// TODO(@kitten): Please move this to universe`
- 标记 [eslintrc.base.cjs L20](../../../packages/expo-module-scripts/eslintrc.base.cjs#L20) `// TODO(@kitten): Please move this to universe`
- 标记 [eslintrc.base.cjs L25](../../../packages/expo-module-scripts/eslintrc.base.cjs#L25) `// TODO(@kitten): Please move this to universe`
- 受限分支 [index.js L5](../../../packages/expo-module-scripts/index.js#L5) `new Error( 'Importing ${name} is not supported. The purpose of this package is to define common scripts for develop`
- 固定返回 [fileUtils.js L6](../../../packages/expo-module-scripts/utils/fileUtils.js#L6) `return (await fs.promises.stat(file).catch(() => null))?.isDirectory() ?? false;`

### expo-modules-autolinking

- 标记 [ExpoModuleConfig.ts L214](../../../packages/expo-modules-autolinking/src/ExpoModuleConfig.ts#L214) `// TODO: Validate the raw config against a schema.`
- 标记 [ExpoModuleConfig.ts L215](../../../packages/expo-modules-autolinking/src/ExpoModuleConfig.ts#L215) `// TODO: Support for '*.js' files, not only static '*.json'.`
- 标记 [autolinkingOptions.ts L58](../../../packages/expo-modules-autolinking/src/commands/autolinkingOptions.ts#L58) `// TODO(@kitten): This is here for legacy support. However, this *will* be inconsistent`
- 固定返回 [reactNativeConfigCommand.ts L21](../../../packages/expo-modules-autolinking/src/commands/reactNativeConfigCommand.ts#L21) `.option('-j, --json', 'Output results in the plain JSON format.', () => true, false)`
- 标记 [reactNativeConfigCommand.ts L23](../../../packages/expo-modules-autolinking/src/commands/reactNativeConfigCommand.ts#L23) `// TODO(@kitten): Do we need to restrict this?`
- 受限分支 [reactNativeConfigCommand.ts L31](../../../packages/expo-modules-autolinking/src/commands/reactNativeConfigCommand.ts#L31) `throw new Error('Unsupported platform: ${platform}');`
- 固定返回 [resolveCommand.ts L31](../../../packages/expo-modules-autolinking/src/commands/resolveCommand.ts#L31) `.option('-j, --json', 'Output results in the plain JSON format.', () => true, false)`
- 固定返回 [searchCommand.ts L13](../../../packages/expo-modules-autolinking/src/commands/searchCommand.ts#L13) `.option('-j, --json', 'Output results in the plain JSON format.', () => true, false)`
- 固定返回 [verifyCommand.ts L29](../../../packages/expo-modules-autolinking/src/commands/verifyCommand.ts#L29) `.option('-v, --verbose', 'Output all results instead of just warnings.', () => true, false)`
- 固定返回 [verifyCommand.ts L30](../../../packages/expo-modules-autolinking/src/commands/verifyCommand.ts#L30) `.option('-j, --json', 'Output results in the plain JSON format.', () => true, false)`
- 固定返回 [devtools.ts L55](../../../packages/expo-modules-autolinking/src/platforms/devtools.ts#L55) `export async function resolveExtraBuildDependenciesAsync(`
- 固定返回 [harmony.ts L92](../../../packages/expo-modules-autolinking/src/platforms/harmony.ts#L92) `export async function resolveExtraBuildDependenciesAsync() {`　**构建约定**　OHPM 依赖来自模块描述，没有额外的原生构建依赖清单
- 固定返回 [web.ts L13](../../../packages/expo-modules-autolinking/src/platforms/web.ts#L13) `export async function resolveExtraBuildDependenciesAsync(`
- 标记 [androidResolver.ts L324](../../../packages/expo-modules-autolinking/src/reactNativeConfig/androidResolver.ts#L324) `// TODO(@kitten): We can't optimise this because of the prior 'includes()' pattern. Is this meant to be startsWith?`
- 标记 [reactNativeConfig.ts L269](../../../packages/expo-modules-autolinking/src/reactNativeConfig/reactNativeConfig.ts#L269) `// TODO(@kitten): use the commandRoot here to find these files in non <projectRoot>/<platform> folders`
- 固定返回 [utils.ts L80](../../../packages/expo-modules-autolinking/src/utils.ts#L80) `const stat = await fs.promises.stat(file).catch(() => null);`

### expo-modules-core

**替代实现**　`callMethod`　HarmonyRegistry 使用 invoke 和 invokeSync 调度原生方法

**行为受限**　`saveAsync`　未提供 Android SavableTrait 的通用绑定，需在每个具体对象上核对保存能力

待核验用例　[F-05-001](../../../apps/expo-example/src/expo-modules-core/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-modules-core/cases/F-05-002.tsx)、[F-06-001](../../../apps/expo-example/src/expo-modules-core/cases/F-06-001.tsx)、[F-06-002](../../../apps/expo-example/src/expo-modules-core/cases/F-06-002.tsx)、[F-07-001](../../../apps/expo-example/src/expo-modules-core/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-modules-core/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-modules-core/cases/F-07-003.tsx)、[F-08-001](../../../apps/expo-example/src/expo-modules-core/cases/F-08-001.tsx)、[F-08-002](../../../apps/expo-example/src/expo-modules-core/cases/F-08-002.tsx)、[F-09-001](../../../apps/expo-example/src/expo-modules-core/cases/F-09-001.tsx)、[F-09-002](../../../apps/expo-example/src/expo-modules-core/cases/F-09-002.tsx)、[F-09-003](../../../apps/expo-example/src/expo-modules-core/cases/F-09-003.tsx)、[F-10-001](../../../apps/expo-example/src/expo-modules-core/cases/F-10-001.tsx)、[F-10-002](../../../apps/expo-example/src/expo-modules-core/cases/F-10-002.tsx)、[F-13-001](../../../apps/expo-example/src/expo-modules-core/cases/F-13-001.tsx)、[F-13-002](../../../apps/expo-example/src/expo-modules-core/cases/F-13-002.tsx)、[F-13-003](../../../apps/expo-example/src/expo-modules-core/cases/F-13-003.tsx)、[F-13-004](../../../apps/expo-example/src/expo-modules-core/cases/F-13-004.tsx)、[F-13-005](../../../apps/expo-example/src/expo-modules-core/cases/F-13-005.tsx)、[F-13-006](../../../apps/expo-example/src/expo-modules-core/cases/F-13-006.tsx)、[F-13-007](../../../apps/expo-example/src/expo-modules-core/cases/F-13-007.tsx)、[F-13-008](../../../apps/expo-example/src/expo-modules-core/cases/F-13-008.tsx)、[F-13-009](../../../apps/expo-example/src/expo-modules-core/cases/F-13-009.tsx)、[F-13-010](../../../apps/expo-example/src/expo-modules-core/cases/F-13-010.tsx)、[F-14-001](../../../apps/expo-example/src/expo-modules-core/cases/F-14-001.tsx)、[F-14-002](../../../apps/expo-example/src/expo-modules-core/cases/F-14-002.tsx)、[F-14-003](../../../apps/expo-example/src/expo-modules-core/cases/F-14-003.tsx)、[F-14-004](../../../apps/expo-example/src/expo-modules-core/cases/F-14-004.tsx)、[F-14-005](../../../apps/expo-example/src/expo-modules-core/cases/F-14-005.tsx)、[F-14-006](../../../apps/expo-example/src/expo-modules-core/cases/F-14-006.tsx)、[F-14-007](../../../apps/expo-example/src/expo-modules-core/cases/F-14-007.tsx)、[F-14-008](../../../apps/expo-example/src/expo-modules-core/cases/F-14-008.tsx)

- 受限分支 [ExpoMedia.ets L258](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoMedia.ets#L258) `throw new ExpoError('ERR_MEDIA_SOURCE', 'Unsupported media URI');`　**输入限制**　不接受播放器未识别的媒体 URI
- 空方法 [ExpoModule.ets L131](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets#L131) `public initializeModule(): void {}`　**生命周期**　模块基类的默认初始化钩子，由 ModuleDefinition 覆盖
- 空方法 [ExpoModule.ets L132](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets#L132) `public observe(event: string, active: boolean): void {}`　**基类钩子**　由需要处理事件的具体模块重写
- 空方法 [ExpoModule.ets L133](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets#L133) `public onWant(want: Want): void {}`　**基类钩子**　由需要处理事件的具体模块重写
- 空方法 [ExpoModule.ets L134](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets#L134) `public onURL(url: string): void {}`　**基类钩子**　由需要处理事件的具体模块重写
- 空方法 [ExpoModule.ets L135](../../../packages/expo-modules-core/harmony/library/src/main/ets/ExpoModule.ets#L135) `public destroy(): void {}`　**基类钩子**　由需要处理事件的具体模块重写
- 空方法 [HarmonyPlayer.ts L416](../../../packages/expo-modules-core/overlay/src/HarmonyPlayer.ts#L416) `void this.replaceAsync(source).catch(() => {});`　**异常处理**　同步换源通过状态事件报告加载失败，异步入口另抛错误

### expo-navigation-bar

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-navigation-bar/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-navigation-bar/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-navigation-bar/cases/F-02-002.tsx)


### expo-network-addons

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-network-addons/cases/F-02-001.tsx)


### expo-network

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-network/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-network/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-network/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-network/cases/F-02-003.tsx)


### expo-notifications

**功能缺口**　`ExpoTopicSubscriptionModule`、`subscribeToTopicAsync`、`unsubscribeFromTopicAsync`　Push Kit 客户端尚无 FCM 主题订阅实现

待核验用例　[F-01-004](../../../apps/expo-example/src/expo-notifications/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-notifications/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-notifications/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-notifications/cases/F-01-007.tsx)、[F-02-001](../../../apps/expo-example/src/expo-notifications/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-notifications/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-notifications/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-notifications/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-notifications/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-notifications/cases/F-02-006.tsx)、[F-03-001](../../../apps/expo-example/src/expo-notifications/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-notifications/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-notifications/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-notifications/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-notifications/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-notifications/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-notifications/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-notifications/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-notifications/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-notifications/cases/F-03-010.tsx)、[F-03-011](../../../apps/expo-example/src/expo-notifications/cases/F-03-011.tsx)、[F-04-001](../../../apps/expo-example/src/expo-notifications/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-notifications/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-notifications/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-notifications/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-notifications/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-notifications/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-notifications/cases/F-04-007.tsx)、[F-05-001](../../../apps/expo-example/src/expo-notifications/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-notifications/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-notifications/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-notifications/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-notifications/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-notifications/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-notifications/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-notifications/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-notifications/cases/F-05-009.tsx)、[F-11-001](../../../apps/expo-example/src/expo-notifications/cases/F-11-001.tsx)

- 受限分支 [NotificationScheduler.ets L134](../../../packages/expo-notifications/harmony/library/src/main/ets/NotificationScheduler.ets#L134) `throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Unknown calendar trigger type');`　**参数校验**　拒绝未知触发器
- 受限分支 [NotificationScheduler.ets L147](../../../packages/expo-notifications/harmony/library/src/main/ets/NotificationScheduler.ets#L147) `throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Harmony repeating timers require API 26 and an interval of at least`　**功能受限**　间隔重复要求 API 26 且至少一天
- 受限分支 [NotificationScheduler.ets L165](../../../packages/expo-notifications/harmony/library/src/main/ets/NotificationScheduler.ets#L165) `throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Unsupported recurring calendar combination');`　**功能受限**　复杂周期不能直接映射为系统重复提醒
- 受限分支 [PushManager.ets L120](../../../packages/expo-notifications/harmony/library/src/main/ets/PushManager.ets#L120) `throw new ExpoError('ERR_PUSH_UNAVAILABLE', 'Push Kit is not available');`　**设备条件**　接收远程通知需配置 Push Kit
- 受限分支 [DevicePushTokenAutoRegistration.fx.ts L47](../../../packages/expo-notifications/overlay/src/DevicePushTokenAutoRegistration.fx.ts#L47) `throw new UnavailabilityError('ServerRegistrationModule', 'setRegistrationInfoAsync');`
- 空方法 [TopicSubscriptionModule.harmony.ts L6](../../../packages/expo-notifications/overlay/src/TopicSubscriptionModule.harmony.ts#L6) `addListener: () => {},`　**功能受限**　没有 FCM 主题订阅实现，公开入口会报不可用
- 空方法 [TopicSubscriptionModule.harmony.ts L7](../../../packages/expo-notifications/overlay/src/TopicSubscriptionModule.harmony.ts#L7) `removeListeners: () => {},`　**功能受限**　没有 FCM 主题订阅实现，公开入口会报不可用
- 受限分支 [getExpoPushTokenAsync.ts L194](../../../packages/expo-notifications/overlay/src/getExpoPushTokenAsync.ts#L194) `throw new UnavailabilityError('ExpoServerRegistrationModule', 'getInstallationIdAsync');`
- 受限分支 [scheduleNotificationAsync.ts L82](../../../packages/expo-notifications/overlay/src/scheduleNotificationAsync.ts#L82) `throw new UnavailabilityError('Notifications', 'scheduleNotificationAsync');`
- 标记 [scheduleNotificationAsync.ts L171](../../../packages/expo-notifications/overlay/src/scheduleNotificationAsync.ts#L171) `// TODO @vonovak this branch is not be used by people using TS`

### expo-observe

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-observe/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-observe/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-observe/cases/F-02-001.tsx)


### expo-print

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-print/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-print/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-print/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-print/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-print/cases/F-03-003.tsx)

- 受限分支 [PrintRenderer.ets L128](../../../packages/expo-print/harmony/library/src/main/ets/PrintRenderer.ets#L128) `throw new ExpoError('ERR_PRINT_UNAVAILABLE', 'Print renderer unavailable');`　**生命周期**　渲染 WebView 未挂载时无法打印

### expo-processing

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-processing/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-processing/cases/F-01-002.tsx)

- 空方法 [index.js L74](../../../packages/expo-processing/index.js#L74) `p.size = () => {};`
- 空方法 [index.js L80](../../../packages/expo-processing/index.js#L80) `p.draw = () => {};`

### expo-router

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-router/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-router/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-router/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-router/cases/F-01-005.tsx)、[F-01-006](../../../apps/expo-example/src/expo-router/cases/F-01-006.tsx)、[F-01-007](../../../apps/expo-example/src/expo-router/cases/F-01-007.tsx)、[F-01-008](../../../apps/expo-example/src/expo-router/cases/F-01-008.tsx)、[F-01-009](../../../apps/expo-example/src/expo-router/cases/F-01-009.tsx)、[F-01-010](../../../apps/expo-example/src/expo-router/cases/F-01-010.tsx)、[F-01-011](../../../apps/expo-example/src/expo-router/cases/F-01-011.tsx)、[F-01-012](../../../apps/expo-example/src/expo-router/cases/F-01-012.tsx)、[F-01-013](../../../apps/expo-example/src/expo-router/cases/F-01-013.tsx)、[F-01-014](../../../apps/expo-example/src/expo-router/cases/F-01-014.tsx)、[F-01-015](../../../apps/expo-example/src/expo-router/cases/F-01-015.tsx)、[F-01-016](../../../apps/expo-example/src/expo-router/cases/F-01-016.tsx)、[F-01-017](../../../apps/expo-example/src/expo-router/cases/F-01-017.tsx)、[F-01-018](../../../apps/expo-example/src/expo-router/cases/F-01-018.tsx)、[F-02-001](../../../apps/expo-example/src/expo-router/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-router/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-router/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-router/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-router/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-router/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-router/cases/F-02-007.tsx)、[F-02-008](../../../apps/expo-example/src/expo-router/cases/F-02-008.tsx)、[F-02-009](../../../apps/expo-example/src/expo-router/cases/F-02-009.tsx)、[F-02-010](../../../apps/expo-example/src/expo-router/cases/F-02-010.tsx)、[F-03-001](../../../apps/expo-example/src/expo-router/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-router/cases/F-03-002.tsx)、[F-04-001](../../../apps/expo-example/src/expo-router/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-router/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-router/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-router/cases/F-04-004.tsx)、[F-05-001](../../../apps/expo-example/src/expo-router/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-router/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-router/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-router/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-router/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-router/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-router/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-router/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-router/cases/F-05-009.tsx)、[F-05-010](../../../apps/expo-example/src/expo-router/cases/F-05-010.tsx)、[F-05-011](../../../apps/expo-example/src/expo-router/cases/F-05-011.tsx)、[F-05-012](../../../apps/expo-example/src/expo-router/cases/F-05-012.tsx)、[F-05-013](../../../apps/expo-example/src/expo-router/cases/F-05-013.tsx)、[F-06-001](../../../apps/expo-example/src/expo-router/cases/F-06-001.tsx)、[F-07-001](../../../apps/expo-example/src/expo-router/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-router/cases/F-07-002.tsx)、[F-08-001](../../../apps/expo-example/src/expo-router/cases/F-08-001.tsx)、[F-09-001](../../../apps/expo-example/src/expo-router/cases/F-09-001.tsx)、[F-09-002](../../../apps/expo-example/src/expo-router/cases/F-09-002.tsx)、[F-10-001](../../../apps/expo-example/src/expo-router/cases/F-10-001.tsx)、[F-11-001](../../../apps/expo-example/src/expo-router/cases/F-11-001.tsx)

- 标记 [extractPathFromURL.ts L35](../../../packages/expo-router/overlay/src/fork/extractPathFromURL.ts#L35) `// TODO: In the future, QR code may link to a specific path and this logic will need to be udpated`
- 标记 [extractPathFromURL.ts L64](../../../packages/expo-router/overlay/src/fork/extractPathFromURL.ts#L64) `// TODO: Support dev client URLs`
- 标记 [extractPathFromURL.ts L138](../../../packages/expo-router/overlay/src/fork/extractPathFromURL.ts#L138) `// TODO: We should get rid of this, dropping specificities is not good`
- 固定返回 [ExpoHead.harmony.tsx L3](../../../packages/expo-router/overlay/src/head/ExpoHead.harmony.tsx#L3) `export function Head(_props: PropsWithChildren) {`　**功能受限**　Head 在鸿蒙返回 null，不写入页面头信息
- 标记 [linking.ts L43](../../../packages/expo-router/overlay/src/link/linking.ts#L43) `// TODO(EvanBacon): define some policy around notifications.`
- 标记 [linking.ts L48](../../../packages/expo-router/overlay/src/link/linking.ts#L48) `// TODO: Figure out if expo-linking on Android has full interop with the React Native implementation.`
- 标记 [linking.ts L53](../../../packages/expo-router/overlay/src/link/linking.ts#L53) `// TODO(EvanBacon): define some policy around notifications.`
- 标记 [NativeStackView.native.tsx L195](../../../packages/expo-router/overlay/src/react-navigation/native-stack/views/NativeStackView.native.tsx#L195) `// FIXME: Currently screens isn't using Material 3`
- 标记 [NativeStackView.native.tsx L319](../../../packages/expo-router/overlay/src/react-navigation/native-stack/views/NativeStackView.native.tsx#L319) `// FIXME: On Android, events may get delivered out-of-order`
- 固定返回 [native.harmony.tsx L55](../../../packages/expo-router/overlay/src/toolbar/native.harmony.tsx#L55) `export function RouterToolbarItem(_props: RouterToolbarItemProps) {`　**功能受限**　鸿蒙未渲染 RouterToolbarItem 原生视图

### expo-screen-capture

**替代实现**　`getPermissionsAsync`、`requestPermissionsAsync`　ScreenCapture.ts 沿用默认权限响应，不能证明已触发截图事件

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-screen-capture/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-screen-capture/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-screen-capture/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-screen-capture/cases/F-02-001.tsx)、[F-03-001](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-screen-capture/cases/F-03-006.tsx)、[F-04-001](../../../apps/expo-example/src/expo-screen-capture/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-screen-capture/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-screen-capture/cases/F-04-003.tsx)


### expo-screen-orientation

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-screen-orientation/cases/F-02-001.tsx)、[F-03-001](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-screen-orientation/cases/F-03-006.tsx)

- 受限分支 [ScreenOrientationModule.ets L98](../../../packages/expo-screen-orientation/harmony/library/src/main/ets/ScreenOrientationModule.ets#L98) `throw new ExpoError('ERR_INVALID_ORIENTATION_LOCK', 'Unsupported orientation lock');`　**输入限制**　只接受已映射的方向锁
- 标记 [ScreenOrientation.ts L26](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L26) `// TODO(@kitten): Remove re-export from EMC`
- 受限分支 [ScreenOrientation.ts L49](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L49) `throw new UnavailabilityError('ScreenOrientation', 'lockAsync');`
- 受限分支 [ScreenOrientation.ts L74](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L74) `throw new UnavailabilityError('ScreenOrientation', 'lockPlatformAsync');`
- 受限分支 [ScreenOrientation.ts L128](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L128) `throw new UnavailabilityError('ScreenOrientation', 'lockAsync');`
- 受限分支 [ScreenOrientation.ts L141](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L141) `throw new UnavailabilityError('ScreenOrientation', 'getOrientationAsync');`
- 受限分支 [ScreenOrientation.ts L196](../../../packages/expo-screen-orientation/overlay/src/ScreenOrientation.ts#L196) `throw new UnavailabilityError('ScreenOrientation', 'supportsOrientationLockAsync');`

### expo-secure-store

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-secure-store/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-secure-store/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-secure-store/cases/F-03-001.tsx)、[F-11-001](../../../apps/expo-example/src/expo-secure-store/cases/F-11-001.tsx)、[F-12-005](../../../apps/expo-example/src/expo-secure-store/cases/F-12-005.tsx)、[F-12-006](../../../apps/expo-example/src/expo-secure-store/cases/F-12-006.tsx)、[F-12-007](../../../apps/expo-example/src/expo-secure-store/cases/F-12-007.tsx)

- 受限分支 [SecureStoreModule.ets L315](../../../packages/expo-secure-store/harmony/library/src/main/ets/SecureStoreModule.ets#L315) `throw new ExpoError('ERR_SECURESTORE_AUTH_UNAVAILABLE', 'No suitable biometric enrollment');`　**设备条件**　受保护项需要已录入的生物识别方式

### expo-sensors

**上游也受限**　`getStepCountAsync`　Android PedometerModule.kt 对区间步数直接抛出 NotSupportedException

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-sensors/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-sensors/cases/F-01-004.tsx)、[F-02-001](../../../apps/expo-example/src/expo-sensors/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-sensors/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-sensors/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-sensors/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-sensors/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-sensors/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-sensors/cases/F-02-007.tsx)、[F-02-008](../../../apps/expo-example/src/expo-sensors/cases/F-02-008.tsx)、[F-03-001](../../../apps/expo-example/src/expo-sensors/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-sensors/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-sensors/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-sensors/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-sensors/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-sensors/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-sensors/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-sensors/cases/F-03-008.tsx)、[F-04-001](../../../apps/expo-example/src/expo-sensors/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-sensors/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-sensors/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-sensors/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-sensors/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-sensors/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-sensors/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-sensors/cases/F-04-008.tsx)、[F-05-001](../../../apps/expo-example/src/expo-sensors/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-sensors/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-sensors/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-sensors/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-sensors/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-sensors/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-sensors/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-sensors/cases/F-05-008.tsx)、[F-06-001](../../../apps/expo-example/src/expo-sensors/cases/F-06-001.tsx)、[F-06-002](../../../apps/expo-example/src/expo-sensors/cases/F-06-002.tsx)、[F-06-003](../../../apps/expo-example/src/expo-sensors/cases/F-06-003.tsx)、[F-06-004](../../../apps/expo-example/src/expo-sensors/cases/F-06-004.tsx)、[F-06-005](../../../apps/expo-example/src/expo-sensors/cases/F-06-005.tsx)、[F-06-006](../../../apps/expo-example/src/expo-sensors/cases/F-06-006.tsx)、[F-06-007](../../../apps/expo-example/src/expo-sensors/cases/F-06-007.tsx)、[F-06-008](../../../apps/expo-example/src/expo-sensors/cases/F-06-008.tsx)、[F-07-001](../../../apps/expo-example/src/expo-sensors/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-sensors/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-sensors/cases/F-07-003.tsx)、[F-07-004](../../../apps/expo-example/src/expo-sensors/cases/F-07-004.tsx)、[F-07-005](../../../apps/expo-example/src/expo-sensors/cases/F-07-005.tsx)、[F-07-006](../../../apps/expo-example/src/expo-sensors/cases/F-07-006.tsx)、[F-07-007](../../../apps/expo-example/src/expo-sensors/cases/F-07-007.tsx)、[F-07-008](../../../apps/expo-example/src/expo-sensors/cases/F-07-008.tsx)、[F-08-001](../../../apps/expo-example/src/expo-sensors/cases/F-08-001.tsx)、[F-08-002](../../../apps/expo-example/src/expo-sensors/cases/F-08-002.tsx)、[F-08-003](../../../apps/expo-example/src/expo-sensors/cases/F-08-003.tsx)、[F-08-004](../../../apps/expo-example/src/expo-sensors/cases/F-08-004.tsx)、[F-08-005](../../../apps/expo-example/src/expo-sensors/cases/F-08-005.tsx)、[F-08-006](../../../apps/expo-example/src/expo-sensors/cases/F-08-006.tsx)、[F-08-007](../../../apps/expo-example/src/expo-sensors/cases/F-08-007.tsx)、[F-08-008](../../../apps/expo-example/src/expo-sensors/cases/F-08-008.tsx)、[F-09-001](../../../apps/expo-example/src/expo-sensors/cases/F-09-001.tsx)、[F-09-002](../../../apps/expo-example/src/expo-sensors/cases/F-09-002.tsx)、[F-09-003](../../../apps/expo-example/src/expo-sensors/cases/F-09-003.tsx)、[F-09-004](../../../apps/expo-example/src/expo-sensors/cases/F-09-004.tsx)、[F-09-005](../../../apps/expo-example/src/expo-sensors/cases/F-09-005.tsx)、[F-09-006](../../../apps/expo-example/src/expo-sensors/cases/F-09-006.tsx)、[F-09-007](../../../apps/expo-example/src/expo-sensors/cases/F-09-007.tsx)、[F-09-008](../../../apps/expo-example/src/expo-sensors/cases/F-09-008.tsx)、[F-09-009](../../../apps/expo-example/src/expo-sensors/cases/F-09-009.tsx)、[F-10-001](../../../apps/expo-example/src/expo-sensors/cases/F-10-001.tsx)、[F-10-002](../../../apps/expo-example/src/expo-sensors/cases/F-10-002.tsx)、[F-10-003](../../../apps/expo-example/src/expo-sensors/cases/F-10-003.tsx)、[F-10-004](../../../apps/expo-example/src/expo-sensors/cases/F-10-004.tsx)

- 空方法 [SensorBase.ets L117](../../../packages/expo-sensors/harmony/library/src/main/ets/SensorBase.ets#L117) `protected onObservationStart(): void {}`　**生命周期**　订阅开始的可选钩子由需要初始化状态的传感器覆写

### expo-server

- 受限分支 [ImmutableRequest.ts L17](../../../packages/expo-server/src/ImmutableRequest.ts#L17) `throw new Error('Runtime built-in Headers API is not available.');`
- 标记 [ImmutableRequest.ts L31](../../../packages/expo-server/src/ImmutableRequest.ts#L31) `// TODO(@hassankhan): Merge with 'ReadonlyHeaders' from 'expo-router'`
- 受限分支 [ImmutableRequest.ts L188](../../../packages/expo-server/src/ImmutableRequest.ts#L188) `new Error( 'NODE_OPTIONS="--no-experimental-fetch" is not supported with Expo server. Node.js built-in Request/Resp`
- 受限分支 [ImmutableRequest.ts L198](../../../packages/expo-server/src/ImmutableRequest.ts#L198) `new Error( 'Node.js version ${majorVersion} is not supported. Upgrade to Node.js 20 or newer.' )`
- 受限分支 [rsc.ts L62](../../../packages/expo-server/src/middleware/rsc.ts#L62) `throw new Error('Unsupported method '${method}'');`
- 标记 [rsc.ts L87](../../../packages/expo-server/src/middleware/rsc.ts#L87) `// TODO: Will the hermes flag apply in production later?`
- 标记 [rsc.ts L97](../../../packages/expo-server/src/middleware/rsc.ts#L97) `// TODO: baseUrl support`
- 受限分支 [api.ts L19](../../../packages/expo-server/src/runtime/api.ts#L19) `new Error( 'Unsupported server runtime API call: ${name}. This API is not supported in your current environment.' )`
- 空方法 [index.ts L51](../../../packages/expo-server/src/runtime/index.ts#L51) `promise.finally(() => {});`
- 标记 [matchers.ts L38](../../../packages/expo-server/src/utils/matchers.ts#L38) `// TODO(@hassankhan): Extract this logic into its own function and share with getRedirectRewriteLocation() below`
- 空方法 [http.ts L183](../../../packages/expo-server/src/vendor/http.ts#L183) `reader.cancel(reason).catch(() => {`

### expo-sharing

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-sharing/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-sharing/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-sharing/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-sharing/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-sharing/cases/F-02-004.tsx)


### expo-sms

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-sms/cases/F-01-002.tsx)

- 受限分支 [SMSModule.ets L28](../../../packages/expo-sms/harmony/library/src/main/ets/SMSModule.ets#L28) `throw new ExpoError('ERR_SMS_ATTACHMENT', 'MMS attachments are not supported');`　**功能受限**　不支持彩信附件

### expo-speech

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-speech/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-speech/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-speech/cases/F-02-002.tsx)


### expo-splash-screen

待核验用例　[F-03-002](../../../apps/expo-example/src/expo-splash-screen/cases/F-03-002.tsx)、[F-04-001](../../../apps/expo-example/src/expo-splash-screen/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-splash-screen/cases/F-04-002.tsx)

- 受限分支 [withHarmonySplashScreen.ts L110](../../../packages/expo-splash-screen/plugin/src/withHarmonySplashScreen.ts#L110) `new Error( '[expo-splash-screen] Unsupported HarmonyOS splash image extension "${ext || '(none)'}" for "${imagePath`

### expo-sqlite

**功能缺口**　`syncLibSQL`　已提供远程异步直连，未提供嵌入式副本同步

待核验用例　[F-02-001](../../../apps/expo-example/src/expo-sqlite/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-sqlite/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-sqlite/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-sqlite/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-sqlite/cases/F-02-005.tsx)、[F-02-006](../../../apps/expo-example/src/expo-sqlite/cases/F-02-006.tsx)、[F-02-007](../../../apps/expo-example/src/expo-sqlite/cases/F-02-007.tsx)、[F-02-008](../../../apps/expo-example/src/expo-sqlite/cases/F-02-008.tsx)、[F-02-009](../../../apps/expo-example/src/expo-sqlite/cases/F-02-009.tsx)、[F-02-010](../../../apps/expo-example/src/expo-sqlite/cases/F-02-010.tsx)、[F-02-011](../../../apps/expo-example/src/expo-sqlite/cases/F-02-011.tsx)、[F-02-012](../../../apps/expo-example/src/expo-sqlite/cases/F-02-012.tsx)、[F-02-013](../../../apps/expo-example/src/expo-sqlite/cases/F-02-013.tsx)、[F-03-001](../../../apps/expo-example/src/expo-sqlite/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-sqlite/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-sqlite/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-sqlite/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-sqlite/cases/F-03-005.tsx)、[F-03-006](../../../apps/expo-example/src/expo-sqlite/cases/F-03-006.tsx)、[F-03-007](../../../apps/expo-example/src/expo-sqlite/cases/F-03-007.tsx)、[F-03-008](../../../apps/expo-example/src/expo-sqlite/cases/F-03-008.tsx)、[F-03-009](../../../apps/expo-example/src/expo-sqlite/cases/F-03-009.tsx)、[F-03-010](../../../apps/expo-example/src/expo-sqlite/cases/F-03-010.tsx)、[F-03-011](../../../apps/expo-example/src/expo-sqlite/cases/F-03-011.tsx)、[F-03-012](../../../apps/expo-example/src/expo-sqlite/cases/F-03-012.tsx)、[F-03-013](../../../apps/expo-example/src/expo-sqlite/cases/F-03-013.tsx)、[F-04-001](../../../apps/expo-example/src/expo-sqlite/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-sqlite/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-sqlite/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-sqlite/cases/F-04-004.tsx)、[F-04-005](../../../apps/expo-example/src/expo-sqlite/cases/F-04-005.tsx)、[F-04-006](../../../apps/expo-example/src/expo-sqlite/cases/F-04-006.tsx)、[F-04-007](../../../apps/expo-example/src/expo-sqlite/cases/F-04-007.tsx)、[F-04-008](../../../apps/expo-example/src/expo-sqlite/cases/F-04-008.tsx)、[F-05-001](../../../apps/expo-example/src/expo-sqlite/cases/F-05-001.tsx)、[F-05-002](../../../apps/expo-example/src/expo-sqlite/cases/F-05-002.tsx)、[F-05-003](../../../apps/expo-example/src/expo-sqlite/cases/F-05-003.tsx)、[F-05-004](../../../apps/expo-example/src/expo-sqlite/cases/F-05-004.tsx)、[F-05-005](../../../apps/expo-example/src/expo-sqlite/cases/F-05-005.tsx)、[F-05-006](../../../apps/expo-example/src/expo-sqlite/cases/F-05-006.tsx)、[F-05-007](../../../apps/expo-example/src/expo-sqlite/cases/F-05-007.tsx)、[F-05-008](../../../apps/expo-example/src/expo-sqlite/cases/F-05-008.tsx)、[F-05-009](../../../apps/expo-example/src/expo-sqlite/cases/F-05-009.tsx)、[F-05-010](../../../apps/expo-example/src/expo-sqlite/cases/F-05-010.tsx)、[F-05-011](../../../apps/expo-example/src/expo-sqlite/cases/F-05-011.tsx)、[F-05-012](../../../apps/expo-example/src/expo-sqlite/cases/F-05-012.tsx)、[F-05-013](../../../apps/expo-example/src/expo-sqlite/cases/F-05-013.tsx)、[F-05-014](../../../apps/expo-example/src/expo-sqlite/cases/F-05-014.tsx)、[F-05-015](../../../apps/expo-example/src/expo-sqlite/cases/F-05-015.tsx)、[F-05-016](../../../apps/expo-example/src/expo-sqlite/cases/F-05-016.tsx)、[F-06-001](../../../apps/expo-example/src/expo-sqlite/cases/F-06-001.tsx)、[F-06-002](../../../apps/expo-example/src/expo-sqlite/cases/F-06-002.tsx)、[F-06-003](../../../apps/expo-example/src/expo-sqlite/cases/F-06-003.tsx)、[F-06-004](../../../apps/expo-example/src/expo-sqlite/cases/F-06-004.tsx)、[F-06-005](../../../apps/expo-example/src/expo-sqlite/cases/F-06-005.tsx)、[F-06-006](../../../apps/expo-example/src/expo-sqlite/cases/F-06-006.tsx)、[F-06-007](../../../apps/expo-example/src/expo-sqlite/cases/F-06-007.tsx)、[F-06-008](../../../apps/expo-example/src/expo-sqlite/cases/F-06-008.tsx)、[F-06-009](../../../apps/expo-example/src/expo-sqlite/cases/F-06-009.tsx)、[F-07-001](../../../apps/expo-example/src/expo-sqlite/cases/F-07-001.tsx)、[F-07-002](../../../apps/expo-example/src/expo-sqlite/cases/F-07-002.tsx)、[F-07-003](../../../apps/expo-example/src/expo-sqlite/cases/F-07-003.tsx)、[F-07-004](../../../apps/expo-example/src/expo-sqlite/cases/F-07-004.tsx)、[F-07-005](../../../apps/expo-example/src/expo-sqlite/cases/F-07-005.tsx)、[F-07-006](../../../apps/expo-example/src/expo-sqlite/cases/F-07-006.tsx)、[F-07-007](../../../apps/expo-example/src/expo-sqlite/cases/F-07-007.tsx)、[F-07-008](../../../apps/expo-example/src/expo-sqlite/cases/F-07-008.tsx)、[F-07-009](../../../apps/expo-example/src/expo-sqlite/cases/F-07-009.tsx)、[F-07-010](../../../apps/expo-example/src/expo-sqlite/cases/F-07-010.tsx)、[F-07-011](../../../apps/expo-example/src/expo-sqlite/cases/F-07-011.tsx)、[F-07-012](../../../apps/expo-example/src/expo-sqlite/cases/F-07-012.tsx)、[F-07-013](../../../apps/expo-example/src/expo-sqlite/cases/F-07-013.tsx)、[F-07-014](../../../apps/expo-example/src/expo-sqlite/cases/F-07-014.tsx)、[F-07-015](../../../apps/expo-example/src/expo-sqlite/cases/F-07-015.tsx)、[F-07-016](../../../apps/expo-example/src/expo-sqlite/cases/F-07-016.tsx)、[F-07-017](../../../apps/expo-example/src/expo-sqlite/cases/F-07-017.tsx)、[F-07-018](../../../apps/expo-example/src/expo-sqlite/cases/F-07-018.tsx)、[F-07-019](../../../apps/expo-example/src/expo-sqlite/cases/F-07-019.tsx)、[F-07-020](../../../apps/expo-example/src/expo-sqlite/cases/F-07-020.tsx)、[F-07-021](../../../apps/expo-example/src/expo-sqlite/cases/F-07-021.tsx)、[F-07-022](../../../apps/expo-example/src/expo-sqlite/cases/F-07-022.tsx)、[F-07-023](../../../apps/expo-example/src/expo-sqlite/cases/F-07-023.tsx)、[F-07-024](../../../apps/expo-example/src/expo-sqlite/cases/F-07-024.tsx)、[F-07-025](../../../apps/expo-example/src/expo-sqlite/cases/F-07-025.tsx)、[F-07-026](../../../apps/expo-example/src/expo-sqlite/cases/F-07-026.tsx)、[F-07-027](../../../apps/expo-example/src/expo-sqlite/cases/F-07-027.tsx)、[F-08-001](../../../apps/expo-example/src/expo-sqlite/cases/F-08-001.tsx)、[F-08-002](../../../apps/expo-example/src/expo-sqlite/cases/F-08-002.tsx)、[F-08-003](../../../apps/expo-example/src/expo-sqlite/cases/F-08-003.tsx)、[F-08-004](../../../apps/expo-example/src/expo-sqlite/cases/F-08-004.tsx)、[F-08-005](../../../apps/expo-example/src/expo-sqlite/cases/F-08-005.tsx)、[F-08-006](../../../apps/expo-example/src/expo-sqlite/cases/F-08-006.tsx)

- 受限分支 [ExpoSQLite.cpp L430](../../../packages/expo-sqlite/harmony/library/src/main/cpp/ExpoSQLite.cpp#L430) `throw JSError(rt, "Unsupported SQLite operation");`　**参数校验**　本地数据库分发器拒绝未知命令
- 受限分支 [ExpoSQLite.harmony.ts L88](../../../packages/expo-sqlite/overlay/src/ExpoSQLite.harmony.ts#L88) `new Error('This operation requires a local SQLite database')`　**功能受限**　原生句柄操作需要本地连接
- 受限分支 [ExpoSQLite.harmony.ts L95](../../../packages/expo-sqlite/overlay/src/ExpoSQLite.harmony.ts#L95) `new Error('Use openDatabaseAsync with remoteOnly for remote libSQL')`　**功能受限**　远程连接需要异步打开
- 受限分支 [ExpoSQLite.harmony.ts L119](../../../packages/expo-sqlite/overlay/src/ExpoSQLite.harmony.ts#L119) `new Error( 'Embedded libSQL replication requires a native replica backend. Set remoteOnly: true to use a remote con`　**功能受限**　不支持嵌入式副本同步
- 受限分支 [ExpoSQLite.harmony.ts L208](../../../packages/expo-sqlite/overlay/src/ExpoSQLite.harmony.ts#L208) `new Error('Native SQLite extensions are disabled')`　**功能受限**　本地动态扩展未启用
- 空方法 [HarmonyRemote.ts L165](../../../packages/expo-sqlite/overlay/src/HarmonyRemote.ts#L165) `() => {},`　**队列处理**　后续任务仅等待上一个请求结束，原始结果和错误返回给请求者
- 空方法 [HarmonyRemote.ts L166](../../../packages/expo-sqlite/overlay/src/HarmonyRemote.ts#L166) `() => {}`　**队列处理**　后续任务仅等待上一个请求结束，原始结果和错误返回给请求者

### expo-standard-web-crypto

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-standard-web-crypto/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-standard-web-crypto/cases/F-01-002.tsx)

- 标记 [getRandomValues.ts L50](../../../packages/expo-standard-web-crypto/src/getRandomValues.ts#L50) `// TODO: rethrow the error if it's not due to a lack of synchronous methods`

### expo-status-bar

待核验用例　[F-03-001](../../../apps/expo-example/src/expo-status-bar/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-status-bar/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-status-bar/cases/F-03-003.tsx)、[F-04-001](../../../apps/expo-example/src/expo-status-bar/cases/F-04-001.tsx)


### expo-store-review

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-store-review/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-store-review/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-store-review/cases/F-02-001.tsx)


### expo-symbols

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-symbols/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-symbols/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-symbols/cases/F-02-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-symbols/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-symbols/cases/F-03-002.tsx)、[F-05-001](../../../apps/expo-example/src/expo-symbols/cases/F-05-001.tsx)


### expo-system-ui

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-system-ui/cases/F-01-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-system-ui/cases/F-03-001.tsx)


### expo-task-manager

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-task-manager/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-task-manager/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-task-manager/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-task-manager/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-task-manager/cases/F-02-004.tsx)、[F-02-005](../../../apps/expo-example/src/expo-task-manager/cases/F-02-005.tsx)、[F-11-001](../../../apps/expo-example/src/expo-task-manager/cases/F-11-001.tsx)


### expo-test-runner

- 标记 [TemplateProject.ts L30](../../../packages/expo-test-runner/src/TemplateProject.ts#L30) `// TODO: this assumes there is a parent folder`

### expo-tracking-transparency

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-tracking-transparency/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-tracking-transparency/cases/F-01-003.tsx)

- 受限分支 [TrackingTransparency.ts L92](../../../packages/expo-tracking-transparency/overlay/src/TrackingTransparency.ts#L92) `throw new UnavailabilityError('TrackingTransparency', 'requestPermissionsAsync');`
- 受限分支 [TrackingTransparency.ts L118](../../../packages/expo-tracking-transparency/overlay/src/TrackingTransparency.ts#L118) `throw new UnavailabilityError('TrackingTransparency', 'getPermissionsAsync');`
- 标记 [TrackingTransparency.ts L153](../../../packages/expo-tracking-transparency/overlay/src/TrackingTransparency.ts#L153) `// TODO(@kitten): Remove re-exports from EMC`

### expo-type-information

- 标记 [mockgen.ts L63](../../../packages/expo-type-information/src/mockgen.ts#L63) `// TODO(@HubertBer): maybe add a comment when we couldn't create a mock for the return type`
- 标记 [sourcekittenTypeInformation.ts L353](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L353) `// TODO(@HubertBer): this return type inference is really costly`
- 标记 [sourcekittenTypeInformation.ts L396](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L396) `// TODO(@HubertBer): this type inference is really costly`
- 标记 [sourcekittenTypeInformation.ts L433](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L433) `// TODO(@HubertBer): This function is extremely slow and inefficient`
- 标记 [sourcekittenTypeInformation.ts L508](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L508) `// TODO(@HubertBer): rethink this maybe split based on what closure is expected`
- 标记 [sourcekittenTypeInformation.ts L515](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L515) `// TODO(@HubertBer): There sometimes might be another case which needs to be handled.`
- 标记 [sourcekittenTypeInformation.ts L541](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L541) `// TODO(@HubertBer): There sometimes might be another case which needs to be handled.`
- 标记 [sourcekittenTypeInformation.ts L656](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L656) `// TODO(@HubertBer): There sometimes might be another case which needs to be handled.`
- 标记 [sourcekittenTypeInformation.ts L664](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L664) `parameters: [], // TODO(@HubertBer): Module function is not generic. I think so. Check it`
- 标记 [sourcekittenTypeInformation.ts L711](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L711) `// TODO(@HubertBer): There sometimes might be another case which needs to be handled.`
- 标记 [sourcekittenTypeInformation.ts L886](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L886) `// TODO(@HubertBer): Some special cases when the sourcekitten parses the structure differently, for now only Proper`
- 标记 [sourcekittenTypeInformation.ts L1002](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L1002) `// TODO(@HubertBer): Find out why sometimes the structure is undefined (for example when parsing expo-audio)`
- 标记 [sourcekittenTypeInformation.ts L1364](../../../packages/expo-type-information/src/swift/sourcekittenTypeInformation.ts#L1364) `// TODO(@HubertBer): This has many problems which may need fixing:`
- 标记 [typescriptGeneration.ts L183](../../../packages/expo-type-information/src/typescriptGeneration.ts#L183) `// TODO(@HubertBer): Maybe also need null?`
- 标记 [typescriptGeneration.ts L433](../../../packages/expo-type-information/src/typescriptGeneration.ts#L433) `// TODO(@HubertBer) check whether we have ways of making events not optional`
- 标记 [typescriptGeneration.ts L499](../../../packages/expo-type-information/src/typescriptGeneration.ts#L499) `// TODO(@HubertBer): that's a hack, but I couldn't find a proper way to do this`
- 标记 [typescriptGeneration.ts L646](../../../packages/expo-type-information/src/typescriptGeneration.ts#L646) `// TODO(@HubertBer): figure out what about inheritance, should or should not inherit SharedObject`
- 标记 [utils.ts L4](../../../packages/expo-type-information/src/utils.ts#L4) `// TODO(@HubertBer): Also exists in expo-modules-autolinking, but with a limiter, maybe take it or depend on it?`
- 标记 [utils.ts L12](../../../packages/expo-type-information/src/utils.ts#L12) `// TODO(@HubertBer): Taken from expo-modules-autolinking, maybe import it instead?`

### @expo/ui

**平台差异**　`SwitchDefaultIconSize`、`ToggleButtonIconSize`、`ToggleButtonIconSpacing`、`getMaterialColors`、`isDynamicColorAvailable`　ArkUI 控件没有直接采用 Android Material 主题常量

**功能缺口**　`__expo_ui_shared_object__`、`getValue`、`setOnChange`、`setValue`、`setWorklet`　尚未为 ExpoUI.ObservableState 和 WorkletCallback 建立完整绑定

**行为受限**　`onError`、`onLoad`、`onSlotEvent`、`onValueChangeFinished`　原生 Control 仅注册 onValueChange 和 onPress，其他控件事件尚未逐一核验

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-ui/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-ui/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-ui/cases/F-01-004.tsx)、[F-01-005](../../../apps/expo-example/src/expo-ui/cases/F-01-005.tsx)、[F-02-001](../../../apps/expo-example/src/expo-ui/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-ui/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-ui/cases/F-02-003.tsx)、[F-02-004](../../../apps/expo-example/src/expo-ui/cases/F-02-004.tsx)、[F-03-001](../../../apps/expo-example/src/expo-ui/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-ui/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-ui/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-ui/cases/F-03-004.tsx)、[F-03-005](../../../apps/expo-example/src/expo-ui/cases/F-03-005.tsx)、[F-04-001](../../../apps/expo-example/src/expo-ui/cases/F-04-001.tsx)、[F-04-002](../../../apps/expo-example/src/expo-ui/cases/F-04-002.tsx)、[F-04-003](../../../apps/expo-example/src/expo-ui/cases/F-04-003.tsx)、[F-04-004](../../../apps/expo-example/src/expo-ui/cases/F-04-004.tsx)


### expo-updates

待核验用例　[F-01-003](../../../apps/expo-example/src/expo-updates/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-updates/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-updates/cases/F-02-002.tsx)、[F-11-001](../../../apps/expo-example/src/expo-updates/cases/F-11-001.tsx)


### expo-video

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-video/cases/F-01-002.tsx)、[F-03-001](../../../apps/expo-example/src/expo-video/cases/F-03-001.tsx)、[F-03-003](../../../apps/expo-example/src/expo-video/cases/F-03-003.tsx)、[F-12-002](../../../apps/expo-example/src/expo-video/cases/F-12-002.tsx)、[F-13-001](../../../apps/expo-example/src/expo-video/cases/F-13-001.tsx)、[F-13-002](../../../apps/expo-example/src/expo-video/cases/F-13-002.tsx)、[F-13-003](../../../apps/expo-example/src/expo-video/cases/F-13-003.tsx)、[F-14-001](../../../apps/expo-example/src/expo-video/cases/F-14-001.tsx)、[F-14-002](../../../apps/expo-example/src/expo-video/cases/F-14-002.tsx)、[F-14-003](../../../apps/expo-example/src/expo-video/cases/F-14-003.tsx)

- 受限分支 [VideoFrames.ets L8](../../../packages/expo-video/harmony/library/src/main/ets/VideoFrames.ets#L8) `throw new ExpoError('ERR_VIDEO_THUMBNAIL', 'Remote video URLs are not supported for thumbnail extraction on Harmony`　**输入限制**　提取视频缩略图拒绝 HTTP 和 HTTPS 地址
- 受限分支 [VideoSurface.ets L295](../../../packages/expo-video/harmony/library/src/main/ets/VideoSurface.ets#L295) `throw new ExpoError('ERR_VIDEO_PIP_UNAVAILABLE', 'Picture-in-picture is unavailable for this surface.');`　**设备条件**　画中画需要已挂载的视频表面及系统支持

### expo-web-browser

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-web-browser/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-web-browser/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-web-browser/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-web-browser/cases/F-02-003.tsx)、[F-03-001](../../../apps/expo-example/src/expo-web-browser/cases/F-03-001.tsx)、[F-03-002](../../../apps/expo-example/src/expo-web-browser/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-web-browser/cases/F-03-003.tsx)、[F-03-004](../../../apps/expo-example/src/expo-web-browser/cases/F-03-004.tsx)

- 受限分支 [WebBrowser.ts L59](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L59) `throw new UnavailabilityError('WebBrowser', 'getCustomTabsSupportingBrowsersAsync');`
- 受限分支 [WebBrowser.ts L80](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L80) `throw new UnavailabilityError('WebBrowser', 'warmUpAsync');`
- 受限分支 [WebBrowser.ts L106](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L106) `throw new UnavailabilityError('WebBrowser', 'mayInitWithUrlAsync');`
- 受限分支 [WebBrowser.ts L130](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L130) `throw new UnavailabilityError('WebBrowser', 'coolDownAsync');`
- 受限分支 [WebBrowser.ts L160](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L160) `throw new UnavailabilityError('WebBrowser', 'openBrowserAsync');`
- 受限分支 [WebBrowser.ts L237](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L237) `throw new UnavailabilityError('WebBrowser', 'openAuthSessionAsync');`
- 受限分支 [WebBrowser.ts L260](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L260) `throw new UnavailabilityError('WebBrowser', 'dismissAuthSession');`
- 受限分支 [WebBrowser.ts L265](../../../packages/expo-web-browser/overlay/src/WebBrowser.ts#L265) `throw new UnavailabilityError('WebBrowser', 'dismissBrowser');`

### expo-widgets

待核验用例　[F-02-002](../../../apps/expo-example/src/expo-widgets/cases/F-02-002.tsx)、[F-03-002](../../../apps/expo-example/src/expo-widgets/cases/F-03-002.tsx)、[F-03-003](../../../apps/expo-example/src/expo-widgets/cases/F-03-003.tsx)、[F-04-002](../../../apps/expo-example/src/expo-widgets/cases/F-04-002.tsx)

- 受限分支 [ExpoWidgets.harmony.ts L126](../../../packages/expo-widgets/overlay/src/ExpoWidgets.harmony.ts#L126) `new CodedError( 'ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED', 'HarmonyOS does not support LiveActivity.start' )`　**平台专属**　未提供 Apple Live Activity，查询返回空列表
- 固定返回 [ExpoWidgets.harmony.ts L131](../../../packages/expo-widgets/overlay/src/ExpoWidgets.harmony.ts#L131) `getInstances() {`　**平台专属**　未提供 Apple Live Activity，查询返回空列表

### expo

待核验用例　[F-13-001](../../../apps/expo-example/src/expo/cases/F-13-001.tsx)、[F-13-002](../../../apps/expo-example/src/expo/cases/F-13-002.tsx)、[F-13-003](../../../apps/expo-example/src/expo/cases/F-13-003.tsx)、[F-13-004](../../../apps/expo-example/src/expo/cases/F-13-004.tsx)、[F-13-005](../../../apps/expo-example/src/expo/cases/F-13-005.tsx)、[F-13-006](../../../apps/expo-example/src/expo/cases/F-13-006.tsx)、[F-13-007](../../../apps/expo-example/src/expo/cases/F-13-007.tsx)、[F-13-008](../../../apps/expo-example/src/expo/cases/F-13-008.tsx)、[F-14-001](../../../apps/expo-example/src/expo/cases/F-14-001.tsx)、[F-14-002](../../../apps/expo-example/src/expo/cases/F-14-002.tsx)、[F-14-003](../../../apps/expo-example/src/expo/cases/F-14-003.tsx)、[F-15-001](../../../apps/expo-example/src/expo/cases/F-15-001.tsx)、[F-15-002](../../../apps/expo-example/src/expo/cases/F-15-002.tsx)、[F-15-003](../../../apps/expo-example/src/expo/cases/F-15-003.tsx)、[F-15-004](../../../apps/expo-example/src/expo/cases/F-15-004.tsx)、[F-15-005](../../../apps/expo-example/src/expo/cases/F-15-005.tsx)、[F-15-006](../../../apps/expo-example/src/expo/cases/F-15-006.tsx)、[F-15-007](../../../apps/expo-example/src/expo/cases/F-15-007.tsx)、[F-15-008](../../../apps/expo-example/src/expo/cases/F-15-008.tsx)、[F-16-001](../../../apps/expo-example/src/expo/cases/F-16-001.tsx)、[F-16-002](../../../apps/expo-example/src/expo/cases/F-16-002.tsx)、[F-16-003](../../../apps/expo-example/src/expo/cases/F-16-003.tsx)、[F-17-001](../../../apps/expo-example/src/expo/cases/F-17-001.tsx)、[F-17-002](../../../apps/expo-example/src/expo/cases/F-17-002.tsx)、[F-18-001](../../../apps/expo-example/src/expo/cases/F-18-001.tsx)、[F-18-002](../../../apps/expo-example/src/expo/cases/F-18-002.tsx)、[F-18-003](../../../apps/expo-example/src/expo/cases/F-18-003.tsx)、[F-19-001](../../../apps/expo-example/src/expo/cases/F-19-001.tsx)、[F-19-002](../../../apps/expo-example/src/expo/cases/F-19-002.tsx)、[F-19-003](../../../apps/expo-example/src/expo/cases/F-19-003.tsx)、[F-19-004](../../../apps/expo-example/src/expo/cases/F-19-004.tsx)、[F-19-005](../../../apps/expo-example/src/expo/cases/F-19-005.tsx)

- 标记 [registerRootComponent.tsx L7](../../../packages/expo/src/launch/registerRootComponent.tsx#L7) `// TODO(@kitten): What's the proper type here? What would AppRegistry need to accept?`
- 标记 [createBlob.ts L85](../../../packages/expo/src/winter/fetch/createBlob.ts#L85) `* TODO(kudo,20260706): remove this when we install expo-blob as globalThis.Blob`

### @expo/html-elements

待核验用例　[F-01-001](../../../apps/expo-example/src/expo-html-elements/cases/F-01-001.tsx)、[F-01-002](../../../apps/expo-example/src/expo-html-elements/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-html-elements/cases/F-01-003.tsx)、[F-02-001](../../../apps/expo-example/src/expo-html-elements/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-html-elements/cases/F-02-002.tsx)


### install-expo-modules

- 受限分支 [index.ts L49](../../../packages/install-expo-modules/src/index.ts#L49) `throw new Error('Unsupported sdkVersion: ${sdkVersion}');`

### jest-expo

- 空方法 [setup-web.js L6](../../../packages/jest-expo/src/preset/setup-web.js#L6) `global.ShadowRoot = function () {};`
- 固定返回 [setup.js L30](../../../packages/jest-expo/src/preset/setup.js#L30) `values: () => [],`
- 空方法 [setup.js L32](../../../packages/jest-expo/src/preset/setup.js#L32) `on() {}, // https://github.com/facebook/react-native/blob/fbbb4246707d85b692c006e0cb3b186a7c9068bc/packages/react-n`
- 空方法 [setup.js L33](../../../packages/jest-expo/src/preset/setup.js#L33) `off() {},`
- 固定返回 [setup.js L65](../../../packages/jest-expo/src/preset/setup.js#L65) `mockValue = jest.fn(() => Promise.resolve());`
- 固定返回 [setup.js L127](../../../packages/jest-expo/src/preset/setup.js#L127) `jest.mock('expo/src/async-require/messageSocket', () => undefined);`
- 固定返回 [setup.js L133](../../../packages/jest-expo/src/preset/setup.js#L133) `readAsStringAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L134](../../../packages/jest-expo/src/preset/setup.js#L134) `writeAsStringAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L135](../../../packages/jest-expo/src/preset/setup.js#L135) `deleteAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L136](../../../packages/jest-expo/src/preset/setup.js#L136) `moveAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L137](../../../packages/jest-expo/src/preset/setup.js#L137) `copyAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L138](../../../packages/jest-expo/src/preset/setup.js#L138) `makeDirectoryAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L139](../../../packages/jest-expo/src/preset/setup.js#L139) `readDirectoryAsync: jest.fn(() => Promise.resolve()),`
- 固定返回 [setup.js L140](../../../packages/jest-expo/src/preset/setup.js#L140) `createDownloadResumable: jest.fn(() => Promise.resolve()),`
- 空方法 [setup.js L174](../../../packages/jest-expo/src/preset/setup.js#L174) `ignoreLogs: (patterns) => {`
- 空方法 [setup.js L177](../../../packages/jest-expo/src/preset/setup.js#L177) `ignoreAllLogs: (value) => {`
- 空方法 [setup.js L180](../../../packages/jest-expo/src/preset/setup.js#L180) `install: () => {`
- 空方法 [setup.js L183](../../../packages/jest-expo/src/preset/setup.js#L183) `uninstall: () => {`
- 标记 [setup.js L232](../../../packages/jest-expo/src/preset/setup.js#L232) `// TODO(@kitten): This is an invalid dependency chain`
- 标记 [setup.js L238](../../../packages/jest-expo/src/preset/setup.js#L238) `// support old hard-coded mocks TODO: remove this`
- 空方法 [setup.js L253](../../../packages/jest-expo/src/preset/setup.js#L253) `nativeModule[propertyName] = jest.fn(async () => {});`
- 空方法 [setup.js L326](../../../packages/jest-expo/src/preset/setup.js#L326) `start() {}`
- 空方法 [setup.js L327](../../../packages/jest-expo/src/preset/setup.js#L327) `cancel() {}`
- 空方法 [setup.js L330](../../../packages/jest-expo/src/preset/setup.js#L330) `startStreaming() {}`
- 空方法 [setup.js L331](../../../packages/jest-expo/src/preset/setup.js#L331) `cancelStreaming() {}`
- 空方法 [setup.js L332](../../../packages/jest-expo/src/preset/setup.js#L332) `arrayBuffer() {}`
- 空方法 [setup.js L333](../../../packages/jest-expo/src/preset/setup.js#L333) `text() {}`

### patch-project

- 固定返回 [dir.ts L5](../../../packages/patch-project/src/cli/dir.ts#L5) `return (await fs.promises.stat(file).catch(() => null))?.isDirectory() ?? false;`

### pod-install

- 固定返回 [update.ts L7](../../../packages/pod-install/src/update.ts#L7) `const update = checkForUpdate(packageJson).catch(() => null);`

### uri-scheme

- 受限分支 [Harmony.ts L102](../../../packages/uri-scheme/src/Harmony.ts#L102) `new CommandError('A named ability requires a native module.json5.')`　**构建约定**　命名 Ability 要求已有 module.json5
- 标记 [Ios.ts L114](../../../packages/uri-scheme/src/Ios.ts#L114) `// TODO: Figure out how to avoid using the Tests info.plist`
- 受限分支 [harmonyJson.ts L216](../../../packages/uri-scheme/src/harmonyJson.ts#L216) `throw new Error('Unsupported JSON5 change at ' + field);`　**输入限制**　遇到无法保留原始结构的 JSON5 修改时中止写入
- 固定返回 [update.ts L14](../../../packages/uri-scheme/src/update.ts#L14) `const update = checkForUpdate(packageJson()).catch(() => null);`

### @expo/cli

- 标记 [cli.ts L197](../../../packages/@expo/cli/bin/cli.ts#L197) `// TODO: Log telemetry about invalid command used.`
- 空方法 [require.ts L121](../../../packages/@expo/cli/metro-require/require.ts#L121) `global.$RefreshReg$ = global.$RefreshReg$ ?? (() => {});`
- 标记 [require.ts L372](../../../packages/@expo/cli/metro-require/require.ts#L372) `// TODO: (moti) T48204692 Type this use of ErrorUtils.`
- 空方法 [require.ts L561](../../../packages/@expo/cli/metro-require/require.ts#L561) `beginEvent: (): void => {},`
- 空方法 [require.ts L562](../../../packages/@expo/cli/metro-require/require.ts#L562) `endEvent: (): void => {},`
- 空方法 [FileSystemResponseCache.ts L140](../../../packages/@expo/cli/src/api/rest/cache/FileSystemResponseCache.ts#L140) `paths.map((path) => fs.promises.rm(path, { recursive: true, force: true }).catch(() => {}))`
- 标记 [ResponseCache.ts L64](../../../packages/@expo/cli/src/api/rest/cache/ResponseCache.ts#L64) `// body: // TODO`
- 受限分支 [ResponseCache.ts L68](../../../packages/@expo/cli/src/api/rest/cache/ResponseCache.ts#L68) `throw new Error('Unsupported request info type for caching: ' + typeof info);`
- 受限分支 [ResponseCache.ts L98](../../../packages/@expo/cli/src/api/rest/cache/ResponseCache.ts#L98) `throw new Error('Unsupported request body type for caching: ${typeof body}');`
- 标记 [updateDevelopmentSession.ts L24](../../../packages/@expo/cli/src/api/updateDevelopmentSession.ts#L24) `// TODO: if icons are specified, upload a url for them too so people can distinguish`
- 固定返回 [actions.ts L100](../../../packages/@expo/cli/src/api/user/actions.ts#L100) `const user = await getUserAsync().catch(() => null);`
- 空方法 [configAsync.ts L44](../../../packages/@expo/cli/src/config/configAsync.ts#L44) `console.log = function () {};`
- 空方法 [configAsync.ts L45](../../../packages/@expo/cli/src/config/configAsync.ts#L45) `console.warn = function () {};`
- 空方法 [configAsync.ts L46](../../../packages/@expo/cli/src/config/configAsync.ts#L46) `console.error = function () {};`
- 固定返回 [templates.ts L79](../../../packages/@expo/cli/src/customize/templates.ts#L79) `file: () => '',`
- 受限分支 [compileHermesArtifacts.ts L20](../../../packages/@expo/cli/src/export/compileHermesArtifacts.ts#L20) `new Error( 'Hermes artifact compilation is unavailable. Align the @expo/metro-config version resolved by @expo/cli `
- 标记 [createMetadataJson.ts L67](../../../packages/@expo/cli/src/export/createMetadataJson.ts#L67) `// TODO: Add multi-bundle support to EAS Update!!`
- 标记 [exportEmbedAsync.ts L108](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L108) `// TODO: sourcemapOutput is set on Android but not during eager. This is tolerable since it doesn't invalidate the `
- 标记 [exportEmbedAsync.ts L112](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L112) `// TODO: We may want an analytic event here in the future to understand when this happens.`
- 标记 [exportEmbedAsync.ts L212](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L212) `// TODO: Re-enable when we get bytecode chunk splitting working again.`
- 标记 [exportEmbedAsync.ts L259](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L259) `// TODO: Make a version of this which uses 'this.metro.getBundler().buildGraphForEntries([])' to bundle all the DOM`
- 标记 [exportEmbedAsync.ts L343](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L343) `// TODO: This is slow ~40ms`
- 标记 [exportEmbedAsync.ts L347](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L347) `// TODO: This is always enabled in the native script and there's no way to disable it.`
- 标记 [exportEmbedAsync.ts L369](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L369) `// TODO(@kitten): This currently has to match a filename exactly`
- 标记 [exportEmbedAsync.ts L381](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L381) `// TODO(cedric): check if we can use the proper 'bundleType=bundle' and 'entryPoint=mainModuleName' properties`
- 标记 [exportEmbedAsync.ts L420](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L420) `// @ts-ignore-error TODO(@kitten): Very unclear why this is here. Remove?`
- 标记 [exportEmbedAsync.ts L421](../../../packages/@expo/cli/src/export/embed/exportEmbedAsync.ts#L421) `bundleType: 'todo',`
- 标记 [exportServer.ts L85](../../../packages/@expo/cli/src/export/embed/exportServer.ts#L85) `// TODO: Deprecate this in favor of a built-in prop that users should avoid setting.`
- 标记 [exportServer.ts L103](../../../packages/@expo/cli/src/export/embed/exportServer.ts#L103) `// TODO: Don't warn when the eager bundle has been run.`
- 标记 [exportServer.ts L204](../../../packages/@expo/cli/src/export/embed/exportServer.ts#L204) `// TODO: Only allow EAS deployments when staging is enabled, this is because the feature is still staging-only.`
- 标记 [exportServer.ts L234](../../../packages/@expo/cli/src/export/embed/exportServer.ts#L234) `// TODO: Support absolute paths in EAS CLI`
- 标记 [exportServer.ts L313](../../../packages/@expo/cli/src/export/embed/exportServer.ts#L313) `// TODO: Should we fail the build here or just warn users?`
- 标记 [resolveOptions.ts L68](../../../packages/@expo/cli/src/export/embed/resolveOptions.ts#L68) `// TODO: Support '--dev false'`
- 标记 [xcodeCompilerLogger.ts L62](../../../packages/@expo/cli/src/export/embed/xcodeCompilerLogger.ts#L62) `// TODO: ResourceNotFoundError, GraphNotFoundError, RevisionNotFoundError, AmbiguousModuleResolutionError`
- 标记 [xcodeCompilerLogger.ts L111](../../../packages/@expo/cli/src/export/embed/xcodeCompilerLogger.ts#L111) `// TODO: Figure out how to support multi-line logs.`
- 标记 [xcodeCompilerLogger.ts L121](../../../packages/@expo/cli/src/export/embed/xcodeCompilerLogger.ts#L121) `// TODO: Metro doesn't expose this info even though it knows it.`
- 标记 [exportApp.ts L139](../../../packages/@expo/cli/src/export/exportApp.ts#L139) `// TODO: Support server and static rendering for server component exports.`
- 标记 [exportApp.ts L147](../../../packages/@expo/cli/src/export/exportApp.ts#L147) `// TODO: Merge back with other copy after we add SSR.`
- 标记 [exportApp.ts L226](../../../packages/@expo/cli/src/export/exportApp.ts#L226) `// TODO: Make a version of this which uses 'this.metro.getBundler().buildGraphForEntries([])' to bundle all the DOM`
- 标记 [exportApp.ts L282](../../../packages/@expo/cli/src/export/exportApp.ts#L282) `// TODO: Unify with exportStaticAsync`
- 标记 [exportApp.ts L283](../../../packages/@expo/cli/src/export/exportApp.ts#L283) `// TODO: Maybe move to the serializer.`
- 标记 [exportApp.ts L320](../../../packages/@expo/cli/src/export/exportApp.ts#L320) `// TODO: Use same asset system across platforms again.`
- 标记 [exportApp.ts L361](../../../packages/@expo/cli/src/export/exportApp.ts#L361) `// TODO: Remove when this is abstracted into the files map`
- 标记 [exportApp.ts L383](../../../packages/@expo/cli/src/export/exportApp.ts#L383) `// TODO: Support static export with RSC.`
- 标记 [exportAssets.ts L156](../../../packages/@expo/cli/src/export/exportAssets.ts#L156) `// TODO: Update React Native Web to support loading files from asset hashes.`
- 标记 [exportDomComponents.ts L22](../../../packages/@expo/cli/src/export/exportDomComponents.ts#L22) `// TODO(EvanBacon): determine how to support DOM Components with hosting.`
- 标记 [exportHermes.ts L112](../../../packages/@expo/cli/src/export/exportHermes.ts#L112) `// TODO(@kitten): Since Hermes is now assumed, we loosen the relevant check for tvos and macos and just`
- 标记 [exportStaticAsync.ts L179](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L179) `// TODO: Do this earlier in the process.`
- 标记 [exportStaticAsync.ts L184](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L184) `// TODO(@hassankhan): ENG-16577`
- 标记 [exportStaticAsync.ts L311](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L311) `// TODO: Collect files without writing to disk.`
- 标记 [exportStaticAsync.ts L499](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L499) `// TODO: Dedupe requests for alias routes.`
- 标记 [exportStaticAsync.ts L633](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L633) `// TODO: Export an HTML entry for each file. This is a temporary solution until we have SSR/SSG for RSC.`
- 标记 [exportStaticAsync.ts L689](../../../packages/@expo/cli/src/export/exportStaticAsync.ts#L689) `// TODO: Allow API Routes for native-only.`
- 标记 [metroAssetLocalPath.ts L30](../../../packages/@expo/cli/src/export/metroAssetLocalPath.ts#L30) `// TODO: baseUrl support`
- 标记 [metroAssetLocalPath.ts L61](../../../packages/@expo/cli/src/export/metroAssetLocalPath.ts#L61) `// TODO: Windows?`
- 标记 [metroAssetLocalPath.ts L78](../../../packages/@expo/cli/src/export/metroAssetLocalPath.ts#L78) `* FIXME: using number to represent discrete scale numbers is fragile in essence because of`
- 标记 [persistMetroAssets.ts L56](../../../packages/@expo/cli/src/export/persistMetroAssets.ts#L56) `// TODO: Use 'files' as below to defer writing files`
- 受限分支 [resolveOptions.ts L61](../../../packages/@expo/cli/src/export/resolveOptions.ts#L61) `new CommandError( 'Unsupported platform "${platform}". Options are: ${knownPlatforms.join(',')},all' )`
- 标记 [saveAssets.ts L138](../../../packages/@expo/cli/src/export/saveAssets.ts#L138) `// TODO: If any Expo Router is used, then use a new style which is more simple:`
- 标记 [saveAssets.ts L346](../../../packages/@expo/cli/src/export/saveAssets.ts#L346) `// TODO: Move source map modification to the serializer`
- 固定返回 [checkPackages.ts L115](../../../packages/@expo/cli/src/install/checkPackages.ts#L115) `(await confirmAsync({ message: 'Fix dependencies?' }).catch(() => false)));`
- 标记 [lintAsync.ts L27](../../../packages/@expo/cli/src/lint/lintAsync.ts#L27) `// TODO: Perhaps we should assert that TypeScript is required.`
- 标记 [lintAsync.ts L34](../../../packages/@expo/cli/src/lint/lintAsync.ts#L34) `// TODO(@kitten): The direct require is fine, since we assume 'expo > @expo/cli' does not depend on eslint`
- 标记 [lintAsync.ts L112](../../../packages/@expo/cli/src/lint/lintAsync.ts#L112) `// TODO: Custom logger`
- 标记 [clearNativeFolder.ts L163](../../../packages/@expo/cli/src/prebuild/clearNativeFolder.ts#L163) `// TODO(@kitten): Remove try/catch; this is only to protect against version misalignment`
- 标记 [copyTemplateFiles.ts L90](../../../packages/@expo/cli/src/prebuild/copyTemplateFiles.ts#L90) `// TODO: Remove gitignore modifications -- maybe move to 'npx expo-doctor'`
- 标记 [index.ts L77](../../../packages/@expo/cli/src/prebuild/index.ts#L77) `// TODO: Parse`
- 标记 [updateFromTemplate.ts L128](../../../packages/@expo/cli/src/prebuild/updateFromTemplate.ts#L128) `// TODO(@kitten): This duplicates functionality that 'cloneTemplateAsync' can already do`
- 标记 [updatePackageJson.ts L91](../../../packages/@expo/cli/src/prebuild/updatePackageJson.ts#L91) `// TODO: Move to 'npx expo-doctor'`
- 标记 [updatePackageJson.ts L143](../../../packages/@expo/cli/src/prebuild/updatePackageJson.ts#L143) `// TODO: This is no longer required because it's this same package.`
- 标记 [updatePackageJson.ts L145](../../../packages/@expo/cli/src/prebuild/updatePackageJson.ts#L145) `// TODO: Drop this somehow.`
- 受限分支 [resolveDevice.ts L198](../../../packages/@expo/cli/src/run/harmony/resolveDevice.ts#L198) `new CommandError( 'NO_DEVICE', 'Device unavailable. Use --device to select a connected device or an installed emula`　**设备条件**　指定的目标未匹配已连接设备或可启动的模拟器时报告错误
- 受限分支 [index.ts L71](../../../packages/@expo/cli/src/run/index.ts#L71) `throw new CommandError('UNSUPPORTED_PLATFORM', 'Unsupported platform: ${platform}');`
- 受限分支 [serveAsync.ts L36](../../../packages/@expo/cli/src/serve/serveAsync.ts#L36) `throw new CommandError('Could not start server. Port is not available.');`
- 标记 [serveAsync.ts L41](../../../packages/@expo/cli/src/serve/serveAsync.ts#L41) `// TODO: '.expo/server/ios', '.expo/server/android', etc.`
- 标记 [serveAsync.ts L111](../../../packages/@expo/cli/src/serve/serveAsync.ts#L111) `// TODO: Only when origin is 'file://' (iOS), and Android equivalent.`
- 固定返回 [checkDependenciesOnStart.ts L66](../../../packages/@expo/cli/src/start/checkDependenciesOnStart.ts#L66) `(_error) => null`
- 标记 [bundledNativeModules.ts L60](../../../packages/@expo/cli/src/start/doctor/dependencies/bundledNativeModules.ts#L60) `// TODO: Revisit now that this code is in the 'expo' package.`
- 固定返回 [TypeScriptProjectPrerequisite.ts L80](../../../packages/@expo/cli/src/start/doctor/typescript/TypeScriptProjectPrerequisite.ts#L80) `() => null`
- 标记 [TypeScriptProjectPrerequisite.ts L130](../../../packages/@expo/cli/src/start/doctor/typescript/TypeScriptProjectPrerequisite.ts#L130) `// TODO(Bacon): Use 'everyMatch' since a bug causes 'anyMatch' to return inaccurate results when used multiple time`
- 标记 [KeyPressHandler.ts L58](../../../packages/@expo/cli/src/start/interface/KeyPressHandler.ts#L58) `// TODO: This might be here because of an old Node version.`
- 标记 [KeyPressHandler.ts L77](../../../packages/@expo/cli/src/start/interface/KeyPressHandler.ts#L77) `// TODO: This might be here because of an old Node version.`
- 标记 [interactiveActions.ts L205](../../../packages/@expo/cli/src/start/interface/interactiveActions.ts#L205) `// TODO: Maybe a "View Source" option to open code.`
- 标记 [startInterface.ts L87](../../../packages/@expo/cli/src/start/interface/startInterface.ts#L87) `// TODO: Is this the right place to do this?`
- 标记 [PlatformManager.ts L114](../../../packages/@expo/cli/src/start/platforms/PlatformManager.ts#L114) `// TODO: Expensive, we should only do this once.`
- 标记 [PlatformManager.ts L138](../../../packages/@expo/cli/src/start/platforms/PlatformManager.ts#L138) `// TODO: It's unclear why we do application id validation when opening with a URL`
- 标记 [AsyncNgrok.ts L85](../../../packages/@expo/cli/src/start/server/AsyncNgrok.ts#L85) `// TODO: Better error message.`
- 标记 [AsyncNgrok.ts L121](../../../packages/@expo/cli/src/start/server/AsyncNgrok.ts#L121) `// TODO(Bacon): Consider dropping the timeout functionality:`
- 标记 [BundlerDevServer.ts L133](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L133) `// TODO: Replace with custom scheme maybe...`
- 固定返回 [BundlerDevServer.ts L184](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L184) `public async waitForTypeScriptAsync(): Promise<boolean> {`
- 空方法 [BundlerDevServer.ts L190](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L190) `public async watchEnvironmentVariables(): Promise<void> {`
- 空方法 [BundlerDevServer.ts L209](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L209) `addListener() {},`
- 固定返回 [BundlerDevServer.ts L306](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L306) `public isTargetingNative() {`
- 标记 [BundlerDevServer.ts L390](../../../packages/@expo/cli/src/start/server/BundlerDevServer.ts#L390) `// TODO(@kitten): This should be created top-down rather than bottom up from implementors`
- 标记 [DevServerManager.ts L165](../../../packages/@expo/cli/src/start/server/DevServerManager.ts#L165) `// TODO(@kitten): Clean up mode switching better`
- 标记 [UrlCreator.ts L179](../../../packages/@expo/cli/src/start/server/UrlCreator.ts#L179) `// TODO: Drop REACT_NATIVE_PACKAGER_HOSTNAME`
- 标记 [UrlCreator.ts L212](../../../packages/@expo/cli/src/start/server/UrlCreator.ts#L212) `// TODO: Drop the undocumented env variables:`
- 标记 [getStaticRenderFunctions.ts L82](../../../packages/@expo/cli/src/start/server/getStaticRenderFunctions.ts#L82) `// TODO: Add back stack trace logic that hides traces from metro-runtime and other internal modules.`
- 标记 [getStaticRenderFunctions.ts L108](../../../packages/@expo/cli/src/start/server/getStaticRenderFunctions.ts#L108) `// TODO: When does this happen?`
- 标记 [MCP.ts L57](../../../packages/@expo/cli/src/start/server/mcp/MCP.ts#L57) `// TODO(@kitten): Move the Zod dependency and MCP schema construction into expo-mcp.`
- 标记 [MetroBundlerDevServer.ts L146](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L146) `// TODO(@kitten): We access this here to run server-side code bundled by metro`
- 标记 [MetroBundlerDevServer.ts L223](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L223) `// TODO(kitten): Merge the source map transformer in the future`
- 标记 [MetroBundlerDevServer.ts L333](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L333) `// TODO(@kitten): This isn't great, we shouldn't be needing to rely on files like this`
- 标记 [MetroBundlerDevServer.ts L626](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L626) `// TODO(@hassankhan): Revisit if we support request-less 'generateMetadata()' during SSG`
- 标记 [MetroBundlerDevServer.ts L819](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L819) `// TODO: hot should be a callback function for invalidating the related SSR module.`
- 标记 [MetroBundlerDevServer.ts L873](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L873) `// TODO: Possibly issues with using an absolute path here...`
- 标记 [MetroBundlerDevServer.ts L923](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L923) `// TODO(@kitten): We've flagged this way of "direct transpilation" for replacement, since it's hard to maintain`
- 标记 [MetroBundlerDevServer.ts L962](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L962) `// TODO: Possibly issues with using an absolute path here...`
- 标记 [MetroBundlerDevServer.ts L1045](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1045) `// TODO: Segment by module for splitting.`
- 标记 [MetroBundlerDevServer.ts L1064](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1064) `// TODO: The output keys should be in production format or use a lookup manifest.`
- 标记 [MetroBundlerDevServer.ts L1110](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1110) `// TODO: Check against all modules in the initial client bundles.`
- 标记 [MetroBundlerDevServer.ts L1187](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1187) `// TODO: Add a less leaky version of this across the framework with just [key, value] (module ID, chunk).`
- 标记 [MetroBundlerDevServer.ts L1371](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1371) `// TODO: Prevent this from becoming stale.`
- 标记 [MetroBundlerDevServer.ts L1438](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1438) `// TODO: Maybe put behind a flag for now?`
- 标记 [MetroBundlerDevServer.ts L1740](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1740) `// TODO(@kitten): This is highly inefficient. We shouldn't watch all changes to determine this`
- 标记 [MetroBundlerDevServer.ts L1837](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L1837) `// TODO: Cache the evaluated function.`
- 标记 [MetroBundlerDevServer.ts L2002](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L2002) `// TODO: When is this called?`
- 标记 [MetroBundlerDevServer.ts L2157](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L2157) `// TODO: Some bug in Metro/RSC causes this to break when changing imports in server components.`
- 标记 [MetroBundlerDevServer.ts L2249](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L2249) `// TODO(@kitten): This is incoherently typed. The target should be typed to accept this coherently`
- 标记 [MetroBundlerDevServer.ts L2254](../../../packages/@expo/cli/src/start/server/metro/MetroBundlerDevServer.ts#L2254) `// TODO(@kitten): Yearns for a refactor. The typings here were and are questionable`
- 固定返回 [TerminalReporter.ts L101](../../../packages/@expo/cli/src/start/server/metro/TerminalReporter.ts#L101) `shouldFilterClientLog(event: TerminalReportableEvent): boolean {`
- 固定返回 [TerminalReporter.ts L106](../../../packages/@expo/cli/src/start/server/metro/TerminalReporter.ts#L106) `shouldFilterBundleEvent(event: TerminalReportableEvent): boolean {`
- 空方法 [TerminalReporter.ts L111](../../../packages/@expo/cli/src/start/server/metro/TerminalReporter.ts#L111) `transformCacheReset(): void {}`
- 空方法 [TerminalReporter.ts L114](../../../packages/@expo/cli/src/start/server/metro/TerminalReporter.ts#L114) `dependencyGraphLoading(hasReducedPerformance: boolean): void {}`
- 空方法 [TerminalReporter.ts L122](../../../packages/@expo/cli/src/start/server/metro/TerminalReporter.ts#L122) `bundleBuildEnded(event: TerminalReportableEvent, duration: bigint | number): void {}`
- 标记 [createServerComponentsMiddleware.ts L45](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L45) `// TODO(@hassankhan): Rename this to 'createRscRenderer()'`
- 标记 [createServerComponentsMiddleware.ts L110](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L110) `// TODO: Revisit all error handling now that we do direct metro bundling...`
- 标记 [createServerComponentsMiddleware.ts L150](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L150) `// TODO: Support multiple entry points in a single split server bundle...`
- 标记 [createServerComponentsMiddleware.ts L448](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L448) `// TODO: Extract CSS Modules / Assets from the bundler process`
- 标记 [createServerComponentsMiddleware.ts L466](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L466) `// TODO: Extract CSS Modules / Assets from the bundler process`
- 标记 [createServerComponentsMiddleware.ts L571](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L571) `// TODO: When we add web SSR support, we need to extract CSS Modules / Assets from the bundler process to prevent F`
- 固定返回 [createServerComponentsMiddleware.ts L577](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L577) `const buildConfig = await getBuildConfig!(async () =>`
- 标记 [createServerComponentsMiddleware.ts L578](../../../packages/@expo/cli/src/start/server/metro/createServerComponentsMiddleware.ts#L578) `// TODO: Rework prefetching code to use Metro runtime.`
- 标记 [createServerRouteMiddleware.ts L68](../../../packages/@expo/cli/src/start/server/metro/createServerRouteMiddleware.ts#L68) `// TODO(@hassankhan): Invert the conditionals for an early return if no manifest if found`
- 标记 [createServerRouteMiddleware.ts L97](../../../packages/@expo/cli/src/start/server/metro/createServerRouteMiddleware.ts#L97) `// TODO: Redirect to 404 page`
- 标记 [createServerRouteMiddleware.ts L167](../../../packages/@expo/cli/src/start/server/metro/createServerRouteMiddleware.ts#L167) `// TODO(@krystofwoldrich): Can we show code snippet of the handler?`
- 标记 [createServerRouteMiddleware.ts L197](../../../packages/@expo/cli/src/start/server/metro/createServerRouteMiddleware.ts#L197) `// TODO(@kitten): Unify with MetroBundlerDevServer#exportExpoRouterApiRoutesAsync`
- 标记 [createServerRouteMiddleware.ts L240](../../../packages/@expo/cli/src/start/server/metro/createServerRouteMiddleware.ts#L240) `// TODO(@kitten): Unify with MetroBundlerDevServer#exportMiddlewareAsync`
- 固定返回 [MessageHandler.ts L26](../../../packages/@expo/cli/src/start/server/metro/debugging/MessageHandler.ts#L26) `isEnabled(): boolean {`
- 标记 [attachAtlas.ts L51](../../../packages/@expo/cli/src/start/server/metro/debugging/attachAtlas.ts#L51) `// TODO(@kitten): Atlas' typings don't match @expo/metro yet`
- 标记 [attachAtlas.ts L84](../../../packages/@expo/cli/src/start/server/metro/debugging/attachAtlas.ts#L84) `// TODO(@kitten): Atlas' typings don't match @expo/metro yet`
- 标记 [createDebugMiddleware.ts L27](../../../packages/@expo/cli/src/start/server/metro/debugging/createDebugMiddleware.ts#L27) `// TODO: check if this works with isolated modules`
- 标记 [createDebugMiddleware.ts L32](../../../packages/@expo/cli/src/start/server/metro/debugging/createDebugMiddleware.ts#L32) `// TODO: Check with cedric why this can be removed`
- 标记 [createDebugMiddleware.ts L38](../../../packages/@expo/cli/src/start/server/metro/debugging/createDebugMiddleware.ts#L38) `// TODO: Forward all events to the shared Metro log reporter. Do this when we have opinions on how all logs should `
- 标记 [externals.ts L13](../../../packages/@expo/cli/src/start/server/metro/externals.ts#L13) `// TODO(@kitten): When 'builtinModules' isn't present, we instead use the 'process.binding('natives')' internal`
- 标记 [fetchRouterManifest.ts L22](../../../packages/@expo/cli/src/start/server/metro/fetchRouterManifest.ts#L22) `// TODO: Simplify this now that we use Node.js directly, no need for the Metro bundler caching layer.`
- 标记 [instantiateMetro.ts L78](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L78) `// TODO(@kitten): We assign this here to run server-side code bundled by metro`
- 标记 [instantiateMetro.ts L256](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L256) `// TODO(@kitten): Add to config-types JSON schema`
- 标记 [instantiateMetro.ts L412](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L412) `// TODO(cedric): 'enhanceMiddleware' is deprecated, but is currently used to unify the middleware stacks`
- 标记 [instantiateMetro.ts L461](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L461) `// TODO(@kitten): Remove cast once '@expo/metro' is updated to a Metro version that supports the tls config`
- 标记 [instantiateMetro.ts L541](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L541) `// TODO(@kitten): Increase type-safety here`
- 标记 [instantiateMetro.ts L563](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L563) `// TODO: Add fallback for monorepo tests up until the fork is merged.`
- 标记 [instantiateMetro.ts L601](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L601) `// TODO(@kitten): Increase type-safety here`
- 标记 [instantiateMetro.ts L648](../../../packages/@expo/cli/src/start/server/metro/instantiateMetro.ts#L648) `// TODO: Fork the entire transform function so we can simply regex the file contents for keywords instead.`
- 标记 [LogBoxSymbolication.ts L22](../../../packages/@expo/cli/src/start/server/metro/log-box/LogBoxSymbolication.ts#L22) `// TODO: When React switched to using call stack frames,`
- 标记 [metroErrorInterface.ts L314](../../../packages/@expo/cli/src/start/server/metro/metroErrorInterface.ts#L314) `// TODO: We could reuse the pre-built DOM Log Box from @expo/log-box`
- 标记 [metroVirtualModules.ts L133](../../../packages/@expo/cli/src/start/server/metro/metroVirtualModules.ts#L133) `// TODO: Connect virtual modules to a specific context so they don't cross-bundles.`
- 标记 [metroWatchTypeScriptFiles.ts L41](../../../packages/@expo/cli/src/start/server/metro/metroWatchTypeScriptFiles.ts#L41) `// TODO(@kitten): Having both this and './waitForMetroToObserveTypeScriptFile.ts' is pointless`
- 标记 [metroWatchTypeScriptFiles.ts L44](../../../packages/@expo/cli/src/start/server/metro/metroWatchTypeScriptFiles.ts#L44) `// TODO(@kitten): This is highly inefficient. We shouldn't watch all changes to determine this`
- 标记 [metroWatchTypeScriptFiles.ts L48](../../../packages/@expo/cli/src/start/server/metro/metroWatchTypeScriptFiles.ts#L48) `// TODO(@kitten): This is incorrect since it won't cover everything and also duplicates 'configWatcher'`
- 标记 [resolveLoader.ts L12](../../../packages/@expo/cli/src/start/server/metro/resolveLoader.ts#L12) `// TODO(@hassankhan): Rename 'contextKey' property to 'page'`
- 标记 [router.ts L120](../../../packages/@expo/cli/src/start/server/metro/router.ts#L120) `// Used to emulate a context module, but way faster. TODO: May need to adjust the extensions to stay in sync with M`
- 标记 [serializeHtml.ts L110](../../../packages/@expo/cli/src/start/server/metro/serializeHtml.ts#L110) `// TODO: Mark dependencies of the HTML and include them to prevent waterfalls.`
- 标记 [serializeHtml.ts L119](../../../packages/@expo/cli/src/start/server/metro/serializeHtml.ts#L119) `// TODO: Handle module IDs like 'expo-router/build/views/Unmatched.js'`
- 标记 [waitForMetroToObserveTypeScriptFile.ts L22](../../../packages/@expo/cli/src/start/server/metro/waitForMetroToObserveTypeScriptFile.ts#L22) `// TODO(@kitten): This is highly inefficient. We shouldn't watch all changes to determine this`
- 标记 [withMetroErrorReportingResolver.ts L13](../../../packages/@expo/cli/src/start/server/metro/withMetroErrorReportingResolver.ts#L13) `// TODO: Do we need to expose this?`
- 标记 [withMetroMultiPlatform.ts L64](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L64) `// TODO(@kitten): Temporary internal override config for per-platform extensions`
- 固定返回 [withMetroMultiPlatform.ts L153](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L153) `: () => [];`
- 受限分支 [withMetroMultiPlatform.ts L177](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L177) `return 'try { global.$$require_external = typeof expo === "undefined" ? require : (moduleId) => { throw new Error('`
- 标记 [withMetroMultiPlatform.ts L191](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L191) `// TODO: This module is pretty big for a function that simply re-throws an error that doesn't need to be caught.`
- 标记 [withMetroMultiPlatform.ts L357](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L357) `// TODO: This is a hack to get resolveWeak working.`
- 标记 [withMetroMultiPlatform.ts L416](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L416) `// TODO: Windows doesn't support externals somehow.`
- 标记 [withMetroMultiPlatform.ts L452](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L452) `// TODO: Add more`
- 标记 [withMetroMultiPlatform.ts L582](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L582) `// TODO: Make this use require.resolveWeak again. Previously this was just resolving to the same path.`
- 标记 [withMetroMultiPlatform.ts L606](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L606) `// TODO(@kitten): Temporary workaround. Our externals logic here isn't generic and only works`
- 标记 [withMetroMultiPlatform.ts L674](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L674) `// TODO(@kitten): Compare against 'config.transformer.assetRegistryPath'`
- 标记 [withMetroMultiPlatform.ts L722](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L722) `// TODO: Reduce these as much as possible in the future.`
- 标记 [withMetroMultiPlatform.ts L729](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L729) `// TODO(@kitten): replace and abstract doResolve logic, since it's unsafe and inefficient`
- 标记 [withMetroMultiPlatform.ts L781](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L781) `// TODO(@ubax): Remove this rewrite once we published migration guide for library authors`
- 标记 [withMetroMultiPlatform.ts L878](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L878) `// TODO(@kitten): This can never resolve with isolated dependencies`
- 标记 [withMetroMultiPlatform.ts L1070](../../../packages/@expo/cli/src/start/server/metro/withMetroMultiPlatform.ts#L1070) `// TODO(@kitten): In the future we can instead use the 'onDemandFilesystem: 'UNSTABLE_ALLOW_ALL'' mode while issuin`
- 标记 [ExpoGoManifestHandlerMiddleware.ts L123](../../../packages/@expo/cli/src/start/server/middleware/ExpoGoManifestHandlerMiddleware.ts#L123) `// TODO(@kitten): Runtime-version resolution only reads ios/android config`
- 标记 [InterstitialPageMiddleware.ts L87](../../../packages/@expo/cli/src/start/server/middleware/InterstitialPageMiddleware.ts#L87) `// TODO(@kitten): Runtime-version resolution only reads ios/android config`
- 标记 [ManifestMiddleware.ts L156](../../../packages/@expo/cli/src/start/server/middleware/ManifestMiddleware.ts#L156) `// in the future (TODO) we should move this logic into a Webpack plugin and use`
- 标记 [ManifestMiddleware.ts L159](../../../packages/@expo/cli/src/start/server/middleware/ManifestMiddleware.ts#L159) `// // TODO: Move this into BundlerDevServer and read this info from self.`
- 标记 [createJsInspectorMiddleware.ts L15](../../../packages/@expo/cli/src/start/server/middleware/inspector/createJsInspectorMiddleware.ts#L15) `* @todo(cedric): delete this middleware once we fully swap over to the new React Native JS Inspector.`
- 标记 [metroOptions.ts L196](../../../packages/@expo/cli/src/start/server/middleware/metroOptions.ts#L196) `// TODO: Upstream support to Metro for passing custom serializer options.`
- 标记 [metroOptions.ts L260](../../../packages/@expo/cli/src/start/server/middleware/metroOptions.ts#L260) `// TODO(@kitten): See comments in MetroBundlerDevServer.ts; should all defaults be added and the logic`
- 标记 [metroOptions.ts L330](../../../packages/@expo/cli/src/start/server/middleware/metroOptions.ts#L330) `// TODO: Is this still needed?`
- 标记 [routes.ts L36](../../../packages/@expo/cli/src/start/server/type-generation/routes.ts#L36) `// TODO(@kitten): Remove indirection here. Unclear why it's needed`
- 标记 [routes.ts L75](../../../packages/@expo/cli/src/start/server/type-generation/routes.ts#L75) `* TODO(@marklawlor): In SDK53+ we should remove this check and always use the new method.`
- 标记 [routes.ts L252](../../../packages/@expo/cli/src/start/server/type-generation/routes.ts#L252) `* TODO: Version this code with 'expo-router' or version expo-router with '@expo/cli'.`
- 空方法 [WebpackBundlerDevServer.ts L51](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L51) `public async startTypeScriptServices(): Promise<void> {`
- 标记 [WebpackBundlerDevServer.ts L65](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L65) `// TODO(EvanBacon): Custom Webpack overlay.`
- 固定返回 [WebpackBundlerDevServer.ts L81](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L81) `isTargetingNative(): boolean {`
- 受限分支 [WebpackBundlerDevServer.ts L93](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L93) `throw new CommandError('NO_PORT_FOUND', 'Port ${defaultPort} not available.');`
- 标记 [WebpackBundlerDevServer.ts L221](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L221) `// TODO(@kitten): Why is this not using the URL creator?`
- 标记 [WebpackBundlerDevServer.ts L256](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L256) `// TODO: Use a new loader in Webpack config...`
- 空方法 [WebpackBundlerDevServer.ts L258](../../../packages/@expo/cli/src/start/server/webpack/WebpackBundlerDevServer.ts#L258) `info() {},`
- 标记 [formatWebpackMessages.ts L41](../../../packages/@expo/cli/src/start/server/webpack/formatWebpackMessages.ts#L41) `// TODO: move this to our ESLint formatter?`
- 标记 [resolveFromProject.ts L7](../../../packages/@expo/cli/src/start/server/webpack/resolveFromProject.ts#L7) `// TODO: Maybe combine with AsyncResolver?`
- 标记 [tls.ts L10](../../../packages/@expo/cli/src/start/server/webpack/tls.ts#L10) `// TODO: Move to doctor as a prereq.`
- 空方法 [startAsync.ts L99](../../../packages/@expo/cli/src/start/startAsync.ts#L99) `SimulatorAppPrerequisite.instance.assertAsync().catch(() => {`
- 标记 [cocoapods.ts L34](../../../packages/@expo/cli/src/utils/cocoapods.ts#L34) `// TODO: Maybe comparing lock files would be better...`
- 固定返回 [cocoapods.ts L116](../../../packages/@expo/cli/src/utils/cocoapods.ts#L116) `await hasPackageJsonDependencyListChangedAsync(projectRoot).catch(() => null);`
- 标记 [cocoapods.ts L147](../../../packages/@expo/cli/src/utils/cocoapods.ts#L147) `// TODO: Same process but with app.config changes + default plugins.`
- 标记 [codesigning.ts L375](../../../packages/@expo/cli/src/utils/codesigning.ts#L375) `// TODO(wschurman): maybe move to @expo/code-signing-certificates`
- 标记 [codesigning.ts L385](../../../packages/@expo/cli/src/utils/codesigning.ts#L385) `// TODO(wschurman): maybe do more validation, like validation of projectID and scopeKey within eas certificate exte`
- 固定返回 [dir.ts L21](../../../packages/@expo/cli/src/utils/dir.ts#L21) `return (await fs.promises.stat(file).catch(() => null))?.isDirectory() ?? false;`
- 固定返回 [dir.ts L25](../../../packages/@expo/cli/src/utils/dir.ts#L25) `return (await fs.promises.stat(file).catch(() => null))?.isFile() ?? false;`
- 标记 [env.ts L7](../../../packages/@expo/cli/src/utils/env.ts#L7) `// TODO: EXPO_CLI_USERNAME, EXPO_CLI_PASSWORD`
- 标记 [env.ts L25](../../../packages/@expo/cli/src/utils/env.ts#L25) `/** Enable the beta version of Expo (TODO: Should this just be in the beta version of expo releases?) */`
- 标记 [errors.ts L80](../../../packages/@expo/cli/src/utils/errors.ts#L80) `super('Unimplemented');`
- 标记 [mergeGitIgnorePaths.ts L76](../../../packages/@expo/cli/src/utils/mergeGitIgnorePaths.ts#L76) `// TODO: We could in theory check that the contents we're removing match the hash used in the header,`
- 标记 [nodeEnv.ts L8](../../../packages/@expo/cli/src/utils/nodeEnv.ts#L8) `// TODO(@kitten): We assign this here to run server-side code bundled by metro`
- 标记 [nodeModules.ts L13](../../../packages/@expo/cli/src/utils/nodeModules.ts#L13) `// TODO: this is substantially slower, we should find a better alternative to ensuring the modules are installed.`
- 标记 [port.ts L66](../../../packages/@expo/cli/src/utils/port.ts#L66) `// TODO(Bacon): Revisit after all start and run code is merged.`
- 标记 [port.ts L128](../../../packages/@expo/cli/src/utils/port.ts#L128) `// TODO(Bacon): Revisit after all start and run code is merged.`
- 标记 [progress.ts L26](../../../packages/@expo/cli/src/utils/progress.ts#L26) `// TODO(@kitten): This was a spread-passthrough since this code was added, but typings indicate`
- 标记 [scheme.ts L34](../../../packages/@expo/cli/src/utils/scheme.ts#L34) `// TODO: Revisit and test after run code is merged.`
- 标记 [scheme.ts L54](../../../packages/@expo/cli/src/utils/scheme.ts#L54) `// TODO: Revisit and test after run code is merged.`
- 标记 [scheme.ts L69](../../../packages/@expo/cli/src/utils/scheme.ts#L69) `// TODO: Revisit and test after run code is merged.`
- 标记 [scheme.ts L84](../../../packages/@expo/cli/src/utils/scheme.ts#L84) `// TODO: Revisit and test after run code is merged.`
- 固定返回 [tar.ts L122](../../../packages/@expo/cli/src/utils/tar.ts#L122) `const stat = await fs.promises.lstat(target).catch(() => null);`
- 空方法 [FetchClient.ts L126](../../../packages/@expo/cli/src/utils/telemetry/clients/FetchClient.ts#L126) `() => {},`
- 空方法 [FetchClient.ts L127](../../../packages/@expo/cli/src/utils/telemetry/clients/FetchClient.ts#L127) `() => {}`
- 标记 [validateApplicationId.ts L12](../../../packages/@expo/cli/src/utils/validateApplicationId.ts#L12) `// TODO: Adjust to indicate that the bundle identifier must start with a letter, period, or hyphen.`

### @expo/config-plugins

- 标记 [Plugin.types.ts L64](../../../packages/@expo/config-plugins/src/Plugin.types.ts#L64) `// TODO: Migrate ProjectConfig to using expo instead if exp`
- 标记 [index.ts L14](../../../packages/@expo/config-plugins/src/index.ts#L14) `// TODO: Remove`
- 固定返回 [harmony-plugins.ts L51](../../../packages/@expo/config-plugins/src/plugins/harmony-plugins.ts#L51) `getFilePath: () => '',`
- 空方法 [harmony-plugins.ts L53](../../../packages/@expo/config-plugins/src/plugins/harmony-plugins.ts#L53) `write: () => {},`
- 标记 [withAndroidBaseMods.ts L18](../../../packages/@expo/config-plugins/src/plugins/withAndroidBaseMods.ts#L18) `// TODO: Read from remote template when possible`
- 固定返回 [withAndroidBaseMods.ts L90](../../../packages/@expo/config-plugins/src/plugins/withAndroidBaseMods.ts#L90) `getFilePath() {`
- 空方法 [withAndroidBaseMods.ts L96](../../../packages/@expo/config-plugins/src/plugins/withAndroidBaseMods.ts#L96) `async write() {},`
- 固定返回 [withAndroidBaseMods.ts L99](../../../packages/@expo/config-plugins/src/plugins/withAndroidBaseMods.ts#L99) `getFilePath() {`
- 空方法 [withAndroidBaseMods.ts L105](../../../packages/@expo/config-plugins/src/plugins/withAndroidBaseMods.ts#L105) `async write() {},`
- 固定返回 [withIosBaseMods.ts L26](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L26) `function getEntitlementsPlistTemplate() {`
- 标记 [withIosBaseMods.ts L27](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L27) `// TODO: Fetch the versioned template file if possible`
- 标记 [withIosBaseMods.ts L32](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L32) `// TODO: Fetch the versioned template file if possible`
- 固定返回 [withIosBaseMods.ts L61](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L61) `getFilePath() {`
- 固定返回 [withIosBaseMods.ts L64](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L64) `async read() {`
- 空方法 [withIosBaseMods.ts L67](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L67) `async write() {},`
- 固定返回 [withIosBaseMods.ts L70](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L70) `getFilePath() {`
- 固定返回 [withIosBaseMods.ts L73](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L73) `async read() {`
- 空方法 [withIosBaseMods.ts L76](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L76) `async write() {},`
- 标记 [withIosBaseMods.ts L81](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L81) `// TODO: Get application AppDelegate file from pbxproj.`
- 标记 [withIosBaseMods.ts L177](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L177) `// TODO: Remove this in favor of just overwriting the Info.plist with the Expo object. This will enable people to a`
- 标记 [withIosBaseMods.ts L254](../../../packages/@expo/config-plugins/src/plugins/withIosBaseMods.ts#L254) `// TODO: Remove this in favor of just overwriting the .entitlements with the Expo object. This will enable people t`
- 标记 [withStaticPlugin.ts L116](../../../packages/@expo/config-plugins/src/plugins/withStaticPlugin.ts#L116) `// TODO: Maybe allow for 'PluginError's to be thrown so external plugins can assert invalid options.`
- 受限分支 [XML.ts L45](../../../packages/@expo/config-plugins/src/utils/XML.ts#L45) `throw new Error('Empty string resource not supported: ${JSON.stringify(string)}');`
- 标记 [generateCode.ts L105](../../../packages/@expo/config-plugins/src/utils/generateCode.ts#L105) `// TODO: We could in theory check that the contents we're removing match the hash used in the header,`
- 受限分支 [matchBrackets.ts L70](../../../packages/@expo/config-plugins/src/utils/matchBrackets.ts#L70) `throw new Error('Unsupported bracket - ${bracket}');`
- 标记 [plugin-resolver.ts L65](../../../packages/@expo/config-plugins/src/utils/plugin-resolver.ts#L65) `// TODO: Test windows`

### @expo/config

- 标记 [Config.ts L110](../../../packages/@expo/config/src/Config.ts#L110) `// TODO(@kitten): Update when XDL schema is modified`
- 标记 [Config.ts L576](../../../packages/@expo/config/src/Config.ts#L576) `// TODO(@kitten): Remove once platforms are updated in XDL schema`
- 标记 [Config.ts L631](../../../packages/@expo/config/src/Config.ts#L631) `// TODO: Drop this`
- 标记 [Serialize.ts L7](../../../packages/@expo/config/src/Serialize.ts#L7) `// TODO: Bacon: Should we support async methods?`
- 标记 [getConfig.ts L32](../../../packages/@expo/config/src/getConfig.ts#L32) `// TODO: It seems this is only thrown if the file cannot be found (which may never happen).`
- 标记 [paths.ts L72](../../../packages/@expo/config/src/paths/paths.ts#L72) `// TODO(Bacon): We may want to do a check against './App' and 'expo' in the 'package.json' 'dependencies' as we can`
- 标记 [paths.ts L141](../../../packages/@expo/config/src/paths/paths.ts#L141) `// TODO: Move to internals`
- 标记 [paths.ts L202](../../../packages/@expo/config/src/paths/paths.ts#L202) `// TODO: Move to internals`
- 标记 [withConfigPlugins.ts L13](../../../packages/@expo/config/src/plugins/withConfigPlugins.ts#L13) `// @ts-ignore: plugins not on config type yet -- TODO`
- 标记 [withConfigPlugins.ts L19](../../../packages/@expo/config/src/plugins/withConfigPlugins.ts#L19) `// @ts-ignore: TODO: add plugins to the config schema`

### @expo/devtools

- 受限分支 [MessageFramePacker.ts L145](../../../packages/@expo/devtools/src/MessageFramePacker.ts#L145) `throw new Error('Blob is not supported in this callsite.');`
- 受限分支 [MessageFramePacker.ts L213](../../../packages/@expo/devtools/src/MessageFramePacker.ts#L213) `throw new Error('Unsupported payload type');`
- 受限分支 [MessageFramePacker.ts L235](../../../packages/@expo/devtools/src/MessageFramePacker.ts#L235) `throw new Error('Unsupported payload type');`
- 空方法 [WebSocketWithReconnect.ts L90](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L90) `this.onReconnect = options?.onReconnect ?? (() => {});`
- 空方法 [WebSocketWithReconnect.ts L259](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L259) `ws.onerror = () => {};`
- 受限分支 [WebSocketWithReconnect.ts L317](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L317) `throw new Error('Unsupported legacy property, use addEventListener instead');`
- 受限分支 [WebSocketWithReconnect.ts L321](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L321) `throw new Error('Unsupported legacy property, use addEventListener instead');`
- 受限分支 [WebSocketWithReconnect.ts L325](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L325) `throw new Error('Unsupported legacy property, use addEventListener instead');`
- 受限分支 [WebSocketWithReconnect.ts L329](../../../packages/@expo/devtools/src/WebSocketWithReconnect.ts#L329) `throw new Error('Unsupported legacy property, use addEventListener instead');`

### @expo/dom-webview

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-dom-webview/cases/F-01-002.tsx)、[F-01-003](../../../apps/expo-example/src/expo-dom-webview/cases/F-01-003.tsx)、[F-01-004](../../../apps/expo-example/src/expo-dom-webview/cases/F-01-004.tsx)、[F-02-001](../../../apps/expo-example/src/expo-dom-webview/cases/F-02-001.tsx)、[F-02-002](../../../apps/expo-example/src/expo-dom-webview/cases/F-02-002.tsx)、[F-02-003](../../../apps/expo-example/src/expo-dom-webview/cases/F-02-003.tsx)


### @expo/fingerprint

- 固定返回 [ProjectWorkflow.ts L200](../../../packages/@expo/fingerprint/overlay/src/ProjectWorkflow.ts#L200) `.catch(() => []);`

### @expo/image-utils

- 标记 [Image.ts L40](../../../packages/@expo/image-utils/src/Image.ts#L40) `// TODO: support setting border radius with Jimp. Currently only support making the image a circle`
- 标记 [Image.ts L190](../../../packages/@expo/image-utils/src/Image.ts#L190) `// TODO: support setting border radius with Jimp. Currently only support making the image a circle`
- 标记 [Image.ts L200](../../../packages/@expo/image-utils/src/Image.ts#L200) `// TODO(cedric): this background color has to be defined for Sharp, but it's optionally typed here`
- 受限分支 [jimp.ts L60](../../../packages/@expo/image-utils/src/jimp.ts#L60) `throw new Error('The operation: '${command.operation}' is not supported with Jimp');`
- 受限分支 [jimp.ts L171](../../../packages/@expo/image-utils/src/jimp.ts#L171) `new Error( 'Unsupported fit: ${fit}. Supported values are 'cover' or 'contain' when using Jimp' )`
- 受限分支 [jimp.ts L233](../../../packages/@expo/image-utils/src/jimp.ts#L233) `throw new Error('Position: '${position}' is not supported');`
- 受限分支 [sharp.ts L184](../../../packages/@expo/image-utils/src/sharp.ts#L184) `new Error( 'Global instance of sharp-cli cannot be retrieved because sharp-cli has been disabled with the environme`

### @expo/json-file

- 标记 [JsonFile.ts L323](../../../packages/@expo/json-file/src/JsonFile.ts#L323) `// TODO: Consider implementing some kind of locking mechanism, but`
- 标记 [JsonFile.ts L335](../../../packages/@expo/json-file/src/JsonFile.ts#L335) `// TODO: Consider implementing some kind of locking mechanism, but`

### @expo/log-box

待核验用例　[F-01-002](../../../apps/expo-example/src/expo-log-box/cases/F-01-002.tsx)、[F-02-001](../../../apps/expo-example/src/expo-log-box/cases/F-02-001.tsx)


### @expo/metro-config

- 标记 [ExpoMetroConfig.ts L76](../../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L76) `// TODO(@kitten): Switch to '@expo/require-utils' / assess manual require.resolve`
- 标记 [ExpoMetroConfig.ts L107](../../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L107) `// TODO(@kitten): MixedOutput needs to be upcast, but 'data' isn't defined in 'JSFile'?`
- 标记 [ExpoMetroConfig.ts L183](../../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L183) `// TODO: We may want a hashed version for production builds in the future.`
- 空方法 [ExpoMetroConfig.ts L324](../../../packages/@expo/metro-config/src/ExpoMetroConfig.ts#L324) `update() {`
- 标记 [babel-transformer.ts L128](../../../packages/@expo/metro-config/src/babel-transformer.ts#L128) `// TODO(@kitten): Removed and the default; The 'hot' parameter is now force-enabled in Metro`
- 标记 [babel-transformer.ts L144](../../../packages/@expo/metro-config/src/babel-transformer.ts#L144) `// TODO: Remove this in the future when compiler is on by default.`
- 固定返回 [binary-file-store.ts L18](../../../packages/@expo/metro-config/src/binary-file-store.ts#L18) `return Promise.all(tasks).then(() => undefined);`
- 空方法 [binary-file-store.ts L64](../../../packages/@expo/metro-config/src/binary-file-store.ts#L64) `fs.promises.unlink(filePath).catch(() => {});`
- 空方法 [binary-file-store.ts L96](../../../packages/@expo/metro-config/src/binary-file-store.ts#L96) `if (!renamed) await fs.promises.unlink(targetTemp).catch(() => {});`
- 空方法 [msgpackr.ts L1030](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1030) `currentExtensions[0] = () => {}; // notepack defines extension 0 to mean undefined, so use that as the default here`
- 受限分支 [msgpackr.ts L1078](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1078) `new Error('Structured clone extension is disabled')`
- 标记 [msgpackr.ts L1084](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1084) `// TODO: handle any other types that can cycle and make the code more robust if there are other extensions`
- 受限分支 [msgpackr.ts L1115](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1115) `new Error('Structured clone extension is disabled')`
- 标记 [msgpackr.ts L1189](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1189) `// TODO: We may need to revisit this if we do more external calls to user code (since it could be slow)`
- 标记 [msgpackr.ts L1344](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1344) `//if (maxSharedStructures <= 32 && structures.sharedLength > 32) // TODO: could support this, but would need to upd`
- 标记 [msgpackr.ts L1439](../../../packages/@expo/metro-config/src/binary-file-store/vendor/msgpackr.ts#L1439) `if (!encodingError) { // TODO: If there is an encoding error, should make the structures as uninitialized so they g`
- 标记 [loadBabelConfig.ts L73](../../../packages/@expo/metro-config/src/loadBabelConfig.ts#L73) `// TODO(@kitten): Temporary, since our E2E tests don't use monorepo`
- 标记 [rewriteRequestUrl.ts L73](../../../packages/@expo/metro-config/src/rewriteRequestUrl.ts#L73) `// TODO: Maybe this function could be memoized in some capacity?`
- 标记 [environmentVariableSerializerPlugin.ts L64](../../../packages/@expo/metro-config/src/serializer/environmentVariableSerializerPlugin.ts#L64) `// TODO: The module output type should be upcast`
- 标记 [environmentVariableSerializerPlugin.ts L104](../../../packages/@expo/metro-config/src/serializer/environmentVariableSerializerPlugin.ts#L104) `// TODO: The module type should be upcast`
- 受限分支 [exportHermes.ts L56](../../../packages/@expo/metro-config/src/serializer/exportHermes.ts#L56) `throw new Error('Unsupported host platform for Hermes compiler: ${os.platform()}');`
- 标记 [js.ts L99](../../../packages/@expo/metro-config/src/serializer/fork/js.ts#L99) `// TODO: Only include path if the target is not in the bundle`
- 标记 [js.ts L119](../../../packages/@expo/metro-config/src/serializer/fork/js.ts#L119) `// TODO: This is not the proper Metro URL encoding of a file path`
- 固定返回 [processModules.ts L16](../../../packages/@expo/metro-config/src/serializer/fork/processModules.ts#L16) `filter = () => true,`
- 标记 [getCssDeps.ts L78](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L78) `// TODO(@hassankhan): We should be able to remove this when we remove the static renderer`
- 标记 [getCssDeps.ts L79](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L79) `// TODO: How can we do this for local css imports?`
- 标记 [getCssDeps.ts L84](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L84) `// TODO: supports attribute`
- 标记 [getCssDeps.ts L157](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L157) `// TODO(@hassankhan): Move this function into its own file`
- 标记 [getCssDeps.ts L159](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L159) `// TODO(@kitten): As of metro@0.83.2 but maybe before, this does not look correct. Encoding has changed, see: https`
- 标记 [getCssDeps.ts L165](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L165) `// TODO(@hassankhan): Move this function into its own file`
- 标记 [getCssDeps.ts L166](../../../packages/@expo/metro-config/src/serializer/getCssDeps.ts#L166) `// TODO(@hassankhan): Investigate why we don't always pass the filename with extension here`
- 标记 [hermesArtifacts.ts L38](../../../packages/@expo/metro-config/src/serializer/hermesArtifacts.ts#L38) `// TODO: Maybe allow prod + no minify.`
- 标记 [hermesArtifacts.ts L43](../../../packages/@expo/metro-config/src/serializer/hermesArtifacts.ts#L43) `// TODO: Unclear if we should add multiple assets, link the assets, or mutate the first asset.`
- 标记 [hermesArtifacts.ts L44](../../../packages/@expo/metro-config/src/serializer/hermesArtifacts.ts#L44) `// @ts-expect-error: TODO`
- 标记 [serializeChunks.ts L101](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L101) `// TODO(@kitten): We know that the returned 'entryChunks' should only have a single value`
- 标记 [serializeChunks.ts L122](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L122) `// TODO(@kitten): unclear why 'isExporting' is hardcoded below`
- 标记 [serializeChunks.ts L132](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L132) `// TODO: Can this be anything besides true?`
- 标记 [serializeChunks.ts L145](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L145) `// TODO: Convert to serial assets`
- 标记 [serializeChunks.ts L146](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L146) `// TODO: Disable this call dynamically in development since assets are fetched differently.`
- 标记 [serializeChunks.ts L236](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L236) `// TODO: Disable all debugId steps when a dev server is enabled. This is an export-only feature.`
- 标记 [serializeChunks.ts L457](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L457) `// TODO: Move HTML serializing closer to this code so we can reduce passing this much data around.`
- 标记 [serializeChunks.ts L489](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L489) `// TODO: Make this user-configurable.`
- 标记 [serializeChunks.ts L505](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L505) `// TODO: We may not need to set 'debugId' on the bundler sourcemap when`
- 标记 [serializeChunks.ts L538](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L538) `// TODO: Revisit.`
- 标记 [serializeChunks.ts L539](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L539) `// TODO: There could be an issue with having the serializer for export:embed output hermes since the native scripts`
- 标记 [serializeChunks.ts L585](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L585) `// TODO: This is a mess. This needs to be properly typed`
- 标记 [serializeChunks.ts L617](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L617) `// TODO(@kitten): The recursion is starting to hurt clarity here a bit`
- 标记 [serializeChunks.ts L767](../../../packages/@expo/metro-config/src/serializer/serializeChunks.ts#L767) `// TODO: Optimize this pass more.`
- 标记 [sideEffects.ts L95](../../../packages/@expo/metro-config/src/serializer/sideEffects.ts#L95) `// TODO: Split out and unit test.`
- 固定返回 [sourceMap.ts L396](../../../packages/@expo/metro-config/src/serializer/sourceMap.ts#L396) `composed = remap(input, () => null);`
- 固定返回 [sourceMap.ts L417](../../../packages/@expo/metro-config/src/serializer/sourceMap.ts#L417) `composed = remap(input, () => null);`
- 标记 [treeShakeSerializerPlugin.ts L77](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L77) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L196](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L196) `// TODO: Move this to the transformer and combine with collect dependencies.`
- 标记 [treeShakeSerializerPlugin.ts L197](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L197) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L247](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L247) `// TODO: Handle circular dependencies.`
- 标记 [treeShakeSerializerPlugin.ts L338](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L338) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L377](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L377) `// TODO: Update deps`
- 标记 [treeShakeSerializerPlugin.ts L411](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L411) `// TODO: Might need to clean up the multi-dep tracking, e.g. importInstance.data.data.locs.pop();`
- 标记 [treeShakeSerializerPlugin.ts L534](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L534) `// TODO: Get the exact instance of the import. This help with more readable errors when import was not counted.`
- 标记 [treeShakeSerializerPlugin.ts L576](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L576) `// TODO: Output type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L655](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L655) `// TODO: Update source maps`
- 标记 [treeShakeSerializerPlugin.ts L691](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L691) `// TODO: Update source maps`
- 标记 [treeShakeSerializerPlugin.ts L723](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L723) `// TODO: Update source maps`
- 标记 [treeShakeSerializerPlugin.ts L749](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L749) `// TODO: Update source maps`
- 标记 [treeShakeSerializerPlugin.ts L760](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L760) `// TODO: Do this better with a tracked removal of the import rather than a full reparse.`
- 标记 [treeShakeSerializerPlugin.ts L761](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L761) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L828](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L828) `// TODO: This doesn't account for 'import {} from './foo''`
- 标记 [treeShakeSerializerPlugin.ts L877](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L877) `// TODO: Update source maps`
- 标记 [treeShakeSerializerPlugin.ts L894](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L894) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L900](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L900) `// TODO: Do this better with a tracked removal of the import rather than a full reparse.`
- 标记 [treeShakeSerializerPlugin.ts L901](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L901) `// TODO: Module type should be properly upcast`
- 标记 [treeShakeSerializerPlugin.ts L950](../../../packages/@expo/metro-config/src/serializer/treeShakeSerializerPlugin.ts#L950) `// TODO: Output should be upcast`
- 标记 [withExpoSerializers.ts L112](../../../packages/@expo/metro-config/src/serializer/withExpoSerializers.ts#L112) `// @ts-expect-error TODO(cedric): it's a read only property, but we can actually write it`
- 标记 [withExpoSerializers.ts L114](../../../packages/@expo/metro-config/src/serializer/withExpoSerializers.ts#L114) `// @ts-expect-error TODO(cedric): it's a read only property, but we can actually write it`
- 标记 [withExpoSerializers.ts L134](../../../packages/@expo/metro-config/src/serializer/withExpoSerializers.ts#L134) `// TODO: This is a temporary solution until we've converged on using the new serializer everywhere.`
- 标记 [withExpoSerializers.ts L163](../../../packages/@expo/metro-config/src/serializer/withExpoSerializers.ts#L163) `// TODO: Perform this cheaper.`
- 标记 [withExpoSerializers.ts L420](../../../packages/@expo/metro-config/src/serializer/withExpoSerializers.ts#L420) `// TODO: Module type should be upcast`
- 受限分支 [importExportStatic.ts L266](../../../packages/@expo/metro-config/src/transform-plugins/importExportStatic.ts#L266) `throw path.buildCodeFrameError('Module string names are not supported');`
- 标记 [asset-transformer.ts L28](../../../packages/@expo/metro-config/src/transform-worker/asset-transformer.ts#L28) `// TODO: Make react-native Image and expo-image server components that can simplify the asset before passing to the`
- 标记 [collect-dependencies.ts L404](../../../packages/@expo/metro-config/src/transform-worker/collect-dependencies.ts#L404) `// TODO: Handle 'new RegExp(...)' -- 'argNode.type === 'NewExpression''`
- 受限分支 [collect-dependencies.ts L452](../../../packages/@expo/metro-config/src/transform-worker/collect-dependencies.ts#L452) `new InvalidRequireCallError( path, 'require.context "${mode}" mode is not supported. Expected one of: sync, eager, `
- 标记 [css-modules.ts L28](../../../packages/@expo/metro-config/src/transform-worker/css-modules.ts#L28) `// TODO: Add bundling to resolve imports`
- 标记 [getAssets.ts L130](../../../packages/@expo/metro-config/src/transform-worker/getAssets.ts#L130) `// TODO: Prevent one multi-res image from updating the hash in all images.`
- 标记 [metro-transform-worker.ts L241](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L241) `// TODO: Only enable this during reconciling.`
- 标记 [metro-transform-worker.ts L271](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L271) `// TODO: This MUST be run even though no plugins are added, otherwise the babel runtime generators are broken.`
- 标记 [metro-transform-worker.ts L458](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L458) `// TODO: Replace this with a cheaper transform that doesn't require AST.`
- 标记 [metro-transform-worker.ts L465](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L465) `// TODO: This config is optional to allow its introduction in a minor`
- 标记 [metro-transform-worker.ts L486](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L486) `// TODO: If the module wrapping is disabled then the normalize function needs to change to account for not being in`
- 标记 [metro-transform-worker.ts L589](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L589) `// TODO(@kitten): Check why 'reactCompilerFlag === true' is checked below`
- 标记 [metro-transform-worker.ts L621](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L621) `// TODO: Add web asset hashing in production.`
- 标记 [metro-transform-worker.ts L655](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L655) `// TODO(@kitten): Check why 'reactCompilerFlag === true' is checked below`
- 标记 [metro-transform-worker.ts L665](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L665) `// TODO: Add a babel plugin which returns if the module has commonjs, and if so, disable all tree shaking optimizat`
- 标记 [metro-transform-worker.ts L842](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L842) `// TODO(@kitten): We can now tie this into '@expo/metro', which could also simply export a static version export`
- 空方法 [metro-transform-worker.ts L891](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L891) `transformSyncRequire: (path) => {},`
- 空方法 [metro-transform-worker.ts L892](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L892) `transformImportMaybeSyncCall: () => {},`
- 标记 [metro-transform-worker.ts L894](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L894) `// TODO: Prevent extraneous includes of the async require for normal imports.`
- 空方法 [metro-transform-worker.ts L912](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L912) `transformPrefetch: () => {},`
- 空方法 [metro-transform-worker.ts L913](../../../packages/@expo/metro-config/src/transform-worker/metro-transform-worker.ts#L913) `transformIllegalDynamicRequire: () => {},`
- 标记 [postcss.ts L279](../../../packages/@expo/metro-config/src/transform-worker/postcss.ts#L279) `// TODO: Maybe recurse plugins and add versions to the hash in the future.`
- 标记 [sass.ts L5](../../../packages/@expo/metro-config/src/transform-worker/sass.ts#L5) `// TODO(@kitten): Add optional peer for 'sass' instead`
- 标记 [transform-worker.ts L68](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L68) `// TODO: Find some method to do this without invalidating the cache between different DOM components.`
- 标记 [transform-worker.ts L115](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L115) `// TODO: Ensure this works with windows.`
- 受限分支 [transform-worker.ts L199](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L199) `throw new Error(\'Attempting to access internal environment variable "\${key}" is not supported in production bundl`
- 标记 [transform-worker.ts L223](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L223) `// TODO: Native CSS Modules`
- 标记 [transform-worker.ts L239](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L239) `// TODO: When native has CSS support, this will need to move higher up.`
- 标记 [transform-worker.ts L297](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L297) `// TODO: Add full CSS bundling support to Metro.`
- 标记 [transform-worker.ts L365](../../../packages/@expo/metro-config/src/transform-worker/transform-worker.ts#L365) `* - TODO: Tailwind CSS on web.`

### @expo/metro-file-map

- 固定返回 [Watcher.ts L138](../../../packages/@expo/metro-file-map/src/Watcher.ts#L138) `return () => false;`
- 标记 [Watcher.ts L273](../../../packages/@expo/metro-file-map/src/Watcher.ts#L273) `'Watchman. Watchman recrawls are not implemented.'`
- 空方法 [Watcher.ts L358](../../../packages/@expo/metro-file-map/src/Watcher.ts#L358) `creationPromise.then(() => fs.promises.unlink(healthCheckPath).catch(() => {}));`
- 标记 [index.ts L172](../../../packages/@expo/metro-file-map/src/crawlers/node/index.ts#L172) `// TODO: Use AbortSignal.reason directly when Flow supports it`
- 标记 [index.ts L84](../../../packages/@expo/metro-file-map/src/crawlers/watchman/index.ts#L84) `// TODO: Fix to use fb-watchman types`
- 固定返回 [index.ts L386](../../../packages/@expo/metro-file-map/src/index.ts#L386) `ignore: ignorePattern ? (filePath) => ignorePattern.test(filePath) : () => false,`
- 固定返回 [index.ts L526](../../../packages/@expo/metro-file-map/src/index.ts#L526) `return () => false;`
- 固定返回 [index.ts L675](../../../packages/@expo/metro-file-map/src/index.ts#L675) `dataIdx != null ? (metadata) => metadata[dataIdx] : () => null`
- 固定返回 [index.ts L788](../../../packages/@expo/metro-file-map/src/index.ts#L788) `dataIdx != null ? (metadata) => metadata[dataIdx] : () => null`
- 标记 [index.ts L845](../../../packages/@expo/metro-file-map/src/index.ts#L845) `// TODO(@kitten): Can be dropped, assuming that regexes aren't violating constraints`
- 标记 [index.ts L1050](../../../packages/@expo/metro-file-map/src/index.ts#L1050) `// TODO: Advise people to either install Watchman or set`
- 标记 [index.ts L1082](../../../packages/@expo/metro-file-map/src/index.ts#L1082) `// TODO: Replace with it.map() from Node 22+`
- 空方法 [FileProcessor.ts L206](../../../packages/@expo/metro-file-map/src/lib/FileProcessor.ts#L206) `end: async () => {},`
- 空方法 [FileProcessor.ts L235](../../../packages/@expo/metro-file-map/src/lib/FileProcessor.ts#L235) `async end(): Promise<void> {}`
- 受限分支 [checkWatchmanCapabilities.ts L27](../../../packages/@expo/metro-file-map/src/lib/checkWatchmanCapabilities.ts#L27) `throw new Error('Watchman is not installed or not available on PATH');`
- 空方法 [FileDataPlugin.ts L53](../../../packages/@expo/metro-file-map/src/plugins/FileDataPlugin.ts#L53) `onChanged(_changes: ReadonlyFileSystemChanges<PerFileData | undefined | null>): void {}`
- 空方法 [FileDataPlugin.ts L55](../../../packages/@expo/metro-file-map/src/plugins/FileDataPlugin.ts#L55) `assertValid(): void {}`
- 固定返回 [FileDataPlugin.ts L57](../../../packages/@expo/metro-file-map/src/plugins/FileDataPlugin.ts#L57) `getSerializableSnapshot(): null {`
- 固定返回 [HastePlugin.ts L104](../../../packages/@expo/metro-file-map/src/plugins/HastePlugin.ts#L104) `getSerializableSnapshot(): null {`
- 固定返回 [MockPlugin.ts L195](../../../packages/@expo/metro-file-map/src/plugins/MockPlugin.ts#L195) `getWorker(): FileMapPluginWorker | undefined | null {`
- 空方法 [AbstractWatcher.ts L63](../../../packages/@expo/metro-file-map/src/watchers/AbstractWatcher.ts#L63) `async startWatching(): Promise<void> {`
- 固定返回 [AbstractWatcher.ts L82](../../../packages/@expo/metro-file-map/src/watchers/AbstractWatcher.ts#L82) `getPauseReason(): string | undefined | null {`
- 空方法 [FallbackWatcher.ts L345](../../../packages/@expo/metro-file-map/src/watchers/FallbackWatcher.ts#L345) `function endCallback() {},`
- 固定返回 [FallbackWatcher.ts L412](../../../packages/@expo/metro-file-map/src/watchers/FallbackWatcher.ts#L412) `getPauseReason(): string | undefined | null {`
- 空方法 [WatchmanWatcher.ts L111](../../../packages/@expo/metro-file-map/src/watchers/WatchmanWatcher.ts#L111) `() => {},`

### @expo/metro-runtime

- 标记 [index.ts L15](../../../packages/@expo/metro-runtime/overlay/src/index.ts#L15) `// TODO: Remove when fixed upstream. Expected in RN 0.82.`
- 标记 [index.ts L19](../../../packages/@expo/metro-runtime/overlay/src/index.ts#L19) `// @ts-expect-error: TODO: Remove this when we remove the log box.`

### @expo/plist

- 标记 [build.ts L134](../../../packages/@expo/plist/src/build.ts#L134) `// TODO: add an ability to force one way or another via a "cast"`
- 空方法 [parse.ts L72](../../../packages/@expo/plist/src/parse.ts#L72) `const doc = new DOMParser({ errorHandler() {} }).parseFromString(xml);`
- 标记 [parse.ts L149](../../../packages/@expo/plist/src/parse.ts#L149) `// TODO: what should we do with text types? (CDATA sections)`

### @expo/prebuild-config

- 标记 [withIosIcons.ts L210](../../../packages/@expo/prebuild-config/src/plugins/icons/withIosIcons.ts#L210) `// TODO: Maybe use a more adaptive option based on the icon color?`
- 标记 [expo-document-picker.ts L12](../../../packages/@expo/prebuild-config/src/plugins/unversioned/expo-document-picker.ts#L12) `// TODO: add a link to a docs page with more information on how to do this`
- 标记 [withAndroidUserInterfaceStyle.ts L10](../../../packages/@expo/prebuild-config/src/plugins/unversioned/expo-system-ui/withAndroidUserInterfaceStyle.ts#L10) `// TODO: Maybe warn that they need a certain version of React Native as well?`
- 标记 [withDefaultPlugins.ts L26](../../../packages/@expo/prebuild-config/src/plugins/withDefaultPlugins.ts#L26) `* TODO: In the future most of this should go into versioned packages like expo-updates, etc...`
- 标记 [withDefaultPlugins.ts L66](../../../packages/@expo/prebuild-config/src/plugins/withDefaultPlugins.ts#L66) `* TODO: In the future most of this should go into versioned packages like expo-updates, etc...`

### @expo/router-server

- 固定返回 [getRoutesSSR.ts L29](../../../packages/@expo/router-server/src/getRoutesSSR.ts#L29) `default: () => null,`
- 固定返回 [getRoutesSSR.ts L41](../../../packages/@expo/router-server/src/getRoutesSSR.ts#L41) `default: () => null,`
- 固定返回 [getRoutesSSR.ts L54](../../../packages/@expo/router-server/src/getRoutesSSR.ts#L54) `default: () => null,`
- 标记 [getServerManifest.ts L105](../../../packages/@expo/router-server/src/getServerManifest.ts#L105) `// TODO(@hassankhan): ENG-16577`
- 标记 [loadStaticParamsAsync.ts L102](../../../packages/@expo/router-server/src/loadStaticParamsAsync.ts#L102) `// TODO: Add a new field for this`
- 空方法 [routes-manifest.ts L12](../../../packages/@expo/router-server/src/routes-manifest.ts#L12) `const contextModule = (_key: string) => ({ default() {} });`
- 标记 [routes-manifest.ts L25](../../../packages/@expo/router-server/src/routes-manifest.ts#L25) `// TODO: Drop this part for Node.js`
- 受限分支 [path.ts L23](../../../packages/@expo/router-server/src/rsc/path.ts#L23) `throw new Error('Unsupported absolute file path');`
- 标记 [defineRouter.ts L71](../../../packages/@expo/router-server/src/rsc/router/defineRouter.ts#L71) `// TODO setShouldSkip API is too hard to understand`
- 标记 [expo-definedRouter.ts L26](../../../packages/@expo/router-server/src/rsc/router/expo-definedRouter.ts#L26) `throw new Error('generateStaticParams(): params is not implemented yet');`
- 受限分支 [expo-definedRouter.ts L26](../../../packages/@expo/router-server/src/rsc/router/expo-definedRouter.ts#L26) `throw new Error('generateStaticParams(): params is not implemented yet');`
- 受限分支 [expo-definedRouter.ts L81](../../../packages/@expo/router-server/src/rsc/router/expo-definedRouter.ts#L81) `new Error( 'generateStaticParams is not supported in _layout routes with React Server Components enabled yet.' )`
- 空方法 [noopRouter.ts L6](../../../packages/@expo/router-server/src/rsc/router/noopRouter.ts#L6) `default: createPages(async () => {}),`
- 标记 [rsc-renderer.ts L36](../../../packages/@expo/router-server/src/rsc/rsc-renderer.ts#L36) `// TODO:`
- 标记 [rsc-renderer.ts L89](../../../packages/@expo/router-server/src/rsc/rsc-renderer.ts#L89) `// TODO: Add a lookup later which reads from the SSR manifest to get the correct chunk.`
- 标记 [rsc-renderer.ts L171](../../../packages/@expo/router-server/src/rsc/rsc-renderer.ts#L171) `// FIXME we should actually check if newElements is null and send an error`
- 标记 [rsc-renderer.ts L257](../../../packages/@expo/router-server/src/rsc/rsc-renderer.ts#L257) `// TODO is this correct? better to use a library?`
- 标记 [server.ts L33](../../../packages/@expo/router-server/src/rsc/server.ts#L33) `customCode?: string; // optional code to inject TODO hope to remove this`
- 受限分支 [server.ts L101](../../../packages/@expo/router-server/src/rsc/server.ts#L101) `throw new Error('Render store is not available for rerender');`
- 受限分支 [server.ts L111](../../../packages/@expo/router-server/src/rsc/server.ts#L111) `throw new Error('Render store is not available for accessing context');`
- 标记 [renderStreamingContent.tsx L168](../../../packages/@expo/router-server/src/server/renderStreamingContent.tsx#L168) `{/* TODO(@hassankhan): Remove '<Head.Provider>' when 'unstable_useServerRendering' is stabilized */}`
- 标记 [renderStreamingContent.tsx L174](../../../packages/@expo/router-server/src/server/renderStreamingContent.tsx#L174) `// TODO(@hassankhan): Experiment and see if we can calculate a better default`
- 标记 [index.ts L63](../../../packages/@expo/router-server/src/typed-routes/index.ts#L63) `// TODO(@kitten): This was altered from 'regenerateFn(outputDir, ctx)' which, as per the types, is incorrect`
- 固定返回 [testSetup.ts L15](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L15) `'/apple': () => null,`
- 固定返回 [testSetup.ts L16](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L16) `'/banana': () => null,`
- 固定返回 [testSetup.ts L17](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L17) `'/colors/[color]': () => null,`
- 固定返回 [testSetup.ts L18](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L18) `'/animals/[...animal]': () => null,`
- 固定返回 [testSetup.ts L19](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L19) `'/mix/[fruit]/[color]/[...animals]': () => null,`
- 固定返回 [testSetup.ts L20](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L20) `'/(group)/static': () => null,`
- 固定返回 [testSetup.ts L21](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L21) `'/(group)/(a,b)/folder/index': () => null,`
- 固定返回 [testSetup.ts L22](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L22) `'/(group)/(a,b)/folder/[slug]': () => null,`
- 固定返回 [testSetup.ts L23](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L23) `'/(group)/(a,b)/folder/[...slug]': () => null,`
- 固定返回 [testSetup.ts L24](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L24) `'/(c)/folder/[slug]': () => null,`
- 固定返回 [testSetup.ts L25](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L25) `'/(group)/index': () => null,`
- 固定返回 [testSetup.ts L31](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L31) `'/(group)/static': () => null,`
- 固定返回 [testSetup.ts L32](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L32) `'/(group)/(a,b)/folder/index': () => null,`
- 固定返回 [testSetup.ts L33](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L33) `'/(group)/(a,b)/folder/[slug]': () => null,`
- 固定返回 [testSetup.ts L34](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L34) `'/(group)/(a,b)/folder/[...slug]': () => null,`
- 固定返回 [testSetup.ts L60](../../../packages/@expo/router-server/src/typed-routes/testSetup.ts#L60) `context['./${route}.tsx'] = () => null;`
- 空方法 [debug.ts L21](../../../packages/@expo/router-server/src/utils/debug.ts#L21) `return () => {};`

### @expo/schema-utils

- 受限分支 [validate.ts L119](../../../packages/@expo/schema-utils/src/validate.ts#L119) `throw new TypeError('Unsupported format "${format}"');`

### @expo/schemer

- 标记 [index.ts L89](../../../packages/@expo/schemer/src/index.ts#L89) `//@TODO Parse the message in a less hacky way. Perhaps for regex validation errors, embed the error message under t`
