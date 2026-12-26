import type { PermissionResponse } from 'expo';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { names, regionId } from '../backgroundTestTasks';
import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

const VALID_PERMISSION_STATUSES = new Set<string>(Object.values(Location.PermissionStatus));
const VALID_MOTION_ACTIVITY_TYPES = new Set<string>(Object.values(Location.MotionActivityType));

export function permissionSummary(value: PermissionResponse) {
  assertResult(
    VALID_PERMISSION_STATUSES.has(value.status) &&
      value.granted === (value.status === Location.PermissionStatus.GRANTED) &&
      typeof value.canAskAgain === 'boolean',
    '权限响应字段错误。'
  );
  return JSON.stringify(value);
}

export async function requireLocation() {
  if (!(await Location.hasServicesEnabledAsync())) throw new CaseConditionError('请先打开系统定位服务。');
  if (!(await Location.getForegroundPermissionsAsync()).granted) throw new CaseConditionError('请先允许前台定位。');
}

export async function requireMotion() {
  if (Platform.OS === 'web' || !(await Location.getMotionActivityPermissionsAsync()).granted) {
    throw new CaseConditionError('需要支持活动识别的设备，并授予运动识别权限。');
  }
}

export function errorCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    }),
  ]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

function formatClock(timestamp: number) {
  const date = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function fixSummary(value: Location.LocationObject) {
  const { latitude, longitude, accuracy } = value.coords;
  assertResult(Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180 &&
    Number.isFinite(value.timestamp) && value.timestamp > 0, '坐标或采样时间错误。');
  assertResult(accuracy === null || (Number.isFinite(accuracy) && accuracy >= 0), '定位精度错误。');
  return (
    '坐标 (' +
    latitude.toFixed(4) +
    ', ' +
    longitude.toFixed(4) +
    ')，精度 ' +
    accuracy +
    ' m，采样于 ' +
    formatClock(value.timestamp)
  );
}

export function headingSummary(value: Location.LocationHeadingObject) {
  assertResult(Number.isFinite(value.magHeading) && value.magHeading >= 0 && value.magHeading < 360 &&
    Number.isFinite(value.trueHeading) && value.trueHeading >= -1 && value.trueHeading < 360, '朝向角度错误。');
  return JSON.stringify(value);
}

export function motionSummary(value: Location.MotionActivityObject) {
  const activities = Object.entries(value.activities);
  assertResult(
    value.timestamp > 0 &&
      Number.isFinite(value.timestamp) &&
      activities.length > 0 &&
      activities.every(
        ([type, detail]) =>
          VALID_MOTION_ACTIVITY_TYPES.has(type) &&
          typeof detail.detected === 'boolean' &&
          Location.MotionActivityConfidence[detail.confidence] !== undefined
      ),
    '运动活动字段错误。'
  );
  return JSON.stringify(value);
}

export async function firstLocationEvent<T>(subscribe: (
  receive: (event: T) => void,
  fail: (reason: string) => void
) => Promise<Location.LocationSubscription>, afterRemove?: () => Promise<void>) {
  let subscription: Location.LocationSubscription | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finished = false;
  let started: Promise<void> | undefined;
  let result: T;
  try {
    result = await new Promise<T>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('45 秒内未收到定位或传感器事件。')), 45000);
      started = subscribe(resolve, (reason) => reject(new Error(reason))).then((sub) => {
        if (finished) sub.remove();
        else subscription = sub;
      }, reject);
    });
    await started;
  } finally {
    finished = true;
    clearTimeout(timer);
    subscription?.remove();
  }
  await afterRemove?.();
  return result;
}

export async function checkLocationRemoval() {
  let count = 0;
  let baseline = 0;
  const fix = await firstLocationEvent<Location.LocationObject>((receive, fail) =>
    Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 1 }, (sample) => {
      count++;
      receive(sample);
    }, fail),
    async () => {
      baseline = count;
      await new Promise((resolve) => setTimeout(resolve, 5000));
      assertResult(count === baseline, '退订后仍收到位置事件。');
    }
  );
  return fixSummary(fix) + '；退订后回调累计增量：0';
}

const BACKGROUND_CONDITION_CODES = new Set([
  'ERR_LOCATION_NO_PERMISSION_IN_MANIFEST',
  'ERR_NO_PERMISSION_IN_MANIFEST',
  'ERR_FOREGROUND_SERVICE_PERMISSIONS',
  'ERR_LOCATION_BACKGROUND_UNAUTHORIZED',
  'ERR_GEOFENCING',
  'ERR_LOCATION_INFO_PLIST',
  'ERR_LOCATION_UPDATES_UNAVAILABLE',
  'ERR_GEOFENCING_UNAVAILABLE',
]);

export function isBackgroundConditionCode(code: string | undefined): code is string {
  return Boolean(code && BACKGROUND_CONDITION_CODES.has(code));
}

export function formatBackgroundConditionError(
  code: string,
  target: 'permission' | 'location' | 'fence' = 'permission'
): string {
  const subject =
    target === 'location'
      ? '后台/持续定位'
      : target === 'fence'
        ? '地理围栏'
        : '后台定位权限';
  return (
    `当前平台（${Platform.OS}）或测试包不满足${subject}配置条件（${code}）。` +
    '请核对三端配置：iOS 需在 Info.plist 配置定位权限文案及 UIBackgroundModes: ["location"]；' +
    'Android 需在 AndroidManifest.xml 声明 ACCESS_BACKGROUND_LOCATION 及前台服务权限；' +
    'HarmonyOS 需通过 app.json 插件启用后台定位（或在 module.json5 声明 LOCATION_IN_BACKGROUND、KEEP_BACKGROUND_RUNNING 与 backgroundModes: ["location"]）。'
  );
}

export async function checkTaskLifecycle(kind: 'location' | 'fence', testStop: boolean) {
  await requireLocation();
  if (!(await Location.isBackgroundLocationAvailableAsync()) || !(await Location.getBackgroundPermissionsAsync()).granted) {
    throw new CaseConditionError('需要宿主后台定位支持和后台定位授权。');
  }
  const name = names[kind];
  const steps: string[] = [`[步骤1] taskName=${name}`];
  const active = () => kind === 'location'
    ? Location.hasStartedLocationUpdatesAsync(name)
    : Location.hasStartedGeofencingAsync(name);
  const stop = () => kind === 'location'
    ? Location.stopLocationUpdatesAsync(name)
    : Location.stopGeofencingAsync(name);
  const initialActive = await active();
  steps.push(`[步骤2] 初始状态=${initialActive}`);
  if (initialActive) throw new CaseConditionError('手动用例正在使用此任务。请先停止再测试。');
  try {
    try {
      if (kind === 'location') {
        await Location.startLocationUpdatesAsync(name, { accuracy: Location.Accuracy.Balanced, distanceInterval: 25 });
        steps.push('[步骤3] startLocationUpdatesAsync 已调用');
      } else {
        const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        await Location.startGeofencingAsync(name, [{
          identifier: regionId,
          latitude: fix.coords.latitude,
          longitude: fix.coords.longitude,
          radius: 100,
          notifyOnEnter: true,
          notifyOnExit: true,
        }]);
        steps.push(
          `[步骤3] startGeofencingAsync 已调用 (${fix.coords.latitude.toFixed(4)}, ${fix.coords.longitude.toFixed(4)}, r=100m)`
        );
      }
    } catch (err) {
      const code = errorCode(err);
      if (code === 'ERR_LOCATION_UNAVAILABLE') {
        throw new CaseConditionError(
          kind === 'location'
            ? `当前平台（${Platform.OS}）或设备不支持持续/后台定位能力（ERR_LOCATION_UNAVAILABLE）。`
            : `当前平台（${Platform.OS}）或设备 GNSS 芯片不支持硬件地理围栏（ERR_LOCATION_UNAVAILABLE）。`
        );
      }
      if (isBackgroundConditionCode(code)) {
        throw new CaseConditionError(formatBackgroundConditionError(code, kind));
      }
      throw err;
    }
    const startedActive = await active();
    steps.push(`[步骤4] 启动后状态=${startedActive}`);
    assertResult(startedActive, '开始后任务没有注册。');
    if (!testStop) {
      steps.push('[步骤5] 即将自动停止并校验清理');
      return steps.join('\n');
    }
    await stop();
    const stoppedActive = await active();
    steps.push(`[步骤5] 停止后状态=${stoppedActive}`);
    assertResult(!stoppedActive, '停止后任务仍然显示运行。');
    return steps.join('\n');
  } finally {
    if (await active()) {
      await stop();
      assertResult(!(await active()), '清理阶段停止任务后仍显示运行。');
    }
  }
}
