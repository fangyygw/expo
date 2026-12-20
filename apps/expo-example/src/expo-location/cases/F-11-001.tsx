import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { clearTestEvents, names, regionId, useTestEvents } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Field, Note, Panel } from '../../ui';
import { errorCode } from '../locationChecks';

const MOTION_UNAVAILABLE_CODES = new Set([
  'ERR_LOCATION_MOTION_UNAVAILABLE',
  'ERR_MOTION_ACTIVITY_UNAVAILABLE',
]);

const BACKGROUND_CONDITION_CODES = new Set([
  'ERR_LOCATION_NO_PERMISSION_IN_MANIFEST',
  'ERR_NO_PERMISSION_IN_MANIFEST',
  'ERR_FOREGROUND_SERVICE_PERMISSIONS',
  'ERR_GEOFENCING',
  'ERR_LOCATION_INFO_PLIST',
  'ERR_LOCATION_UPDATES_UNAVAILABLE',
  'ERR_GEOFENCING_UNAVAILABLE',
]);

const services = {
  location: {
    active: () => Location.hasStartedLocationUpdatesAsync(names.location),
    stop: () => Location.stopLocationUpdatesAsync(names.location),
  },
  fence: {
    active: () => Location.hasStartedGeofencingAsync(names.fence),
    stop: () => Location.stopGeofencingAsync(names.fence),
  },
};
type Kind = keyof typeof services;

function numberInput(text: string, label: string, min: number, max: number) {
  const value = Number(text.trim());
  if (!text.trim() || !Number.isFinite(value) || value < min || value > max) {
    throw new CaseConditionError(label + '超出范围或未填写。');
  }
  return value;
}

async function requireLocation(background: boolean) {
  if (!(await Location.hasServicesEnabledAsync()))
    throw new CaseConditionError('请先打开系统定位服务。');
  if (!(await Location.getForegroundPermissionsAsync()).granted)
    throw new CaseConditionError('请先手动申请前台定位。');
  if (background && !(await Location.getBackgroundPermissionsAsync()).granted)
    throw new CaseConditionError('此操作还需要后台定位授权。');
}

export default function BackgroundLocationCase() {
  const { state, run } = useCaseResult();
  const busy = state.phase === 'running';
  const mounted = useRef(false);
  const owned = useRef(new Set<Kind>());
  const motion = useRef<Location.LocationSubscription | null>(null);
  const [watching, setWatching] = useState(false);
  const [motionStatus, setMotionStatus] = useState('未查询');
  const [motionSamples, setMotionSamples] = useState<string[]>([]);
  const events = useTestEvents().filter((e) => e.kind === 'location' || e.kind === 'fence');
  const [status, setStatus] = useState('未查询');
  const [running, setRunning] = useState<Record<Kind, boolean | undefined>>({
    location: undefined,
    fence: undefined,
  });
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [radius, setRadius] = useState('100');
  const [direction, setDirection] = useState('双向');

  useEffect(() => {
    mounted.current = true;
    const current = owned.current;
    return () => {
      mounted.current = false;
      motion.current?.remove();
      motion.current = null;
      for (const kind of current) {
        void services[kind].stop().catch(() => console.warn('未能自动停止测试任务', kind));
      }
      current.clear();
    };
  }, []);

  async function motionPermission(ask: boolean) {
    const response = ask
      ? await Location.requestMotionActivityPermissionsAsync()
      : await Location.getMotionActivityPermissionsAsync();
    if (mounted.current) setMotionStatus(response.status);
    return response;
  }

  function showMotion(sample: Location.MotionActivityObject) {
    if (!mounted.current) return;
    const detected = Object.entries(sample.activities)
      .filter(([, detail]) => detail.detected)
      .map(([name, detail]) => name + ' · ' + Location.MotionActivityConfidence[detail.confidence]);
    const text =
      new Date(sample.timestamp).toLocaleTimeString() + ' · ' + (detected.join(', ') || '未识别');
    setMotionSamples((old) => [text, ...old].slice(0, 5));
  }

  async function sampleMotion(once: boolean) {
    if (!(await motionPermission(false)).granted)
      throw new CaseConditionError('请先手动申请运动识别。');
    if (!mounted.current) return '页面已关闭';
    if (once) {
      try {
        showMotion(await Location.getMotionActivityAsync());
      } catch (err) {
        const code = errorCode(err);
        if (code && MOTION_UNAVAILABLE_CODES.has(code)) {
          throw new CaseConditionError(`当前设备不支持运动活动识别传感器（${code}）。`);
        }
        throw err;
      }
      return '收到一次运动状态。';
    }
    let subscription: Location.LocationSubscription;
    try {
      subscription = await Location.watchMotionActivityAsync(showMotion, (reason) => {
        if (mounted.current) setMotionSamples((old) => ['错误 ' + reason, ...old].slice(0, 5));
      });
    } catch (err) {
      const code = errorCode(err);
      if (code && MOTION_UNAVAILABLE_CODES.has(code)) {
        throw new CaseConditionError(`当前设备不支持运动活动识别传感器（${code}）。`);
      }
      throw err;
    }
    if (!mounted.current) {
      subscription.remove();
      return '页面已关闭，已退订。';
    }
    motion.current = subscription;
    setWatching(true);
    return '已订阅，请观察是否收到状态变化。';
  }

  function stopMotion() {
    motion.current?.remove();
    motion.current = null;
    setWatching(false);
    return '已退订，请检查记录是否停止更新。';
  }

  async function inspect(kind: Kind, expected?: boolean) {
    const active = await services[kind].active();
    if (mounted.current) setRunning((old) => ({ ...old, [kind]: active }));
    if (expected !== undefined && active !== expected) throw new Error('实际运行状态与操作不符');
    return active ? '已启动，请核对实际回调。' : '已停止。';
  }

  async function query() {
    await Promise.all([inspect('location'), inspect('fence')]);
    const [fg, bg, enabled, available] = await Promise.all([
      Location.getForegroundPermissionsAsync(),
      Location.getBackgroundPermissionsAsync(),
      Location.hasServicesEnabledAsync(),
      Location.isBackgroundLocationAvailableAsync(),
    ]);
    const value = [
      '前台 ' + fg.status,
      '后台 ' + bg.status,
      '定位服务' + (enabled ? '已开启' : '已关闭'),
      '后台能力' + (available ? '可用' : '不可用'),
    ].join('\n');
    if (mounted.current) setStatus(value);
    return value;
  }

  async function request(background: boolean) {
    if (background && !(await Location.getForegroundPermissionsAsync()).granted)
      throw new CaseConditionError('请先手动申请前台定位。');
    if (!mounted.current) return '页面已关闭';
    try {
      if (background) await Location.requestBackgroundPermissionsAsync();
      else await Location.requestForegroundPermissionsAsync();
    } catch (err) {
      const code = errorCode(err);
      if (code === 'ERR_LOCATION_NO_PERMISSION_IN_MANIFEST') {
        throw new CaseConditionError(
          '当前测试包未声明 ohos.permission.LOCATION_IN_BACKGROUND 后台定位权限（需在 app.json 启用 isHarmonyBackgroundLocationEnabled 或 expo.harmony.backgroundLocation 后重编 HAP）。'
        );
      }
      if (code && BACKGROUND_CONDITION_CODES.has(code)) {
        throw new CaseConditionError(`当前测试包或平台不满足后台定位权限配置条件（${code}）。`);
      }
      throw err;
    }
    return query();
  }

  async function circle() {
    await requireLocation(false);
    if (!mounted.current) return '页面已关闭';
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    if (mounted.current) {
      setLatitude(String(coords.latitude));
      setLongitude(String(coords.longitude));
    }
    return '当前坐标已填入围栏表单。';
  }

  async function start(kind: Kind, foregroundService = false) {
    const region =
      kind === 'fence'
        ? {
            identifier: regionId,
            latitude: numberInput(latitude, '纬度', -90, 90),
            longitude: numberInput(longitude, '经度', -180, 180),
            radius: numberInput(radius, '半径', Number.MIN_VALUE, Number.MAX_VALUE),
            notifyOnEnter: direction !== '仅离开',
            notifyOnExit: direction !== '仅进入',
          }
        : undefined;
    await requireLocation(!foregroundService);
    if (!mounted.current) return '页面已关闭';
    try {
      if (region) {
        await Location.startGeofencingAsync(names.fence, [region]);
      } else {
        await Location.startLocationUpdatesAsync(names.location, {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 5000,
          distanceInterval: 0,
          ...(foregroundService
            ? {
                foregroundService: {
                  notificationTitle: 'Expo 测试定位',
                  notificationBody: '回到定位用例停止采样',
                  killServiceOnDestroy: true,
                },
              }
            : {}),
        });
      }
    } catch (err) {
      const code = errorCode(err);
      if (code === 'ERR_LOCATION_BACKGROUND_UNAUTHORIZED') {
        throw new CaseConditionError(
          '当前测试包未配置后台定位模式或未获得后台权限（需在 module.json5 声明 backgroundModes: ["location"] 与 KEEP_BACKGROUND_RUNNING，或启用 expo.harmony.backgroundLocation）。'
        );
      }
      if (code === 'ERR_LOCATION_UNAVAILABLE') {
        throw new CaseConditionError('当前设备不支持该后台定位/GNSS 地理围栏能力（ERR_LOCATION_UNAVAILABLE）。');
      }
      if (code && BACKGROUND_CONDITION_CODES.has(code)) {
        throw new CaseConditionError(`当前设备或测试包不满足后台定位/地理围栏条件（${code}）。`);
      }
      throw err;
    }
    if (!mounted.current) {
      await services[kind].stop();
      return '页面已关闭，已停止任务。';
    }
    owned.current.add(kind);
    return inspect(kind, true);
  }

  async function stop(kind: Kind) {
    if (await services[kind].active()) await services[kind].stop();
    const result = await inspect(kind, false);
    owned.current.delete(kind);
    return result;
  }

  function controls(kind: Kind) {
    return (
      <>
        <DataRow
          label="运行状态"
          value={running[kind] === undefined ? '未查询' : running[kind] ? '已启动' : '已停止'}
        />
        <DataRow
          label="最近回调"
          value={
            events
              .filter((e) => e.kind === kind)
              .slice(0, 6)
              .map((e) => e.text)
              .join('\n') || '尚未收到'
          }
        />
        <ActionRow>
          <ActionButton disabled={busy} label="停止" onPress={() => void run(() => stop(kind))} />
          <ActionButton
            disabled={busy}
            tone="secondary"
            label="清空回调记录"
            onPress={() => clearTestEvents(kind)}
          />
        </ActionRow>
      </>
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明" title="后台定位与地理围栏">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Note>
          测试包需启用 isHarmonyBackgroundLocationEnabled 或 expo.harmony.backgroundLocation。请先查询，再按需授权。地理围栏还需精确及后台定位权限。拒绝或未声明权限时应显示条件不满足。
        </Note>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Note>
          1. 点击「查询权限与运行状态」，按需分别申请前台、后台定位与运动识别权限。{'\n'}
          2. 分别测试「连续定位」「地理围栏」「运动识别」的启动/订阅与切后台再返回行为。{'\n'}
          3. 逐项点击「停止」/「退订」，确认停止后不再收到新回调。退出页面也会自动停止本页启动的任务。
        </Note>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Note>
          持续定位显示系统提示，后台移动后可见有效采样；围栏仅报告选定方向的实际跨界；运动识别可观测静止/行走状态；逐项停止后对应任务不再产生回调。
        </Note>
        <DataRow label="系统状态" value={status} />
        <ActionButton label="查询权限与运行状态" disabled={busy} onPress={() => void run(query)} />
        <ActionRow>
          <ActionButton
            label="申请前台定位"
            disabled={busy}
            onPress={() => void run(() => request(false))}
          />
          <ActionButton
            label="申请后台定位"
            disabled={busy}
            onPress={() => void run(() => request(true))}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="交互测试" title="连续定位">
        <Note>
          先测试带系统提示的持续定位。停止后再测试使用后台授权的定位。每次只启动一种模式。
        </Note>
        <ActionRow>
          <ActionButton
            label="启动持续定位"
            disabled={busy || running.location}
            onPress={() => void run(() => start('location', true))}
          />
          <ActionButton
            label="启动后台定位"
            disabled={busy || running.location}
            onPress={() => void run(() => start('location'))}
          />
        </ActionRow>
        {controls('location')}
      </Panel>
      <Panel eyebrow="交互测试" title="地理围栏">
        <Note>
          手动填写圆心或点击下方按钮获取当前坐标。跨过边界再返回，观察方向。修改半径或方向后再次启动可更新同名围栏，半径为零时应阻止提交。
        </Note>
        <ActionButton label="以当前位置填入圆心" disabled={busy} onPress={() => void run(circle)} />
        <Field
          label="纬度（−90 到 90）"
          value={latitude}
          editable={!busy}
          onChangeText={setLatitude}
        />
        <Field
          label="经度（−180 到 180）"
          value={longitude}
          editable={!busy}
          onChangeText={setLongitude}
        />
        <Field label="半径（米，正数）" value={radius} editable={!busy} onChangeText={setRadius} />
        <ActionRow>
          {['双向', '仅进入', '仅离开'].map((mode) => (
            <ActionButton
              key={mode}
              label={mode}
              tone={mode === direction ? 'primary' : 'secondary'}
              disabled={busy}
              onPress={() => setDirection(mode)}
            />
          ))}
        </ActionRow>
        <ActionButton
          label="启动或更新围栏"
          disabled={busy}
          onPress={() => void run(() => start('fence'))}
        />
        {controls('fence')}
      </Panel>
      <Panel eyebrow="交互测试" title="运动识别">
        <Note>
          运动权限可独立申请。分别在静止和行走时观察运动状态与置信度。无新信号时可能返回
          unknown。订阅期间切换到后台再返回，检查暂停、恢复与退订行为。
        </Note>
        <DataRow label="运动权限" value={motionStatus} />
        <DataRow label="最近观测" value={motionSamples.join('\n') || '尚未收到'} />
        <ActionRow>
          <ActionButton
            label="查询运动权限"
            disabled={busy}
            onPress={() => void run(async () => (await motionPermission(false)).status)}
          />
          <ActionButton
            label="申请运动识别"
            disabled={busy}
            onPress={() => void run(async () => (await motionPermission(true)).status)}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton
            label="读取一次"
            disabled={busy || watching}
            onPress={() => void run(() => sampleMotion(true))}
          />
          <ActionButton
            label="订阅"
            disabled={busy || watching}
            onPress={() => void run(() => sampleMotion(false))}
          />
          <ActionButton
            label="退订"
            disabled={busy || !watching}
            onPress={() => void run(stopMotion)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          manual
          ready={events.length > 0 || motionSamples.length > 0}
          expected="持续定位显示系统提示，后台移动后可见有效采样。围栏只报告选定方向的实际跨界。逐项停止并复查，已停任务不再产生回调，另一项不受影响。"
        />
      </Panel>
    </>
  );
}
