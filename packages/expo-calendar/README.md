# @expo-rnoh/expo-calendar

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-calendar) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/calendar/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-calendar` 的 HarmonyOS 伴生实现（原生实现与配置插件），基于 HarmonyOS `@kit.CalendarKit`（Calendar Kit）提供日历、日程事件、参与人、提醒、重复规则及系统日程表单的读写能力，与官方 `expo-calendar` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-calendar@57.0.7`，当前伴生包版本 `57.0.7-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**；其中打开系统日历编辑页（`openEventInCalendarAsync`、`editEventInCalendarAsync`、`event.openInCalendar()`、`event.editInCalendar()`）需要设备运行 **API 26 及以上**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-calendar
```

代码导入方式与上游 Expo 完全一致：

```ts
// SDK 57 面向对象 API（默认入口，与 expo-calendar/next 等价）
import * as Calendar from 'expo-calendar';

// 如需继续使用旧版函数式 API，请从 legacy 子入口导入
import * as LegacyCalendar from 'expo-calendar/legacy';
```

> **SDK 57 入口说明**：从默认入口 `expo-calendar`（或 `expo-calendar/next`）调用旧版函数名（如 `getCalendarsAsync`、`createEventAsync` 等）会在运行时直接警告并抛出 `Error`。请使用面向对象 API，或改从 `expo-calendar/legacy` 导入。

### Config Plugin 与权限配置

在 `app.json` / `app.config.js` 中注册 `expo-calendar` 插件后，执行 `npx expo prebuild -p harmony` 会自动在 HarmonyOS 工程中配置日历读写权限及权限使用说明文案：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-calendar",
        {
          "calendarPermission": "允许 $(PRODUCT_NAME) 访问您的日历以管理日程"
        }
      ]
    ]
  }
}
```

插件支持的配置项与 HarmonyOS 侧处理逻辑如下：

| 配置项 | 类型 | 默认值 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `calendarPermission` | `string \| false` | `"Allow $(PRODUCT_NAME) to access your calendars"` | 在 `entry/src/main/module.json5` 中声明 `ohos.permission.READ_CALENDAR` 与 `ohos.permission.WRITE_CALENDAR`（`usedScene.when` 为 `"inuse"`，绑定主 Ability），并将文案（替换 `$(PRODUCT_NAME)` 为 `expo.name`）写入 `entry/src/main/resources/base/element/string.json` 的 `expo_read_calendar` 与 `expo_write_calendar`。设为 `false`（且未启用 `writeOnlyAccess`）时跳过注入。 |
| `writeOnlyAccess` | `boolean` | `false` | 设为 `true` 时改由 `writeOnlyCalendarPermission` 控制是否注入权限及文案。由于 HarmonyOS 不区分只写日历权限，启用时仍会同时声明读、写两项权限。 |
| `writeOnlyCalendarPermission` | `string \| false` | `"Allow $(PRODUCT_NAME) to access your calendars"` | 仅在 `writeOnlyAccess: true` 时生效；设为 `false` 时跳过注入鸿蒙日历权限，传入字符串时作为权限说明文案。 |
| `remindersPermission` | `string \| false` | — | 仅 iOS 生效，HarmonyOS 忽略。 |

> **已有权限保护**：若 `module.json5` 中已存在同名权限，插件会自动去重并保留已有的自定义 `reason` / `usedScene`，仅补齐缺失字段。运行时原生模块会检查 `module.json5` 是否**同时声明**了 `ohos.permission.READ_CALENDAR` 与 `ohos.permission.WRITE_CALENDAR`；若缺少任一声明，权限查询与申请会直接返回 `granted: false, canAskAgain: false`。

## API 对照表

本伴生包在 HarmonyOS 侧注册了两个原生模块：`CalendarNextModule`（原生模块名 `CalendarNext`，服务默认入口 `expo-calendar` 与 `expo-calendar/next`）和 `CalendarModule`（原生模块名 `ExpoCalendar`，服务 `expo-calendar/legacy`）。底层统一基于 `@kit.CalendarKit` 实现，并在访问前检查系统能力 `SystemCapability.Applications.CalendarData`。

### 顶层方法与 Hooks（`expo-calendar` / `expo-calendar/next`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `getCalendarPermissions` | `(writeOnly?: boolean) => Promise<PermissionResponse>` | ✅ 支持。检查 `ohos.permission.READ_CALENDAR` 与 `ohos.permission.WRITE_CALENDAR` 是否均已声明并授权；忽略 iOS 专属参数 `writeOnly`。 |
| `requestCalendarPermissions` | `(writeOnly?: boolean) => Promise<PermissionResponse>` | ✅ 支持。向用户动态申请已声明的 `READ_CALENDAR` 与 `WRITE_CALENDAR` 权限并返回合并后的授权状态；忽略 `writeOnly`。 |
| `useCalendarPermissions` | `(options?: PermissionHookOptions<{ writeOnly?: boolean }>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | ✅ 支持。封装 `getCalendarPermissions` 与 `requestCalendarPermissions`。 |
| `getCalendars` | `(entityType?: EntityTypes) => Promise<ExpoCalendar[]>` | ✅ 支持日程日历。调用 `calendarManager.getAllCalendars()` 返回 `ExpoCalendar` 共享对象数组；若 `entityType` 为 `'reminder'`，抛出 `ERR_UNAVAILABLE`。 |
| `createCalendar` | `(details?: Partial<Calendar>) => Promise<ExpoCalendar>` | ✅ 支持。通过 `calendarManager.createCalendar()` 创建 `CalendarType.LOCAL` 本地日历（名称取 `title ?? name ?? 'Expo'`），可选通过 `setConfig()` 设置 `color`。不支持指定外部账户 `source` 或 Android 专属属性。 |
| `listEvents` | `(calendars: (string \| ExpoCalendar)[], startDate: Date, endDate: Date) => Promise<ExpoCalendarEvent[]>` | ✅ 支持。按 `EventFilter.filterByTime(start, end)` 遍历目标日历查询事件；传入空数组返回 `[]`，时间无效或 `startDate > endDate` 抛出 `ERR_CALENDAR_DATE`。 |
| `getDefaultCalendarSync` | `() => ExpoCalendar` | ❌ 不支持（iOS 专属）。`CalendarNext` 未注册同步默认日历接口，调用抛出 `UnavailabilityError`。如需异步获取默认日历，可使用 `expo-calendar/legacy` 的 `getDefaultCalendarAsync()`。 |
| `presentPicker` | `() => Promise<ExpoCalendar \| null>` | ❌ 不支持（iOS 专属）。调用抛出 `UnavailabilityError`。 |
| `getSourcesSync` | `() => Source[]` | ❌ 不支持（iOS 专属）。上游 JS 在非 iOS 平台直接抛出 `UnavailabilityError`。 |
| `getRemindersPermissions` | `() => Promise<PermissionResponse>` | ❌ 不支持（iOS 专属）。上游 JS 直接抛出 `UnavailabilityError`。 |
| `requestRemindersPermissions` | `() => Promise<PermissionResponse>` | ❌ 不支持（iOS 专属）。上游 JS 直接抛出 `UnavailabilityError`。 |
| `useRemindersPermissions` | `(options?: PermissionHookOptions<object>) => [...]` | ⚠️ 降级返回（iOS 专属）。上游 JS 在非 iOS 平台不抛异常，固定返回 `status: 'denied'`、`granted: false`、`canAskAgain: false` 的拒绝态。 |

### 面向对象类（`expo-calendar` / `expo-calendar/next`）

#### `ExpoCalendar`

| 成员 | 类型 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ExpoCalendar.get` | `(calendarId: string) => Promise<ExpoCalendar>` | ✅ 支持。按 ID 查找日历，不存在时抛出 `ERR_CALENDAR_NOT_FOUND`。 |
| 已映射属性 | `id`、`title`、`name`、`type`、`color`、`entityType`、`allowsModifications`、`allowedAvailabilities`、`source` | ✅ 支持。`title` 取 `displayName ?? name`；`color` 规范为小写 `#rrggbb`；`entityType` 固定为 `'event'`；`allowsModifications` 固定为 `true`；`allowedAvailabilities` 固定为 `[]`；`source` 含 `{ name, type, isLocalAccount }`（当账户类型为 `LOCAL` 时 `isLocalAccount` 为 `true`）。 |
| 未映射属性 | `sourceId`、`isPrimary`、`ownerAccount`、`timeZone`、`allowedReminders`、`allowedAttendeeTypes`、`isVisible`、`isSynced`、`accessLevel` | ⚠️ 字段缺口。当前 `CalendarRecord` 未映射上述 iOS / Android 账户与权限属性，读取为 `undefined`。 |
| `listEvents` | `(startDate: Date, endDate: Date) => Promise<ExpoCalendarEvent[]>` | ✅ 支持。按时间范围查询当前日历下的事件。 |
| `createEvent` | `(details: Partial<Event>) => Promise<ExpoCalendarEvent>` | ✅ 支持。调用 `calendar.addEvent()` 创建事件并回读为 `ExpoCalendarEvent`（缺省 `startDate` 为当前时间，缺省 `endDate` 为开始时间后 1 小时）。 |
| `update` | `(details: Partial<ModifiableCalendarProperties>) => Promise<void>` | ⚠️ 部分支持。HarmonyOS `CalendarKit` 不支持重命名已有日历：仅允许更新 `color`；若传入与当前值不同的 `title` 或 `name`，会抛出 `ERR_CALENDAR_UNSUPPORTED`。 |
| `delete` | `() => Promise<void>` | ✅ 支持。调用 `calendarManager.deleteCalendar()` 删除该日历及其事件。 |
| `addEventWithForm` | `(options?: AddEventWithFormOptions) => Promise<DialogEventResult>` | ✅ 支持。通过 `calendarManager.editEvent()` 调起系统新建日程表单（原生自动剔除 `editEvent` 拒绝的 `id`、`timeZone`、`attendee`、`identifier`、`service`、`isLunar`、`instanceStartTime`、`instanceEndTime` 字段）；保存成功返回 `{ id, action: 'saved' }`，取消返回 `{ id: null, action: 'canceled' }`。 |
| `createReminder` / `listReminders` | 提醒事项方法 | ❌ 不支持（iOS 专属）。上游 JS 直接抛出 `UnavailabilityError`。 |

#### `ExpoCalendarEvent`

| 成员 | 类型 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ExpoCalendarEvent.get` | `(eventId: string) => Promise<ExpoCalendarEvent>` | ✅ 支持。遍历全部日历按数字 ID 查找事件，不存在或 ID 非正整数时抛出 `ERR_EVENT_NOT_FOUND`。 |
| 已映射属性 | `id`、`calendarId`、`title`、`notes`、`location`、`allDay`、`startDate`、`endDate`、`timeZone`、`availability`、`status`、`attendees`、`alarms`、`recurrenceRule` | ✅ 支持。`notes` 对应 `description`；`startDate` / `endDate` 为 ISO-8601 字符串；`availability` 固定为 `'busy'`；`status` 固定为 `'none'`；`alarms` 映射为相对提前分钟数组。 |
| 未映射属性 | `creationDate`、`lastModifiedDate`、`url`、`originalStartDate`、`isDetached`、`organizer`、`endTimeZone`、`organizerEmail`、`accessLevel`、`guestsCanModify`、`guestsCanInviteOthers`、`guestsCanSeeGuests`、`originalId`、`instanceId` | ⚠️ 字段缺口。当前 `EventRecord` 尚未映射上述平台属性，且不支持重复日程单次实例标识（`instanceId` / `originalId`）。 |
| `getAttendees` | `() => Promise<ExpoCalendarAttendee[]>` | ✅ 支持。读取事件参与人列表并刷新对象上的 `attendees`。 |
| `createAttendee` | `(attendee: Attendee) => Promise<ExpoCalendarAttendee>` | ✅ 支持。校验非空 `email` 后追加到事件 `attendee` 列表并调用 `calendar.updateEvent()` 持久化。 |
| `update` | `(details: Partial<ModifiableEventProperties>) => Promise<void>` | ✅ 支持。支持传 `null` 显式清空 `title`、`notes`、`location`、`timeZone`、`alarms`、`recurrenceRule`。仅更新整个事件记录，不支持单独编辑重复序列中的某一次实例。 |
| `delete` | `() => Promise<void>` | ✅ 支持。调用 `calendar.deleteEvent()` 删除事件。 |
| `openInCalendar` / `editInCalendar` | `(params?) => Promise<OpenEventDialogResult \| DialogEventResult>` | ⚠️ 条件受限（需 **API 26+**）。两者共用同一原生实现：设备低于 API 26 时抛出 `ERR_CALENDAR_EDIT_API`；API 26 及以上时调用 `calendar.openEventEditPage()`，返回 `{ id, action: 'done' }`。忽略 `params` 中的展示与重复实例参数。 |
| `getOccurrenceSync` | `(recurringEventOptions?: RecurringEventOptions) => ExpoCalendarEvent` | ❌ 不支持。原生直接抛出 `ERR_UNAVAILABLE`（暂不提供同步查询重复日程单次实例的接口）。 |

#### `ExpoCalendarAttendee` 与 `ExpoCalendarReminder`

| 类 / 成员 | 类型 / 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `ExpoCalendarAttendee` 属性 | `id`、`email`、`name`、`role`、`type`、`status` | ✅ 支持（不含 iOS 专属 `isCurrentUser`、`url`）。`id` 为合成标识 `${eventId}:${index}:${encodeURIComponent(email)}`；`role` 仅映射 `'organizer'` 与 `'attendee'`；`type` 映射 `'unknown'` / `'required'` / `'optional'` / `'resource'`；`status` 映射 `'unknown'` / `'tentative'` / `'accepted'` / `'declined'` / `'pending'`。 |
| `ExpoCalendarAttendee#update` | `(details: Partial<ModifiableAttendeeProperties>) => Promise<void>` | ✅ 支持。按合成 `id` 定位所属事件与参与人并写回 `calendar.updateEvent()`；支持传 `null` 重置 `name`、`role`、`type`、`status`。 |
| `ExpoCalendarAttendee#delete` | `() => Promise<void>` | ✅ 支持。从所属事件参与人列表中移除并写回事件。 |
| `ExpoCalendarReminder` | 类构造、`get`、`update`、`delete` | ❌ 不支持（iOS 专属）。提醒事项无法以日程事件替代，实例化抛出 `ERR_UNAVAILABLE`，方法调用抛出 `UnavailabilityError`。 |

### 旧版函数式 API（`expo-calendar/legacy`）

| 分类 | API | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| 可用性与权限 | `isAvailableAsync()`、`getCalendarPermissionsAsync()`、`requestCalendarPermissionsAsync()`、`requestPermissionsAsync()`、`useCalendarPermissions()` | ✅ 支持。`isAvailableAsync()` 在已链接本伴生包时返回 `true`（权限与系统能力在具体操作时校验）；`requestPermissionsAsync()` 为废弃别名，转发至 `requestCalendarPermissionsAsync()`。 |
| 日历管理 | `getCalendarsAsync(entityType?)`、`getDefaultCalendarAsync()`、`createCalendarAsync(details?)`、`updateCalendarAsync(id, details?)`、`deleteCalendarAsync(id)` | ✅ / ⚠️。`getDefaultCalendarAsync()` 在 HarmonyOS 已实现（调用 `calendarManager.getCalendar()`）；`getCalendarsAsync('reminder')` 抛 `ERR_UNAVAILABLE`；`updateCalendarAsync()` 仅支持更新 `color`，改名抛 `ERR_CALENDAR_UNSUPPORTED`。 |
| 事件管理 | `getEventsAsync(calendarIds, startDate, endDate)`、`getEventAsync(id, recurringEventOptions?)`、`createEventAsync(calendarId, eventData?)`、`updateEventAsync(id, details?, recurringEventOptions?)`、`deleteEventAsync(id, recurringEventOptions?)` | ✅ 支持。底层与 Next API 共用实现；`recurringEventOptions`（`instanceStartDate`、`futureEvents`）在 HarmonyOS 上被忽略，暂不支持单独读写/删除重复事件中的单次实例。 |
| 参与人管理 | `getAttendeesForEventAsync(id, recurringEventOptions?)`、`createAttendeeAsync(eventId, details)`、`updateAttendeeAsync(id, details?)`、`deleteAttendeeAsync(id)` | ✅ 支持。`createAttendeeAsync()` 需传入 `email`、`role`、`type`、`status`；`updateAttendeeAsync()` / `deleteAttendeeAsync()` 使用原生返回的合成参与人 `id`。 |
| 系统日历界面 | `createEventInCalendarAsync(eventData?, presentationOptions?)`、`editEventInCalendarAsync(params, presentationOptions?)`、`openEventInCalendarAsync(params, presentationOptions?)` | ✅ / ⚠️。`createEventInCalendarAsync()` 调起 `calendarManager.editEvent()`；`editEventInCalendarAsync()` 与 `openEventInCalendarAsync()` 均依赖 `openEventEditPage()`，要求 **API 26+**（低于 API 26 抛 `ERR_CALENDAR_EDIT_API`），忽略 `presentationOptions`。 |
| 系统日历界面（同步） | `openEventInCalendar(id)` | ❌ 不支持（Android 专属同步方法）。原生未注册该方法，上游 JS 仅输出 `console.warn` 并返回 `undefined`；请改用 `openEventInCalendarAsync()` 或 `event.openInCalendar()`。 |
| 提醒与来源（iOS 专属） | `getRemindersPermissionsAsync()`、`requestRemindersPermissionsAsync()`、`useRemindersPermissions()`、`getRemindersAsync()`、`getReminderAsync()`、`createReminderAsync()`、`updateReminderAsync()`、`deleteReminderAsync()`、`getSourcesAsync()`、`getSourceAsync()` | ❌ 不支持（iOS 专属）。上述方法在 HarmonyOS 上均抛出 `UnavailabilityError`（注意：`expo-calendar/legacy` 的 `useRemindersPermissions()` 与主入口不同，调用其检查/请求回调时会抛出 `UnavailabilityError`）。 |

### 关键数据结构与字段映射限制

- **提醒（`Alarm`）**：写入时支持 `relativeOffset`（负值表示早于 `startDate` 的分钟数）或 `absoluteDate`（按 `startDate - absoluteDate` 四舍五入为整分钟），并转换为 `CalendarKit.reminderTime`；若无法换算为安全整数分钟，抛出 `ERR_CALENDAR_ALARM`。读取时统一返回 `{ relativeOffset }`。暂不支持 `structuredLocation`（地理围栏）和 `method`。
- **重复规则（`RecurrenceRule`）**：支持 `frequency`（`daily` / `weekly` / `monthly` / `yearly`）、`interval`（正整数）、`endDate`、`occurrence`（同时传入时优先 `endDate`）、`daysOfTheWeek`（Expo `1=周日..7=周六` 自动换算为 CalendarKit `1=周一..7=周日`；`weekNumber` 仅支持 `1..5` 正整数）、`daysOfTheMonth`、`daysOfTheYear`、`monthsOfTheYear`、`weeksOfTheYear`。**不支持 `setPositions`**，传入非空 `setPositions` 或非法星期/周序号会抛出 `ERR_CALENDAR_RECURRENCE`。
- **枚举导出（16 个）**：`AlarmMethod`、`AttendeeRole`、`AttendeeStatus`、`AttendeeType`、`Availability`、`CalendarAccessLevel`、`CalendarDialogResultActions`、`CalendarType`、`DayOfTheWeek`、`EntityTypes`、`EventAccessLevel`、`EventStatus`、`Frequency`、`MonthOfTheYear`、`ReminderStatus`、`SourceType` 均由上游 JS 正常导出，部分枚举值受 HarmonyOS `CalendarKit` 能力限制按上文规则映射或忽略。

### Error codes

| 错误码 | 触发场景 |
| --- | --- |
| `ERR_CALENDAR_UNAVAILABLE` | 设备不支持 `SystemCapability.Applications.CalendarData` 系统能力。 |
| `ERR_CALENDAR` | 底层 `@kit.CalendarKit` 返回的通用业务异常。 |
| `ERR_CALENDAR_DATE` | 事件的 `startDate` / `endDate` 无效，或结束时间早于开始时间。 |
| `ERR_CALENDAR_NOT_FOUND` | 指定的 `calendarId` 不存在。 |
| `ERR_EVENT_NOT_FOUND` | 指定的 `eventId` 非正整数或对应事件不存在。 |
| `ERR_CALENDAR_UNSUPPORTED` | 尝试修改已有日历的名称/标题（HarmonyOS 仅允许修改日历颜色）。 |
| `ERR_CALENDAR_ATTENDEE` | 创建参与人缺少 `email`，或更新/删除的目标参与人不存在。 |
| `ERR_CALENDAR_ALARM` | 提醒偏移量或绝对时间无法转换为安全整数分钟。 |
| `ERR_CALENDAR_RECURRENCE` | 重复规则字段不合法、包含 `setPositions` 或无效的 `daysOfTheWeek` / `weekNumber`。 |
| `ERR_CALENDAR_EDIT_API` | 在低于 API 26 的设备上调用 `openEventInCalendarAsync` / `editEventInCalendarAsync` / `openInCalendar` / `editInCalendar`。 |
| `ERR_UNAVAILABLE` | 在 HarmonyOS 上访问 iOS 专属提醒功能或调用 `ExpoCalendarEvent.getOccurrenceSync()`。 |

### Permissions

| HarmonyOS 权限名 | 用途 |
| --- | --- |
| `ohos.permission.READ_CALENDAR` | 读取设备日历列表、事件详情与参与人信息（需配合 `reason` 与 `usedScene` 声明）。 |
| `ohos.permission.WRITE_CALENDAR` | 创建/更新/删除本地日历、事件、提醒、重复规则及参与人（需配合 `reason` 与 `usedScene` 声明）。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
