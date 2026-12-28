# Expo SDK 57 的 HarmonyOS 适配

本目录提供工作区内的构建和真机验证工具。开发分支的业务模块直接依赖官方包，鸿蒙原生实现与 JS 差异位于 [packages](../../packages/README.md)，仓库内示例和构建工具均使用这份源码。下文涉及原整包发行版的说明适用于已发布版本。

[伴生包方案](./docs/COMPANION.md)已在仓库外验证仅替换 `expo` 的接入流程。在仓库根目录运行 `pnpm harmony:companions` 可生成 [93 个伴生包的独立源码工程](../../packages/README.md)和本地归档。[验收记录](./companion/README.md)列出了已验证的项目与平台。`@expo-rnoh/expo@57.0.34-oh.7` 内置 93 个伴生包，新工程使用 `npx create-expo-oh@latest my-app`。下文的整包 SDK 命令供旧项目使用。

## 保留的上游源码

[逐包清单](./COMPANION_PACKAGES.csv)中标记为“官方 npm 包”的 25 个目录保留 SDK 57 上游内容，供源码对照。根 `package.json` 和 `pnpm-workspace.yaml` 同时将它们排除出工作区。使用方按公开包名安装，避免本地目录覆盖 npm 发行物。需要排查运行行为时，请从使用方的 `node_modules` 查看实际加载的版本。修改这些参考目录不会改变应用逻辑。

在仓库根目录执行 `node --test tools/harmony/upstream-packages.test.cjs` 可复查目录、工作区和安装器。两份工作区配置在 `packages/` 下列入 22 个源码适配包和 93 个伴生包。新增或移除参考包时，核对工作区范围、依赖和锁文件。

## 组件验证范围

运行 `node tools/harmony/audit-components.cjs --check` 和 `node --test tools/harmony/components.test.cjs` 可复查组件静态规则、渲染及回调。验证组件时，需分别核对模块加载、渲染和真机交互。

## Expo CLI 的鸿蒙命令

应用、脚手架和本地模块直接使用 Expo CLI。鸿蒙实现位于 [packages/@expo/cli/src/run/harmony](../../packages/@expo/cli/src/run/harmony)，由 CLI 的构建流程打包原生模板和脚本。应用不依赖 SDK 仓库中的 tools 目录。

| 命令 | 用途 |
| --- | --- |
| `npx expo prebuild -p harmony` | 生成并更新鸿蒙工程 |
| `npx expo build:harmony` | 编译 HAP，指定 `--sign` 可签名 |
| `npx expo build:harmony --module my-sensor` | 在应用中编译单个模块的 release HAR |
| `npx expo build:harmony --prepare-only` | 只准备宿主，指定 `--bundle` 可同时生成 JS 包 |
| `npx expo run:harmony` | 构建签名包，安装到已连接设备并启动 |

已有项目升级时，请更新 `@expo/cli` 对应的鸿蒙包，删除旧的 `harmony-tools` 依赖及其 pnpm 覆盖项，将旧脚本改成上表的命令。仓库中现有的 `harmony:build` 脚本仍然可用。

## 创建三端项目

生成发行包后运行 `node .expo/harmony-release/create-expo.cjs ../my-app --bundle-name com.example.myapp`。脚手架默认安装依赖并准备可继续构建的原生工程。进入新目录后执行 `pnpm run build:harmony` 或配置签名后执行 `pnpm run harmony`。模板和安装选项见 [create-expo](../../packages/create-expo/README.md)。

同一个工程里执行 `pnpm android`、`pnpm ios` 可分别运行 Android 和 iOS。四个托管模板按需生成原生目录，`bare-minimum` 创建时就提供三个原生目录。保持生成的 `.pnpmfile.cjs`，它将 RNOH 适配包的 JS 依赖和 Android、iOS 使用的版本分开。

`pnpm et publish` 的候选包限定为 `@expo-rnoh/*`、`create-expo-oh`、`create-expo-module-oh`。发布前检查登录账号对已有包的写权限，新建作用域包时核对组织成员身份。npm 仍会校验具体发布权限。权限不足会停止流程。普通发布不再自动授予团队写权限。

## 完整性检查

[逐包核对表](./docs/PARITY.md) 将 140 个工作区包和真机用例关联起来。先运行 `node tools/harmony/audit.cjs` 对照 Kotlin 与 ArkTS 声明，真机验证后运行 `node tools/harmony/report.cjs` 和 `node tools/harmony/parity.cjs`。使用 `--check` 复核核对表是否与源码及最新报告一致。可执行的边界测试位于 `tools/harmony/parity.test.cjs`。

目录复制采用同级暂存目录，写入完成后替换目标。HAP 中的 `rawfile/assets` 通过 `Paths.bundle` 只读访问。图像控件支持多源选图、缓存策略和容量限制、BlurHash 与 ThumbHash。GIF 动画在独立 ArkUI 视图中解码，帧预算 64 MiB。桌面卡片、图片动效和布局仍需分别进行视觉检查。

## 单独发布修复版

同一上游版本的 `-oh.N` 代表向后兼容的修复。例如修复 `expo-video` 时将该包的版本从 `57.0.5-oh.1` 升至 `57.0.5-oh.2`。发布任务会同步该库的鸿蒙工程和 HAR 版本。执行 `node tools/harmony/bundled-versions.cjs` 可刷新工作区的版本表。已发布的 SDK 和脚手架无需为这次修复重新发包。

保留依赖方声明的最低版本。要求 `57.0.5-oh.1` 的 HAR 可以使用 `57.0.5-oh.2`，反过来不行。发布前要确认 JS 接口和原生接口仍兼容。涉及不兼容的变更时，应更新基线并同步依赖方。

## 模板维护

应用脚手架直接内置五个原始 SDK 57 模板。更新模板时请复核上游文件、模板版本及 [create-expo-oh](../../packages/create-expo/README.md) 的离线测试。发布伴生版时先构建并验证伴生包和入口，最后发布脚手架。

[应用模板](../../templates/) 保持上游布局。[鸿蒙宿主](../../template-files/harmony-host) 由原生构建和预构建命令读取。电量示例位于 [examples/battery](../../template-files/harmony-app/examples/battery)。

在应用目录运行 `pnpm exec expo prebuild -p harmony` 生成 `harmony/`。已有 JS 依赖时，`--no-install` 可以只生成原生文件。只声明鸿蒙平台时可省略 `-p harmony`。三端模板默认生成 Android、iOS 和鸿蒙工程。新模板的仓库外验收见 [create-expo](./docs/CREATE_EXPO.md)。

## 复现示例

在仓库根目录运行。需要安装 DevEco Studio，配置好 `ohpm`、`hvigorw`、`hdc` 和 SDK 环境。脚本默认使用 macOS 的 DevEco Studio SDK，可用 `DEVECO_SDK_HOME` 覆盖。依赖使用 pnpm 10.28.2，鸿蒙示例的 Worklets 与 Reanimated 版本必须和对应原生 HAR 匹配。

```sh
pnpm --filter 'expo-example...' --filter '@expo-rnoh/jest-expo...' --filter 'create-expo-oh...' install --ignore-scripts --frozen-lockfile
pnpm --filter @expo-rnoh/cli exec taskr build
pnpm exec tsc -p packages/@expo/metro-config
pnpm exec tsc -p packages/expo-modules-autolinking
node tools/harmony/build-library.cjs apps/expo-example
node tools/harmony/build-hap.cjs apps/expo-example --sign
```

签名配置默认来自示例目录的 `signing/signing-config.json5`，也可设置 `EXPO_HARMONY_SIGNING_CONFIG_FILE`。去掉 `--sign` 可构建未签名包。默认工程位于应用根目录的 `harmony/`，各模块的独立产物位于 `packages/<包>/harmony/library.har`（入口为 `packages/expo/harmony/library.har`）。示例内另有图片和原生服务两个探针包，仅用于测试，不参与 SDK 发行。

如果已有非空的 `harmony/` 且没有 `.expo-rnoh-generated` 标记，显式 prebuild 会拒绝覆盖，run 和 build 会改用 `.expo/harmony-host/`。下方安装命令以默认工程为例。

```sh
hdc install -r apps/expo-example/harmony/entry/build/default/outputs/default/entry-default-signed.hap
hdc shell aa start -b com.hoperun.expo.example -a EntryAbility
```

## 包名与版本

应用和模块脚手架分别发布为 `create-expo-oh` 和 `create-expo-module-oh`。其余上游包名中的 `@expo/` 替换为 `@expo-rnoh/`，无作用域的包名直接添加 `@expo-rnoh/`。这些包的 npm 清单使用 `@expo-rnoh/<包名>` 和 `上游版本-oh.N`。例如 `@expo-rnoh/expo-video@57.0.5-oh.1`。应用通过 `expo-video` 导入，工作区用 `workspace:@expo-rnoh/expo-video@*` 指向本地实现。发布时写入对应的 npm 别名。这里提供完整 JS 实现，无需同时安装一份同名上游 JS 包。

包根目录的 `harmony/oh-package.json5` 使用内部名 `@expo-rnoh-internal/<包名>`。可分发的 `harmony/library/oh-package.json5` 和 HAR 使用 `@expo-rnoh/<包名>`。升级时同步修改 npm 版本、两个 OHPM 清单及依赖方的精确版本。自动验包会检查名称、版本、别名及依赖是否匹配。

## CLI 版本清单

运行 `node tools/harmony/bundled-versions.cjs` 按软件包的 `harmony.alias`、真实包名和版本更新 `packages/expo/bundledNativeModules.json`。加 `--check` 只检查是否同步。原导入名是键，鸿蒙模块的值为 `npm:@expo-rnoh/<包名>@<版本>`。React、RNOH 和导航相关第三方依赖使用 `template-files/harmony-app/sdk.json` 的版本。其余上游第三方兼容范围继续保留，不代表已经完成鸿蒙验证。

`pack.cjs` 会更新清单并按实际发布作用域生成归档。`verify-release.cjs` 对照发行清单逐项检查别名、版本、模板依赖和两个 `-oh` 脚手架入口。在未发布的情况下使用 `node .expo/harmony-release/create-expo.cjs ../my-app`。发布后可以使用 `npx create-expo-oh my-app` 和 `npx create-expo-module-oh my-module`。在已安装依赖的应用中添加 `--local` 创建本地模块。创建后无需修改业务导入名，可以直接运行 `npx expo start`、`npx expo install` 和 `npx expo run:harmony`。

## 独立工程和发布包

本分支使用 `pnpm harmony:companions --rebuild-hars` 从源码构建全部候选包。运行 `pnpm harmony:test-companions` 执行迁移后的 Node 和 Jest 测试。无需在业务包目录执行 npm 发布命令。

原生库的 `harmony/.gitignore` 保留 `*.har`，编译产物不提交到 Git。`harmony/.npmignore` 单独控制发布内容，保留 `library.har` 并排除构建缓存和本地配置。使用 `package.json` 的 `files` 白名单时也要包含 `harmony`。脚手架从 `packages/expo-module-template/harmony/npmignore` 生成同样的规则。

在仓库根目录执行以下命令。需要 DevEco Studio、`ohpm`、`hvigorw` 和示例工程的依赖。

```sh
# 编译全部 SDK 原生库
pnpm et harmony-build-packages

# 只看本次会编译的库及输出路径
pnpm et harmony-build-packages --list

# 使用短命令编译一个或多个库
pnpm et hbp expo-gl
pnpm et hbp -p expo-image,expo-video
```

默认编译 `apps/expo-example` 自动链接到的 83 个伴生原生库与 Expo 入口，跳过示例专用探针。每个模块的 release HAR 写回各自的 `harmony/library.har`。指定单库时会复用依赖库已有的 HAR，缺失时自动补编。更新示例探针时仍可执行 `node tools/harmony/build-library.cjs apps/expo-example`。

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

独立消费测试解压 21 个 npm 包并校验 HAR 内容，在仓库外导入音频、视频、通讯录、日历、媒体库、定位、任务管理、通知、更新与 SQLite 等模块并运行 release 编译。该测试检查依赖和类型链接，设备运行结果见 [真机报告](./docs/DEVICE.md)。

默认包含 84 个独立 HAR 和 141 个 npm 包，含内置鸿蒙构建功能的 Expo CLI。可设置 `EXPO_HARMONY_NPM_SCOPE` 指定 npm 作用域。OHPM 的原生包名独立配置。详情见 [发行说明](./docs/DISTRIBUTION.md)。检查外部应用时，从解压后的发行目录运行 `node create-expo.cjs ../my-app`，按发行说明安装并运行 `pnpm run build:harmony`。

## 验证

下列第一条命令重新构建并覆盖安装示例的自动验证包，要求仅连接一台目标设备。请保持设备解锁并让示例处于前台。脚本核对首页可见文字和布局，点击“真机验证”和“运行自动用例”，再比对屏幕汇总与当前签名包的逐项日志。锁屏、白屏、导航失败、汇总不符或记录缺失都会导致验收失败。截图只保存在本地的 `.expo/harmony-tools/` 下。结果写入应用的 `.expo/harmony-host/results.json`。普通包和验证包均从首页启动。普通包不打印自动检查明细。安装普通包后可运行 `python3 tools/harmony/device.py --home` 单独检查首页。

```sh
node tools/harmony/verify.cjs
node tools/harmony/report.cjs
node tools/harmony/audit.cjs
```

`node tools/harmony/verify.cjs --assertions-only` 构建专用测试包并在启动后执行应用内检查。这个模式不触碰手机界面，无法验收首页、手势或结果页，完成后可用 `cd apps/expo-example && pnpm run run:harmony` 换回普通签名包。只有测试包会打印运行标识。运行时还会核对公开入口可否导入以及顶层名称是否存在。这项检查没有读出原生属性，也没有验证返回值与业务行为。

在示例目录执行 `pnpm run api:check` 可核对 [140 个包的验证位置](../../apps/expo-example/SDK_SCOPE.md)、[公开 API 目录](../../apps/expo-example/PUBLIC_API.md)、路由和手动用例入口。新增包需要指定验证位置。运行 `pnpm run api:generate` 可刷新目录，已有的用例编号会保留。

[真机记录](./docs/DEVICE.md) 分开列出了自动断言和未执行用例。[原生声明对照](./docs/ANDROID.md) 只做静态扫描。部分 API 由 JS、共享对象或 C++ 提供，同名检查无法说明行为是否与 Android 一致。

前台验收由 `createRunCollector` 分段合并同一进程、同一运行标识的 hilog 测试行。进程变化或其他场次开始时清空旧记录，无法衔接的日志、重复编号和条数不符会阻止验收。系统数据页面的临时记录流程用例（如 `expo-calendar` 的 `F-06-001`、`expo-contacts` 的 `F-08-001`、`expo-media-library` 的 `F-06-001`）必须在前台单独执行，先检查授权，再运行临时记录写入与清理。合成快照和异常测试不能替代这部分。

## 鸿蒙导航

默认的 `import { Stack } from 'expo-router'` 保留 SDK 57 的 Native Stack。它通过 `react-native-screens` 使用鸿蒙的 `Navigation`、`NavPathStack` 和 `NavDestination`。需要 JS 栈的应用仍能显式导入 `expo-router/js-stack`。

- `rnoh-packages.cjs` 在宿主中补齐 Screens 4.9.1 已实现但缺少注册的 `RNSScreenContentWrapper`，由 Screens 自己的构建器挂载页面内容。它只在注册表没有该项时补充，不额外创建 RNSScreen。
- `packages/@expo/metro-config/src/harmonyResolver.ts` 合并重复的原生组件声明并保留布尔手势属性。应用无需在自己的 Metro 配置内维护这些映射。
- 顶部标签和分栏导航使用 JS 布局与 React Navigation 路由状态，示例入口在 Expo Router 的 F-11-001。需另外核对滑动、列宽、自定义栏和窄屏返回。
- 普通 ArkUI 返回由原生页面栈处理。未消费的返回交给入口页的 `onBackPress` 和 RNOH BackHandler。不要再添加一个无条件 `router.back()`，以免重复出栈。

在示例首页运行 `python3 tools/harmony/device.py --back` 可检查真实的原生页面编号、左边缘返回、右边缘返回和系统返回键。验收还要求上一页的控件消失、显示目标页、恢复此前页面编号且进程不重启。这组检查已纳入 `verify.cjs`。

在手机竖屏首页、验证结果页或对应的用例页运行 `python3 tools/harmony/router-device.py` 可复查顶部标签的计数保持、路径和分栏返回。设备需保持在示例应用前台。使用同一验证包完成前台验收后，可将该命令的输出重定向到 `.expo/harmony-tools/router-guard-device.log`，再运行 `node tools/harmony/report.cjs --router`。脚本核对签名包摘要、测试日志和本轮截图时间，单独记录导航结果。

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
- [签名更新](./docs/UPDATES.md) 需要配置专用服务和公钥证书。示例使用内嵌资源。Push Kit、后台定位和冷启动的条件见[后台验收](./docs/BACKGROUND.md)。系统调度可持久化待处理事件，进程回收后不能直接执行无界面 JS。
- 续传依赖服务端返回有效的 Range 和版本标识。无标识时会重新请求完整资源。扫码预览、视频缓存、音轨与字幕切换、后台音频、录音设备切换和画中画还要分别验收。
- 设备支持的控件与 SwiftUI、Compose 存在差异。底部弹层支持多停靠点，选择器提供菜单和滚轮模式。滚轮及拖动手感仍需真机验收。
- GL 已接入 EGL、离屏截图和 Worklets UI 线程。预览纹理按最长边 192 像素、每次上传后间隔 100 毫秒传输，合成帧与真实相机验收分开记录。鸿蒙系统卡片采用标题、摘要和按钮模板，事件在应用再次活跃时处理。
- 部分系统接口具有平台差异，例如 Google Play 服务、Apple Live Activities。玻璃效果使用 ArkUI 模糊，系统能力查询按平台实际情况返回。

## URI Scheme 与深链

在应用目录执行 `pnpm exec uri-scheme list --harmony` 查看原生注册。在没有原生目录的纯鸿蒙项目中，命令可以先编辑静态 Expo 配置。使用 `pnpm exec uri-scheme add demo --harmony` 添加协议，或用 `remove` 删除。两者均支持 `--dry-run`。重新构建并安装后，通过 `pnpm exec uri-scheme open 'demo://details' --harmony` 验证设备是否按协议匹配到该应用。目标路由必须存在。

预构建和创建项目共用同一套注册逻辑。平台配置 `expo.harmony.scheme` 优先于 `expo.scheme`，支持字符串和数组。普通预构建保留额外的用户规则。手工修改动态应用配置后请重新生成工程。此 CLI 管理自定义协议，HTTP(S) App Links 的域名验证需单独完成。验收范围见 [URI Scheme 验收](./docs/URI_SCHEME.md)。

## 鸿蒙配置插件及构建工具

在 `expo.harmony.permissions` 中声明权限名数组。生成工程时会保留模块自带的权限及用途说明，并按名称去重。需要在安装后向用户申请的权限仍需通过运行时 API 请求。

项目的 `expo.plugins` 可以注册本地插件。下例通过 `expo/config-plugins` 修改入口模块。

```js
const { withHarmonyModuleJson5 } = require('expo/config-plugins');
module.exports = (config) =>
  withHarmonyModuleJson5(config, (config) => {
    config.modResults.module.description = '$string:module_desc';
    return config;
  });
```

另有 `withHarmonyAppJson5`、`withHarmonyBuildProfile`、`withHarmonyOhPackage`、`withHarmonyEntryOhPackage` 和 `withHarmonyPermissions`。文件修改在主工程生成后、打包前执行。修改前会解析 JSON5，写回格式为 JSON。执行 `prebuild --clean` 时保留旧工程备份。

使用 `expo.experiments.inlineModules.watchedDirectories` 指定应用内的 ArkTS 源码目录，例如 `["src/native"]`。入口类使用 `export class DemoModule extends ExpoModule`，构造函数接收 ExpoModuleContext。生成工具将 .ets 文件复制到 entry 的 ExpoInline 目录并注册类。重名类会中止生成。

在项目目录运行 `fingerprint fingerprint:generate --platform harmony` 检查原生工程和自动链接的 HAR。使用本地缓存提供程序时传入 `platform: 'harmony'` 和含 `buildMode`、`signed`、可选 `product`、`architecture` 的 runOptions。缓存只接受 HAP，调用方需要提供与构建输入一致的 fingerprintHash。
