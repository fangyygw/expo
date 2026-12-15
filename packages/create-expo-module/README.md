# create-expo-module-oh

使用 Expo SDK 57 的鸿蒙模块模板创建 ArkTS 模块。创建独立模块时执行以下命令。

```sh
npx create-expo-module-oh my-sensor
```

在安装好鸿蒙 SDK 依赖的应用根目录中使用 `--local`，生成的目录为 `modules/my-sensor/`。

```sh
npx create-expo-module-oh --local my-sensor
```

不传模块名时，交互终端会询问名称。模块名建议使用小写字母和连字符。保留 `--standalone` 和 `--harmony` 选项，鸿蒙已是默认平台。

模块包含 JS 入口、类型声明、自动链接配置和 `harmony/` 原生工程。生成器将模块名写入 `package.json`，将原生类名写入 `expo-module.config.json` 和 ArkTS 文件。

发布前，`npm pack` 从工作区的 `@expo-rnoh/expo-module-template` 复制鸿蒙工程。已发布的脚手架只读取包内模板。模板缺失或身份不匹配时，命令报错并停止，不会下载上游模板。
