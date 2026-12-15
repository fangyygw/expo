# Expo 示例的公开 API 用例索引

本清单由安装的 SDK 声明生成。标识按模块和入口区分，类的实例成员使用 #，组件属性使用 @。类型声明、内部符号和私有成员不单独生成操作。

共 85 个模块、126 个入口、3650 个声明条目、1902 个属性条目。条目数包含同名别名、兼容入口和通过工厂获得的对象。七个 ArkTS 服务另有真机探针，详见[工作区验证范围](./SDK_SCOPE.md)。

这里统计可检索的用例项。是否能运行、是否通过、是否仍需操作或专用环境，要看实际结果。不会把目录条目数当作功能覆盖率。

## 适用范围

按应用模块的主入口、公开 legacy / next 入口、SQLite KV、Expo Fetch 与 DevTools、认证提供者、导航、UI 组件及修饰器等子入口扫描。扫描依据在 scripts/api/scan.cjs。构建插件、服务端代码、测试框架、纯类型和无公开运行时成员的包另行验收。

顶部标签与分栏导航另有 [Router 操作用例](./src/expo-router/cases/F-11-001.tsx)，需核对窄屏、宽屏和返回行为。部分 SwiftUI、Compose 和 Apple 专属接口需要匹配的系统。后台任务、全局清空、宿主重载等操作需要隔离环境，当前通用页不直接执行。切换样本和参数编辑不能替代专门的业务场景验收。

## 分包索引

| 导入路径 | 声明条目 | 组件属性 |
| --- | ---: | ---: |
| [`expo`](./src/expo/api.config.json) | 16 | 0 |
| [`expo/fetch`](./src/expo/api.config.json) | 1 | 0 |
| [`expo/devtools`](./src/expo/api.config.json) | 14 | 0 |
| [`expo/dom`](./src/expo/api.config.json) | 2 | 0 |
| [`expo/dom/global`](./src/expo/api.config.json) | 1 | 0 |
| [`expo-age-range`](./src/expo-age-range/api.config.json) | 6 | 0 |
| [`@expo/app-integrity`](./src/expo-app-integrity/api.config.json) | 10 | 0 |
| [`expo-app-metrics`](./src/expo-app-metrics/api.config.json) | 16 | 2 |
| [`expo-apple-authentication`](./src/expo-apple-authentication/api.config.json) | 14 | 4 |
| [`expo-application`](./src/expo-application/api.config.json) | 12 | 0 |
| [`expo-asset`](./src/expo-asset/api.config.json) | 15 | 0 |
| [`expo-audio`](./src/expo-audio/api.config.json) | 106 | 0 |
| [`expo-auth-session`](./src/expo-auth-session/api.config.json) | 125 | 0 |
| [`expo-auth-session/providers/google`](./src/expo-auth-session/api.config.json) | 10 | 0 |
| [`expo-auth-session/providers/facebook`](./src/expo-auth-session/api.config.json) | 9 | 0 |
| [`expo-background-fetch`](./src/expo-background-fetch/api.config.json) | 6 | 0 |
| [`expo-background-task`](./src/expo-background-task/api.config.json) | 7 | 0 |
| [`expo-battery`](./src/expo-battery/api.config.json) | 14 | 0 |
| [`expo-blob`](./src/expo-blob/api.config.json) | 11 | 0 |
| [`expo-blur`](./src/expo-blur/api.config.json) | 3 | 5 |
| [`expo-brightness`](./src/expo-brightness/api.config.json) | 15 | 0 |
| [`expo-brownfield`](./src/expo-brownfield/api.config.json) | 12 | 0 |
| [`expo-calendar`](./src/expo-calendar/api.config.json) | 153 | 0 |
| [`expo-calendar/legacy`](./src/expo-calendar/api.config.json) | 49 | 0 |
| [`expo-calendar/next`](./src/expo-calendar/api.config.json) | 153 | 0 |
| [`expo-camera`](./src/expo-camera/api.config.json) | 47 | 24 |
| [`expo-cellular`](./src/expo-cellular/api.config.json) | 10 | 0 |
| [`expo-checkbox`](./src/expo-checkbox/api.config.json) | 1 | 5 |
| [`expo-clipboard`](./src/expo-clipboard/api.config.json) | 15 | 8 |
| [`expo-constants`](./src/expo-constants/api.config.json) | 26 | 0 |
| [`expo-contacts`](./src/expo-contacts/api.config.json) | 146 | 7 |
| [`expo-contacts/legacy`](./src/expo-contacts/api.config.json) | 34 | 7 |
| [`expo-contacts/next`](./src/expo-contacts/api.config.json) | 146 | 7 |
| [`expo-crypto`](./src/expo-crypto/api.config.json) | 27 | 0 |
| [`expo-dev-client`](./src/expo-dev-client/api.config.json) | 7 | 0 |
| [`expo-dev-launcher`](./src/expo-dev-launcher/api.config.json) | 3 | 0 |
| [`expo-dev-menu`](./src/expo-dev-menu/api.config.json) | 4 | 0 |
| [`expo-device`](./src/expo-device/api.config.json) | 26 | 0 |
| [`expo-document-picker`](./src/expo-document-picker/api.config.json) | 1 | 0 |
| [`@expo/dom-webview`](./src/expo-dom-webview/api.config.json) | 2 | 62 |
| [`expo-eas-client`](./src/expo-eas-client/api.config.json) | 2 | 0 |
| [`expo-file-system`](./src/expo-file-system/api.config.json) | 119 | 0 |
| [`expo-file-system/legacy`](./src/expo-file-system/api.config.json) | 44 | 0 |
| [`expo-font`](./src/expo-font/api.config.json) | 7 | 0 |
| [`expo-gl`](./src/expo-gl/api.config.json) | 13 | 3 |
| [`expo-glass-effect`](./src/expo-glass-effect/api.config.json) | 4 | 5 |
| [`expo-haptics`](./src/expo-haptics/api.config.json) | 7 | 0 |
| [`@expo/html-elements`](./src/expo-html-elements/api.config.json) | 41 | 148 |
| [`expo-image`](./src/expo-image/api.config.json) | 29 | 74 |
| [`expo-image-manipulator`](./src/expo-image-manipulator/api.config.json) | 21 | 0 |
| [`expo-image-picker`](./src/expo-image-picker/api.config.json) | 16 | 0 |
| [`expo-insights`](./src/expo-insights/api.config.json) | 1 | 0 |
| [`expo-intent-launcher`](./src/expo-intent-launcher/api.config.json) | 5 | 0 |
| [`expo-keep-awake`](./src/expo-keep-awake/api.config.json) | 8 | 0 |
| [`expo-linear-gradient`](./src/expo-linear-gradient/api.config.json) | 1 | 5 |
| [`expo-linking`](./src/expo-linking/api.config.json) | 17 | 0 |
| [`expo-live-photo`](./src/expo-live-photo/api.config.json) | 2 | 10 |
| [`expo-local-authentication`](./src/expo-local-authentication/api.config.json) | 8 | 0 |
| [`expo-localization`](./src/expo-localization/api.config.json) | 6 | 0 |
| [`expo-location`](./src/expo-location/api.config.json) | 41 | 0 |
| [`@expo/log-box/diagnostics`](./src/expo-log-box/api.config.json) | 3 | 0 |
| [`@expo/log-box/utils`](./src/expo-log-box/api.config.json) | 2 | 0 |
| [`expo-mail-composer`](./src/expo-mail-composer/api.config.json) | 4 | 0 |
| [`expo-maps`](./src/expo-maps/api.config.json) | 14 | 27 |
| [`expo-media-library`](./src/expo-media-library/api.config.json) | 77 | 0 |
| [`expo-media-library/legacy`](./src/expo-media-library/api.config.json) | 38 | 0 |
| [`expo-media-library/next`](./src/expo-media-library/api.config.json) | 77 | 0 |
| [`expo-mesh-gradient`](./src/expo-mesh-gradient/api.config.json) | 1 | 8 |
| [`expo-modules-core`](./src/expo-modules-core/api.config.json) | 86 | 0 |
| [`expo-navigation-bar`](./src/expo-navigation-bar/api.config.json) | 8 | 2 |
| [`expo-network`](./src/expo-network/api.config.json) | 6 | 0 |
| [`expo-network-addons`](./src/expo-network-addons/api.config.json) | 3 | 0 |
| [`expo-notifications`](./src/expo-notifications/api.config.json) | 52 | 0 |
| [`expo-observe`](./src/expo-observe/api.config.json) | 42 | 3 |
| [`expo-observe/integrations/react-navigation`](./src/expo-observe/api.config.json) | 7 | 1 |
| [`expo-print`](./src/expo-print/api.config.json) | 6 | 0 |
| [`expo-processing`](./src/expo-processing/api.config.json) | 1 | 0 |
| [`expo-router`](./src/expo-router/api.config.json) | 103 | 70 |
| [`expo-router/react-navigation`](./src/expo-router/api.config.json) | 109 | 126 |
| [`expo-router/link`](./src/expo-router/api.config.json) | 1 | 0 |
| [`expo-router/js-stack`](./src/expo-router/api.config.json) | 115 | 23 |
| [`expo-router/js-tabs`](./src/expo-router/api.config.json) | 26 | 24 |
| [`expo-router/ui`](./src/expo-router/api.config.json) | 9 | 9 |
| [`expo-router/native-stack`](./src/expo-router/api.config.json) | 3 | 5 |
| [`expo-router/stack`](./src/expo-router/api.config.json) | 19 | 10 |
| [`expo-router/tabs`](./src/expo-router/api.config.json) | 26 | 24 |
| [`expo-router/drawer`](./src/expo-router/api.config.json) | 13 | 47 |
| [`expo-router/unstable-native-tabs`](./src/expo-router/api.config.json) | 13 | 39 |
| [`expo-router/unstable-split-view`](./src/expo-router/api.config.json) | 5 | 0 |
| [`expo-router/head`](./src/expo-router/api.config.json) | 1 | 0 |
| [`expo-router/js-top-tabs`](./src/expo-router/api.config.json) | 8 | 5 |
| [`expo-screen-capture`](./src/expo-screen-capture/api.config.json) | 13 | 0 |
| [`expo-screen-orientation`](./src/expo-screen-orientation/api.config.json) | 15 | 0 |
| [`expo-secure-store`](./src/expo-secure-store/api.config.json) | 14 | 0 |
| [`expo-sensors`](./src/expo-sensors/api.config.json) | 88 | 0 |
| [`expo-sharing`](./src/expo-sharing/api.config.json) | 6 | 0 |
| [`expo-sms`](./src/expo-sms/api.config.json) | 2 | 0 |
| [`expo-speech`](./src/expo-speech/api.config.json) | 8 | 0 |
| [`expo-splash-screen`](./src/expo-splash-screen/api.config.json) | 4 | 0 |
| [`expo-sqlite`](./src/expo-sqlite/api.config.json) | 76 | 7 |
| [`expo-sqlite/kv-store`](./src/expo-sqlite/api.config.json) | 112 | 0 |
| [`expo-standard-web-crypto`](./src/expo-standard-web-crypto/api.config.json) | 3 | 0 |
| [`expo-status-bar`](./src/expo-status-bar/api.config.json) | 5 | 4 |
| [`expo-store-review`](./src/expo-store-review/api.config.json) | 4 | 0 |
| [`expo-symbols`](./src/expo-symbols/api.config.json) | 2 | 10 |
| [`expo-system-ui`](./src/expo-system-ui/api.config.json) | 2 | 0 |
| [`expo-task-manager`](./src/expo-task-manager/api.config.json) | 8 | 0 |
| [`expo-tracking-transparency`](./src/expo-tracking-transparency/api.config.json) | 6 | 0 |
| [`@expo/ui`](./src/expo-ui/api.config.json) | 29 | 184 |
| [`@expo/ui/swift-ui`](./src/expo-ui/api.config.json) | 100 | 314 |
| [`@expo/ui/swift-ui/modifiers`](./src/expo-ui/api.config.json) | 185 | 0 |
| [`@expo/ui/jetpack-compose`](./src/expo-ui/api.config.json) | 192 | 448 |
| [`@expo/ui/jetpack-compose/modifiers`](./src/expo-ui/api.config.json) | 58 | 0 |
| [`@expo/ui/community/datetime-picker`](./src/expo-ui/api.config.json) | 2 | 18 |
| [`@expo/ui/community/bottom-sheet`](./src/expo-ui/api.config.json) | 10 | 47 |
| [`@expo/ui/community/segmented-control`](./src/expo-ui/api.config.json) | 2 | 9 |
| [`@expo/ui/community/picker`](./src/expo-ui/api.config.json) | 2 | 5 |
| [`@expo/ui/community/slider`](./src/expo-ui/api.config.json) | 2 | 13 |
| [`@expo/ui/community/masked-view`](./src/expo-ui/api.config.json) | 2 | 1 |
| [`@expo/ui/community/menu`](./src/expo-ui/api.config.json) | 2 | 9 |
| [`@expo/ui/community/pager-view`](./src/expo-ui/api.config.json) | 2 | 8 |
| [`expo-updates`](./src/expo-updates/api.config.json) | 44 | 0 |
| [`expo-video`](./src/expo-video/api.config.json) | 74 | 26 |
| [`expo-video-thumbnails`](./src/expo-video-thumbnails/api.config.json) | 1 | 0 |
| [`expo-web-browser`](./src/expo-web-browser/api.config.json) | 11 | 0 |
| [`expo-widgets`](./src/expo-widgets/api.config.json) | 19 | 0 |
