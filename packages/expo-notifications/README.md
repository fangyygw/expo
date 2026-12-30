# @expo-rnoh/expo-notifications

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-notifications) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-notifications` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.NotificationKit`、`@kit.BackgroundTasksKit`、`@kit.PushKit` 与 `@kit.LocalizationKit` 提供通知权限、即时与定时本地通知、通知栏管理、角标、通知分类与通道、远程推送与后台任务分发能力，与官方 `expo-notifications` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-notifications@57.0.26`，当前伴生包版本 `57.0.26-oh.7`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**（其中部分系统增强能力如 `getBadgeNumber()` 在 API 22+ 走系统直查，间隔重复定时提醒要求 API 26+）。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-notifications
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Notifications from 'expo-notifications';
```

### HarmonyOS 权限与 Push Kit 配置

1. **权限自动合并**：本包 HAR 已在 `module.json5` 与 `expo-module.config.json` 中内置声明 `ohos.permission.PUBLISH_AGENT_REMINDER`（用于定时代理提醒）与 `ohos.permission.INTERNET`（用于网络通信），执行 HarmonyOS 构建/预构建时会自动合入宿主工程。
2. **远程推送（Push Kit）开关**：本包自身不提供独立 Config Plugin；如需使用华为 Push Kit 远程推送（`getDevicePushTokenAsync`、`unregisterForNotificationsAsync`、`addPushTokenListener` 与后台推送消息接收），必须在 `app.json` / `app.config.ts` 中显式开启 `expo.harmony.pushKitEnabled` 并重新执行 `npx expo prebuild -p harmony`（或 `npx expo run:harmony`）：

```json
{
  "expo": {
    "harmony": {
      "pushKitEnabled": true
    }
  }
}
```

启用该选项后，Expo CLI 会在宿主工程中自动完成两项配置：
- 在 `EntryAbility.ets` 的 `onCreate` 中调用 `installExpoPush(this)` 并在 `onDestroy` 中释放监听；
- 在宿主 `module.json5` 的 `EntryAbility.skills` 中添加 `{ "actions": ["action.ohos.push.listener"] }`。

> **注意**：使用 Push Kit 远程推送还需开发者自行在 AppGallery Connect（AGC）开通 Push Kit 服务，并正确配置应用签名、App ID、可用区域与服务权益；未开启 `expo.harmony.pushKitEnabled` 时，调用远程推送令牌接口将抛出 `ERR_PUSH_NOT_CONFIGURED`。

## API 对照表

本包在原生侧注册了 12 个 ArkTS 模块（`NotificationScheduler`、`NotificationPermissionsModule`、`NotificationPresenter`、`NotificationsEmitter`、`BadgeModule`、`PushManager`、`ServerRegistration`、`NotificationCategories`、`ChannelManager`、`ChannelGroupManager`、`NotificationHandler`、`BackgroundNotifications`），并通过 `NotificationStore`（`@kit.ArkData` 的 `preferences`）持久化调度记录、通道、分组、分类与角标状态；同时依赖 `@expo-rnoh/expo-task-manager` 进行远程推送后台任务分发。

### 权限管理（Permissions）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getPermissionsAsync` | `() => Promise<NotificationPermissionsStatus>` | 支持。调用 `notificationManager.isNotificationEnabled()` 查询当前应用的系统通知授权状态，结合本地持久化的 `permissionAsked` 返回标准 `PermissionResponse`（`granted`、`status`、`canAskAgain`、`expires`）。不返回 `ios`/`android` 子对象。 |
| `requestPermissionsAsync` | `(permissions?: NotificationPermissionsRequest) => Promise<NotificationPermissionsStatus>` | 支持。当通知未开启时，调用 `notificationManager.requestEnableNotification(ability)` 拉起系统授权弹窗；忽略入参中的 `ios`/`android` 选项。若用户拒绝（错误码 `1600004`），记录已询问并返回 `granted: false`、`canAskAgain: false`；其他系统异常抛 `ERR_NOTIFICATIONS_PERMISSION`。注：定时通知还依赖 `ohos.permission.PUBLISH_AGENT_REMINDER` 权限。 |

### 前台通知处理（Foreground Handler）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `setNotificationHandler` | `(handler: NotificationHandler \| null) => void` | 支持。通过原生 `ExpoNotificationsHandlerModule`（`onHandleNotification` / `onHandleNotificationTimeout`）拦截前台即时投递的通知与前台收到的 Push Kit 消息。`handleNotification()` 须在 **3 秒**内返回 `NotificationBehavior`，超时将触发 `handleError` 并传入 `NotificationTimeoutError`（`ERR_NOTIFICATION_TIMEOUT`）。若返回 `shouldShowBanner`、`shouldShowList` 或已废弃的 `shouldShowAlert` 为 `true`，原生调用 `notificationManager.publish()` 展示系统通知；若均不展示但 `shouldSetBadge: true`，则仅静默更新应用角标。未设置 handler 且处于前台时默认不展示通知；应用处于后台且未设置 handler 时自动展示。 |

### 监听与交互响应（Listeners & Hook）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `addNotificationReceivedListener` | `(listener: (event: Notification) => void) => EventSubscription` | 支持。监听 `onDidReceiveNotification` 事件。即时本地通知、Push Kit 远程消息，以及应用存活期间系统代理提醒到期且经 `getActiveNotifications()` 确认已在通知栏展示后，均会触发此监听。 |
| `addNotificationResponseReceivedListener` | `(listener: (event: NotificationResponse) => void) => EventSubscription` | 支持。监听 `onDidReceiveNotificationResponse` 事件。原生通过 `OnWant` 解析点击本地通知、通知操作按钮（含快捷输入 `userText`）或点击 Push Kit 推送（识别 `messageId`/`msgId`/`_push_msgid`/`ohos.extra.param.key.pushMessageId`/`pushData`/`ohos.push.clickAction`）拉起 `EntryAbility` 时的 `Want` 参数。若点击发生时 JS 尚未注册监听，原生最多缓存 **16** 条待派发响应并在订阅后异步补发。 |
| `addNotificationsDroppedListener` | `(listener: () => void) => EventSubscription` | 部分支持。HarmonyOS 无 FCM 的 `onDeletedMessages()` 回调；当 Push Kit 待分发消息队列超过 **32** 条发生丢弃时，原生触发 `onNotificationsDeleted` 事件回调此监听。 |
| `addPushTokenListener` | `(listener: PushTokenListener) => EventSubscription` | 支持（需开启 `pushKitEnabled`）。监听 `ExpoPushTokenManager` 的 `onDevicePushToken` 事件（源于 `pushService.on('tokenUpdate', ...)`），回调参数为 `{ type: 'harmony', data: string }`。订阅前收到的最新令牌会缓存并在开始监听时派发。 |
| `useLastNotificationResponse` | `() => MaybeNotificationResponse` | 支持。React Hook，挂载时同步读取 `getLastNotificationResponse()` 并订阅响应事件与清除事件，返回 `undefined`、`null` 或 `NotificationResponse`。 |
| `getLastNotificationResponse` | `() => NotificationResponse \| null` | 支持。同步返回当前应用进程内最近一次通知交互响应，无则返回 `null`。 |
| `getLastNotificationResponseAsync` | `() => Promise<NotificationResponse \| null>` | 支持（上游已废弃，建议改用 `getLastNotificationResponse`）。异步包装上述同步方法。 |
| `clearLastNotificationResponse` | `() => void` | 支持。同步清除原生保存的最近一次通知响应及待派发队列，并通知所有 `useLastNotificationResponse` Hook 重置为 `null`。 |
| `clearLastNotificationResponseAsync` | `() => Promise<void>` | 支持（上游已废弃，建议改用 `clearLastNotificationResponse`）。异步包装上述同步方法。 |

### 本地通知调度与取消（Scheduling）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `scheduleNotificationAsync` | `(request: NotificationRequestInput) => Promise<string>` | 支持（部分重复触发器组合受系统限制，详见下方说明）。未传入 `request.identifier` 时自动生成 UUIDv4。当 `trigger` 为 `null` 或 `{ channelId }` 时立即投递（走前台 handler 或直接发布）；定时触发器通过 `@kit.BackgroundTasksKit` 的 `reminderAgentManager.publishReminder()` / `updateReminder()` 注册系统代理提醒。对同一未到期 `identifier` 重复调度会尝试原地更新；遇错误码 `1700002`（提醒数达上限）且本地无活跃记录时自动清理后重试一次。 |
| `getNextTriggerDateAsync` | `(trigger: SchedulableNotificationTriggerInput) => Promise<number \| null>` | 支持。计算下一次触发的 Unix 毫秒时间戳（无后续匹配返回 `null`）。支持 `date`、`timeInterval`、`daily`、`weekly`、`monthly`、`yearly` 以及 `calendar`（含 `@kit.LocalizationKit` `i18n.TimeZone` 时区、`weekdayOrdinal`、`weekOfMonth`、`weekOfYear` 与夏令时跳过/回拨边界处理，最长向前检索 8 年）。传入 `null` 或 `channel` 触发器抛 `ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER`。 |
| `getAllScheduledNotificationsAsync` | `() => Promise<NotificationRequest[]>` | 支持。从持久化 `NotificationStore` 返回所有未到期或重复执行的已调度通知请求列表。 |
| `cancelScheduledNotificationAsync` | `(identifier: string) => Promise<void>` | 支持。调用 `reminderAgentManager.cancelReminder()` 取消对应的系统代理提醒，并移除本地定时器与持久化记录。 |
| `cancelAllScheduledNotificationsAsync` | `() => Promise<void>` | 支持。调用 `reminderAgentManager.cancelAllReminders()` 取消全部系统代理提醒，并清空所有本地调度记录与定时器。 |

#### 触发器与通知内容在 HarmonyOS 上的差异说明

- **触发器支持情况**：
  - `null` / `{ channelId }`：立即投递。
  - `DATE`（`{ type: 'date', date }`，亦兼容已废弃的 `Date` 或毫秒时间戳）：单次定时；若时间已过期，不会向系统发布提醒（若同名旧提醒存在会一并取消），正常返回 `identifier`。
  - `TIME_INTERVAL`（`{ type: 'timeInterval', seconds, repeats? }`）：单次倒计时完整支持；**重复倒计时（`repeats: true`）受鸿蒙系统限制，要求 API 26+ 且 `seconds >= 86400`（至少 1 天）**，否则抛出 `ERR_TRIGGER_UNSUPPORTED`。
  - `DAILY` / `WEEKLY` / `MONTHLY` / `YEARLY`：完整支持。保持与 Expo 上游一致的约定（`month` 为 `0..11`，`weekday` 以周日为 `1`），原生在调用 `reminderAgentManager` 时自动换算为鸿蒙的 `1..12` 月及周一为 `1`、周日为 `7`。
  - `CALENDAR`（`{ type: 'calendar', ... }`，`month` 为 `1..12`）：
    - 单次日历提醒（`repeats: false`）支持 `year`、`month`、`day`、`weekday`、`hour`、`minute`、`second`、`timezone`、`weekdayOrdinal`（`-5..5` 且非 `0`）、`weekOfMonth`（`1..6`）、`weekOfYear`（`1..53`）。
    - **重复日历提醒（`repeats: true`）** 受鸿蒙 `ReminderRequestCalendar` 模型限制，不支持 `timezone`、`weekOfMonth`、`weekOfYear`、`weekdayOrdinal`、`year`、仅设 `month` 不设 `day`、同时指定 `weekday` 与 `day`，也不支持 `day`/`weekday`/`hour` 均未指定的纯分钟/秒级循环，违规将抛出 `ERR_TRIGGER_UNSUPPORTED`。
- **通知内容字段映射**：
  - 支持 `title`、`body`、`subtitle`（映射 `additionalText`）、`data`、`badge`、`sound`（支持自定义音频或通道音频）、`categoryIdentifier`（最多渲染前 **2** 个操作按钮）、`autoDismiss`（映射 `tapDismissed`，默认 `true`）、`sticky`（映射 `isOngoing`）。
  - iOS 专属字段（`attachments`、`interruptionLevel`、`launchImageName`、`threadIdentifier` 等）及 Android 专属样式字段（`color`、`vibrate`、`priority`）不作用于系统通知展示。

### 通知栏展示与清除（Presenting & Dismissing）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getPresentedNotificationsAsync` | `() => Promise<Notification[]>` | 支持。调用 `notificationManager.getActiveNotifications()` 获取通知栏活跃通知并与本地 `posted:` / `schedule:` 记录关联还原完整 `Notification`，同时自动清理已消失的本地展示缓存；对未在本地记录的系统通知（如外部推送）自动构造 `identifier` 为 `system:<id>`、`trigger.type = 'push'` 的对象返回。 |
| `dismissNotificationAsync` | `(notificationIdentifier: string) => Promise<void>` | 支持。调用 `notificationManager.cancel(systemId)` 清除单条通知（支持普通 `identifier` 及 `system:<id>`），自动忽略 `1600007`（通知不存在）错误并删除本地记录。 |
| `dismissAllNotificationsAsync` | `() => Promise<void>` | 支持。调用 `notificationManager.cancelAll()` 清除当前应用在通知栏展示的所有通知，并清空本地已展示缓存。 |

### 应用角标（Badge）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getBadgeCountAsync` | `() => Promise<number>` | 支持。在 **API 22+** 上优先调用 `notificationManager.getBadgeNumber()` 读取系统角标并刷新本地缓存；在 API 21 或系统查询失败时回退至本地持久化值（默认 `0`）。 |
| `setBadgeCountAsync` | `(badgeCount: number, options?: SetBadgeCountOptions) => Promise<boolean>` | 支持。要求 `badgeCount` 为有限数字（否则抛 `ERR_BADGE_INVALID`），向下取整且限制 `>= 0`，调用 `notificationManager.setBadgeNumber()` 并持久化。若设备不支持角标能力（错误码 `801`），返回 `false`；设置成功返回 `true`。忽略 Web 专属的 `options`。 |

### 通知分类与交互按钮（Categories）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getNotificationCategoriesAsync` | `() => Promise<NotificationCategory[]>` | 支持。从本地 `NotificationStore` 返回已注册的所有通知分类。 |
| `setNotificationCategoryAsync` | `(identifier: string, actions: NotificationAction[], options?: NotificationCategoryOptions) => Promise<NotificationCategory>` | 支持。校验 `identifier`（非空字符串）与 `actions`（数组）后持久化保存。发布携带匹配 `categoryIdentifier` 的通知时，原生会将前 **2** 个有效 `NotificationAction` 构建为鸿蒙 `NotificationActionButton`（点击通过 `wantAgent` 回传 `actionIdentifier`，配置了 `textInput` 的按钮会自动附加快捷输入框并回传 `userText`）。`options` 中的 iOS 专属属性会原样保存但不作用于系统展示。 |
| `deleteNotificationCategoryAsync` | `(identifier: string) => Promise<boolean>` | 支持。删除指定分类，存在则返回 `true`，不存在返回 `false`。 |

### 通知通道与通道分组（Channels & Channel Groups）

本包通过 `overlay` 中的 `.harmony.ts` 入口将通知通道与通道分组接口开放至 HarmonyOS。由于 HarmonyOS 通知栏使用预定义通道类型（`SlotType`），原生 `ChannelManager` 与 `ChannelGroupManager` 在本地持久化完整的通道/分组配置，并在设置通道时按 `importance` 映射调用 `notificationManager.addSlot()`：
- `importance` 为 `UNKNOWN (0)` / `NONE (2)` / `MIN (3)` → `SlotType.OTHER_TYPES`
- `importance` 为 `LOW (4)` → `SlotType.CONTENT_INFORMATION`
- `importance` 为 `DEFAULT (5)` / `UNSPECIFIED (1)` → 启用横幅或声音时为 `SlotType.SERVICE_INFORMATION`，否则为 `SlotType.CONTENT_INFORMATION`
- `importance` 为 `HIGH (6)` / `MAX (7)` → `SlotType.SOCIAL_COMMUNICATION`

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getNotificationChannelsAsync` | `() => Promise<NotificationChannel[]>` | 支持。返回本地持久化的全部通知通道列表。 |
| `getNotificationChannelAsync` | `(channelId: string) => Promise<NotificationChannel \| null>` | 支持。查询指定 `channelId` 的通道配置，不存在返回 `null`。 |
| `setNotificationChannelAsync` | `(channelId: string, channel: NotificationChannelInput) => Promise<NotificationChannel \| null>` | 支持。保存/更新通道配置（包含自定义 `sound` 名称供后续发布通知读取），并按 `importance` 映射调用 `notificationManager.addSlot()`。 |
| `deleteNotificationChannelAsync` | `(channelId: string) => Promise<void>` | 支持。删除本地持久化的通道配置及其音频映射（不会删除系统预定义 `SlotType`）。 |
| `getNotificationChannelGroupsAsync` | `() => Promise<NotificationChannelGroup[]>` | 支持。返回所有已保存的通道分组，并自动聚合 `groupId` 匹配的通道数组 `channels`。 |
| `getNotificationChannelGroupAsync` | `(groupId: string) => Promise<NotificationChannelGroup \| null>` | 支持。查询指定通道分组及其关联通道，不存在返回 `null`。 |
| `setNotificationChannelGroupAsync` | `(groupId: string, group: NotificationChannelGroupInput) => Promise<NotificationChannelGroup \| null>` | 支持。保存/更新通道分组并返回聚合后的完整分组记录。 |
| `deleteNotificationChannelGroupAsync` | `(groupId: string) => Promise<void>` | 支持。删除本地持久化的通道分组记录。 |

### 远程推送、令牌与服务端注册（Push Tokens & Registration）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getDevicePushTokenAsync` | `() => Promise<DevicePushToken>` | 支持（需开启 `pushKitEnabled` 并配置 AGC Push Kit）。调用 `@kit.PushKit` 的 `pushService.getToken()`，返回 `{ type: 'harmony', data: string }`（`overlay/src/Tokens.types.ts` 已扩展 `NativeDevicePushToken['type']` 包含 `'harmony'`）。并发调用复用同一个在途请求。 |
| `unregisterForNotificationsAsync` | `() => Promise<void>` | 支持（需开启 `pushKitEnabled`）。调用 `pushService.deleteToken()` 删除当前设备的 Push Kit 令牌并清理本地待派发令牌缓存。 |
| `getExpoPushTokenAsync` | `(options?: ExpoPushTokenOptions) => Promise<ExpoPushToken>` | 部分支持（需自建注册端点）。Expo 官方默认推送服务不支持 HarmonyOS Push Kit，因此在 HarmonyOS 上调用时**必须**传入自定义的 `options.baseUrl` 或 `options.url`，否则直接抛出 `ERR_PUSH_NOT_CONFIGURED`。提供自定义端点后，将携带 `type: 'harmony'`、本地持久化的 `installationId`（UUIDv4）、`projectId`、`applicationId` 与 `deviceToken` 向该端点发起 `POST` 请求并解析 `{ data: { expoPushToken } }`。 |
| `setAutoServerRegistrationEnabledAsync` | `(enabled: boolean) => Promise<void>` | 受限。可读写原生 `NotificationsServerRegistrationModule` 的持久化注册状态；但因 HarmonyOS 使用自定义 Push Kit 端点，`overlay/src/DevicePushTokenAutoRegistration.fx.ts` 禁用了模块加载时向 Expo 默认端点自动上报刷新令牌的副作用。 |
| `subscribeToTopicAsync` | `(topic: string) => Promise<null>` | **不支持**。Push Kit 客户端 SDK 不提供 FCM 风格的主题订阅能力，`overlay/src/TopicSubscriptionModule.harmony.ts` 未暴露该方法，调用将抛出 `UnavailabilityError`。 |
| `unsubscribeFromTopicAsync` | `(topic: string) => Promise<null>` | **不支持**。同上，调用将抛出 `UnavailabilityError`。 |

### 后台通知任务（Background Tasks）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `registerTaskAsync` | `(taskName: string) => Promise<null>` | 支持（需配合 `expo-task-manager` 与 `pushKitEnabled`）。通过 `@expo-rnoh/expo-task-manager` 的 `TaskStore` 注册类型为 `'remoteNotification'` 的后台任务，并立即尝试排空已缓存的 Push Kit 消息；当收到 `DEFAULT` 或 `BACKGROUND` 远程推送时向已注册任务分发 `{ data, notification }`。**注意**：系统彻底回收进程后暂不支持由后台扩展独立启动无界面 React Native 运行时，未确认事件会在下次运行时加载时补投。 |
| `unregisterTaskAsync` | `(taskName: string) => Promise<null>` | 支持。从 `TaskStore` 移除指定的 `'remoteNotification'` 任务。 |

### Constants & Enums

| 名称 | 类型 / 值 | HarmonyOS 说明 |
| --- | --- | --- |
| `DEFAULT_ACTION_IDENTIFIER` | `"expo.modules.notifications.actions.DEFAULT"` | 用户直接点击通知本体（而非自定义按钮）时在 `NotificationResponse.actionIdentifier` 中返回。 |
| `SchedulableTriggerInputTypes` | `CALENDAR`, `DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY`, `DATE`, `TIME_INTERVAL` | 全部可识别；重复组合与间隔限制见上文调度说明。 |
| `PermissionStatus` | `GRANTED`, `UNDETERMINED`, `DENIED` | 通知权限状态枚举（继承自 `expo`）。 |
| `AndroidImportance` | `UNKNOWN (0)` .. `MAX (7)` | 在 HarmonyOS 上用于 `ChannelManager` 映射至系统 `SlotType`。 |
| `AndroidNotificationVisibility` | `UNKNOWN (0)`, `PUBLIC (1)`, `PRIVATE (2)`, `SECRET (3)` | 通道配置持久化字段枚举，不直接控制鸿蒙锁屏通知可见性。 |
| `AndroidAudioContentType` / `AndroidAudioUsage` / `AndroidNotificationPriority` | Android 音频与优先级枚举 | 通道/通知兼容枚举，在 HarmonyOS 上保留序列化值但不作用于系统样式。 |
| `BackgroundNotificationTaskResult` | `NewData (0)`, `NoData (1)`, `Failed (2)` | iOS 后台拉取结果枚举，在 HarmonyOS 上可兼容导入。 |
| `IosAlertStyle` / `IosAllowsPreviews` / `IosAuthorizationStatus` | iOS 权限相关枚举 | iOS 平台专属枚举，在 HarmonyOS 上可兼容导入。 |

### ArkTS 原生宿主辅助接口

除 12 个 Expo 原生模块外，`@expo-rnoh/expo-notifications` 的 HAR（`Index.ets`）还导出以下宿主接入函数：

| 符号 | 签名 | 说明 |
| --- | --- | --- |
| `installExpoPush` | `(ability: UIAbility) => () => void` | 在宿主 `EntryAbility.onCreate` 中注册 Push Kit 的 `tokenUpdate` 与 `DEFAULT`/`BACKGROUND` 消息接收回调，并返回在 `onDestroy` 中调用的清理函数。配置 `expo.harmony.pushKitEnabled: true` 时由 Expo CLI 自动注入，一般无需手写。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_NOTIFICATIONS_PERMISSION` | 调用 `notificationManager.requestEnableNotification` 出现非用户拒绝（`1600004`）的系统异常。 |
| `ERR_NOTIFICATION_TIMEOUT` | 前台 `NotificationHandler.handleNotification` 超过 3 秒未返回处理结果。 |
| `ERR_TRIGGER` | 触发器日期组件越界、无效时间戳、非正间隔、`weekdayOrdinal === 0` 或未知时区 ID。 |
| `ERR_TRIGGER_UNSUPPORTED` | 未知触发器类型、API < 26 或间隔不足 86400 秒的重复倒计时，或鸿蒙系统代理提醒不支持的重复日历组合。 |
| `ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER` | 向 `getNextTriggerDateAsync` 传入 `null` 或 `channel` 触发器。 |
| `ERR_BADGE_INVALID` | `setBadgeCountAsync` 传入非有限数字。 |
| `ERR_NOTIFICATIONS_CATEGORY` | `setNotificationCategoryAsync` 的 `identifier` 为空字符串或 `actions` 非数组。 |
| `ERR_PUSH_NOT_CONFIGURED` | 未开启 `expo.harmony.pushKitEnabled`、AGC Push Kit 签名/权益/App ID/区域未就绪（错误码 `1000900010`/`1000900012`/`1000900013`）、Push Kit 返回空令牌，或在 HarmonyOS 调用 `getExpoPushTokenAsync` 未提供 `baseUrl`/`url`。 |
| `ERR_PUSH_UNAVAILABLE` | 设备缺少 `SystemCapability.Push.PushService` 或 Push Kit 服务不可用（错误码 `801`/`1000900014`）。 |
| `ERR_PUSH_NETWORK` | 设备离线导致 Push Kit 无法连接（错误码 `1000900011`）。 |
| `ERR_PUSH_SERVICE` | 其他未分类的 Push Kit 系统异常。 |
| `ERR_NOTIFICATIONS_NO_EXPERIENCE_ID` / `ERR_NOTIFICATIONS_NO_APPLICATION_ID` / `ERR_NOTIF_DEVICE_ID` / `ERR_NOTIFICATIONS_NETWORK_ERROR` / `ERR_NOTIFICATIONS_SERVER_ERROR` | `getExpoPushTokenAsync` 请求自定义推送注册服务端时缺少 `projectId`/`applicationId`、获取设备安装 ID 失败、网络错误或服务端响应格式错误。 |
| `ERR_UNAVAILABLE` (`UnavailabilityError`) | 调用 `subscribeToTopicAsync` 或 `unsubscribeFromTopicAsync` 时抛出。 |

### Permissions

本包 HAR 内置声明了以下 HarmonyOS 权限（位于 `harmony/library/src/main/module.json5` 与 `expo-module.config.json`）：

| 权限名称 | 用途 |
| --- | --- |
| `ohos.permission.PUBLISH_AGENT_REMINDER` | 使用 `@kit.BackgroundTasksKit` 的 `reminderAgentManager` 发布、更新和取消定时本地通知。 |
| `ohos.permission.INTERNET` | 远程推送注册端点通信及网络请求。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
