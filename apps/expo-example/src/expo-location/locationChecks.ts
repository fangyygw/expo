import type { PermissionResponse } from 'expo';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { names, regionId } from '../backgroundTestTasks';
import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function permissionSummary(value: PermissionResponse) {
  assertResult(['granted', 'undetermined', 'denied'].includes(value.status) &&
    value.granted === (value.status === 'granted') && typeof value.canAskAgain === 'boolean', '权限响应字段错误。');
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

export function fixSummary(value: Location.LocationObject) {
  const { latitude, longitude, accuracy } = value.coords;
  assertResult(Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180 &&
    Number.isFinite(value.timestamp) && value.timestamp > 0, '坐标或采样时间错误。');
  assertResult(accuracy === null || (Number.isFinite(accuracy) && accuracy >= 0), '定位精度错误。');
  return '经纬度范围有效，精度 ' + accuracy + ' m，采样于 ' + new Date(value.timestamp).toLocaleTimeString();
}

export function headingSummary(value: Location.LocationHeadingObject) {
  assertResult(Number.isFinite(value.magHeading) && value.magHeading >= 0 && value.magHeading < 360 &&
    Number.isFinite(value.trueHeading) && value.trueHeading >= -1 && value.trueHeading < 360, '朝向角度错误。');
  return JSON.stringify(value);
}

export function motionSummary(value: Location.MotionActivityObject) {
  const activities = Object.entries(value.activities);
  assertResult(value.timestamp > 0 && Number.isFinite(value.timestamp) && activities.length > 0 &&
    activities.every(([, detail]) => typeof detail.detected === 'boolean' &&
      Location.MotionActivityConfidence[detail.confidence] !== undefined), '运动活动字段错误。');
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

export async function checkTaskLifecycle(kind: 'location' | 'fence', testStop: boolean) {
  await requireLocation();
  if (!(await Location.isBackgroundLocationAvailableAsync()) || !(await Location.getBackgroundPermissionsAsync()).granted) {
    throw new CaseConditionError('需要宿主后台定位支持和后台定位授权。');
  }
  const name = names[kind];
  const active = () => kind === 'location'
    ? Location.hasStartedLocationUpdatesAsync(name)
    : Location.hasStartedGeofencingAsync(name);
  const stop = () => kind === 'location'
    ? Location.stopLocationUpdatesAsync(name)
    : Location.stopGeofencingAsync(name);
  if (await active()) throw new CaseConditionError('手动用例正在使用此任务。请先停止再测试。');
  try {
    if (kind === 'location') {
      await Location.startLocationUpdatesAsync(name, { accuracy: Location.Accuracy.Balanced, distanceInterval: 25 });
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
    }
    assertResult(await active(), '开始后任务没有注册。');
    if (!testStop) return '启动后的查询状态为 true，随后自动停止。';
    await stop();
    assertResult(!(await active()), '停止后任务仍然显示运行。');
    return '停止前 true，停止后 false。';
  } finally {
    if (await active()) await stop();
  }
}
