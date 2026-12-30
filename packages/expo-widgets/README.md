# @expo-rnoh/expo-widgets

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-widgets) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/widgets/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-widgets` 的 HarmonyOS 伴生实现（原生实现、JS 差异与配置插件），基于 HarmonyOS `@kit.FormKit`（Form Kit 服务卡片）、`@kit.CoreFileKit` 与 `@kit.AbilityKit` 提供桌面服务卡片的时间线更新、多尺寸/深浅色变体渲染及卡片按钮交互回调能力，与官方 `expo-widgets` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-widgets@57.0.28`，当前伴生包版本 `57.0.28-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-widgets
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { Text, VStack, Button } from '@expo/ui/swift-ui';
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import {
  createWidget,
  addUserInteractionListener,
  widgetsDirectory,
  type WidgetEnvironment,
} from 'expo-widgets';

type CounterProps = { count: number };

const CounterWidget = createWidget<CounterProps>(
  'CounterWidget',
  (props: CounterProps, env: WidgetEnvironment) => {
    'widget';
    return (
      <VStack>
        <Text modifiers={[foregroundStyle(env.colorScheme === 'dark' ? '#FFFFFF' : '#111111')]}>
          Count: {props.count}
        </Text>
        <Text>Family: {env.widgetFamily}</Text>
        <Button
          target="increment"
          label="+1"
          onPress={() => ({ count: props.count + 1 })}
        />
      </VStack>
    );
  }
);

CounterWidget.updateSnapshot({ count: 1 });
```

### Config Plugin 与服务卡片配置

在 `app.json` / `app.config.js` 中注册 `expo-widgets` 插件并声明 `widgets` 列表后，执行 `npx expo prebuild -p harmony` 会自动生成 HarmonyOS Form Kit 服务卡片所需代码与清单配置：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-widgets",
        {
          "widgets": [
            {
              "name": "CounterWidget",
              "displayName": "Counter",
              "description": "展示并递增计数器",
              "supportedFamilies": ["systemSmall", "systemMedium", "systemLarge"]
            }
          ]
        }
      ]
    ]
  }
}
```

#### Config Plugin 配置项对照

| 配置项 | 类型 | HarmonyOS 行为 |
| --- | --- | --- |
| `widgets` | `WidgetConfig[]` | ✅ 支持。为空或未配置时跳过修改 HarmonyOS 工程。 |
| `widgets[].name` | `string` | ✅ 必填。作为 `expo_forms.json` 中的卡片 `name`，必须与 `createWidget(name, ...)` 一致；仅允许匹配 `/^[a-zA-Z0-9_.-]+$/`、不可包含 `..` 且不可重复，否则在 prebuild 阶段直接抛错。 |
| `widgets[].displayName` | `string` | ✅ 支持。写入 `entry/src/main/resources/base/element/string.json`（键名 `expo_widget_<sanitizedName>_display_name`），未提供时回退至 `$string:app_name`。 |
| `widgets[].description` | `string` | ✅ 支持。写入 `string.json`（键名 `expo_widget_<sanitizedName>_description`），未提供时回退至 `$string:app_name`。 |
| `widgets[].supportedFamilies` / `widgets[].ios.supportedFamilies` | `WidgetFamily[]` | ✅ 支持映射（优先读取 `ios.supportedFamilies`）：`systemSmall` → `2*2`、`systemMedium` → `2*4`、`systemLarge` / `systemExtraLarge` → `4*4`；锁屏家族（`accessory*`）被忽略。映射结果为空时默认 `['2*2', '2*4', '4*4']`；默认尺寸优先 `'2*4'`，否则取支持列表第一项。 |
| `bundleIdentifier`、`groupIdentifier`、`enablePushNotifications`、`frequentUpdates`、`enableAndroid`、`widgets[].contentMarginsDisabled`、`widgets[].configuration`、`widgets[].android` | — | 仅 iOS / Android 生效，HarmonyOS 忽略。 |

#### HarmonyOS 预构建产物

当 `widgets` 非空时，`withHarmonyWidgets` 会自动完成以下变更（支持幂等重复执行）：

1. 复制 ArkTS 卡片实现 `ExpoFormExtension.ets`（继承 `FormExtensionAbility`）与 `ExpoCard.ets`（通用卡片 UI 组件）至 `harmony/entry/src/main/ets/`。
2. 生成 `harmony/entry/src/main/resources/base/profile/expo_forms.json`（`uiSyntax: "arkts"`、`colorMode: "auto"`、`isDynamic: true`、`updateEnabled: true`、`updateDuration: 1`，首张卡片 `isDefault: true`）。
3. 将卡片展示名与描述写入 `harmony/entry/src/main/resources/base/element/string.json`。
4. 在 `harmony/entry/src/main/module.json5` 的 `module.extensionAbilities` 中幂等注册 `ExpoFormExtension`（`type: "form"`、`srcEntry: "./ets/ExpoFormExtension.ets"`、`exported: true`、`metadata: [{ name: "ohos.extension.form", resource: "$profile:expo_forms" }]`）。

## API 对照表

本伴生包在 HarmonyOS 侧注册了原生模块 `WidgetsModule`（原生模块名 `ExpoWidgets`），并通过 `overlay/src/ExpoWidgets.harmony.ts` 与 `overlay/src/widgetRuntime.ts` 在应用 JS 运行时预渲染卡片展示变体及处理卡片按钮点击事件。

### Functions & Constants

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `createWidget` | `<PropsType extends object = object, ConfigurationType extends object \| undefined = undefined>(name: string, widget: (props: PropsType, context: WidgetEnvironment<ConfigurationType>) => React.JSX.Element) => Widget<PropsType, ConfigurationType>` | ✅ 支持。校验 `name` 合法性并创建 `Widget` 实例；`widget` 支持组件函数（闭包留在主应用运行时执行）或含 `root` 字段的 JSON 布局字符串，否则抛出 `TypeError`。创建时自动回读本地已存储时间线并异步拉取待处理卡片点击事件。 |
| `createLiveActivity` | `<T extends object = object>(name: string, liveActivity: LiveActivityComponent<T>) => LiveActivityFactory<T>` | ⚠️ 平台受限（iOS 专属）。可正常创建 `LiveActivityFactory` 实例不抛错，但 HarmonyOS 不支持 Apple ActivityKit / Live Activity，启动活动会抛错且实例查询固定为空。 |
| `addUserInteractionListener` | `(listener: (event: UserInteractionEvent) => void) => EventSubscription` | ✅ 支持。监听 `onExpoWidgetsUserInteraction` 事件。用户点击桌面卡片按钮后，`ExpoFormExtension.onFormEvent()` 校验目标按钮并将事件原子写入 `event-<uuid>.json`；主应用通过 `fs.createWatcher`（`IN_MOVED_TO` 监听）与 `AppState` 切回 `'active'` 两个时机拉取并按时间戳排序消费，先执行对应 `Widget` 按钮的 `onPress` 回调，再向订阅者派发 `UserInteractionEvent`。 |
| `addPushToStartTokenListener` | `(listener: (event: PushToStartTokenEvent) => void) => EventSubscription` | ⚠️ 平台受限（iOS APNs Live Activity 专属）。可正常注册与移除 `onExpoWidgetsPushToStartTokenReceived` 监听器，但 HarmonyOS 不会自动推送 APNs Push-to-Start Token。 |
| `after` | `(date: Date) => { after: Date }` | ⚠️ 纯 JS 辅助函数（`@hidden`），仅用于构建 iOS `LiveActivity.end()` 的消失策略对象。 |
| `widgetsDirectory` | `string` | ✅ 支持。通过 `@kit.CoreFileKit` 的 `fileUri.getUriFromPath(ability.filesDir + '/expo-widgets')` 返回主应用与 `ExpoFormExtension` 共享的卡片文件目录 URI。 |

### Classes

#### `Widget`

| 成员 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `constructor` | `new Widget(name, layout)` | ✅ 支持。同 `createWidget()`；名称不合法抛出 `TypeError` / 原生 `ERR_WIDGET_NAME`。 |
| `updateTimeline` | `(entries: WidgetTimelineEntry<PropsType>[]) => void` | ✅ 支持。校验 `entries` 为数组且每条 `date` 有效（非法日期抛 `TypeError`），按时间戳升序排列，为每条记录预渲染 `systemSmall` / `systemMedium` / `systemLarge` × `light` / `dark` 共 6 个展示变体，原子写入 `${filesDir}/expo-widgets/timeline-<name>.json` 并立即触发 `reload()`。 |
| `updateSnapshot` | `(props: PropsType) => void` | ✅ 支持。内部调用 `updateTimeline([{ date: new Date(), props }])`，立即以单条快照更新卡片内容。 |
| `getTimeline` | `() => Promise<WidgetTimelineEntry<PropsType>[]>` | ✅ 支持。读取当前持久化在 `timeline-<name>.json` 中的条目并还原为 `{ date: Date, props }[]`；文件不存在或解析失败时返回 `[]`。 |
| `reload` | `() => void` | ✅ 支持。检测 `canIUse('SystemCapability.Ability.Form')` 后，遍历已添加到桌面的匹配卡片记录（`form-<formId>.json`），按卡片规格与系统当前深浅色模式选取对应变体调用 `formProvider.updateForm()` 刷新（遇错误码 `16501001` 自动清理失效卡片记录）；若存在未来条目，则调用 `formProvider.setFormNextRefreshTime()` 预约下次刷新（最小间隔 5 分钟）。 |

#### `LiveActivityFactory` 与 `LiveActivity`

| 类 / 成员 | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `LiveActivityFactory#start` | `(props: T, url?: string, staleDate?: Date) => LiveActivity<T>` | ❌ 不支持（iOS 专属）。HarmonyOS 未提供 Apple Live Activity，原生抛出 `ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED`（`HarmonyOS does not support LiveActivity.start`）。 |
| `LiveActivityFactory#getInstances` | `() => LiveActivity<T>[]` | ⚠️ 平台专属。固定返回空数组 `[]`。 |
| `LiveActivity`（`getId`、`update`、`end`、`getPushToken`、`addPushTokenListener`） | 实例方法 | ❌ 不支持（iOS ActivityKit 专属）。因 `LiveActivityFactory.start()` 不可用且 `getInstances()` 始终为空，HarmonyOS 上不存在活跃的原生 `LiveActivity` 实例。 |

### Events

| 事件名 | 载荷类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `onExpoWidgetsUserInteraction` | `UserInteractionEvent`（`{ source, target, timestamp, type: 'ExpoWidgetsUserInteraction' }`） | ✅ 支持。通过 `addUserInteractionListener()` 订阅。 |
| `onExpoWidgetsPushToStartTokenReceived` | `PushToStartTokenEvent` | ⚠️ 平台受限（iOS APNs 专属）。事件通道已注册，HarmonyOS 不会主动触发。 |
| `onExpoWidgetsTokenReceived` | `PushTokenEvent` | ❌ 不适用（iOS `LiveActivity` 实例事件）。 |

### Types

上游导出的 TypeScript 类型均与 `expo-widgets@57.0.28` 保持一致：
- **HarmonyOS 卡片适用类型**：`WidgetFamily`、`WidgetEnvironment`、`WidgetTimelineEntry`、`UserInteractionEvent`、`ExpoWidgetsEvents`。
- **iOS 专属 / Live Activity 相关类型**：`WidgetRenderingMode`、`LevelOfDetail`、`ActivityFamily`、`LiveActivityEnvironment`、`LiveActivityLayout`、`LiveActivityComponent`、`LiveActivityDismissalPolicy`、`PushTokenEvent`、`PushToStartTokenEvent`、`LiveActivityEvents`。

### ArkUI 服务卡片渲染能力与平台差异

- **组件树映射规则**：HarmonyOS 服务卡片运行在独立的 `FormExtensionAbility` 进程中，采用通用模板 [ExpoCard.ets](harmony/entry/ExpoCard.ets) 渲染。JS 侧 `widgetRuntime.ts` 在主应用运行时遍历组件树（支持 `@expo/ui/swift-ui` 的 `Text`、`Button`、`VStack`、`HStack`、`ZStack`、`Image`、`ProgressView`、`Spacer`、React Fragment 与自定义函数组件）并提取以下可序列化字段驱动卡片显示：
  - **文本（`title` / `subtitle`）**：收集 `Text` 节点的字符串内容，第一段作为加粗标题 `title`（缺省为卡片名），其余文本以空格拼接为副标题 `subtitle`；若使用 JSON 布局字符串，支持 `{{key}}` 模板插值。
  - **文字颜色（`textColor`）**：提取首个 `foregroundStyle` 修饰器的字符串颜色或 `{ type: 'color', color }` 对象；未指定时自动跟随系统主题色 `$r('sys.color.ohos_id_color_text_primary')`。
  - **交互按钮（`buttons`）**：提取 `Button` 节点的 `label`（缺省回退子文本或 `target`）与 `target`（缺省自动编号 `__expo_widgets_target_<n>`）。点击按钮时通过 `postCardAction({ action: 'message', params: { target } })` 回调主应用；若按钮 `onPress` 同步返回纯对象，会自动合并到当前 `props` 并立即刷新卡片，同时保留时间线中尚未到期的未来条目。
  - **渲染局限**：`Image`、`ProgressView`、复杂嵌套排版（`HStack`/`VStack`/`ZStack`/`Spacer`）以及除 `foregroundStyle` 外的其他 SwiftUI 修饰器当前仅参与组件树遍历，不会在 `ExpoCard.ets` 中按原样布局渲染。
- **`WidgetEnvironment` 字段支持**：HarmonyOS 渲染变体时仅填充 `date`、`widgetFamily`（`systemSmall` / `systemMedium` / `systemLarge`，分别对应卡片 `2*2` / `2*4` / `4*4` 规格）与 `colorScheme`（`light` / `dark`，随系统深浅色切换通过 `onConfigurationUpdate` 自动刷新）；`configuration` 固定为 `undefined`，其余 iOS 专属环境字段（`isLuminanceReduced`、`widgetRenderingMode`、`showsWidgetLabel`、`widgetContentMargins`、`levelOfDetail`）均不填充。
- **定时刷新间隔约束**：HarmonyOS Form Kit 的 `formProvider.setFormNextRefreshTime()` 最小调度粒度为 **5 分钟**，时间线下一条目距离当前时间不足 5 分钟时会向上钳位至 5 分钟。
- **调试辅助钩子**：仅在开发模式（`__DEV__`）或设置环境变量 `EXPO_PUBLIC_WIDGET_TEST_HOOKS=1` 时，原生模块对象上额外挂载 `simulateUserInteraction(source, target)` 与 `simulatePushToStartToken(token)` 便于自动化测试验证事件链路。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_WIDGET_NAME` | 原生 `Widget` 构造或路径解析收到非法卡片名（空字符串、包含 `..` 或不匹配 `^[a-zA-Z0-9_.-]+$`）。 |
| `ERR_WIDGET_TIMELINE` | 原生 `storeTimeline` 收到非字符串载荷。 |
| `ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED` | 在 HarmonyOS 上调用 `LiveActivityFactory.start()` 时抛出。 |

### Permissions

本包无需在 `module.json5` 中声明额外敏感权限，但必须通过 Config Plugin 注册 `type: "form"` 的 `ExpoFormExtension` 扩展能力及 `$profile:expo_forms` 卡片配置文件，且设备需支持 `SystemCapability.Ability.Form`。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
