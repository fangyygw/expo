# expo-example

Expo SDK 57 的 HarmonyOS 模块测试应用。原有用例和新增用例共用首页、模块列表、用例页和结果组件。用例由 `src/<模块>/meta.ts`、`index.tsx` 和 `cases/*.tsx` 自动发现。首页的“真机验证”会执行一组无需新授权的检查。部分用例还需在模块页手动操作和核对画面。

- [140 个 SDK 包的验证位置](SDK_SCOPE.md)
- [公开 API 索引](PUBLIC_API.md)
- [逐模块真机记录](../../tools/harmony/docs/DEVICE.md)
- [Android 原生声明对照](../../tools/harmony/docs/ANDROID.md)
- [构建、安装与能力边界](../../tools/harmony/README.md)

本地签名配置放在 `signing/signing-config.json5`，证书和签名配置均不纳入版本控制。验证包和普通包均打开首页。验收脚本通过点击页面按钮执行自动检查，要求设备已解锁并保持前台。小组件事件模拟仅供示例和开发调试使用。

## 如何使用

手机上已有调试包时，在仓库根目录运行 `pnpm --filter expo-example start`。只连接一台鸿蒙设备时，Metro 会通过 HDC 自动反向转发当前端口，USB 重连后会尝试恢复同一台设备的映射。若手机已显示加载失败的弹窗，连接恢复后点 `Reload`。可用 `hdc fport ls` 核对 `tcp:8081 tcp:8081 [Reverse]`。连接多台设备时请用 `pnpm --filter expo-example exec expo run:harmony --device` 指定设备。

执行 `pnpm run run:harmony` 可构建并原位安装签名示例。开发启动器用 `pnpm run run:harmony:dev`。设备验证时常亮仅对本次自动检查生效，检查结束或退出后恢复。若只需应用内断言，可在仓库根目录运行 `node tools/harmony/verify.cjs --assertions-only`。该模式不会点击界面，不能作为前台显示的证据。

在首页按包名或中文名称筛选。进入模块后，原有分组用例和 F-12 断言能直接运行。展开“公开 API”可以按入口、名称、属性或编号筛选。每个模块的编号独立，链接需要同时传入模块名和编号。

例如在电池页面搜索 `getBatteryLevelAsync` 并读取电量。在视频页面搜索 `VideoView.contentFit`，选择不同的缩放模式并重新挂载。可编辑参数为 JSON 数组，组件属性为 JSON 对象。以 `$` 开头的样本标识会在设备里转换成内置资源、临时文件、事件回调等对象。请勿填写真实凭据。测试系统数据时只使用专用测试设备和账号，并在提示后确认操作。

- F-01 至 F-19、F-98 和 F-99 是独立用例组件，位于 `src/<模块>/cases/`。F-12 复用 `src/validation/scenarios.ts` 的断言，首页自动检查和单项复测使用同一套逻辑。
- F-20 至 F-34 按声明自动编排，由 `src/<模块>/api.config.json` 和 `src/validation/PublicDetail.tsx` 提供。只有写明业务断言并满足预期的项目才自动通过。组件预览、回调和无客观断言的输出需要人工核对。缺少宿主或专用测试数据时显示“条件不满足”。
- 目录覆盖、自动断言结果、界面验收分别统计。页面可打开或能返回数据不代表其全部参数组合和异常行为已经通过。

## 更新接口清单

相机、通知、后台任务、定位、生物认证、断点续传、签名更新和开发启动器等操作需在对应模块中进入 F-11。相机与位置需用户授权。单击网络测试会连接填写的测试服务器。请用专用测试数据。实际结果以系统回调、文件和可见页面为准。

在本目录运行 `pnpm run api:generate` 按工作区的类型声明刷新清单，运行 `pnpm run api:check` 检查声明漂移、重复编号、加载入口与 F-12 文件，运行 `pnpm run typecheck` 验证类型。新模块添加 `meta.ts`、`index.tsx` 和基础用例；新子入口需在 `scripts/api/scan.cjs` 里登记。更新后要复核新接口的参数和回收方式，并在真机实际操作。
