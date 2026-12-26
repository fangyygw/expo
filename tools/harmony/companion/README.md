# SDK 57 伴生包构建及验收

适用于官方 `expo@57.0.34`、React Native 0.86.3 和目录中锁定的模块版本。[版本校验](./release-version.cjs)保留各包 `package.json` 中的完整版本号，包括 `-oh.N` 修订号。工具依赖、入口清单和脚手架使用相同的精确版本。测试注册服务只监听本机，测试锁文件含临时注册表地址，不能复制到交付工程。

## 应用侧变化

原版 Expo SDK 57 工程仅替换 `expo` 一项，依赖名仍为 `expo`。精确版本取自目标注册表中已验证的伴生版入口。工作区的版本号可能与公共 npm 上的旧版实现重合，不能据此认定该版本已支持伴生包。旧版批量别名工程需要另行迁移。

- 入口由官方 npm 归档生成。保留原始 bin、JS、类型、资源、模板、Android、iOS 与 `bundledNativeModules.json`。修改 `package.json` 的标识、工具依赖和分发字段，在 `tsconfig.base.json` 中排除两个鸿蒙生成目录，新增 `harmony/` 目录。工作区使用 `packages/expo/harmony/companion-index.cjs` 读取本地源码，外部工程从 `expo/harmony/companions/` 读取内置归档。
- `expo install expo-image` 安装官方模块并同步鸿蒙依赖。直接执行 `npm install` 或 `pnpm add` 时，包管理器只管应用依赖。下一次鸿蒙预构建、构建或运行会同步，也可主动执行 `expo install --fix`。通用的 `expo start` 也会尝试同步。应用的 `package.json` 不会多出每个业务模块的鸿蒙别名。
- 应用沿用 npm 或 pnpm。CLI 在 `.expo/harmony/` 内调用本机 npm，禁用生命周期脚本，按实际依赖及原生传递依赖选择内置包并校验 SHA-512。锁文件中的伴生包地址为相对的 `file:companions/*.tgz`。无需从 npm 单独下载这 93 个包。RNOH 运行时和适配库仍通过 npm 获取。应用外层使用 pnpm 时仍须有 npm。更换原生依赖后需重启 Metro 并重新构建应用。
- 本地新版 CLI 将依赖固定放在 `.expo/node_modules/`，例如 `.expo/node_modules/@expo-rnoh/expo-sms/`。在同一 SDK 和运行时下，新增伴生包只需离线解包变化项，移除时只清理不再被引用的伴生包。若运行时或适配库变化、共享链接失效，CLI 会重新准备整套依赖，成功后替换旧目录。npm 工程可复用主锁中校验值及依赖关系匹配的包。
- 旧版按哈希存放的缓存会在迁移时检查。原生工程或 OHPM 锁文件还引用的目录先保留，完成一次 `npx expo prebuild -p harmony` 或正常鸿蒙构建并刷新 OHPM 后再清理。仅执行 `--prepare-only` 或 `--no-install` 不会刷新 OHPM 锁。此行为需要带有新版 CLI 和索引读取逻辑的 SDK。
- 正常项目提交原有包管理器锁和 `harmony-lock.json`，忽略 `.expo/`。CI 按已提交的锁恢复，版本不一致会报错。`expo install --check` 只读，`--no-install` 需要事先同步，离线恢复需要本机已有 npm 缓存。
- `expo prebuild -p harmony` 在应用根目录生成 `harmony/`，与 `android/`、`ios/` 同级。有未受 CLI 管理的原生目录时沿用原有保护逻辑。需要有效的 `harmony.bundleName` 或 `android.package`。真机仍需与应用标识及设备匹配的调试签名。

## 维护者构建

安装工作区依赖后，每个伴生包可在自己的目录运行 `npm pack` 或 `pnpm pack`，也可在根目录执行 `pnpm --filter @expo-rnoh/expo-sms run harmony:build`。见[单包构建](../../../packages/README.md#开发和验证)。使用 DevEco 构建时需要 `ohpm`、`hvigorw` 和 SDK。

需要组装包含全部伴生包的 Expo 入口时，在仓库根目录执行以下命令。

```sh
pnpm harmony:companions --rebuild-hars
```

已有 release HAR 时可直接执行 `pnpm harmony:companions`。使用本地已缓存的官方归档时可以传入 `--upstream <目录>`。目录应包含 [upstream.json](./upstream.json) 列出的 9 份官方归档。构建按 SHA-512 校验后使用其中的入口和工具版本，不读取 Git 历史或根据当前分支差异猜测要包含的文件。

批量构建按[模块映射](./modules.json)导出独立源码工程，原样复制每个伴生包的 `package.json`。逐包调用同一个 `prepack` 处理函数和 `npm pack`，将生成的 tgz 原样放入 Expo 入口。验收逐包对比源码清单、归档清单和摘要。每次默认创建独立输出目录，可以显式指定空闲路径。

```sh
work=$(mktemp -d)
pnpm harmony:companions --output "$work/sdk"
node tools/harmony/pack.cjs --support-only "$work/support"
cd "$work/sdk/source"
npm install --ignore-scripts
npm run build
```

`sdk/registry` 中的入口和 8 个运行时工具，加上 `support/npm` 中的 13 个配套包，合计 22 个 npm 归档。Nightly 脚手架的 npm 名称是 `create-expo-nightly-oh`。

`sdk/source/dist` 中的 93 个归档也可以单独发布。它们使用原有的 `@expo-rnoh/*` 名称，只包含鸿蒙实现和差异文件。业务工程继续使用官方导入名，例如 `npx expo install expo-image`。旧工程若将 `expo-image` 等依赖直接指向同名鸿蒙整包，升级前应检查版本范围和锁文件，避免解析到缺少公共 JS 入口的纯伴生包。

单独发布伴生包不会更新已发布的 Expo 入口。`@expo-rnoh/expo@57.0.34-oh.7` 按其内置清单解包，不会跟随各伴生包的 `latest` 标签改变。

独立工程只需要 TypeScript、tar 和 Node.js 即可重新生成伴生归档，已经带有本次的 HAR。开发时可用 `npm run build -- expo-image` 在独立工程内重打单个模块。更换 HAR 或伴生包内容后，要同时为 SDK 入口生成对应的新校验清单。

## 仓库外复验

回到原仓库根目录，沿用上一步的 `work`。命令会从官方模板建立临时工程。对照组和候选组在替换入口之前设置相同的 Android 应用标识。装好依赖后，脚本只更换 `expo` 这一项，检查宿主准备、模块注册、JS 打包、按锁离线恢复和回退。正常结束时清理临时工程。设置 `KEEP_EXPO_COMPANION_TEST=1` 可保留工程，本地注册服务依然随测试结束而关闭。

```sh
npm pack --ignore-scripts --pack-destination "$work" expo-template-default@57.0.36 expo-template-blank@57.0.36
node --test tools/harmony/companion.test.cjs
for pm in npm pnpm; do
  for t in blank default; do
    node tools/harmony/companion/consumer.cjs "$work/sdk/registry" "$work/expo-template-$t-57.0.36.tgz" "$pm" || exit 1
  done
  node tools/harmony/companion/consumer.cjs "$work/sdk/registry" "$work/expo-template-default-57.0.36.tgz" "$pm" --all || exit 1
done
```

`--all` 在对照工程中安装清单中每个模块的对应官方版本，同时检查 GL 与 SQLite 的原生输入、Node 工具接口和每个鸿蒙插件。该脚本不会自行启动设备。可在一次性工程里用 [检查页](./fixtures/index.tsx) 替换首页进行运行时验证。

## 发布后验证

待公共 npm 可下载本次发布的所有包后，在仓库根目录运行 `node --test tools/harmony/companion/verify-published.cjs`。需要 npm、npx、ohpm 和可用的网络。测试在临时目录使用本机已有 npm 缓存运行 `npx create-expo-oh expo-oh`，核对生成的 Expo 依赖和实际安装的 CLI，再依次安装 SMS、Video 和 SQLite，检查运行时是否被替换、是否出现多套缓存，以及鸿蒙预构建是否注册了三个模块。临时目录在测试结束后清理。

若默认命令仍创建旧版工程，应记录实际版本并等待注册表和缓存更新，重新运行原命令。仅用全新缓存或显式指定新版本的结果不能证明普通创建流程已生效。

## 本地验收记录

2026 年 12 月 24 日，macOS，Node 24.23.0，npm 11.21.3，pnpm 10.28.2。额外的 pnpm 原生构建使用 pnpm 12.26.0。

| 官方模板 57.0.36 | 附加模块 | 选中的伴生包 | npm 安装、打包、恢复及回退 | pnpm 安装、打包、恢复及回退 |
| --- | --- | ---: | --- | --- |
| 空白 | Image | 14 | 通过 | 通过 |
| 默认 Router | Camera、Blur | 26 | 通过 | 通过 |
| 默认 Router | 清单全部模块 | 93 | 通过 | 通过 |

- 重编 84 个 release HAR，包括入口和 83 个原生伴生包。另有 10 个伴生包提供 JS、插件或工具适配。26 个插件可在鸿蒙上下文独立加载。
- 正式入口内置全部 93 个伴生包，单独解包的结果与独立工程构建逐包比对。入口原有的 430 个文件中 428 个字节一致，另两份配置的变更逐项校验。
- 全量 npm 工程的未签名 HAP 构建、Pura 90 模拟器启动和 Explore 深链通过。检查页验证 16 个模块接口及一次 SQLite 内存插入和查询。重点工程 Android Debug 和 iOS 模拟器构建通过。源码映射中鸿蒙命中 68 个伴生文件，Android 和 iOS 均为零。对照、重点及全量工程补齐标准 `expo-env.d.ts` 后均通过类型检查。
- 引入 SQLite 的官方对照工程和候选工程默认都无法识别 Web 的 `.wasm` 文件。在两者临时 `metro.config.js` 的 `resolver.assetExts` 中加入 `wasm` 后均导出成功。Web 运行时还需配置相应的跨源隔离响应头，未做浏览器数据库读写验收。
- 既有基础测试还覆盖快速刷新、静态和 HTTP 图片、磁盘命中、404 事件、模糊强度和子控件点击。真机签名、相机拍摄、生物识别及所有模块的逐项设备功能回归仍需独立验收。
- 仓库示例的三端 Metro 打包通过。迁移后实测鸿蒙加载了 155 个伴生文件，Android 和 iOS 均为 0。示例工程的未签名 HAP 可在 Pura 90 模拟器打开，首页展示 92 个入口。图片用例 F-01-001 验证了加载、切换、清空和重新加载。
- 迁移修正了 pnpm 隐藏目录的内嵌资源路径，确保 HAP 和 JS 资源表一致。字体模块卸载失败时会保留已加载状态，调用方可以重试。
- 运行 `pnpm harmony:test-companions` 验证 Node 测试、配置插件、Overlay 和 Router 用例。运行 `pnpm --filter expo-example run typecheck` 和 `pnpm --filter expo-example run api:check` 检查示例声明、用例编号和目录。原平台受限行为仍记录在 [差异清单](../docs/PARITY.md) 中。
- 此前 Metro 与 Babel 编译时临时统一了 `@babel/types` 的类型解析。根锁文件因移除旧工作区业务包并切换官方依赖而更新。

93 个伴生包均沿用上游的目录名。维护源在 [packages](../../../packages/README.md)，既有全量别名项目继续使用其原生实现，避免重复注册。超出清单的版本及全部三端真机用例仍需另行验证。
