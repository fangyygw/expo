# @expo-rnoh/expo-localization

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-localization) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/localization/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-localization` 的 HarmonyOS 伴生实现（原生实现与配置插件），基于 HarmonyOS `@kit.LocalizationKit`（`i18n` / `intl`）与 `@kit.BasicServicesKit`（`systemDateTime` / `commonEventManager`）提供系统语言区域、日历时区查询、变更监听与 RTL 布局偏好配置能力，与官方 `expo-localization` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-localization@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-localization
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Localization from 'expo-localization';
// 或按需导入
import { getLocales, getCalendars, useLocales, useCalendars } from 'expo-localization';
```

### Config Plugin 与 `module.json5` Metadata 配置

在 `app.json` / `app.config.js` 中注册 `expo-localization` 插件（或在 `expo.extra` 中设置对应字段，插件参数优先级高于 `expo.extra`），执行 `npx expo prebuild -p harmony` 会将配置写入主 Ability 的 `entry/src/main/module.json5` `metadata` 中：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-localization",
        {
          "supportsRTL": true,
          "forcesRTL": false,
          "supportedLocales": {
            "harmony": ["zh-Hans", "en-US"]
          }
        }
      ]
    ]
  }
}
```

插件支持的配置项与 HarmonyOS 侧处理逻辑如下：

| 配置项 | 类型 | 写入的 Ability Metadata 键 | HarmonyOS 行为 |
| --- | --- | --- | --- |
| `supportsRTL` | `boolean` | `ExpoLocalization_supportsRTL` | 写入 `'true'` 或 `'false'`（未设为布尔值时移除该项）。原生模块启动（`OnCreate`）时读取该配置，通过 React Native `I18nManager` TurboModule 调用 `allowRTL(allowed)`。 |
| `forcesRTL` | `boolean` | `ExpoLocalization_forcesRTL` | 写入 `'true'` 或 `'false'`。运行时为 `'true'` 时，自动调用 `allowRTL(true)` 与 `forceRTL(true)`（优先级高于 `supportsRTL`）；当 `supportsRTL` 生效且 `forcesRTL` 为 `'false'` 时显式调用 `forceRTL(false)`。 |
| `supportedLocales` | `string[] \| { ios?: string[]; android?: string[]; harmony?: string[] }` | `ExpoLocalization_supportedLocales` | 传入统一数组或对象中的 `harmony` 数组；prebuild 阶段使用 `new Intl.Locale(tag)` 校验每项是否为合法 BCP-47 标签（非法时抛错），通过后以逗号拼接写入 metadata。 |
| `allowDynamicLocaleChangesAndroid` | `boolean` | — | 仅 Android 生效，HarmonyOS 忽略。 |

## API 对照表

本伴生包在 HarmonyOS 侧注册原生模块 `LocalizationModule`（原生模块名 `ExpoLocalization`）。

### Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `getLocales` | `() => [Locale, ...Locale[]]` | ✅ 支持（同步）。调用 `@kit.LocalizationKit` 的 `i18n.System.getPreferredLanguageList()` 获取设备偏好语言列表；若列表为空则依次回退 `i18n.System.getSystemLocaleInstance()`、`i18n.System.getSystemLocale()` 与 `'en-US'`，保证至少返回一个 `Locale` 对象。 |
| `getCalendars` | `() => [Calendar, ...Calendar[]]` | ✅ 支持（同步）。基于当前系统 locale 与 `@kit.LocalizationKit` / `@kit.BasicServicesKit` 返回包含 1 个 `Calendar` 对象的数组。 |

### Hooks

| Hook | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `useLocales` | `() => [Locale, ...Locale[]]` | ✅ 支持。订阅原生事件 `onLocaleSettingsChanged`，当系统语言、地区、温度单位等 locale 快照发生变化时自动触发组件重渲染。 |
| `useCalendars` | `() => [Calendar, ...Calendar[]]` | ✅ 支持。订阅原生事件 `onCalendarSettingsChanged`，当系统日历、时区、首周日或 24 小时制设置变化时自动触发组件重渲染。 |

### Events（原生变更监听机制）

| 原生事件 | HarmonyOS 真实行为 |
| --- | --- |
| `onLocaleSettingsChanged` / `onCalendarSettingsChanged` | 当存在监听者时，原生模块通过 `@kit.BasicServicesKit` 的 `commonEventManager` 订阅系统公共事件 `COMMON_EVENT_LOCALE_CHANGED`、`COMMON_EVENT_TIME_CHANGED`、`COMMON_EVENT_TIMEZONE_CHANGED`，并在事件回调中比对快照变化后派发事件。若公共事件订阅失败，在前台自动降级为 `3000ms` 定时轮询（应用退到后台时停止轮询；回到前台时立即比对一次差异并重新尝试订阅系统公共事件）。 |

### `Locale` 字段映射说明

| 字段 | 类型 | HarmonyOS 实现细节 |
| --- | --- | --- |
| `languageTag` | `string` | BCP-47 语言标签；若系统偏好语言条目本身不含地区子标签且系统地区可用，自动补齐地区码规范化（如 `zh-Hans` + `CN` → `zh-Hans-CN`）。 |
| `languageCode` | `string \| null` | 依次通过 `Intl.Locale`、`@kit.LocalizationKit` `intl.Locale` 及子标签拆分解析语言代码（如 `'zh'`、`'en'`）。 |
| `languageScriptCode` | `string \| null` | 解析 4 字母 ISO 15924 文字代码（如 `'Hans'`、`'Latn'`），无文字代码时为 `null`。 |
| `regionCode` | `string \| null` | 优先取 `i18n.System.getSystemRegion()`（大写），不可用时回退语言标签中解析出的地区码。 |
| `languageRegionCode` | `string \| null` | 优先取当前语言标签自身包含的地区码，否则回退 `regionCode`。 |
| `textDirection` | `'ltr' \| 'rtl'` | 通过 `i18n.isRTL(languageTag)` 判定（异常时回退 `'ltr'`）。 |
| `currencyCode` / `languageCurrencyCode` | `string \| null` | 分别依据 `regionCode` 与 `languageRegionCode` 查询内置 ISO 3166-1 → ISO 4217 地区货币映射表（覆盖 240+ 国家与地区）。 |
| `currencySymbol` / `languageCurrencySymbol` | `string \| null` | 通过 `Intl.NumberFormat(..., { style: 'currency', currencyDisplay: 'symbol' }).formatToParts(0)` 解析货币符号（失败时回退 `intl.NumberFormat` 或货币代码本身）；`currencySymbol` 按系统 locale 格式化，`languageCurrencySymbol` 按当前条目 `languageTag` 格式化。 |
| `decimalSeparator` / `digitGroupingSeparator` | `string \| null` | 通过 `Intl.NumberFormat(languageTag).formatToParts(100000.1)` 提取小数点与千分位分隔符，失败时回退 `intl.NumberFormat`。 |
| `measurementSystem` | `'metric' \| 'us' \| 'uk' \| null` | 按生效地区码（`regionCode ?? languageRegionCode`）映射：`GB` → `'uk'`，`US`/`LR`/`MM` → `'us'`，其他地区 → `'metric'`；无地区码时返回 `null`。 |
| `temperatureUnit` | `'celsius' \| 'fahrenheit' \| null` | 优先调用 `i18n.System.getTemperatureType()` 读取系统温度单位设置；接口不可用时回退地区映射表（`US`/`AG`/`BZ`/`BS`/`CY`/`FM`/`KY`/`LR`/`MH`/`MS`/`KN`/`PW`/`TC`/`VG` 返回 `'fahrenheit'`，其他地区返回 `'celsius'`，无地区码时返回 `null`）。 |

### `Calendar` 字段映射说明

| 字段 | 类型 | HarmonyOS 实现细节 |
| --- | --- | --- |
| `calendar` | `CalendarIdentifier \| null` | 依次取 `i18n.System.getSystemLocaleInstance().calendar` → `Intl.Locale(localeTag).calendar` → `Intl.DateTimeFormat(localeTag).resolvedOptions().calendar` → 回退 `'gregory'`；自动将 `'gregorian'` 规范化为 `'gregory'`，`'islamicc'` 规范化为 `'islamic-civil'`。 |
| `timeZone` | `string \| null` | 依次取 `systemDateTime.getTimezoneSync()` → `i18n.getTimeZone().getID()` → `Intl.DateTimeFormat().resolvedOptions().timeZone` → `calendar.getTimeZone()`，均不可用时返回 `null`。 |
| `firstWeekday` | `Weekday \| null` | 优先取 `i18n.System.getFirstDayOfWeek()`（映射为 `1=周日` 至 `7=周六`），失败回退 `calendar.getFirstDayOfWeek()`，最终回退 `1`。 |
| `uses24hourClock` | `boolean \| null` | 调用 `i18n.System.is24HourClock()`，异常时回退 `false`。 |

### Enums

| 枚举 | HarmonyOS 支持说明 |
| --- | --- |
| `CalendarIdentifier` | ✅ 完整导出（含 `BUDDHIST`、`CHINESE`、`COPTIC`、`DANGI`、`ETHIOAA`、`ETHIOPIC`、`GREGORY`、`GREGORIAN`、`HEBREW`、`INDIAN`、`ISLAMIC`、`ISLAMIC_CIVIL`、`ISLAMIC_RGSA`、`ISLAMIC_TBLA`、`ISLAMIC_UMALQURA`、`ISO8601`、`JAPANESE`、`PERSIAN`、`ROC`）。 |
| `Weekday` | ✅ 完整导出（`SUNDAY = 1` 至 `SATURDAY = 7`）。 |

### Permissions

本包无需在 `module.json5` 中声明任何 HarmonyOS 敏感权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
