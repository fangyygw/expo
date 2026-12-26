# SDK 57 工作区验证范围

共 140 个包。示例中有 85 个公开 API 目录和 7 个原生服务探针入口。另有 48 个包通过其他入口或环境检查。

这张表描述验证位置，不能用来判定适配或测试通过。目录包含平台专属接口及需要配置、授权或手工操作的场景。真机结果单列在[验收记录](../../tools/harmony/docs/DEVICE.md)。

| 原始导入名 | 验证位置或条件 |
| --- | --- |
| [`@expo/app-integrity`](../../packages/expo-app-integrity) | [公开 API 目录](./src/expo-app-integrity/api.config.json) · 10 条 · [功能用例](./src/expo-app-integrity/cases) |
| [`@expo/cli`](../../packages/@expo/cli) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/config`](../../packages/@expo/config) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/config-plugins`](../../packages/@expo/config-plugins) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/config-types`](../../packages/@expo/config-types) | 在主机执行静态检查、类型检查或测试框架 |
| [`@expo/devtools`](../../packages/@expo/devtools) | 已从 expo/devtools 导出，见 expo 目录 |
| [`@expo/dom-webview`](../../packages/@expo/dom-webview) | [公开 API 目录](./src/expo-dom-webview/api.config.json) · 64 条 · [功能用例](./src/expo-dom-webview/cases) |
| [`@expo/env`](../../packages/@expo/env) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/fingerprint`](../../packages/@expo/fingerprint) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/html-elements`](../../packages/html-elements) | [公开 API 目录](./src/expo-html-elements/api.config.json) · 189 条 · [功能用例](./src/expo-html-elements/cases) |
| [`@expo/image-utils`](../../packages/@expo/image-utils) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/inline-modules`](../../packages/@expo/inline-modules) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/json-file`](../../packages/@expo/json-file) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/local-build-cache-provider`](../../packages/@expo/local-build-cache-provider) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/log-box`](../../packages/@expo/log-box) | [公开 API 目录](./src/expo-log-box/api.config.json) · 5 条 · [功能用例](./src/expo-log-box/cases) |
| [`@expo/metro-config`](../../packages/@expo/metro-config) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/metro-file-map`](../../packages/@expo/metro-file-map) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/metro-runtime`](../../packages/@expo/metro-runtime) | 由 Metro 入口安装运行时，随应用启动验证，没有独立 JS 导出 |
| [`@expo/osascript`](../../packages/@expo/osascript) | 在主机验证 Apple 平台工程或证书工具 |
| [`@expo/package-manager`](../../packages/@expo/package-manager) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/pkcs12`](../../packages/@expo/pkcs12) | 在主机验证 Apple 平台工程或证书工具 |
| [`@expo/plist`](../../packages/@expo/plist) | 在主机验证 Apple 平台工程或证书工具 |
| [`@expo/prebuild-config`](../../packages/@expo/prebuild-config) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/require-utils`](../../packages/@expo/require-utils) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/router-server`](../../packages/@expo/router-server) | 在服务端验证请求、响应和路由 |
| [`@expo/schema-utils`](../../packages/@expo/schema-utils) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/schemer`](../../packages/@expo/schemer) | 通过主机构建、依赖解析与应用启动验证 |
| [`@expo/ui`](../../packages/expo-ui) | [公开 API 目录](./src/expo-ui/api.config.json) · 1644 条 · [功能用例](./src/expo-ui/cases) |
| [`babel-preset-expo`](../../packages/babel-preset-expo) | 通过主机构建、依赖解析与应用启动验证 |
| [`create-expo`](../../packages/create-expo) | 在主机验证项目生成、安装与诊断命令 |
| [`create-expo-module`](../../packages/create-expo-module) | 在主机验证项目生成、安装与诊断命令 |
| [`create-expo-nightly`](../../packages/create-expo-nightly) | 在主机验证项目生成、安装与诊断命令 |
| [`eslint-config-expo`](../../packages/eslint-config-expo) | 在主机执行静态检查、类型检查或测试框架 |
| [`eslint-config-universe`](../../packages/eslint-config-universe) | 在主机执行静态检查、类型检查或测试框架 |
| [`eslint-plugin-expo`](../../packages/eslint-plugin-expo) | 在主机执行静态检查、类型检查或测试框架 |
| [`expo`](../../packages/expo) | [公开 API 目录](./src/expo/api.config.json) · 34 条 · [功能用例](./src/expo/cases) |
| [`expo-age-range`](../../packages/expo-age-range) | [公开 API 目录](./src/expo-age-range/api.config.json) · 6 条 · [功能用例](./src/expo-age-range/cases) |
| [`expo-app-metrics`](../../packages/expo-app-metrics) | [公开 API 目录](./src/expo-app-metrics/api.config.json) · 18 条 · [功能用例](./src/expo-app-metrics/cases) |
| [`expo-apple-authentication`](../../packages/expo-apple-authentication) | [公开 API 目录](./src/expo-apple-authentication/api.config.json) · 18 条 · [功能用例](./src/expo-apple-authentication/cases) |
| [`expo-application`](../../packages/expo-application) | [公开 API 目录](./src/expo-application/api.config.json) · 12 条 · [功能用例](./src/expo-application/cases) |
| [`expo-asset`](../../packages/expo-asset) | [公开 API 目录](./src/expo-asset/api.config.json) · 15 条 · [功能用例](./src/expo-asset/cases) |
| [`expo-audio`](../../packages/expo-audio) | [公开 API 目录](./src/expo-audio/api.config.json) · 106 条 · [功能用例](./src/expo-audio/cases) |
| [`expo-auth-session`](../../packages/expo-auth-session) | [公开 API 目录](./src/expo-auth-session/api.config.json) · 144 条 · [功能用例](./src/expo-auth-session/cases) |
| [`expo-background-fetch`](../../packages/expo-background-fetch) | [公开 API 目录](./src/expo-background-fetch/api.config.json) · 6 条 · [功能用例](./src/expo-background-fetch/cases) |
| [`expo-background-task`](../../packages/expo-background-task) | [公开 API 目录](./src/expo-background-task/api.config.json) · 7 条 · [功能用例](./src/expo-background-task/cases) |
| [`expo-battery`](../../packages/expo-battery) | [公开 API 目录](./src/expo-battery/api.config.json) · 14 条 · [功能用例](./src/expo-battery/cases) |
| [`expo-blob`](../../packages/expo-blob) | [公开 API 目录](./src/expo-blob/api.config.json) · 11 条 · [功能用例](./src/expo-blob/cases) |
| [`expo-blur`](../../packages/expo-blur) | [公开 API 目录](./src/expo-blur/api.config.json) · 8 条 · [功能用例](./src/expo-blur/cases) |
| [`expo-brightness`](../../packages/expo-brightness) | [公开 API 目录](./src/expo-brightness/api.config.json) · 15 条 · [功能用例](./src/expo-brightness/cases) |
| [`expo-brownfield`](../../packages/expo-brownfield) | [公开 API 目录](./src/expo-brownfield/api.config.json) · 12 条 · [功能用例](./src/expo-brownfield/cases) |
| [`expo-build-properties`](../../packages/expo-build-properties) | 通过主机构建、依赖解析与应用启动验证 |
| [`expo-calendar`](../../packages/expo-calendar) | [公开 API 目录](./src/expo-calendar/api.config.json) · 355 条 · [功能用例](./src/expo-calendar/cases) |
| [`expo-camera`](../../packages/expo-camera) | [公开 API 目录](./src/expo-camera/api.config.json) · 71 条 · [功能用例](./src/expo-camera/cases) |
| [`expo-cellular`](../../packages/expo-cellular) | [公开 API 目录](./src/expo-cellular/api.config.json) · 10 条 · [功能用例](./src/expo-cellular/cases) |
| [`expo-checkbox`](../../packages/expo-checkbox) | [公开 API 目录](./src/expo-checkbox/api.config.json) · 6 条 · [功能用例](./src/expo-checkbox/cases) |
| [`expo-clipboard`](../../packages/expo-clipboard) | [公开 API 目录](./src/expo-clipboard/api.config.json) · 23 条 · [功能用例](./src/expo-clipboard/cases) |
| [`expo-codemod`](../../packages/expo-codemod) | 在主机验证项目生成、安装与诊断命令 |
| [`expo-constants`](../../packages/expo-constants) | [公开 API 目录](./src/expo-constants/api.config.json) · 26 条 · [功能用例](./src/expo-constants/cases) |
| [`expo-contacts`](../../packages/expo-contacts) | [公开 API 目录](./src/expo-contacts/api.config.json) · 347 条 · [功能用例](./src/expo-contacts/cases) |
| [`expo-crypto`](../../packages/expo-crypto) | [公开 API 目录](./src/expo-crypto/api.config.json) · 27 条 · [功能用例](./src/expo-crypto/cases) |
| [`expo-dev-client`](../../packages/expo-dev-client) | [公开 API 目录](./src/expo-dev-client/api.config.json) · 7 条 · [功能用例](./src/expo-dev-client/cases) |
| [`expo-dev-launcher`](../../packages/expo-dev-launcher) | [公开 API 目录](./src/expo-dev-launcher/api.config.json) · 3 条 · [功能用例](./src/expo-dev-launcher/cases) |
| [`expo-dev-menu`](../../packages/expo-dev-menu) | [公开 API 目录](./src/expo-dev-menu/api.config.json) · 4 条 · [功能用例](./src/expo-dev-menu/cases) |
| [`expo-dev-menu-interface`](../../packages/expo-dev-menu-interface) | [原生服务探针](./src/expo-dev-menu-interface/cases) |
| [`expo-device`](../../packages/expo-device) | [公开 API 目录](./src/expo-device/api.config.json) · 26 条 · [功能用例](./src/expo-device/cases) |
| [`expo-doctor`](../../packages/expo-doctor) | 在主机验证项目生成、安装与诊断命令 |
| [`expo-document-picker`](../../packages/expo-document-picker) | [公开 API 目录](./src/expo-document-picker/api.config.json) · 1 条 · [功能用例](./src/expo-document-picker/cases) |
| [`expo-eas-client`](../../packages/expo-eas-client) | [公开 API 目录](./src/expo-eas-client/api.config.json) · 2 条 · [功能用例](./src/expo-eas-client/cases) |
| [`expo-env-info`](../../packages/expo-env-info) | 在主机验证项目生成、安装与诊断命令 |
| [`expo-file-system`](../../packages/expo-file-system) | [公开 API 目录](./src/expo-file-system/api.config.json) · 163 条 · [功能用例](./src/expo-file-system/cases) |
| [`expo-font`](../../packages/expo-font) | [公开 API 目录](./src/expo-font/api.config.json) · 7 条 · [功能用例](./src/expo-font/cases) |
| [`expo-gl`](../../packages/expo-gl) | [公开 API 目录](./src/expo-gl/api.config.json) · 16 条 · [功能用例](./src/expo-gl/cases) |
| [`expo-glass-effect`](../../packages/expo-glass-effect) | [公开 API 目录](./src/expo-glass-effect/api.config.json) · 9 条 · [功能用例](./src/expo-glass-effect/cases) |
| [`expo-haptics`](../../packages/expo-haptics) | [公开 API 目录](./src/expo-haptics/api.config.json) · 7 条 · [功能用例](./src/expo-haptics/cases) |
| [`expo-image`](../../packages/expo-image) | [公开 API 目录](./src/expo-image/api.config.json) · 103 条 · [功能用例](./src/expo-image/cases) |
| [`expo-image-loader`](../../packages/expo-image-loader) | [原生服务探针](./src/expo-image-loader/cases) |
| [`expo-image-manipulator`](../../packages/expo-image-manipulator) | [公开 API 目录](./src/expo-image-manipulator/api.config.json) · 21 条 · [功能用例](./src/expo-image-manipulator/cases) |
| [`expo-image-picker`](../../packages/expo-image-picker) | [公开 API 目录](./src/expo-image-picker/api.config.json) · 16 条 · [功能用例](./src/expo-image-picker/cases) |
| [`expo-insights`](../../packages/expo-insights) | [公开 API 目录](./src/expo-insights/api.config.json) · 1 条 · [功能用例](./src/expo-insights/cases) |
| [`expo-intent-launcher`](../../packages/expo-intent-launcher) | [公开 API 目录](./src/expo-intent-launcher/api.config.json) · 5 条 · [功能用例](./src/expo-intent-launcher/cases) |
| [`expo-json-utils`](../../packages/expo-json-utils) | [原生服务探针](./src/expo-json-utils/cases) |
| [`expo-keep-awake`](../../packages/expo-keep-awake) | [公开 API 目录](./src/expo-keep-awake/api.config.json) · 8 条 · [功能用例](./src/expo-keep-awake/cases) |
| [`expo-linear-gradient`](../../packages/expo-linear-gradient) | [公开 API 目录](./src/expo-linear-gradient/api.config.json) · 6 条 · [功能用例](./src/expo-linear-gradient/cases) |
| [`expo-linking`](../../packages/expo-linking) | [公开 API 目录](./src/expo-linking/api.config.json) · 17 条 · [功能用例](./src/expo-linking/cases) |
| [`expo-live-photo`](../../packages/expo-live-photo) | [公开 API 目录](./src/expo-live-photo/api.config.json) · 12 条 · [功能用例](./src/expo-live-photo/cases) |
| [`expo-local-authentication`](../../packages/expo-local-authentication) | [公开 API 目录](./src/expo-local-authentication/api.config.json) · 8 条 · [功能用例](./src/expo-local-authentication/cases) |
| [`expo-localization`](../../packages/expo-localization) | [公开 API 目录](./src/expo-localization/api.config.json) · 6 条 · [功能用例](./src/expo-localization/cases) |
| [`expo-location`](../../packages/expo-location) | [公开 API 目录](./src/expo-location/api.config.json) · 41 条 · [功能用例](./src/expo-location/cases) |
| [`expo-mail-composer`](../../packages/expo-mail-composer) | [公开 API 目录](./src/expo-mail-composer/api.config.json) · 4 条 · [功能用例](./src/expo-mail-composer/cases) |
| [`expo-manifests`](../../packages/expo-manifests) | [原生服务探针](./src/expo-manifests/cases) |
| [`expo-maps`](../../packages/expo-maps) | [公开 API 目录](./src/expo-maps/api.config.json) · 41 条 · [功能用例](./src/expo-maps/cases) |
| [`expo-media-library`](../../packages/expo-media-library) | [公开 API 目录](./src/expo-media-library/api.config.json) · 192 条 · [功能用例](./src/expo-media-library/cases) |
| [`expo-mesh-gradient`](../../packages/expo-mesh-gradient) | [公开 API 目录](./src/expo-mesh-gradient/api.config.json) · 9 条 · [功能用例](./src/expo-mesh-gradient/cases) |
| [`expo-module-scripts`](../../packages/expo-module-scripts) | 通过主机构建、依赖解析与应用启动验证 |
| [`expo-module-template`](../../packages/expo-module-template) | 在主机验证项目生成、安装与诊断命令 |
| [`expo-modules-autolinking`](../../packages/expo-modules-autolinking) | 通过主机构建、依赖解析与应用启动验证 |
| [`expo-modules-core`](../../packages/expo-modules-core) | [公开 API 目录](./src/expo-modules-core/api.config.json) · 86 条 · [功能用例](./src/expo-modules-core/cases) |
| [`expo-modules-jsi`](../../packages/expo-modules-jsi) | 仅提供 Apple 的 Swift JSI 接口，JS 主入口导出 null。鸿蒙的 JS 桥由 expo-modules-core 与 RNOH 提供 |
| [`expo-modules-test-core`](../../packages/expo-modules-test-core) | 在主机执行静态检查、类型检查或测试框架 |
| [`expo-navigation-bar`](../../packages/expo-navigation-bar) | [公开 API 目录](./src/expo-navigation-bar/api.config.json) · 10 条 · [功能用例](./src/expo-navigation-bar/cases) |
| [`expo-network`](../../packages/expo-network) | [公开 API 目录](./src/expo-network/api.config.json) · 6 条 · [功能用例](./src/expo-network/cases) |
| [`expo-network-addons`](../../packages/expo-network-addons) | [公开 API 目录](./src/expo-network-addons/api.config.json) · 3 条 · [功能用例](./src/expo-network-addons/cases) |
| [`expo-notifications`](../../packages/expo-notifications) | [公开 API 目录](./src/expo-notifications/api.config.json) · 52 条 · [功能用例](./src/expo-notifications/cases) |
| [`expo-observe`](../../packages/expo-observe) | [公开 API 目录](./src/expo-observe/api.config.json) · 53 条 · [功能用例](./src/expo-observe/cases) |
| [`expo-print`](../../packages/expo-print) | [公开 API 目录](./src/expo-print/api.config.json) · 6 条 · [功能用例](./src/expo-print/cases) |
| [`expo-processing`](../../packages/expo-processing) | [公开 API 目录](./src/expo-processing/api.config.json) · 1 条 · [功能用例](./src/expo-processing/cases) |
| [`expo-router`](../../packages/expo-router) | [公开 API 目录](./src/expo-router/api.config.json) · 833 条 · [功能用例](./src/expo-router/cases) |
| [`expo-screen-capture`](../../packages/expo-screen-capture) | [公开 API 目录](./src/expo-screen-capture/api.config.json) · 13 条 · [功能用例](./src/expo-screen-capture/cases) |
| [`expo-screen-orientation`](../../packages/expo-screen-orientation) | [公开 API 目录](./src/expo-screen-orientation/api.config.json) · 15 条 · [功能用例](./src/expo-screen-orientation/cases) |
| [`expo-secure-store`](../../packages/expo-secure-store) | [公开 API 目录](./src/expo-secure-store/api.config.json) · 14 条 · [功能用例](./src/expo-secure-store/cases) |
| [`expo-sensors`](../../packages/expo-sensors) | [公开 API 目录](./src/expo-sensors/api.config.json) · 88 条 · [功能用例](./src/expo-sensors/cases) |
| [`expo-server`](../../packages/expo-server) | 在服务端验证请求、响应和路由 |
| [`expo-sharing`](../../packages/expo-sharing) | [公开 API 目录](./src/expo-sharing/api.config.json) · 6 条 · [功能用例](./src/expo-sharing/cases) |
| [`expo-sms`](../../packages/expo-sms) | [公开 API 目录](./src/expo-sms/api.config.json) · 2 条 · [功能用例](./src/expo-sms/cases) |
| [`expo-speech`](../../packages/expo-speech) | [公开 API 目录](./src/expo-speech/api.config.json) · 8 条 · [功能用例](./src/expo-speech/cases) |
| [`expo-splash-screen`](../../packages/expo-splash-screen) | [公开 API 目录](./src/expo-splash-screen/api.config.json) · 4 条 · [功能用例](./src/expo-splash-screen/cases) |
| [`expo-sqlite`](../../packages/expo-sqlite) | [公开 API 目录](./src/expo-sqlite/api.config.json) · 195 条 · [功能用例](./src/expo-sqlite/cases) |
| [`expo-standard-web-crypto`](../../packages/expo-standard-web-crypto) | [公开 API 目录](./src/expo-standard-web-crypto/api.config.json) · 3 条 · [功能用例](./src/expo-standard-web-crypto/cases) |
| [`expo-status-bar`](../../packages/expo-status-bar) | [公开 API 目录](./src/expo-status-bar/api.config.json) · 9 条 · [功能用例](./src/expo-status-bar/cases) |
| [`expo-store-review`](../../packages/expo-store-review) | [公开 API 目录](./src/expo-store-review/api.config.json) · 4 条 · [功能用例](./src/expo-store-review/cases) |
| [`expo-structured-headers`](../../packages/expo-structured-headers) | [原生服务探针](./src/expo-structured-headers/cases) |
| [`expo-symbols`](../../packages/expo-symbols) | [公开 API 目录](./src/expo-symbols/api.config.json) · 12 条 · [功能用例](./src/expo-symbols/cases) |
| [`expo-system-ui`](../../packages/expo-system-ui) | [公开 API 目录](./src/expo-system-ui/api.config.json) · 2 条 · [功能用例](./src/expo-system-ui/cases) |
| [`expo-task-manager`](../../packages/expo-task-manager) | [公开 API 目录](./src/expo-task-manager/api.config.json) · 8 条 · [功能用例](./src/expo-task-manager/cases) |
| [`expo-test-runner`](../../packages/expo-test-runner) | 在主机执行静态检查、类型检查或测试框架 |
| [`expo-tracking-transparency`](../../packages/expo-tracking-transparency) | [公开 API 目录](./src/expo-tracking-transparency/api.config.json) · 6 条 · [功能用例](./src/expo-tracking-transparency/cases) |
| [`expo-type-information`](../../packages/expo-type-information) | 在主机执行静态检查、类型检查或测试框架 |
| [`expo-updates`](../../packages/expo-updates) | [公开 API 目录](./src/expo-updates/api.config.json) · 44 条 · [功能用例](./src/expo-updates/cases) |
| [`expo-updates-interface`](../../packages/expo-updates-interface) | [原生服务探针](./src/expo-updates-interface/cases) |
| [`expo-video`](../../packages/expo-video) | [公开 API 目录](./src/expo-video/api.config.json) · 100 条 · [功能用例](./src/expo-video/cases) |
| [`expo-video-thumbnails`](../../packages/expo-video-thumbnails) | [公开 API 目录](./src/expo-video-thumbnails/api.config.json) · 1 条 · [功能用例](./src/expo-video-thumbnails/cases) |
| [`expo-web-browser`](../../packages/expo-web-browser) | [公开 API 目录](./src/expo-web-browser/api.config.json) · 11 条 · [功能用例](./src/expo-web-browser/cases) |
| [`expo-widgets`](../../packages/expo-widgets) | [公开 API 目录](./src/expo-widgets/api.config.json) · 19 条 · [功能用例](./src/expo-widgets/cases) |
| [`install-expo-modules`](../../packages/install-expo-modules) | 在主机验证项目生成、安装与诊断命令 |
| [`jest-expo`](../../packages/jest-expo) | 在主机执行静态检查、类型检查或测试框架 |
| [`patch-project`](../../packages/patch-project) | 通过主机构建、依赖解析与应用启动验证 |
| [`pod-install`](../../packages/pod-install) | 在主机验证 Apple 平台工程或证书工具 |
| [`submit-expo-feedback`](../../packages/submit-expo-feedback) | 在主机验证项目生成、安装与诊断命令 |
| [`unimodules-app-loader`](../../packages/unimodules-app-loader) | [原生服务探针](./src/unimodules-app-loader/cases) |
| [`uri-scheme`](../../packages/uri-scheme) | 在主机验证项目生成、安装与诊断命令 |
