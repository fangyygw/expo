# @expo-rnoh/uri-scheme

Expo SDK 57 的 URL Scheme 命令行工具。保留 Android、iOS 命令和 Node API，增加 HarmonyOS 工程、Expo 托管配置和 HDC 设备支持。

## HarmonyOS

使用本地 SDK 创建的项目已安装 `uri-scheme`。在应用根目录运行。下面的 `harmonystarter` 需替换为应用实际注册的协议。

```sh
pnpm exec uri-scheme list --harmony
pnpm exec uri-scheme add demo --harmony --dry-run
pnpm exec uri-scheme add demo --harmony
pnpm exec expo prebuild -p harmony
pnpm run harmony
pnpm exec uri-scheme open 'demo://details?from=cli&text=Hello%20Harmony' --harmony
pnpm exec uri-scheme remove demo --harmony
```

变更协议后重新构建并安装 HAP，才能更新设备上的注册。预构建只更新工程文件。使用开发启动器时需在当前应用已能加载对应 JS 页面时验证路由。

- `list`、`add`、`remove` 支持自动识别项目。混合项目建议显式传入 `--harmony`。使用 `--module-path path/to/module.json5` 选择其他模块，`--ability OtherAbility` 指定目标，默认读取 `module.mainElement`。
- 托管项目同步更新静态 Expo 配置、`module.json5` 及 `.expo-rnoh-schemes.json`。单平台项目默认维护 `expo.scheme`。混合项目仅修改 `expo.harmony.scheme`，该字段覆盖全局值。数组可注册多个协议，空数组表示关闭此平台的自动注册。动态配置需手工维护再预构建。
- 原生工程直接修改目标 Ability 的入站 skills。保留桌面启动、出站 querySchemes 和其他 Ability。带 host、路径、校验条件的手工规则及 HTTP(S) App Links 需要自行维护。
- `open` 默认由设备系统解析 URI。使用 `--device <target>` 选择 `hdc list targets` 列出的设备。使用 `--bundle-name com.example.app --ability EntryAbility` 显式唤起，便于区分注册匹配和页面路由问题。指定包名不等同于验证系统协议匹配。传入 `--raw` 可保留原始 URI 编码。
- URI 查询参数默认按 URL 查询规则编码。文字加号用 `%2B`，文字与号用 `%26`。请用示例数据进行验证。CLI 的启动提示只表示 HDC 接受了请求，需在设备上确认实际页面。

### Node API

```js
const { Harmony } = require('@expo-rnoh/uri-scheme');
const projectRoot = process.cwd();
async function check() {
  console.log(await Harmony.getAsync({ projectRoot }));
  await Harmony.addAsync({ projectRoot, uri: 'demo', dryRun: true });
  await Harmony.openAsync({ uri: 'harmonystarter://details' });
}
check();
```

通过 SDK 的依赖别名安装时使用 `require('uri-scheme')`。自定义原生工程可选择 `modulePath` 和 `ability`，支持 `getConfigPath`、`getProjectIdAsync`、`getAsync`、`addAsync`、`removeAsync` 及 `openAsync`。

## Upstream Android and iOS usage

### CLI

```sh
# Usage
npx uri-scheme [options] [command]

# View all URIs for a project
npx uri-scheme list

# Open a URI in a simulator
npx uri-scheme open <uri> --ios

# Add a URI to your project
npx uri-scheme add <uri>
```

### Node

In order to make this package fast with npx we don't ship types or doc-blocks.

```js
import { Android, Ios } from 'uri-scheme';

Ios.openAsync({ uri: 'http://expo.dev/' });
```

## ⚙️ Options

For more information run `npx uri-scheme --help` (or `-h`)

| Options       | Description               |
| ------------- | ------------------------- |
| -V, --version | output the version number |
| -h, --help    | output usage information  |

### add

Add URI schemes to a native app.

**Options**

| Options                    | Description                                                     |
| -------------------------- | --------------------------------------------------------------- |
| `-a, --android`            | Apply action to Android                                         |
| `-i, --ios`                | Apply action to iOS                                             |
| `-n, --name <string>`      | Name to use on iOS.                                             |
| `-r, --role <string>`      | Role to use on iOS: Editor, Viewer                              |
| `--manifest-path <string>` | Custom path to use for an Android project's AndroidManifest.xml |
| `--info-path <string>`     | Custom path to use for an iOS project's Info.plist              |
| `--dry-run`                | View the proposed change                                        |
| `-h, --help`               | output usage information                                        |

**Examples**

- `uri-scheme add com.app`
- `uri-scheme add myapp`

### remove

Remove URI schemes from a native app

**Options**

| Options                    | Description                                                     |
| -------------------------- | --------------------------------------------------------------- |
| `-a, --android`            | Apply action to Android                                         |
| `-i, --ios`                | Apply action to iOS                                             |
| `--manifest-path <string>` | Custom path to use for an Android project's AndroidManifest.xml |
| `--info-path <string>`     | Custom path to use for an iOS project's Info.plist              |
| `--dry-run`                | View the proposed change                                        |
| `-h, --help`               | output usage information                                        |

**Examples**

- `uri-scheme remove com.app`
- `uri-scheme remove myapp`

### open

Open a URI scheme in a running simulator or emulator

**Options**

| Options              | Description                                                 |
| -------------------- | ----------------------------------------------------------- |
| `-a, --android`      | Apply action to Android                                     |
| `-i, --ios`          | Apply action to iOS                                         |
| `--package <string>` | The Android package name to use when opening in an emulator |
| `-h, --help`         | output usage information                                    |

**Examples**

- `uri-scheme open com.app://oauth --ios`
- `uri-scheme open http://expo.dev --android`

### list

List the existing URI scheme prefixes for a native app

**Options:**

| Options                    | Description                                                     |
| -------------------------- | --------------------------------------------------------------- |
| `-a, --android`            | Apply action to Android                                         |
| `-i, --ios`                | Apply action to iOS                                             |
| `--manifest-path <string>` | Custom path to use for an Android project's AndroidManifest.xml |
| `--info-path <string>`     | Custom path to use for an iOS project's Info.plist              |
| `-h, --help`               | output usage information                                        |

## License

The Expo source code is made available under the [MIT license](LICENSE). Some of the dependencies are licensed differently, with the BSD license, for example.
