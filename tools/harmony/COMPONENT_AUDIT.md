# SDK 57 鸿蒙组件检查记录

## 本地候选版本的修复结果

2026-12-16 复查。以下结果适用于本地候选包，旧版本的复现记录保留在后文。

| 包与版本 | 验证结果 |
| --- | --- |
| `@expo-rnoh/metro-config@57.0.14-oh.2` | 在 pnpm 别名、上层目录和隐藏清单的场景下定位实际包目录。使用旧版 Symbols 的隐藏清单，原始应用配置能解析导入。 |
| `@expo-rnoh/expo-symbols@57.0.3-oh.2` | 显式开放 `./package.json`。与候选版 Metro 一起在默认应用配置中打包。 |
| `@expo-rnoh/expo-router@57.0.32-oh.3` | 通过 `expo-router/unstable-native-tabs` 加载鸿蒙视图，沿用原有路由和导航事件。模拟器切换标签后返回，计数、已选项和滑块值保留。 |
| `@expo-rnoh/ui@57.0.26-oh.2` | 已为下表 7 个社区入口提供鸿蒙实现。模拟器上验证了菜单选择、选项切换、面板展开与关闭、程序翻页与手势翻页、日期时间滚动和滑块拖动。 |
| `@expo-rnoh/expo-modules-core@57.0.26-oh.2` | 为 MaskedView 注册 ArkUI 离屏混合节点。模拟器测试在蓝色背景上绘制红色内容，遮罩只覆盖左半边。两个采样点分别为 RGB(255, 31, 31) 和 RGB(20, 90, 201)。 |

检查使用 ARM64 Pura 90 模拟器上的独立测试应用。面板从 33% 展开到 75%，关闭回调一次。滑块从 0.2 变为 0.8。翻页从第 0 页切到第 1 页再滑回第 0 页。标签栏使用 RNOH 视图，日期时间与滑块使用 ArkUI 控件。未覆盖所有真机型号、系统无障碍设置和其他平台专属属性。

在工作区根目录运行 `node --test tools/harmony/components.test.cjs` 检查 8 个组件的渲染及回调。执行 `node tools/harmony/audit-components.cjs --check` 重新扫描。修复后 126 个入口生成的鸿蒙包中，此项检查命中 0 个文件。此结果仅覆盖脚本列出的检查项。

## 修复前的版本

2026-12-16，检查了 `@expo-rnoh/expo-router@57.0.32-oh.2`、`@expo-rnoh/ui@57.0.26-oh.1` 和 `@expo-rnoh/expo-modules-core@57.0.26-oh.1`。本轮发现 8 个有问题的组件入口，其中 7 个属于 `@expo/ui/community`。这些结论限于本轮检查的版本和路径。

### 复现结果

下表记录的是隔离渲染结果。使用 React Test Renderer，设置 `Platform.OS` 为 `harmony`，以测试替身提供基础 RN 视图、尺寸、键盘和部分修饰器。日期选择器使用实际的鸿蒙原生视图适配器，按包内的视图注册表查询。未逐项在真机上验证。

| 入口 | 观察结果 | 修复后需要验证 |
| --- | --- | --- |
| [expo-router/unstable-native-tabs](../../packages/expo-router/src/native-tabs/NativeTabsView.tsx#L8) | 加载成功，渲染内部 NativeTabsView 时直接抛出 unsupported platform | 真实挂载两个路由，切换后返回原页，检查选中态、计数和返回行为 |
| [community/pager-view](../../packages/expo-ui/src/community/pager-view/PagerView.tsx#L11) | PagerView 在函数入口抛出未实现异常 | 滑动、程序切页和页码回调 |
| [community/datetime-picker](../../packages/expo-ui/src/community/datetime-picker/DateTimePicker.tsx#L2) | 挂载时抛出 Unregistered Expo Harmony view。HostView 和 DatePickerView 均未在 [ExpoUI 注册表](../../packages/expo-ui/expo-module.config.json#L29) 声明 | 日期、时间和时区的显示与变更回调 |
| [community/masked-view](../../packages/expo-ui/src/community/masked-view/MaskedView.tsx#L21) | 忽略传入的遮罩，直接渲染子内容并警告 | 使用半透明遮罩比对截图 |
| [community/menu](../../packages/expo-ui/src/community/menu/MenuView.tsx#L25) | 只渲染触发内容，操作事件未连接，show 方法为空 | 点击及长按打开、选择、取消 |
| [community/picker](../../packages/expo-ui/src/community/picker/Picker.tsx#L26) | 返回 HTML select 元素 | 在原生视图中显示并选择选项 |
| [community/slider](../../packages/expo-ui/src/community/slider/Slider.tsx#L28) | 返回 HTML input 元素 | 拖动、步长、边界和回调 |
| [community/bottom-sheet](../../packages/expo-ui/src/community/bottom-sheet/BottomSheet.tsx#L192) | 打开时依赖浏览器的 document、window 和 div，无 DOM 环境抛错 | 展开、拖动、关闭和遮罩行为 |

SDK 57 的路径是 `expo-router/unstable-native-tabs`。这里统计的是该入口的渲染错误。SDK 58 的导入路径在 SDK 57 无法解析，未重复计入。普通 `Tabs` 与 `NativeTabs` 需分别验证。表内社区组件与 `@expo/ui` 顶层同名组件也需分别验证。

### 检查范围与复查

1. 在用 npm 正式版创建的新应用中，分别打包目录中的 14 个 Router 入口，全部打包成功。NativeTabs 的源映射指向 `build/native-tabs/NativeTabsView.js`。
2. 在工作区示例中，将 85 份 API 目录的 126 个入口合并打包，检查 Metro 在鸿蒙平台实际选中的源文件。对照 npm 归档，所选 Router 的 442 个 JS 文件、UI 的 240 个源文件和模块核心的 42 个源文件与本次映射中的内容一致。
3. 对命中的组件单独渲染。前两步仅证明依赖可解析及文件选择情况。其余组件未逐项渲染，真机手势、像素和生命周期仍待验证。

在已安装工作区依赖并编译 JS 的仓库根目录执行以下命令。

```sh
node --test tools/harmony/audit-components.test.cjs
node tools/harmony/audit-components.cjs --check
```

第二条命令重复运行合并打包和静态检查，命中问题时返回非零。本轮命中 8 个文件、9 处线索，日期选择器涉及两处未注册视图。脚本检测部分直接抛错、降级警告、浏览器标签和未注册视图。它不会运行隔离渲染或真机测试。未命中时仍需要验证交互。

## 历史数字的含义

[真机记录](DEVICE.md#L20) 中的 275 项通过是 400 份示例用例中的自动断言子集。其余 125 份没有自动通过记录，部分另有手工记录。[导出检查](../../apps/expo-example/src/validation/exports.ts#L4) 只验证名称存在。此前的 [Android 差异清单](PARITY.md#L13) 按名称统计，多项可能对应同一个功能，不能与本表相加得出缺陷总数。
