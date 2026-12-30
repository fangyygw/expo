# @expo-rnoh/expo-mesh-gradient

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-mesh-gradient) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/mesh-gradient/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-mesh-gradient` 的 HarmonyOS 伴生实现（原生 HAR 模块与 ArkUI 自定义视图），基于 HarmonyOS `@kit.ArkUI` 的 `CanvasRenderingContext2D` 与 `OffscreenCanvasRenderingContext2D` 在端侧执行双三次 Bézier 网格细分与三角形重心插值光栅化，渲染平滑二维网格渐变，与官方 `expo-mesh-gradient` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-mesh-gradient@57.0.2`，当前伴生包版本 `57.0.2-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-mesh-gradient
```

代码导入方式与上游 Expo 完全一致：

```tsx
import { MeshGradientView } from 'expo-mesh-gradient';
```

## API 对照表

原生层注册模块 `ExpoMeshGradient`（`MeshGradientModule`）并绑定 ArkUI 视图组件 `MeshSurface`（`harmony.views.ExpoMeshGradient = "MeshSurface"`）。

### Components

#### `MeshGradientView`

接收 `MeshGradientViewProps`（继承自 React Native `ViewProps`），将颜色经上游 `processColor` 转换为 32 位 ARGB 整数后交由原生 `MeshSurface` 绘制。

| Prop | 类型 | 默认值 | HarmonyOS 支持与真实行为 |
| --- | --- | --- | --- |
| `columns` | `number` | `0` | ✅ 支持。网格列数（每行控制点数），须为 `>= 2` 的安全整数且满足 `columns * rows <= 4096`，否则清空画布不绘制。 |
| `rows` | `number` | `0` | ✅ 支持。网格行数（每列控制点数），须为 `>= 2` 的安全整数且满足 `columns * rows <= 4096`，否则清空画布不绘制。 |
| `points` | `number[][]` | `[]` | ✅ 支持。归一化二维控制点数组 `[x, y]`（长度至少为 `columns * rows`，每项至少包含 2 个有限数值；不合法时中止绘制）。 |
| `colors` | `ColorValue[]` | `[]` | ✅ 支持。对应每个控制点的颜色数组（长度至少为 `columns * rows`；无效或空颜色项按全透明 `0` 处理）。 |
| `smoothsColors` | `boolean` | `true` | ✅ 支持。为 `true`（或未传入）时在网格细分阶段对颜色插值应用平滑三次 Hermite 曲线 `t²(3 - 2t)`；当实际细分步数 `stepsX === 1 && stepsY === 1` 时，在三角形重心插值阶段同步启用平滑权重。 |
| `resolution` | `{ x?: number; y?: number }` | `{ x: 8, y: 8 }` | ✅ 支持（上游文档标注 `@platform android`，HarmonyOS 同步支持）。控制相邻控制点间的细分步数，每轴输入钳位至 `[1, 64]`，并受总栅格数上限（每轴最多 `32` 格，即 `floor(32 / (columns - 1))` 与 `floor(32 / (rows - 1))`）约束以保证渲染帧率。 |
| `ignoresSafeArea` | `boolean` | `true` | ⚠️ 无效果（上游标注 `@platform ios`）。原生视图定义声明了该属性以接收透传，但 `MeshSurface` 不执行安全区扩展。 |
| `mask` | `boolean` | `false` | ⚠️ 无效果（上游标注 `@platform ios`）。原生视图定义声明了该属性，但 `MeshSurface` 不支持使用子视图 Alpha 通道对渐变进行遮罩。 |

### 原生渲染实现与平台差异说明

- **渲染管线**：`MeshSurface` 收到 `revision` 变更或画布 `onReady` 后，先按行再按列执行三次 Bézier 曲线网格细分，随后在离屏画布 `OffscreenCanvasRenderingContext2D`（长边上限 `160px`，保持视图宽高比）上将每个细分网格拆分为两个三角形进行重心坐标颜色光栅化，再通过 `transferToImageBitmap()` 缩放绘制到主 `Canvas` 并立即释放临时 `ImageBitmap`。
- **子视图与点击穿透**：`MeshSurface` 内部仅渲染 ArkUI `Canvas` 并配置 `.hitTestBehavior(HitTestMode.None)`，不承载或排版子 React 组件；若需在网格渐变上方展示前景 UI，建议将 `MeshGradientView` 作为绝对定位背景层与内容视图并列摆放。

### Types

| 类型名称 | 说明 |
| --- | --- |
| `MeshGradientViewProps` | 继承自 `ViewProps`，包含 `columns`、`rows`、`points`、`colors`、`smoothsColors`、`ignoresSafeArea`、`mask`、`resolution` 属性定义。 |

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
