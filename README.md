<!-- Banner -->

<p align="center">
  <a href="https://gitcode.com/fangyygw/expo-rnoh">
    <img alt="Expo for HarmonyOS" height="112" src="./.github/resources/banner.png">
  </a>
</p>

<h1 align="center">Expo for HarmonyOS (expo-rnoh)</h1>

<p align="center">
  <b>让 Expo SDK 57 驱动的 React Native 应用零侵入运行在 HarmonyOS 上 —— 与上游完全一致的开发体验</b>
</p>

<p align="center">
  <a href="https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57">
    <img alt="Expo SDK 57" src="https://img.shields.io/badge/Expo%20SDK-57.0.34-4630EB?style=flat-square&logo=expo&logoColor=white" />
  </a>
  <a href="https://reactnative.dev/">
    <img alt="React Native 0.86.3" src="https://img.shields.io/badge/React%20Native-0.86.3-61DAFB?style=flat-square&logo=react&logoColor=000" />
  </a>
  <a href="https://gitcode.com/openharmony-sig/ohos_react_native">
    <img alt="RNOH 0.86.2" src="https://img.shields.io/badge/RNOH-0.86.2-0A59F7?style=flat-square" />
  </a>
  <a href="#支持的库">
    <img alt="HarmonyOS Companions" src="https://img.shields.io/badge/HarmonyOS%20伴生包-93%20个-00B96B?style=flat-square" />
  </a>
  <a href="./LICENSE">
    <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-33CC12?style=flat-square" />
  </a>
</p>

<p align="center">
  <a href="#核心亮点">核心亮点</a>
  &ensp;•&ensp;
  <a href="#版本基线">版本基线</a>
  &ensp;•&ensp;
  <a href="#新项目快速开始">新项目创建</a>
  &ensp;•&ensp;
  <a href="#老项目接入-harmonyos">老项目接入</a>
  &ensp;•&ensp;
  <a href="#支持的库">支持的库</a>
  &ensp;•&ensp;
  <a href="#版权信息">版权信息</a>
</p>

---

**expo-rnoh** 基于上游 **Expo SDK 57** 与 **React Native for OpenHarmony (RNOH 0.86)**，采用创新的**伴生包（Companion Package）架构**，将完整的 Expo 生态带到 HarmonyOS 平台。无论是新建跨端应用，还是为已有的 Android / iOS / Web Expo 项目增量接入鸿蒙，都无需修改业务导入与原有三端构建链路。

## 核心亮点

- **与上游完全一致的开发体验**：业务代码 100% 沿用官方包名与导入方式（例如 `import { Image } from 'expo-image'`、`import { Stack } from 'expo-router'`），依赖管理继续使用熟悉的 `npx expo install <package>`，无需记忆额外 API 或修改业务代码。
- **老项目仅需改动一行依赖（伴生包架构）**：已有 Expo SDK 57 项目无需批量替换业务库别名，无需手写 `overrides`、`.pnpmfile.cjs` 或魔改 Metro / Babel 配置，**仅需将 `package.json` 中的 `expo` 替换为 `@expo-rnoh/expo`** 即可无缝获得鸿蒙支持。
- **内置 93 个伴生包，按需自动离线同步**：`@expo-rnoh/expo` 入口内置全部 93 个鸿蒙伴生包归档与 SHA-512 完整性校验清单；执行 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，CLI 按项目实际依赖自动同步到 `.expo/node_modules/` 并维护可提交的 `harmony-lock.json`，同时支持 **npm** 与 **pnpm**。
- **零侵入多端共存 & 无痛回退**：Android、iOS、Web 100% 沿用官方 npm 包、原生配置与构建产物，完全不混入鸿蒙代码；如果未来需要退出鸿蒙，只需将 `expo` 依赖还原为官方版本即可。
- **完整 Expo 工具链闭环**：
  - **Expo CLI**：原生支持 `expo prebuild -p harmony`、`expo build:harmony`、`expo run:harmony`、`expo install`、`expo start`。
  - **Expo CNG（Continuous Native Generation）**：通过 `app.json` / `app.config.ts` 与 Config Plugins 自动生成 `harmony/` 原生工程，无需手工维护，并支持通过 [`patch-project`](./packages/patch-project/README.md) 持久化补丁。
  - **Autolinking**：自动发现并链接 Expo 鸿蒙模块、本地模块与 RNOH 原生模块，无需手动注册和配置 OHPM 依赖。
  - **Expo Modules API**：支持使用 **ArkTS** 与 **C++** 编写原生模块、原生视图（NativeView）、共享对象（SharedObject）和 Worklets 集成，并提供 [`create-expo-module-oh`](./packages/create-expo-module/README.md) 与 [`@expo/inline-modules`](./packages/@expo/inline-modules/README.md)。
  - **单 Metro 同服多端热更新**：同一台 Metro 开发服务器同时服务 Android、iOS、HarmonyOS 与 Web，按请求平台动态解析伴生差异，互不干扰。
  - **丰富生态覆盖**：完整适配 Expo Router（含 Native Stack、深链、Tabs）、Expo UI（含 Universal、Community 与原生 ArkUI 组件）、Dev Client、Updates、SQLite、Camera、Audio/Video、Image、GL、Maps、Widgets 等。

## 版本基线

| 维度 | 版本 / 说明 |
| --- | --- |
| 当前维护分支 | [`rnoh/expo-57`](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57) |
| 上游 Expo SDK | **Expo SDK 57**（`expo@57.0.34`，官方模板 `57.0.36`） |
| 核心入口包 | `@expo-rnoh/expo@57.0.34-oh.18`（内置 93 个伴生包归档） |
| React / React Native | `react@19.2.3` / `react-native@0.86.3` |
| RNOH 运行时 | `@react-native-oh/react-native-harmony@0.86.2` |
| HarmonyOS SDK | API 21+（`compatibleSdkVersion: 6.0.1(21)`，`targetSdkVersion: 6.1.1(24)`） |
| 包管理器 | `npm`、`pnpm`（推荐 Node.js >= 20.19.4 / 22+） |
| 发布作用域 | `@expo-rnoh/*`（脚手架：`create-expo-oh`、`create-expo-module-oh`、`create-expo-nightly-oh`） |

## 环境准备

在开发机上运行或构建 HarmonyOS 应用前，请确认具备以下环境：

1. **Node.js**：`>= 20.19.4`（推荐 Node 22 LTS）以及 `npm`（即使外层项目使用 `pnpm`，伴生包同步也需要本机可用 `npm`）。
2. **DevEco Studio 与 HarmonyOS SDK**：安装支持 HarmonyOS 6.0.1（API 21+）及以上的 DevEco Studio，并确保 `ohpm`、`hvigorw`、`hdc` 可用（macOS 默认自动探测 DevEco Studio SDK，也可通过 `DEVECO_SDK_HOME` 指定）。
3. **运行目标**：HarmonyOS 模拟器（免签名可直接运行），或已开启调试模式的 HarmonyOS 真机（需准备匹配 `bundleName` 与设备的调试签名）。

---

## 新项目快速开始

使用 [`create-expo-oh`](./packages/create-expo/README.md) 基于 Expo SDK 57 官方模板一键创建支持 Android、iOS、Web 与 HarmonyOS 的跨端应用：

```bash
# 使用 npm
npx create-expo-oh@latest my-app
cd my-app
npm run harmony

# 或使用 pnpm
pnpm dlx create-expo-oh@latest my-app
cd my-app
pnpm run harmony
```

同一工程中可继续按上游习惯运行其他平台：

```bash
npm run start     # 启动 Metro 开发服务器
npm run android   # 构建并运行 Android
npm run ios       # 构建并运行 iOS
npm run web       # 启动 Web
```

### 可选模板与常用参数

| 参数 | 说明 |
| --- | --- |
| `-t default` | 默认的 TypeScript + Expo Router 工程 |
| `-t tabs` | 包含双标签页与模态页面的 Router 工程 |
| `-t blank` / `-t blank-typescript` | JavaScript 或 TypeScript 空白工程 |
| `-t bare-minimum` | 预生成 Android、iOS 与 HarmonyOS 三端原生目录 |
| `-t battery` | 附带 `expo-battery` 电量监测示例的空白工程 |
| `--bundle-name com.example.myapp` | 指定鸿蒙应用包名（`expo.harmony.bundleName`） |
| `--dev-client` | 集成 Expo Dev Client 开发客户端 |

更多模板选项与离线创建方式见 [`create-expo-oh` 使用说明](./packages/create-expo/README.md)。

---

## 老项目接入 HarmonyOS

### 场景一：已有 Expo SDK 57 项目（推荐，仅改一行依赖）

如果您已经有一个基于上游 Expo SDK 57 的项目，**无需修改任何业务代码或批量替换业务模块包名**，只需 3 步即可增加 HarmonyOS 支持：

#### 1. 替换 `package.json` 中的 `expo` 入口依赖

```diff
  "dependencies": {
-   "expo": "~57.0.34",
+   "expo": "npm:@expo-rnoh/expo@57.0.34-oh.18",
    "expo-router": "~57.0.32",
    "expo-image": "~57.0.5",
    "react": "19.2.3",
    "react-native": "0.86.3"
  }
```

#### 2. 配置鸿蒙应用标识（`app.json` 或 `app.config.ts`）

在 Expo 配置中添加 `expo.harmony.bundleName`（若未单独配置，CLI 也会校验并尝试复用有效的 `expo.android.package`）：

```json
{
  "expo": {
    "name": "my-app",
    "slug": "my-app",
    "harmony": {
      "bundleName": "com.example.myapp"
    }
  }
}
```

#### 3. 安装依赖并运行 HarmonyOS

```bash
# 使用项目原有的包管理器安装
npm install       # 或 pnpm install

# （可选）显式在项目根目录生成 harmony/ 原生工程，与 android/、ios/ 同级
npx expo prebuild -p harmony

# 构建 HAP、安装到已连接的真机或模拟器并启动
npx expo run:harmony
```

#### 日常增删库与协作规范

- **安装新库**：直接沿用上游命令 `npx expo install expo-camera expo-sqlite`。CLI 会安装官方 npm 包，并自动将配套的鸿蒙伴生包离线同步至 `.expo/node_modules/`，同时更新 `harmony-lock.json`。
- **直接使用 npm / pnpm 增删包**：正常执行 `npm install` / `pnpm add`，下一次执行 `expo prebuild -p harmony`、`expo build:harmony`、`expo run:harmony`、`expo start` 或 `expo install --fix` 时会自动同步伴生依赖。
- **Git 提交建议**：提交项目原有的锁文件（`package-lock.json` / `pnpm-lock.yaml`）以及首次同步生成的 `harmony-lock.json`；将 `.expo/` 保持在 `.gitignore` 中。CI 环境下将严格按锁文件校验并恢复依赖。
- **退出 / 回退鸿蒙**：将 `package.json` 中的 `expo` 还原为官方版本号（如 `"~57.0.34"`）并重新安装，清理 `.expo/` 即可，原有业务代码与 Android / iOS / Web 配置完全不受影响。

### 场景二：已有 RNOH 原生工程（Bare Workflow）集成 Expo Modules

如果您已有基于 `@react-native-oh/react-native-harmony` 的原生 RNOH 项目，可以使用 [`@expo-rnoh/install-expo-modules`](./packages/install-expo-modules/README.md) 辅助完成配置：

```bash
npx @expo-rnoh/install-expo-modules --harmony
```

### 常用 Expo CLI 鸿蒙命令

| 命令 | 说明 |
| --- | --- |
| `npx expo prebuild -p harmony` | 根据 `app.json` 与 Config Plugins 在根目录生成或更新 `harmony/` 原生工程 |
| `npx expo run:harmony` | 自动同步伴生依赖、构建 HAP、安装到设备或模拟器并启动调试 |
| `npx expo build:harmony` | 仅编译 HAP（附加 `--sign` 输出签名包，附加 `--prepare-only` 仅准备宿主） |
| `npx expo build:harmony --module <name>` | 为本地自定义 Expo 模块独立编译 release HAR |
| `npx expo install <pkg>` | 安装上游官方模块并自动同步对应鸿蒙伴生包 |
| `npx expo install --check` | 只读检查官方依赖与鸿蒙伴生包版本是否匹配 |
| `npx expo start` | 启动统一的 Metro 多端开发服务器（支持 Android / iOS / HarmonyOS / Web） |

### 开发自定义鸿蒙原生模块

使用 [`create-expo-module-oh`](./packages/create-expo-module/README.md) 快速创建同时支持 Android、iOS 与 HarmonyOS 的本地模块或独立 npm 库：

```bash
npx create-expo-module-oh --local my-sensor       # 在应用内创建本地模块
npx create-expo-module-oh --standalone my-sensor  # 创建独立发布的跨端模块库
```

也可以借助 [`@expo/inline-modules`](./packages/@expo/inline-modules/README.md)，通过 `expo.experiments.inlineModules.watchedDirectories` 直接在应用源码目录中编写 ArkTS 原生模块。

---

## 支持的库

本仓库完整覆盖 Expo SDK 57 的 **140 个包**，分为三类：
- **核心入口 + 93 个鸿蒙伴生包（共 94 个）**：业务代码使用官方包名安装与导入，由 `@expo-rnoh/expo` 自动匹配并加载对应的 `@expo-rnoh/*` 鸿蒙实现。
- **21 个工具链、脚手架与测试配套包**：源码级适配 HarmonyOS 构建、自动关联、配置插件、预构建、打包与单测。
- **25 个直接复用上游的纯 JS / 宿主工具包**：无需鸿蒙伴生差异，直接从官方 npm 使用。

> 点击下方任意库名称，即可直接跳转到该包的 **`README.md`**，查阅安装配置方式与完整的 HarmonyOS **API 对照表**。

### 核心入口与业务模块（94 个）

- [expo](./packages/expo/README.md)：Expo SDK 57 鸿蒙核心入口与运行时（内置 93 个伴生包归档与 CLI 分发）。
- [expo-age-range](./packages/expo-age-range/README.md)：基于华为账号未成年人保护接口访问用户年龄范围信息。
- [expo-app-metrics](./packages/expo-app-metrics/README.md)：采集应用启动耗时、帧率、内存与网络请求等性能指标。
- [expo-application](./packages/expo-application/README.md)：获取应用包名、名称、版本号、安装时间等原生应用信息。
- [expo-asset](./packages/expo-asset/README.md)：加载、下载与管理本地及远程静态资源。
- [expo-audio](./packages/expo-audio/README.md)：提供音频播放、录制、会话控制与后台播放能力。
- [expo-auth-session](./packages/expo-auth-session/README.md)：基于系统浏览器的 OAuth / OpenID Connect 身份认证流程。
- [expo-background-fetch](./packages/expo-background-fetch/README.md)：注册和调度后台数据抓取任务。
- [expo-background-task](./packages/expo-background-task/README.md)：使用系统后台调度能力运行延期后台任务。
- [expo-battery](./packages/expo-battery/README.md)：获取设备电量、充电状态、省电模式并监听电池事件。
- [expo-blob](./packages/expo-blob/README.md)：符合 Web 标准的 React Native `Blob` 实现。
- [expo-blur](./packages/expo-blur/README.md)：基于 ArkUI 模糊效果实现的背景毛玻璃视图组件。
- [expo-brightness](./packages/expo-brightness/README.md)：读取和调节当前窗口及系统屏幕亮度。
- [expo-brownfield](./packages/expo-brownfield/README.md)：支持在原生 HarmonyOS 应用中混合集成 React Native 页面与通信桥。
- [expo-build-properties](./packages/expo-build-properties/README.md)：通过配置插件自定义 HarmonyOS 构建属性、SDK 版本与编译选项。
- [expo-calendar](./packages/expo-calendar/README.md)：访问和管理鸿蒙系统日历、日程事件、重复规则与提醒。
- [expo-camera](./packages/expo-camera/README.md)：提供相机预览、拍照、录像与扫码能力。
- [expo-cellular](./packages/expo-cellular/README.md)：获取运营商信息、蜂窝网络制式与 VoIP 支持状态。
- [expo-checkbox](./packages/expo-checkbox/README.md)：跨平台基础复选框 UI 组件。
- [expo-clipboard](./packages/expo-clipboard/README.md)：读写系统剪贴板中的文本、图片与 URL，并监听剪贴板变更。
- [expo-constants](./packages/expo-constants/README.md)：读取应用运行期间不变的系统常量、状态栏高度与 Manifest 信息。
- [expo-contacts](./packages/expo-contacts/README.md)：访问、查询、创建与编辑手机系统通讯录联系人。
- [expo-crypto](./packages/expo-crypto/README.md)：提供哈希摘要、安全随机数、UUID 与 AES-GCM 加解密能力。
- [expo-dev-client](./packages/expo-dev-client/README.md)：Expo 开发客户端入口，整合开发启动器与开发菜单。
- [expo-dev-launcher](./packages/expo-dev-launcher/README.md)：开发构建原生启动器，支持服务地址连接、历史记录与扫码加载。
- [expo-dev-menu](./packages/expo-dev-menu/README.md)：开发构建原生调试菜单与开发者工具入口。
- [expo-dev-menu-interface](./packages/expo-dev-menu-interface/README.md)：Expo Dev Menu 原生桥接与接口定义（无 JS 公开接口）。
- [expo-device](./packages/expo-device/README.md)：获取设备型号、品牌、系统版本、内存、CPU 架构等硬件信息。
- [expo-document-picker](./packages/expo-document-picker/README.md)：调用系统文件选择器选取文档并读取文件元信息。
- [expo-eas-client](./packages/expo-eas-client/README.md)：提供安装级 EAS 客户端唯一标识（Client ID）。
- [expo-file-system](./packages/expo-file-system/README.md)：读写本地沙箱文件系统、目录操作、上传下载与 Legacy API 兼容。
- [expo-font](./packages/expo-font/README.md)：在运行时动态加载、卸载自定义字体并在组件中使用。
- [expo-gl](./packages/expo-gl/README.md)：基于 EGL / OpenGL ES 与 C++ JSI 的 WebGL 渲染视图与离屏截图能力。
- [expo-glass-effect](./packages/expo-glass-effect/README.md)：提供玻璃拟态视觉容器组件（在 HarmonyOS 上基于 ArkUI 模糊呈现）。
- [expo-haptics](./packages/expo-haptics/README.md)：触发系统触感反馈与震动效果（冲击、通知、选择反馈）。
- [expo-image](./packages/expo-image/README.md)：高性能图片加载与缓存组件，支持占位图、BlurHash/ThumbHash、GIF 动画与共享引用。
- [expo-image-loader](./packages/expo-image-loader/README.md)：为 ArkTS 原生模块提供按 URI 加载图片的服务接口（无 JS 公开接口）。
- [expo-image-manipulator](./packages/expo-image-manipulator/README.md)：提供本地图片裁剪、缩放、旋转、翻转与格式压缩处理能力。
- [expo-image-picker](./packages/expo-image-picker/README.md)：调用系统图库选取图片/视频或调用系统相机拍摄媒体。
- [expo-insights](./packages/expo-insights/README.md)：提供应用基础洞察数据上报接口。
- [expo-intent-launcher](./packages/expo-intent-launcher/README.md)：启动系统 Want / Intent 页面或应用设置界面。
- [expo-json-utils](./packages/expo-json-utils/README.md)：为 ArkTS 原生模块提供类型安全的 JSON 字段读取工具（无 JS 公开接口）。
- [expo-keep-awake](./packages/expo-keep-awake/README.md)：按标签保持屏幕常亮、阻止系统自动熄屏。
- [expo-linear-gradient](./packages/expo-linear-gradient/README.md)：渲染多色线性渐变背景的原生视图组件。
- [expo-linking](./packages/expo-linking/README.md)：构建与打开 Deep Link、URL Scheme 并监听冷启动与热启动链接事件。
- [expo-live-photo](./packages/expo-live-photo/README.md)：展示动态照片（Live Photo）的视图组件与能力探测。
- [expo-local-authentication](./packages/expo-local-authentication/README.md)：调用鸿蒙系统生物识别（人脸、指纹）与锁屏凭据认证。
- [expo-localization](./packages/expo-localization/README.md)：获取系统语言、地区、时区、日历、温度/计量单位与货币格式。
- [expo-location](./packages/expo-location/README.md)：获取当前位置、监听位置变化、地理编码、地理围栏与后台定位。
- [expo-mail-composer](./packages/expo-mail-composer/README.md)：调用系统邮件应用撰写并发送带附件的电子邮件。
- [expo-manifests](./packages/expo-manifests/README.md)：提供 Expo Manifests 原生模型解析与校验（无 JS 公开接口）。
- [expo-maps](./packages/expo-maps/README.md)：提供原生地图视图组件、标记、折线与定位控制。
- [expo-media-library](./packages/expo-media-library/README.md)：访问、保存、查询与管理设备媒体库中的照片、视频和相册。
- [expo-mesh-gradient](./packages/expo-mesh-gradient/README.md)：渲染多控制点网格渐变效果的原生视图组件。
- [expo-modules-core](./packages/expo-modules-core/README.md)：Expo Modules 核心运行时，提供 ArkTS/C++ 模块注册、NativeView、SharedObject 与事件桥接。
- [expo-navigation-bar](./packages/expo-navigation-bar/README.md)：控制和查询系统底部导航条样式、可见性与行为。
- [expo-network](./packages/expo-network/README.md)：获取网络类型、连通状态、IP 地址与飞行模式状态。
- [expo-network-addons](./packages/expo-network-addons/README.md)：提供网络调试与底层网络扩展支持。
- [expo-notifications](./packages/expo-notifications/README.md)：支持本地通知调度、通知渠道、角标管理、Push Token 与点击响应。
- [expo-observe](./packages/expo-observe/README.md)：应用运行时事件、导航与性能可观测性采集工具。
- [expo-print](./packages/expo-print/README.md)：调用系统打印服务打印 HTML/PDF 文档，以及将 HTML 导出为本地 PDF。
- [expo-router](./packages/expo-router/README.md)：基于文件系统的跨端路由库，支持 Native Stack、Tabs、Drawer、深链与 Modal。
- [expo-screen-capture](./packages/expo-screen-capture/README.md)：禁止应用窗口被截屏或录屏，并监听用户截屏事件。
- [expo-screen-orientation](./packages/expo-screen-orientation/README.md)：查询、锁定与解锁屏幕方向，并监听方向变化。
- [expo-secure-store](./packages/expo-secure-store/README.md)：基于鸿蒙关键资产存储服务（Asset Store Kit）加密保存键值对数据。
- [expo-sensors](./packages/expo-sensors/README.md)：访问加速度计、陀螺仪、磁力计、气压计、光线传感器、设备运动与计步器。
- [expo-sharing](./packages/expo-sharing/README.md)：调用鸿蒙系统分享面板向其他应用分享本地文件。
- [expo-sms](./packages/expo-sms/README.md)：检查短信能力并唤起系统短信编辑页（预填收件人、正文与附件）。
- [expo-speech](./packages/expo-speech/README.md)：基于系统文本转语音（TTS）能力朗读文本、控制暂停/停止与查询音色。
- [expo-splash-screen](./packages/expo-splash-screen/README.md)：控制原生启动画面的驻留与隐藏，并支持配置插件自定义启动页。
- [expo-sqlite](./packages/expo-sqlite/README.md)：提供同步/异步 SQLite 数据库操作、KV Storage、FTS 与远程 Hrana 支持。
- [expo-status-bar](./packages/expo-status-bar/README.md)：控制状态栏文字样式、背景色与显示隐藏，并支持鸿蒙配置插件。
- [expo-store-review](./packages/expo-store-review/README.md)：拉起华为应用市场应用内评分评价能力。
- [expo-structured-headers](./packages/expo-structured-headers/README.md)：为 ArkTS 原生模块提供 RFC 8941 Structured Fields 解析与序列化（无 JS 公开接口）。
- [expo-symbols](./packages/expo-symbols/README.md)：渲染系统矢量图标组件（支持 `name.harmony` 鸿蒙系统 Symbol 映射）。
- [expo-system-ui](./packages/expo-system-ui/README.md)：读取与设置应用根窗口背景色及系统 UI 主题风格。
- [expo-task-manager](./packages/expo-task-manager/README.md)：统一定义、注册与管理可由后台模块触发的异步任务。
- [expo-tracking-transparency](./packages/expo-tracking-transparency/README.md)：提供跨平台跟踪权限兼容接口（按鸿蒙平台规范返回状态）。
- [expo-updates](./packages/expo-updates/README.md)：管理应用资源与代码包热更新（OTA），支持签名校验与资源复用。
- [expo-updates-interface](./packages/expo-updates-interface/README.md)：提供 Updates 控制器与状态订阅的原生接口定义（无 JS 公开接口）。
- [expo-video](./packages/expo-video/README.md)：基于鸿蒙原生媒体引擎的视频播放器与视图组件，支持音轨/字幕、全屏与事件。
- [expo-video-thumbnails](./packages/expo-video-thumbnails/README.md)：从视频文件指定时间点提取缩略图。
- [expo-web-browser](./packages/expo-web-browser/README.md)：打开应用内或系统浏览器会话，并支持认证重定向回跳。
- [expo-widgets](./packages/expo-widgets/README.md)：支持构建与刷新鸿蒙桌面服务卡片（Form Kit）及卡片交互事件。
- [@expo/app-integrity](./packages/expo-app-integrity/README.md)：提供应用完整性校验兼容接口与鸿蒙系统完整性能力接入。
- [@expo/dom-webview](./packages/@expo/dom-webview/README.md)：面向 Expo DOM 组件（`"use dom"`）的原生 WebView 承载视图。
- [@expo/fingerprint](./packages/@expo/fingerprint/README.md)：计算包含 HarmonyOS 原生工程、配置插件与 HAR 依赖的工程指纹。
- [@expo/html-elements](./packages/html-elements/README.md)：提供与 HTML 语义一致的跨平台排版与布局组件。
- [@expo/inline-modules](./packages/@expo/inline-modules/README.md)：支持直接在应用源码目录编写并自动注册鸿蒙 ArkTS 原生模块。
- [@expo/local-build-cache-provider](./packages/@expo/local-build-cache-provider/README.md)：支持按 HarmonyOS 平台与指纹隔离本地 HAP 构建缓存。
- [@expo/log-box](./packages/@expo/log-box/README.md)：在 HarmonyOS 开发构建中展示原生与 JavaScript 错误浮层。
- [@expo/metro-runtime](./packages/@expo/metro-runtime/README.md)：在鸿蒙端注入 Metro 开发服务器地址解析与快速刷新运行时支持。
- [@expo/ui](./packages/expo-ui/README.md)：原生 UI 组件库，提供 Universal 通用控件、Community 控件及专属 `@expo/ui/ark-ui` ArkUI 声明式组件。
- [unimodules-app-loader](./packages/unimodules-app-loader/README.md)：提供应用加载器原生接口兼容层（无 JS 公开接口）。

### 脚手架、CLI 与开发工具链（21 个）

- [create-expo-oh (`create-expo`)](./packages/create-expo/README.md)：基于 SDK 57 官方模板创建支持 HarmonyOS 的跨端应用脚手架。
- [create-expo-module-oh (`create-expo-module`)](./packages/create-expo-module/README.md)：创建同时支持 Android、iOS、HarmonyOS 的本地或独立原生模块脚手架。
- [create-expo-nightly-oh (`create-expo-nightly`)](./packages/create-expo-nightly/README.md)：用于创建 Nightly 预览版工程的脚手架工具。
- [@expo/cli](./packages/@expo/cli/README.md)：Expo 命令行工具，集成鸿蒙伴生同步、`prebuild -p harmony`、`build:harmony` 与 `run:harmony`。
- [@expo/config](./packages/@expo/config/README.md)：读取与标准化 `app.json` / `app.config.ts`，支持 `harmony` 平台识别。
- [@expo/config-plugins](./packages/@expo/config-plugins/README.md)：提供 `withHarmonyModuleJson5`、`withHarmonyAppJson5`、`withHarmonyPermissions` 等鸿蒙配置插件 Mods。
- [@expo/config-types](./packages/@expo/config-types/README.md)：扩展 `ExpoConfig` 的 `harmony` 平台字段与 TypeScript 类型定义。
- [@expo/metro-config](./packages/@expo/metro-config/README.md)：支持按目标平台动态解析伴生包差异、相对导入与资源文件的 Metro 配置。
- [@expo/prebuild-config](./packages/@expo/prebuild-config/README.md)：在 `expo prebuild -p harmony` 期间自动编排鸿蒙基础配置插件。
- [babel-preset-expo](./packages/babel-preset-expo/README.md)：Expo 官方 Babel 预设，按平台适配鸿蒙 Worklets 与 Widgets 转换。
- [expo-modules-autolinking](./packages/expo-modules-autolinking/README.md)：自动发现、校验并生成鸿蒙模块注册代码（`ExpoModulesProvider.ets`）与 OHPM 依赖。
- [expo-doctor](./packages/expo-doctor/README.md)：项目健康诊断工具，识别上游 SDK 版本与配对的鸿蒙伴生版本。
- [expo-env-info](./packages/expo-env-info/README.md)：收集开发机 Node、Expo 与鸿蒙工具链环境诊断信息。
- [expo-module-scripts](./packages/expo-module-scripts/README.md)：为 Expo 模块提供构建、类型检查、测试与鸿蒙 HAR 打包脚本。
- [expo-module-template](./packages/expo-module-template/)：同时包含 Android、iOS 与 HarmonyOS 骨架的模块工程模板（供 `create-expo-module-oh` 使用）。
- [expo-modules-test-core](./packages/expo-modules-test-core/README.md)：Expo 原生模块单元测试核心辅助工具。
- [expo-test-runner](./packages/expo-test-runner/README.md)：Expo 模块自动化测试运行器。
- [install-expo-modules](./packages/install-expo-modules/README.md)：为已有 Bare React Native / RNOH 工程集成 Expo Modules 的命令行工具。
- [jest-expo](./packages/jest-expo/README.md)：内置 HarmonyOS 平台预设与快照解析器的 Jest 测试套件。
- [patch-project](./packages/patch-project/README.md)：支持对 CNG 生成后的 `harmony/` 原生工程进行可持久化补丁管理。
- [uri-scheme](./packages/uri-scheme/README.md)：管理与测试 HarmonyOS / Android / iOS URL Scheme 及 `hdc` 深链拉起。

### 直接复用上游官方包（25 个）

以下 25 个纯 JS、Node 宿主工具、ESLint 规则或平台专属包无需鸿蒙伴生差异，在应用中直接安装和使用官方 npm 包即可（本仓库保留目录仅作 SDK 57 上游源码对照）：

<details>
<summary>点击展开 25 个直接复用上游包列表</summary>

- `@expo/devtools`、`@expo/env`、`@expo/image-utils`、`@expo/json-file`、`@expo/metro-file-map`、`@expo/osascript`、`@expo/package-manager`、`@expo/pkcs12`、`@expo/plist`、`@expo/require-utils`、`@expo/router-server`、`@expo/schema-utils`、`@expo/schemer`
- `eslint-config-expo`、`eslint-config-universe`、`eslint-plugin-expo`
- `expo-apple-authentication`、`expo-codemod`、`expo-modules-jsi`、`expo-processing`、`expo-server`、`expo-standard-web-crypto`、`expo-type-information`、`pod-install`、`submit-expo-feedback`

</details>

---

## 仓库目录与维护文档

- [`packages/`](./packages/README.md)：包含 22 个源码适配包、93 个鸿蒙伴生包及 25 个上游对照目录，详见 [包目录维护与单包构建指南](./packages/README.md)。
- [`apps/expo-example/`](./apps/expo-example/README.md)：覆盖全部 140 个包范围的综合演示与真机自动化验证工程。
- [`tools/harmony/`](./tools/harmony/README.md)：工作区构建、HAR 编译、发布归档与真机验收工具链文档。
- [伴生包架构设计与实施方案](./tools/harmony/docs/COMPANION.md) · [伴生包构建与验收记录](./tools/harmony/companion/README.md) · [逐包源码与用例核对表](./tools/harmony/docs/PARITY.md) · [真机验收记录](./tools/harmony/docs/DEVICE.md)

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](./LICENSE) 协议下开放源代码。部分上游依赖遵循各自原开源协议（如 BSD 等）。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
