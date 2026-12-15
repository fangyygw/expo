# 鸿蒙 URI Scheme 验收

2026-12-14，在 macOS 主机和一台连接的鸿蒙手机上验证。发行包中的命令行为 `@expo-rnoh/uri-scheme@2.2.1-oh.1`，SDK 模板以 `uri-scheme` 为本地依赖名。

## 真机

在临时 Router 项目的详情页显示测试参数，使用既有示例签名和包名构建并原位安装。系统隐式匹配测试未指定包名或 Ability。

| 场景 | 观察结果 |
| --- | --- |
| 冷启动 | 确认进程不存在后，打开 `harmonystarter://details?probe=cold&user=鸿蒙%2B57%26OK`，直接显示详情页。参数为 cold 和 鸿蒙+57&OK |
| 热启动 | 首页点击一次后打开 `harmonystarter:///details?probe=warm&user=Hello%20Harmony`，详情页显示 warm 和 Hello Harmony |
| 返回 | 只按一次系统返回键便回到首页，计数仍为 1。热启动前后和返回后的进程号一致 |
| 指定设备及目标 | 使用 `--device`、`--bundle-name`、`--ability` 和 `--raw` 打开测试链接，详情页显示 explicit 和 Device ID |
| 恢复示例 | 装回原先的签名示例包，并在前台核对了 92 个入口的首页 |

## 配置和构建

新建独立项目后，通过打包的 CLI 添加 `second-route`。运行 `expo prebuild -p harmony --no-install` 后原协议和新协议均保留。删除该协议并再次预构建，原生清单和静态配置均只保留原协议。另已验证保留工程的注册配置、JS 包和链接 HAR。

- `expo.harmony.scheme` 覆盖 `expo.scheme`，显式空数组表示不自动注册。生成的入站声明位于目标 Ability 的 `skills`，与出站查询 `querySchemes` 分开。
- CLI 直接编辑时保留 JSON5 的未改内容和注释。宿主预构建会重新序列化文件，手写规则的含义保留，原始注释和排版可能改变。请保留 `.expo-rnoh-schemes.json` 以便识别上次自动注册的协议。
- 动态 Expo 配置需要手工调整。带主机、路径、额外动作或验证条件的规则不会自动放宽或删除。HTTP(S) 域名验证不属于本工具的自定义协议注册功能。

## 验证边界

授权回调采用模拟浏览器和本地测试事件，未向外部身份提供方发起登录。应用重回前台后等待 500 毫秒接收授权回调。手动取消可停止应用内等待，无法强制关闭外部浏览器。设备选择和异常路径包含模拟 HDC 测试，实际设备只连接了一台。
