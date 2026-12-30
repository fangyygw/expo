# @expo-rnoh/expo-cellular

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-cellular) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/cellular/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-cellular` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.TelephonyKit`（`data`、`radio`、`sim`）提供蜂窝网络制式、运营商名称、国家代码及 MCC/MNC 查询能力，与官方 `expo-cellular` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-cellular@57.0.2`，当前伴生包版本 `57.0.2-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-cellular
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Cellular from 'expo-cellular';
```

本伴生包不包含 HarmonyOS 专属 Config Plugin（上游 `expo-cellular` 插件仅向 Android 注入 `READ_PHONE_STATE`，不会修改 HarmonyOS `module.json5`），且默认无需申请额外权限即可查询蜂窝代际与 SIM 运营商信息。

## API 对照表

原生层注册模块 `CellularModule`（原生模块名 `ExpoCellular`）；JS 差异层位于 `overlay/src/Cellular.ts`。

**双卡 / 卡槽选择策略**：原生模块首先检查 `canIUse('SystemCapability.Telephony.CoreService')`，再按「默认蜂窝数据卡槽（`data.getDefaultCellularDataSlotId`，需 `SystemCapability.Telephony.CellularData`）→ 默认语音卡槽（`sim.getDefaultVoiceSlotId`）→ 遍历 `0..sim.getMaxSimCount()-1` 首个有卡且已激活卡槽」的顺序定位目标卡槽。查询运营商与国家码等信息时，额外要求 SIM 状态为 `SIM_STATE_READY` 或 `SIM_STATE_LOADED`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getCellularGenerationAsync` | `() => Promise<CellularGeneration>` | 支持。找到活跃卡槽后，若 `radio.isRadioOn(slotId)` 返回 `false`（射频关闭/飞行模式）则返回 `UNKNOWN (0)`；随后优先调用 `radio.getRadioTech(slotId)` 依次读取 `psRadioTech` 与 `csRadioTech` 映射至 `CELLULAR_5G`（NR）、`CELLULAR_4G`（LTE / LTE_CA）、`CELLULAR_3G`（WCDMA / HSPA / HSPAP / TD_SCDMA / EVDO / EHRPD）、`CELLULAR_2G`（GSM / 1XRTT）、`UNKNOWN`（UNKNOWN / IWLAN）；若未声明 `ohos.permission.GET_NETWORK_INFO` 导致上述调用抛出异常，自动降级至无需权限的 `radio.getSignalInformation(slotId)` 按最高信号制式（NR → 5G，LTE → 4G，WCDMA/TDSCDMA → 3G，GSM/CDMA → 2G）返回。无卡或非蜂窝设备返回 `CellularGeneration.UNKNOWN`。 |
| `allowsVoipAsync` | `() => Promise<boolean \| null>` | 已废弃 / 功能受限。与 iOS、Web 一致，HarmonyOS 原生固定返回 `null`（不查询运营商 VoIP 能力）。 |
| `getIsoCountryCodeAsync` | `() => Promise<string \| null>` | 支持。对已就绪卡槽调用 `sim.getISOCountryCodeForSim(slotId)` 并去除首尾空白；无 SIM 卡、未就绪或空值时返回 `null`。 |
| `getCarrierNameAsync` | `() => Promise<string \| null>` | 支持。对已就绪卡槽依次尝试 `sim.getOpName(slotId)` → `sim.getSimSpn(slotId)` → `radio.getOperatorName(slotId)`，返回首个非空结果；均不可用时返回 `null`。 |
| `getMobileCountryCodeAsync` | `() => Promise<string \| null>` | 支持。对已就绪卡槽调用 `sim.getSimOperatorNumeric(slotId)` 获取 5 位或 6 位纯数字 PLMN 编码，截取前 3 位作为 MCC；无卡、未就绪或格式非法时返回 `null`。 |
| `getMobileNetworkCodeAsync` | `() => Promise<string \| null>` | 支持。对已就绪卡槽调用 `sim.getSimOperatorNumeric(slotId)` 获取 5 位或 6 位纯数字 PLMN 编码，截取第 4 位起（2 位或 3 位）作为 MNC；无卡、未就绪或格式非法时返回 `null`。 |
| `getPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。JS 差异层在 `Platform.OS === 'harmony'` 时调用原生 `ExpoCellular.getPermissionsAsync()`，直接返回已授权结果（`{ status: 'granted', granted: true, canAskAgain: true, expires: 'never' }`）。 |
| `requestPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。JS 差异层在 `Platform.OS === 'harmony'` 时调用原生 `ExpoCellular.requestPermissionsAsync()`，直接返回已授权结果，不触发系统权限弹窗。 |

### Hooks

| Hook | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `usePermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | 支持。基于 `getPermissionsAsync` 与 `requestPermissionsAsync` 构造的标准权限 Hook。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `CellularGeneration` | `UNKNOWN = 0`, `CELLULAR_2G = 1`, `CELLULAR_3G = 2`, `CELLULAR_4G = 3`, `CELLULAR_5G = 4` | 全部取值均支持返回。 |
| `PermissionResponse` / `PermissionStatus` / `PermissionExpiration` / `PermissionHookOptions` | 重导出自 `expo` | 标准 Expo 权限类型。 |

### Permissions

本包无需在 `module.json5` 中声明强制权限；基础 SIM 信息及基于 `radio.getSignalInformation()` 的网络代际推断均可零权限运行。若应用已额外声明 `ohos.permission.GET_NETWORK_INFO`，`getCellularGenerationAsync()` 将优先使用 `radio.isRadioOn()` 与 `radio.getRadioTech()` 获取射频开关状态及分组域/电路域接入技术。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
