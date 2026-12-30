# @expo-rnoh/expo-screen-orientation

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-screen-orientation) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/screen-orientation/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-screen-orientation` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），基于 HarmonyOS `@kit.ArkUI` 的 `window` 与 `display` 能力实现屏幕方向查询、方向锁定、变化监听及应用初始方向配置，与官方 `expo-screen-orientation` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-screen-orientation@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-screen-orientation
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as ScreenOrientation from 'expo-screen-orientation';
```

### Config Plugin 配置（可选）

若需要在应用启动时为 HarmonyOS 主 `UIAbility` 预设初始屏幕方向，可在 `app.json` / `app.config.js` 中配置 `expo-screen-orientation` 插件：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-screen-orientation",
        {
          "initialOrientation": "LANDSCAPE_LEFT"
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会更新 `harmony/entry/src/main/module.json5` 中主 Ability（匹配 `module.mainElement`，否则取首个 Ability）的 `orientation` 字段；若未配置或清空 `initialOrientation`，则会移除该字段。本包无需声明额外的 HarmonyOS 系统权限。

## API 对照表

原生层注册模块 `ExpoScreenOrientation`（`ScreenOrientationModule`），JS 差异层位于 `overlay/src/ScreenOrientation.ts`。在模块销毁（`OnDestroy`）时，若本次会话曾调用 `lockAsync` 或 `lockPlatformAsync` 修改过窗口方向锁，原生层会自动恢复首次修改前的窗口首选方向。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `lockAsync` | `(orientationLock: OrientationLock) => Promise<void>` | 支持（除 `UNKNOWN` 外）。校验参数须为合法 `OrientationLock`（非法值抛 `TypeError`）；传入 `OrientationLock.OTHER` 时在 JS 层直接返回无操作；传入 `OrientationLock.DEFAULT` 至 `OrientationLock.LANDSCAPE_RIGHT`（`0`–`7`）时，调用 `window.getLastWindow(ability).setPreferredOrientation(...)` 应用对应窗口方向。传入 `OrientationLock.UNKNOWN`（`9`）将在原生侧抛出 `ERR_INVALID_ORIENTATION_LOCK`。 |
| `lockPlatformAsync` | `(options: PlatformOrientationInfo) => Promise<void>` | 支持（复用 Android 常量映射）。HarmonyOS 读取 `options.screenOrientationConstantAndroid`（允许数值 `0`，不允许 `undefined`/`null`/`NaN`），并映射到下表对应的 HarmonyOS `window.Orientation`。未传入 `screenOrientationConstantAndroid` 时抛出 `TypeError`；传入未在映射表中的数值时抛出 `ERR_INVALID_ORIENTATION_LOCK`。忽略 `screenOrientationArrayIOS` 与 `screenOrientationLockWeb`。 |
| `unlockAsync` | `() => Promise<void>` | 支持。等价于调用原生 `lockAsync(OrientationLock.DEFAULT)`，将窗口首选方向重置为 `window.Orientation.UNSPECIFIED`。 |
| `getOrientationAsync` | `() => Promise<Orientation>` | 支持。读取 `display.getDefaultDisplaySync().orientation`，依次映射为 `PORTRAIT_UP`（`1`）、`PORTRAIT_DOWN`（`2`）、`LANDSCAPE_LEFT`（`3`，对应 `LANDSCAPE_INVERTED`）、`LANDSCAPE_RIGHT`（`4`，对应 `LANDSCAPE`）；其余值或获取异常时返回 `Orientation.UNKNOWN`（`0`）。 |
| `getOrientationLockAsync` | `() => Promise<OrientationLock>` | 支持。读取当前主窗口的 `host.getPreferredOrientation()` 并反查方向锁映射表；命中返回对应的 `OrientationLock`（`0`–`7`），若窗口当前为映射表之外的系统策略则返回 `OrientationLock.OTHER`（`8`）。 |
| `getPlatformOrientationLockAsync` | `() => Promise<PlatformOrientationInfo>` | 支持。读取当前窗口首选方向并反查 Android 兼容常量表（未命中时返回 `-1`），在 HarmonyOS 上返回 `{ screenOrientationConstantAndroid: number }`。 |
| `supportsOrientationLockAsync` | `(orientationLock: OrientationLock) => Promise<boolean>` | 支持。校验参数为合法 `OrientationLock`（否则抛 `TypeError`）；对 `DEFAULT`–`LANDSCAPE_RIGHT`（`0`–`7`）返回 `true`，对 `OTHER`（`8`）与 `UNKNOWN`（`9`）返回 `false`。 |

### Events

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `addOrientationChangeListener` | `(listener: OrientationChangeListener) => EventSubscription` | 支持。与 Android 一致，JS 差异层通过 `Dimensions.addEventListener('change', ...)` 监听窗口尺寸变化，触发后并发查询 `getOrientationLockAsync()` 与 `getOrientationAsync()` 并回调 `{ orientationInfo: { orientation }, orientationLock }`（不包含 iOS 的 `verticalSizeClass` / `horizontalSizeClass`）。注意：仅在屏幕宽高互换（如竖屏与横屏切换）触发 `Dimensions` 变更时回调，正向竖屏与倒置竖屏之间切换通常不会触发。 |
| `removeOrientationChangeListener` | `(subscription: EventSubscription) => void` | 支持（`@deprecated`，建议直接调用 `subscription.remove()`）。取消指定订阅并从内部维护列表中移除；传入无效订阅对象时抛出 `TypeError`。 |
| `removeOrientationChangeListeners` | `() => void` | 支持（`@deprecated`）。依次调用已记录的所有订阅对象的 `remove()`，避免影响其他模块对 `Dimensions` 的监听。 |

### Enums & 方向映射表

#### `OrientationLock` 与 HarmonyOS 映射

| `OrientationLock` 枚举值 | 数值 | HarmonyOS `window.Orientation` | `lockPlatformAsync` 常量（`screenOrientationConstantAndroid`） | Config Plugin `module.json5` `orientation` |
| --- | --- | --- | --- | --- |
| `OrientationLock.DEFAULT` | `0` | `window.Orientation.UNSPECIFIED` | `-1` | `'unspecified'` |
| `OrientationLock.ALL` | `1` | `window.Orientation.AUTO_ROTATION` | `10` | `'auto_rotation'` |
| `OrientationLock.PORTRAIT` | `2` | `window.Orientation.AUTO_ROTATION_PORTRAIT` | `7` | `'auto_rotation_portrait'` |
| `OrientationLock.PORTRAIT_UP` | `3` | `window.Orientation.PORTRAIT` | `1` | `'portrait'` |
| `OrientationLock.PORTRAIT_DOWN` | `4` | `window.Orientation.PORTRAIT_INVERTED` | `9` | `'portrait_inverted'` |
| `OrientationLock.LANDSCAPE` | `5` | `window.Orientation.AUTO_ROTATION_LANDSCAPE` | `6` | `'auto_rotation_landscape'` |
| `OrientationLock.LANDSCAPE_LEFT` | `6` | `window.Orientation.LANDSCAPE_INVERTED` | `8` | `'landscape_inverted'` |
| `OrientationLock.LANDSCAPE_RIGHT` | `7` | `window.Orientation.LANDSCAPE` | `0` | `'landscape'` |
| `OrientationLock.OTHER` | `8` | —（`getOrientationLockAsync` 未命中映射表时返回；`lockAsync` 空操作） | — | 不支持 |
| `OrientationLock.UNKNOWN` | `9` | —（`supportsOrientationLockAsync` 返回 `false`；`lockAsync` 抛错） | — | 不支持 |

#### 其他枚举与类型

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `Orientation` | `UNKNOWN = 0`, `PORTRAIT_UP = 1`, `PORTRAIT_DOWN = 2`, `LANDSCAPE_LEFT = 3`, `LANDSCAPE_RIGHT = 4` | 全部支持，由 `display.getDefaultDisplaySync().orientation` 映射得到。 |
| `SizeClassIOS` | `UNKNOWN = 0`, `COMPACT = 1`, `REGULAR = 2` | **iOS 专属**。HarmonyOS 事件回调不提供尺寸类字段。 |
| `WebOrientation` | `PORTRAIT_PRIMARY`, `PORTRAIT_SECONDARY`, `LANDSCAPE_PRIMARY`, `LANDSCAPE_SECONDARY` | **Web 专属**。HarmonyOS 上仅作类型导出。 |
| `WebOrientationLock` | `PORTRAIT_PRIMARY`, `PORTRAIT_SECONDARY`, `PORTRAIT`, `LANDSCAPE_PRIMARY`, `LANDSCAPE_SECONDARY`, `LANDSCAPE`, `ANY`, `NATURAL`, `UNKNOWN` | **Web 专属**。HarmonyOS 上仅作类型导出。 |
| `PlatformOrientationInfo` | `{ screenOrientationConstantAndroid?: number; screenOrientationArrayIOS?: Orientation[]; screenOrientationLockWeb?: WebOrientationLock }` | HarmonyOS 复用 `screenOrientationConstantAndroid` 字段。 |
| `ScreenOrientationInfo` | `{ orientation: Orientation; verticalSizeClass?: SizeClassIOS; horizontalSizeClass?: SizeClassIOS }` | HarmonyOS 仅填充 `orientation`。 |
| `OrientationChangeEvent` | `{ orientationLock: OrientationLock; orientationInfo: ScreenOrientationInfo }` | 方向变化回调参数类型。 |
| `OrientationChangeListener` | `(event: OrientationChangeEvent) => void` | 方向变化回调函数类型。 |
| `Subscription` | `EventSubscription` | `expo-modules-core` 事件订阅类型别名。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `initialOrientation` | `'DEFAULT' \| 'ALL' \| 'PORTRAIT' \| 'PORTRAIT_UP' \| 'PORTRAIT_DOWN' \| 'LANDSCAPE' \| 'LANDSCAPE_LEFT' \| 'LANDSCAPE_RIGHT'` | 写入 `harmony/entry/src/main/module.json5` 主 Ability 的 `orientation` 字段。未提供时移除该字段；传入非法值时在 prebuild 阶段断言失败并抛错。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_INVALID_ORIENTATION_LOCK` | 原生 `lockAsync` 收到不在 `0`–`7` 范围内的方向锁（如 `OrientationLock.UNKNOWN`），或 `lockPlatformAsync` 收到未在映射表中的常量值。 |
| `TypeError` | `lockAsync` / `supportsOrientationLockAsync` 传入非法 `OrientationLock`；`lockPlatformAsync` 缺少 `screenOrientationConstantAndroid` 或传入 `NaN`；`addOrientationChangeListener` / `removeOrientationChangeListener` 传入非法参数。 |
| `UnavailabilityError` | 原生模块对应方法不可用时由 JS 封装层抛出。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
