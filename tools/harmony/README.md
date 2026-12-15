# Expo SDK 57 的 HarmonyOS 适配

本目录提供工作区内的构建和真机验证工具。当前目标是使用 RNOH、ArkTS 和 C++ 在 ARM64 鸿蒙设备上独立运行示例应用。保留上游 Android、iOS 工程，便于核对行为和同步版本。鸿蒙 HAP 独立打包。

## 创建鸿蒙项目

生成发行包后运行 `node .expo/harmony-release/create-expo.cjs ../my-app --bundle-name com.example.myapp`。脚手架默认安装依赖并准备可继续构建的原生工程。进入新目录后执行 `pnpm run build:harmony` 或配置签名后执行 `pnpm run harmony`。模板和安装选项见 [create-expo](../../packages/create-expo/README.md)。

## 模板维护

五个模板的发布包名和版本直接取自各自的 `package.json`，例如 `@expo-rnoh/expo-template-default@57.0.36-oh.1`。`harmony.alias` 保留原模板目录名。鸿蒙发布请使用 `tools/harmony/pack.cjs` 生成的归档或仓库发布命令。直接在模板源码目录执行 `npm pack` 会打入 Android 和 iOS 兼容文件，请勿直接发布该目录。

应用源码位于 `templates/expo-template-*/harmony-app/`，原生工程位于 `templates/expo-template-bare-minimum/harmony/`。共用依赖和应用文件来自 `template-files/harmony-app/`，原生配置来自 `template-files/harmony/` 与 `template-files/harmony-paths.json`。请勿编辑 `packages/create-expo/build/` 下的构建产物。

在应用目录运行 `pnpm exec expo prebuild -p harmony` 生成 `harmony/`。已有 JS 依赖时，`--no-install` 可以只生成原生文件。只声明鸿蒙平台时可省略 `-p harmony`。混合项目默认继续生成原来的 iOS 和 Android 工程。新模板的仓库外验收见 [create-expo](CREATE_EXPO.md)。

## 复现示例

在仓库根目录运行。需要安装 DevEco Studio，配置好 `ohpm`、`hvigorw`、`hdc` 和 SDK 环境。脚本默认使用 macOS 的 DevEco Studio SDK，可用 `DEVECO_SDK_HOME` 覆盖。依赖使用 pnpm 10.28.2，鸿蒙示例的 Worklets 与 Reanimated 版本必须和对应原生 HAR 匹配。

```sh
pnpm --filter 'expo-example...' --filter '@expo-rnoh/jest-expo...' --filter 'create-expo-rnoh...' install --ignore-scripts --frozen-lockfile
pnpm --filter @expo-rnoh/cli exec taskr build
pnpm exec tsc -p packages/@expo/metro-config
pnpm exec tsc -p packages/expo-modules-autolinking
node tools/harmony/build-library.cjs apps/expo-example
node tools/harmony/build-hap.cjs apps/expo-example --sign
```

签名配置默认来自示例目录的 `signing/signing-config.json5`，也可设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`。去掉 `--sign` 可构建未签名包。生成的工程在应用的 `.expo/harmony-host` 下，各模块的独立产物位于 `packages/<包>/harmony/library.har`。示例内另有图片和原生服务两个探针包，仅用于测试，不参与 SDK 发行。

```sh
hdc install -r apps/expo-example/.expo/harmony-host/entry/build/default/outputs/default/entry-default-signed.hap
hdc shell aa start -b cn.baoshuo.expoexample -a EntryAbility
```

## 包名与版本

独立脚手架的包名为 `create-expo-rnoh`。其余鸿蒙包的 npm 清单使用 `@expo-rnoh/<包名>` 和 `上游版本-oh.N`。例如 `@expo-rnoh/expo-video@57.0.5-oh.1`。应用通过 `expo-video` 导入，工作区用 `workspace:@expo-rnoh/expo-video@*` 指向本地实现。发布时写入对应的 npm 别名。这里提供完整 JS 实现，无需同时安装一份同名上游 JS 包。

包根目录的 `harmony/oh-package.json5` 使用内部名 `@expo-rnoh-internal/<包名>`。可分发的 `harmony/library/oh-package.json5` 和 HAR 使用 `@expo-rnoh/<包名>`。升级时同步修改 npm 版本、两个 OHPM 清单及依赖方的精确版本。自动验包会检查名称、版本、别名及依赖是否匹配。

## 独立工程和发布包

每个原生库有自己的 `harmony/build-profile.json5`、`oh-package.json5`、`hvigorfile.ts`、`AppScope/` 和 `library/`。源码在 `library/src/main/ets`，C++ 代码在 `library/src/main/cpp`。业务包通过 OHPM 导入核心库的公开接口。运行一次批量构建后，可以直接从 DevEco Studio 打开对应的 `harmony/` 目录。

```sh
node tools/harmony/build-library.cjs apps/expo-example --module expo-battery
node tools/harmony/build-library.cjs apps/expo-example --module expo-camera
```

单模块模式直接在独立工程里运行 ohpm 和 Hvigor。批量模式按应用依赖创建多模块构建工程，编译器会为每个库分别生成 release HAR。脚本检查包名、版本和依赖后再写回对应目录。依赖文件通过 `.deps/` 链接，移动工作区后可以执行 `node tools/harmony/build-library.cjs apps/expo-example --prepare-only` 重新生成。JS 与工具包无需创建空 HAR 工程。

批量编译和验证后在仓库根目录执行以下命令。产物在 `.expo/harmony-release/`，不会上传到公共注册表。

```sh
node tools/harmony/pack.cjs
node tools/harmony/verify-release.cjs
node tools/harmony/test-consumer.cjs
(cd .expo && COPYFILE_DISABLE=1 tar czf expo-rnoh-sdk-57.tar.gz harmony-release)
```

默认包含 84 个独立 HAR 和 102 个 npm 包，含构建工具。可设置 `EXPO_HARMONY_NPM_SCOPE` 指定 npm 作用域。OHPM 的原生包名独立配置。详情见 [发行说明](DISTRIBUTION.md)。检查外部应用时，从解压后的发行目录运行 `node create-expo.cjs ../my-app`，按发行说明安装并运行 `pnpm run build:harmony`。

## 验证

下列第一条命令重新构建并覆盖安装示例的自动验证包，要求仅连接一台目标设备。请保持设备解锁并让示例处于前台。脚本核对首页可见文字和布局，点击“真机验证”和“运行自动用例”，再比对屏幕汇总与当前签名包的逐项日志。锁屏、白屏、导航失败、汇总不符或记录缺失都会导致验收失败。截图只保存在本地的 `.expo/harmony-tools/` 下。结果写入应用的 `.expo/harmony-host/results.json`。普通包和验证包均从首页启动。普通包不打印自动检查明细。安装普通包后可运行 `python3 tools/harmony/device.py --home` 单独检查首页。

```sh
node tools/harmony/verify.cjs
node tools/harmony/report.cjs
node tools/harmony/audit.cjs
```

`node tools/harmony/verify.cjs --assertions-only` 构建专用测试包并在启动后执行应用内检查。这个模式不触碰手机界面，无法验收首页、手势或结果页，完成后可用 `cd apps/expo-example && pnpm run run:harmony` 换回普通签名包。只有测试包会打印运行标识。运行时还会核对公开入口可否导入以及顶层名称是否存在。这项检查没有读出原生属性，也没有验证返回值与业务行为。

在示例目录执行 `pnpm run api:check` 可核对 [140 个包的验证位置](../../apps/expo-example/SDK_SCOPE.md)、[公开 API 目录](../../apps/expo-example/PUBLIC_API.md)、路由和手动用例入口。新增包需要指定验证位置。运行 `pnpm run api:generate` 可刷新目录，已有的用例编号会保留。

[真机记录](DEVICE.md) 分开列出了自动断言和未执行用例。[原生声明对照](ANDROID.md) 只做静态扫描。部分 API 由 JS、共享对象或 C++ 提供，同名检查无法说明行为是否与 Android 一致。

## 鸿蒙导航

默认的 `import { Stack } from 'expo-router'` 保留 SDK 57 的 Native Stack。它通过 `react-native-screens` 使用鸿蒙的 `Navigation`、`NavPathStack` 和 `NavDestination`。需要 JS 栈的应用仍能显式导入 `expo-router/js-stack`。

- `rnoh-packages.cjs` 在宿主中补齐 Screens 4.9.1 已实现但缺少注册的 `RNSScreenContentWrapper`，由 Screens 自己的构建器挂载页面内容。它只在注册表没有该项时补充，不额外创建 RNSScreen。
- `packages/@expo/metro-config/src/harmonyResolver.ts` 合并重复的原生组件声明并保留布尔手势属性。应用无需在自己的 Metro 配置内维护这些映射。
- 顶部标签和分栏导航使用 JS 布局与 React Navigation 路由状态，示例入口在 Expo Router 的 F-11-001。需另外核对滑动、列宽、自定义栏和窄屏返回。
- 普通 ArkUI 返回由原生页面栈处理。未消费的返回交给入口页的 `onBackPress` 和 RNOH BackHandler。不要再添加一个无条件 `router.back()`，以免重复出栈。

在示例首页运行 `python3 tools/harmony/device.py --back` 可检查真实的原生页面编号、左边缘返回、右边缘返回和系统返回键。验收还要求上一页的控件消失、显示目标页、恢复此前页面编号且进程不重启。这组检查已纳入 `verify.cjs`。

在手机竖屏首页运行 `python3 tools/harmony/router-device.py` 可复查顶部标签的计数保持、路径和分栏返回。此检查从未筛选的首页或用例页开始，设备需保持在示例应用前台。

## 单独核对普通签名包

保留上次验证包的 `results.json`。普通签名包安装后，从首页运行下列命令。第一项检查完成后重新打开同一个普通包的未筛选首页，再运行后三项。两次操作之间不要重建 HAP。脚本按包文件时间排除旧截图。

```sh
python3 tools/harmony/router-device.py > .expo/harmony-tools/router-guard-device.log
python3 tools/harmony/device.py --back > .expo/harmony-tools/final-ui-back.log
python3 tools/harmony/device.py --start > .expo/harmony-tools/final-ui-start.log
python3 tools/harmony/device.py --summary > .expo/harmony-tools/final-ui-summary.log
node tools/harmony/record-foreground.cjs --router
node tools/harmony/report.cjs
```

只做基础导航和汇总验收时，可跳过第一条命令并去掉 `--router`。保留在 `.expo/harmony-evidence` 中的截图和汇总不进入 npm 包。报告分别标出验证包和普通包的摘要。

## 目前的边界

- 构建流程按应用的依赖树解析原生库。实际发行前仍需确认命名空间、签名和权限范围。本机只做了本地打包和验包。
- 真机自动检查覆盖注册、状态查询和部分功能。相机、相册、通讯录、定位等需授权的实际操作，后台唤醒、桌面卡片、视觉效果和依赖外部服务的流程尚未全部验收。
- [签名更新](UPDATES.md) 需要配置专用服务和公钥证书。示例使用内嵌资源。Push Kit、后台定位和冷启动的条件见[后台验收](BACKGROUND.md)。系统调度可持久化待处理事件，进程回收后不能直接执行无界面 JS。
- 续传依赖服务端返回有效的 Range 和版本标识。无标识时会重新请求完整资源。扫码预览、视频缓存、音轨与字幕切换、后台音频、录音设备切换和画中画还要分别验收。
- 设备支持的控件与 SwiftUI、Compose 存在差异。底部弹层仅采用首个停靠点，选择器提供菜单模式。
- GL 已接入 EGL 和离屏截图。相机纹理及 Worklets 的 UI 运行时仍缺支持。鸿蒙系统卡片采用标题、摘要和按钮模板，事件在应用再次活跃时处理。
- 部分系统接口具有平台差异，例如 Google Play 服务、Apple Live Activities。玻璃效果使用 ArkUI 模糊，系统能力查询按平台实际情况返回。

## URI Scheme 与深链

在应用目录执行 `pnpm exec uri-scheme list --harmony` 查看原生注册。在没有原生目录的纯鸿蒙项目中，命令可以先编辑静态 Expo 配置。使用 `pnpm exec uri-scheme add demo --harmony` 添加协议，或用 `remove` 删除。两者均支持 `--dry-run`。重新构建并安装后，通过 `pnpm exec uri-scheme open 'demo://details' --harmony` 验证设备是否按协议匹配到该应用。目标路由必须存在。

预构建和创建项目共用同一套注册逻辑。平台配置 `expo.harmony.scheme` 优先于 `expo.scheme`，支持字符串和数组。普通预构建保留额外的用户规则。手工修改动态应用配置后请重新生成工程。此 CLI 管理自定义协议，HTTP(S) App Links 的域名验证需单独完成。验收范围见 [URI Scheme 验收](URI_SCHEME.md)。
