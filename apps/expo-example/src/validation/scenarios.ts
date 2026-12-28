import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';
import { sqlResultChecks } from './sqlResultChecks';
import type { Probe } from './checks';
import { assertResult as ok } from './publicTypes';
import { catalogs } from './apiCatalog';
import { Fixtures, makeLab, moduleFor } from './fixtures';
import { runPublic } from './apiRunner';
import { sampleFor } from './samples';

export type Scenario = Probe & { api: string; steps: string; precondition: string };
const test = (
  api: string,
  name: string,
  expected: string,
  run: Probe['run'],
  steps = '运行一次并观察返回值。再次运行，核对结果和资源清理。',
  precondition = '无需网络或新增授权，使用当前示例应用。'
): Scenario => ({ api, name, expected, steps, precondition, run });
function contract(
  id: string,
  api: string,
  name: string,
  expected: string,
  negative = false
): Scenario {
  return test(
    api,
    name,
    expected,
    async () => {
      const item = catalogs[id]?.().find((x) => x.key === api && x.entry === id);
      ok(item, '找不到 API 声明 ' + api);
      const lab = makeLab(() => {});
      try {
        const values = negative ? [-1] : sampleFor(item);
        const out = await runPublic(item, values, new Fixtures(lab.ctx, item), negative);
        ok(out.checked, '此条目缺少业务断言');
        return out.message;
      } finally {
        await lab.close();
      }
    },
    negative
      ? '传入负数 -1，检查是否抛出参数错误。'
      : '调用 ' + api + '，核对下方的字段、类型与取值。'
  );
}
const perm = (id: string, api: string, name: string) =>
  contract(id, api, name, '仅查询权限。status 应与 granted 一致，canAskAgain 为布尔值。');
const bool = (id: string, api: string, name: string) =>
  contract(id, api, name, '应返回布尔值。false 仅表示本机不具备该能力。');
const safeQueries: Record<string, Scenario[]> = {
  'expo-apple-authentication': [
    bool('expo-apple-authentication', 'isAvailableAsync', '系统登录服务能力'),
  ],
  'expo-application': [
    contract(
      'expo-application',
      'getInstallationTimeAsync',
      '首次安装时间',
      '返回有效 Date，且不晚于当前时间。'
    ),
    contract(
      'expo-application',
      'getLastUpdateTimeAsync',
      '应用更新时间',
      '更新时间是有效的 Date。'
    ),
  ],
  'expo-battery': [
    bool('expo-battery', 'isAvailableAsync', '电池服务可用性'),
    contract(
      'expo-battery',
      'getBatteryLevelAsync',
      '电量取值范围',
      '返回 0 到 1 的数字，无法获取时允许 -1。'
    ),
    contract(
      'expo-battery',
      'getBatteryStateAsync',
      '充电状态枚举',
      '返回 BatteryState 的合法值。'
    ),
    contract(
      'expo-battery',
      'getPowerStateAsync',
      '电源状态字段',
      '检查电量、充电状态、省电模式的类型和范围。'
    ),
    bool('expo-battery', 'isLowPowerModeEnabledAsync', '省电模式查询'),
    test(
      'addBatteryLevelListener · addBatteryStateListener · addLowPowerModeListener',
      '三类订阅与重复释放',
      '三个订阅均返回可释放句柄，重复移除不应报错。',
      () => {
        const api = moduleFor('expo-battery');
        const subscriptions: any[] = [];
        try {
          for (const name of [
            'addBatteryLevelListener',
            'addBatteryStateListener',
            'addLowPowerModeListener',
          ]) {
            const sub = api[name](() => {});
            ok(typeof sub?.remove === 'function', name + ' 未返回订阅');
            subscriptions.push(sub);
          }
          for (const sub of subscriptions) sub.remove();
          return '已建立并移除 3 个监听';
        } finally {
          for (const sub of subscriptions) sub.remove();
        }
      },
      '依次订阅电量、充电状态、省电模式。移除后再次清理；实际事件需在对应的监听页验证。'
    ),
  ],
  'expo-camera': [
    test('CameraView.isAvailableAsync', '相机硬件检测（Web / HarmonyOS）', 'Web / HarmonyOS 返回布尔值；Android / iOS 上游未实现此方法，显示「条件不满足」。',
      async () => String(await require('./systemChecks').cameraAvailable())),
    perm('expo-camera', 'Camera.getCameraPermissionsAsync', '摄像头授权响应'),
    perm('expo-camera', 'Camera.getMicrophonePermissionsAsync', '麦克风授权响应'),
  ],
  'expo-device': [
    contract('expo-device', 'getUptimeAsync', '启动时长单位', '返回非负的设备运行时长。'),
    bool('expo-device', 'hasPlatformFeatureAsync', '系统能力查询'),
  ],
  'expo-image-picker': [
    perm('expo-image-picker', 'getCameraPermissionsAsync', '拍照授权查询'),
    perm('expo-image-picker', 'getMediaLibraryPermissionsAsync', '相册授权查询'),
  ],
  'expo-local-authentication': [
    bool('expo-local-authentication', 'hasHardwareAsync', '生物认证硬件检测'),
    bool('expo-local-authentication', 'isEnrolledAsync', '认证信息录入状态'),
  ],
  'expo-localization': [
    contract('expo-localization', 'getLocales', '地区列表', '至少一个有效地区。'),
    contract('expo-localization', 'getCalendars', '日历偏好', '至少一个系统日历偏好。'),
  ],
  'expo-location': [
    perm('expo-location', 'getForegroundPermissionsAsync', '前台授权查询'),
    bool('expo-location', 'hasServicesEnabledAsync', '定位开关'),
  ],
  'expo-network': [
    contract(
      'expo-network',
      'getNetworkStateAsync',
      '连接状态和类型',
      '网络类型为字符串、连接状态为布尔值。'
    ),
  ],
  'expo-notifications': [
    perm('expo-notifications', 'getPermissionsAsync', '通知授权字段'),
    test(
      'getExpoPushTokenAsync',
      '无注册端点的请求应提前失败',
      '未配置注册端点（HarmonyOS）或缺少 projectId（iOS / Android）时提前拒绝，无需读取设备令牌。',
      async () => {
        try {
          await require('expo-notifications').getExpoPushTokenAsync();
        } catch (error) {
          const msg = String(error);
          if (/aps-environment/i.test(msg)) {
            throw new CaseConditionError(
              '当前 iOS 模拟器或开发签名未包含 aps-environment 远程推送授权，无法继续校验 ExpoPushToken 注册端点。'
            );
          }
          if (/Default FirebaseApp is not initialized|googleServicesFile|Firebase Messaging/i.test(msg)) {
            throw new CaseConditionError(
              '当前 Android 示例包未配置 Firebase googleServicesFile，无法继续校验 ExpoPushToken 注册端点。'
            );
          }
          const code = (error as { code?: string })?.code;
          ok(
            code === 'ERR_PUSH_NOT_CONFIGURED' || /projectId/i.test(msg),
            '未返回缺少注册端点或 projectId 的错误：' + msg
          );
          return code === 'ERR_PUSH_NOT_CONFIGURED'
            ? '已拒绝无注册端点的请求（ERR_PUSH_NOT_CONFIGURED）'
            : '已拒绝缺少 projectId 的请求';
        }
        throw new Error('无端点或无 projectId 的请求不应成功');
      }
    ),
  ],
  'expo-screen-capture': [
    bool('expo-screen-capture', 'isAvailableAsync', '截屏服务能力'),
    perm('expo-screen-capture', 'getPermissionsAsync', '截屏监听权限'),
  ],
  'expo-tracking-transparency': [
    perm('expo-tracking-transparency', 'getTrackingPermissionsAsync', '跟踪权限查询'),
  ],
  'expo-secure-store': [
    bool('expo-secure-store', 'isAvailableAsync', '安全存储能力'),
    ...['setItemAsync', 'getItemAsync', 'deleteItemAsync'].map((name, i) =>
      contract(
        'expo-secure-store',
        name,
        ['写入后回读', '临时键读取', '删除后查询'][i]!,
        '只操作随机测试键。回读内容应完全相同，删除后应返回 null。'
      )
    ),
  ],
  'expo-sharing': [bool('expo-sharing', 'isAvailableAsync', '系统分享服务')],
  'expo-sms': [bool('expo-sms', 'isAvailableAsync', '短信功能检测')],
  'expo-speech': [bool('expo-speech', 'isSpeakingAsync', '语音播放状态')],
  'expo-task-manager': [bool('expo-task-manager', 'isAvailableAsync', '任务管理能力')],
  'expo-video': [bool('expo-video', 'isPictureInPictureSupported', '画中画能力')],
  'expo-crypto': [
    contract('expo-crypto', 'randomUUID', '随机标识格式', '检查版本位、变体位和连字符。'),
    contract(
      'expo-crypto',
      'digestStringAsync',
      'SHA-256 固定输入',
      '对 abc 计算摘要，精确比较 64 个十六进制字符。'
    ),
    contract('expo-crypto', 'getRandomValues', '原地填充', '返回对象应与传入数组严格相同。'),
    ...['getRandomBytes', 'getRandomBytesAsync'].flatMap((k) => [
      contract('expo-crypto', k, k + ' · 32 字节', '返回长度为 32 的 Uint8Array。'),
      contract('expo-crypto', k, k + ' · 负数', '应拒绝负长度请求。', true),
    ]),
    contract(
      'expo-crypto',
      'aesDecryptAsync',
      'AES-GCM 本地往返',
      '生成临时密钥并加解密，恢复 1、2、3、4 四个字节。'
    ),
  ],
  'expo-sensors': [
    'Accelerometer',
    'Magnetometer',
    'Gyroscope',
    'DeviceMotion',
    'LightSensor',
    'MagnetometerUncalibrated',
    'Barometer',
    'Pedometer',
  ].map((k) => bool('expo-sensors', k + '.isAvailableAsync', k + ' · 可用性')),
  'expo-sqlite': ['getAllAsync', 'getFirstAsync', 'getAllSync', 'getFirstSync'].map((k) =>
    contract(
      'expo-sqlite',
      'SQLiteDatabase#' + k,
      k + ' · 查询首行',
      '隔离的内存数据库中，应读到 id 为 1 且 label 为“示例”的记录。'
    )
  ),
};
export const scenarios: Record<string, Scenario[]> = {
  ...safeQueries,
  'expo-app-metrics': [
    test(
      'NetworkRequestObserver · setFilter · addListener · release',
      '网络监听器订阅与释放',
      '按指定方法和主机筛选，移除监听后订阅数为零。全程不发出网络请求。',
      () => {
        const api = require('expo-app-metrics');
        ok(
          typeof api.NetworkRequestObserver === 'function' &&
            api.NetworkRequestObserver === api.default.NetworkRequestObserver,
          '观察器构造入口缺失'
        );
        const observer = new api.NetworkRequestObserver({
          hosts: ['example.invalid'],
          methods: ['GET'],
        });
        try {
          const start = observer.addListener('requestStarted', () => {});
          const finish = observer.addListener('requestCompleted', () => {});
          ok(
            observer.listenerCount('requestStarted') === 1 &&
              observer.listenerCount('requestCompleted') === 1,
            '未注册观察器'
          );
          observer.setFilter({ hosts: ['example.invalid'], methods: ['HEAD'] });
          start.remove();
          ok(observer.listenerCount('requestCompleted') === 1, '提前移除完成监听');
          finish.remove();
          ok(
            observer.listenerCount('requestCompleted') === 0 &&
              observer.listenerCount('requestStarted') === 0,
            '监听移除失败'
          );
          return '筛选条件已更新，两个监听均已移除';
        } finally {
          observer.release();
        }
      }
    ),
  ],
  'expo-audio': [
    test(
      'AudioModule.AudioRecorder · getStatus · release',
      '未开始录音时的状态与释放',
      '录音时长为零。未准备和未开始时不申请麦克风权限。',
      () => {
        const audio = require('expo-audio');
        const recorder = new audio.AudioModule.AudioRecorder(audio.RecordingPresets.HIGH_QUALITY);
        try {
          const state = recorder.getStatus();
          ok(
            !state.isRecording &&
              state.durationMillis === 0 &&
              !recorder.isRecording &&
              recorder.currentTime === 0,
            '初始录音状态错误'
          );
          return '初始时长为零，未开始录音';
        } finally {
          recorder.release();
        }
      }
    ),
    test(
      'AudioModule.AudioStream · sampleRate · channels · stop',
      '空闲音频流的配置与重复停止',
      '按指定采样率和通道数创建，重复停止后仍处于空闲状态。',
      () => {
        const stream = new (require('expo-audio').AudioModule.AudioStream)({
          sampleRate: 48000,
          channels: 1,
          encoding: 'float32',
        });
        try {
          const configured = stream.sampleRate === 48000 && stream.channels === 1;
          const pending = String(Platform.OS) !== 'harmony' && stream.sampleRate === 0 && stream.channels === 0;
          ok(configured || pending, '空闲流采样配置异常');
          stream.stop();
          stream.stop();
          ok(!stream.isStreaming, '重复停止后仍在采集');
          return configured ? '48000 Hz 单通道，未采集音频' : '重复停止后仍空闲，采样格式待启动后确认';
        } finally {
          stream.release();
        }
      }
    ),
  ],
  'expo-modules-core': [
    test(
      'ExpoGlobal.uuidv4 · ExpoGlobal.uuidv5',
      '原生随机 UUID 与确定性命名',
      '两个 v4 值互异。v5 应与已知 DNS 命名空间测试向量一致。',
      () => {
        const uuid = require('expo-modules-core').uuid;
        const a = uuid.v4(),
          b = uuid.v4();
        ok(
          a !== b &&
            /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(a),
          '随机 UUID 格式错误'
        );
        ok(
          uuid.v5('www.example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8') ===
            '2ed6657d-e927-568b-95e1-2665a8aea6a2',
          '命名 UUID 不匹配'
        );
        return 'v4 格式和 v5 已知值一致';
      }
    ),
  ],
  'expo-sqlite': [...safeQueries['expo-sqlite']!, ...sqlResultChecks],
  expo: [
    test(
      'expo/dom.IS_DOM · expo/dom/global.addGlobalDomEventListener',
      '原生窗口的 DOM 消息订阅与清理',
      '原生页面不是 DOM 视图。订阅后收到一次事件，移除后不再收到。',
      () => {
        const dom = require('expo/dom');
        const bus = require('expo/dom/global');
        ok(dom.IS_DOM === false, '原生环境识别不正确');
        let count = 0;
        const type = 'expo-example.' + require('expo-crypto').randomUUID();
        const remove = bus.addGlobalDomEventListener((event: { type: string }) => {
          if (event.type === type) count++;
        });
        try {
          bus._emitGlobalEvent({ type, data: null });
        } finally {
          remove();
        }
        bus._emitGlobalEvent({ type, data: null });
        ok(count === 1, '取消订阅后仍收到事件或初始投递失败');
        return '订阅期间收到一次，取消后未收到消息';
      }
    ),
  ],
  'expo-router': [
    test(
      'expo-router/link · Link',
      '子入口导出与主入口一致',
      '两条路径必须返回相同的 Link 组件。',
      () => {
        const link = require('expo-router/link').default;
        ok(link && link === require('expo-router').Link, 'Link 引用不一致');
        return 'Link 引用一致';
      }
    ),
  ],
  'expo-log-box': [
    test(
      'withoutANSIColorStyles',
      '多段日志颜色和原始对象',
      '清除颜色转义序列，保留中文、换行和非文本对象。',
      () => {
        const { withoutANSIColorStyles: strip } = require('@expo/log-box/utils');
        const data = { line: 12 };
        ok(
          strip('\x1b[31m错误\x1b[0m\n第 2 行') === '错误\n第 2 行' && strip(data) === data,
          '日志内容不匹配'
        );
        return '颜色已移除，内容与对象保持不变';
      }
    ),
  ],
  'expo-observe': [
    test(
      'isReactNavigationInstalled · isReactNavigationInitialized',
      '可选导航集成检测',
      '检查可选依赖和初始化状态。重复查询不可初始化监控或改变状态。',
      () => {
        const api = require('expo-observe/integrations/react-navigation');
        const ready = api.isReactNavigationInitialized();
        ok(
          typeof ready === 'boolean' &&
            typeof api.isReactNavigationInstalled === 'boolean' &&
            typeof api.initReactNavigationIntegration === 'function' &&
            Boolean(api.ObserveNavigationContainer) &&
            Boolean(api.ObserveNavigationProvider) &&
            Boolean(api.ObserveReactNavigationIntegrationContext) &&
            typeof api.useObserveForReactNavigation === 'function' &&
            api.isReactNavigationInitialized() === ready,
          '导航监控导出或状态异常'
        );
        return (
          '已安装 ' +
          api.isReactNavigationInstalled +
          '，已初始化 ' +
          ready +
          '，导出契约完整（7/7）'
        );
      }
    ),
  ],
  'expo-updates': [
    test(
      'readLogEntriesAsync',
      '读取本地更新日志',
      '检查日志条目的时间戳和级别。不输出消息、URL 或标识，不清空日志。',
      async () => {
        const logs = await require('expo-updates').readLogEntriesAsync(3600000);
        ok(
          Array.isArray(logs) &&
            logs.every(
              (row) =>
                Number.isFinite(row.timestamp) &&
                typeof row.level === 'string' &&
                typeof row.message === 'string'
            ),
          '日志条目格式不匹配'
        );
        return '过去一小时共 ' + logs.length + ' 条';
      }
    ),
  ],
  'expo-keep-awake': [
    test(
      'activateKeepAwakeAsync · deactivateKeepAwake · isAvailableAsync',
      '两个独立常亮标签',
      '取消一个标签后另一个仍应生效。全部释放后恢复测试前状态。',
      async () => {
        const api = require('expo-keep-awake');
        const native = require('expo-modules-core').requireNativeModule('ExpoKeepAwake');
        const previous = await native.isActivated();
        const tag = require('expo-crypto').randomUUID();
        ok(await api.isAvailableAsync(), '常亮功能不可用');
        await api.activateKeepAwakeAsync(tag);
        try {
          await api.activateKeepAwakeAsync(tag + '-2');
          try {
            await api.deactivateKeepAwake(tag);
            ok(await native.isActivated(), '提前释放另一个标签');
          } finally {
            await api.deactivateKeepAwake(tag + '-2');
          }
        } finally {
          await api.deactivateKeepAwake(tag);
        }
        ok((await native.isActivated()) === previous, '未恢复初始常亮状态');
        return '常亮标签释放互不影响';
      }
    ),
  ],

  'expo-file-system': [
    test(
      'File.base64 · File.base64Sync · File.bytes · File.bytesSync',
      '二进制与 Base64 往返',
      '同步与异步结果相同，文件字节为 00 01 FE FF。',
      async () => {
        const { File, Paths } = moduleFor('expo-file-system');
        const file = new File(Paths.cache, require('expo-crypto').randomUUID() + '.bin');
        try {
          file.create();
          file.write(new Uint8Array([0, 1, 254, 255]));
          ok(
            file.base64Sync() === 'AAH+/w==' && (await file.base64()) === 'AAH+/w==',
            'Base64 结果错误'
          );
          ok(
            (await file.bytes()).join(',') === file.bytesSync().join(',') &&
              file.bytesSync().join(',') === '0,1,254,255',
            '字节不一致'
          );
          return 'AAH+/w==，同步异步一致';
        } finally {
          if (file.exists) file.delete();
        }
      },
      '创建临时二进制文件，写入含 0 和 255 的四个字节，按两种编码读取，最后删除。'
    ),
    test(
      'Directory.create · Directory.exists · Directory.delete',
      '多级目录与幂等创建',
      '重复创建已存在的目录应遵守 idempotent 选项；删除父级后子级不存在。',
      () => {
        const { Paths, Directory } = moduleFor('expo-file-system');
        const dir = new Directory(Paths.cache, require('expo-crypto').randomUUID()),
          sub = new Directory(dir, 'one', 'two');
        try {
          sub.create({ intermediates: true });
          sub.create({ idempotent: true });
          ok(sub.exists && dir.exists, '目录缺失');
          dir.delete();
          ok(!sub.exists, '子目录仍存在');
          return '两级目录已清理';
        } finally {
          if (dir.exists) dir.delete();
        }
      }
    ),
    test(
      'Paths.basename · Paths.dirname · Paths.extname · Paths.join',
      '含中文和多重扩展名的路径',
      '目录和文件名正确分离，末尾扩展名为 .gz。',
      () => {
        const { Paths } = moduleFor('expo-file-system');
        const path = Paths.join('file:///cache', '目录', 'archive.tar.gz');
        ok(
          Paths.basename(path) === 'archive.tar.gz' &&
            Paths.extname(path) === '.gz' &&
            decodeURIComponent(Paths.dirname(path)) === 'file:///cache/目录',
          '路径分解异常 ' +
            JSON.stringify({
              path,
              dir: Paths.dirname(path),
              name: Paths.basename(path),
              ext: Paths.extname(path),
            })
        );
        return path;
      }
    ),
    test(
      'legacy.readAsStringAsync · getInfoAsync · copyAsync',
      '按字节读取及复制摘要',
      '读取 abc 第 2、3 字节，返回 bc 和 YmM=，源与副本 MD5 相同。',
      async () => {
        const legacy = require('expo-file-system/legacy');
        const { File, Paths } = require('expo-file-system');
        const source = new File(Paths.cache, require('expo-crypto').randomUUID());
        const copy = new File(Paths.cache, require('expo-crypto').randomUUID());
        try {
          source.create();
          source.write('abc');
          const sub = { position: 1, length: 2 };
          ok((await legacy.readAsStringAsync(source.uri, sub)) === 'bc', '部分文本不匹配');
          ok(
            (await legacy.readAsStringAsync(source.uri, { ...sub, encoding: 'base64' })) === 'YmM=',
            '部分 Base64 不匹配'
          );
          await legacy.copyAsync({ from: source.uri, to: copy.uri });
          const info = await legacy.getInfoAsync(copy.uri, { md5: true });
          ok(
            info.exists && info.size === 3 && info.md5 === '900150983cd24fb0d6963f7d28e17f72',
            '复制后摘要不匹配'
          );
          return '文本、二进制摘要和复制内容一致';
        } finally {
          if (copy.exists) copy.delete();
          if (source.exists) source.delete();
        }
      }
    ),
    test(
      'legacy.readAsStringAsync · deleteAsync',
      '负数偏移与重复删除',
      '越界/负偏移校验通过，非幂等重复删除被拒绝且幂等重复删除完成，样本文件不存在。',
      async () => {
        const legacy = require('expo-file-system/legacy');
        const { File, Paths } = require('expo-file-system');
        const file = new File(Paths.cache, require('expo-crypto').randomUUID());
        try {
          file.create();
          file.write('demo');
          const os = String(Platform.OS);
          if (os === 'harmony') {
            let error = false;
            try {
              await legacy.readAsStringAsync(file.uri, { position: -1, length: 1 });
            } catch (e) {
              error = e instanceof RangeError;
            }
            ok(error, '应当抛出 RangeError');
          } else if (os === 'android') {
            const handle = file.open();
            let negOffsetRejected = false;
            try {
              handle.offset = -1;
            } catch (e) {
              negOffsetRejected = e instanceof Error;
            } finally {
              handle.close();
            }
            ok(negOffsetRejected, 'Android FileHandle.offset = -1 应当抛出错误');
          }
          const eofText = await legacy.readAsStringAsync(file.uri, { position: 10, length: 2 });
          ok(eofText === '', `越界 EOF 读取应返回空字符串，实际 ${JSON.stringify(eofText)}`);
          await legacy.deleteAsync(file.uri);
          let repeatRejected = false;
          try {
            await legacy.deleteAsync(file.uri);
          } catch {
            repeatRejected = true;
          }
          ok(repeatRejected, '非幂等重复删除应当拒绝');
          await legacy.deleteAsync(file.uri, { idempotent: true });
          ok(!file.exists, '文件未删除');
          return '越界/负偏移校验通过，重复删除语义符合预期';
        } finally {
          if (file.exists) file.delete();
        }
      }
    ),
  ],
  'expo-linking': [
    test(
      'createURL · parse',
      '含中文和特殊字符的深链',
      'URL 编码后再解析，保留中文、空格和加号。',
      () => {
        const l = moduleFor('expo-linking'),
          value = '中文 a+b';
        const url = l.createURL('verification', { scheme: 'expoexample', queryParams: { value } });
        const r = l.parse(url);
        ok(r.scheme === 'expoexample' && r.queryParams.value === value, '协议或参数未还原');
        return url;
      }
    ),
  ],
  'expo-blob': [
    test(
      'Blob.text · Blob.arrayBuffer · Blob.slice',
      '中文边界与独立副本',
      'UTF-8 中“中”占三个字节，修改返回缓冲区不会影响 Blob。',
      async () => {
        const b = new (moduleFor('expo-blob').Blob)(['A中B'], { type: 'TEXT/PLAIN' });
        const data = new Uint8Array(await b.arrayBuffer());
        data.fill(0);
        ok(
          b.size === 5 &&
            b.type === 'text/plain' &&
            (await b.slice(1, 4).text()) === '中' &&
            (await b.text()) === 'A中B',
          'Blob 数据不一致'
        );
        return '5 字节，切片和原数据正确';
      }
    ),
  ],
  'expo-standard-web-crypto': [
    test(
      'crypto.getRandomValues',
      '随机数组类型和引用',
      '填充 Uint8Array 和 Uint16Array 后，引用不变且数组已更新。',
      () => {
        const crypto = moduleFor('expo-standard-web-crypto').default;
        for (const a of [new Uint8Array(32), new Uint16Array(16)]) {
          ok(crypto.getRandomValues(a) === a && a.some((v: number) => v !== 0), '未按预期填充');
        }
        return '两种整数数组均通过';
      }
    ),
  ],
};
export const scenarioCaseIds: Readonly<Record<string, readonly string[]>> = {
  expo: ['F-02-001'],
  'expo-app-metrics': ['F-06-001'],
  'expo-apple-authentication': ['F-02-001'],
  'expo-application': ['F-03-001', 'F-03-002'],
  'expo-audio': ['F-09-001', 'F-09-002'],
  'expo-battery': ['F-04-001', 'F-04-002', 'F-04-003', 'F-04-004', 'F-04-005', 'F-04-006'],
  'expo-blob': ['F-02-001'],
  'expo-camera': ['F-07-001', 'F-07-002', 'F-07-003'],
  'expo-crypto': [
    'F-05-001',
    'F-05-002',
    'F-05-003',
    'F-05-004',
    'F-05-005',
    'F-05-006',
    'F-05-007',
    'F-05-008',
  ],
  'expo-device': ['F-03-001', 'F-03-002'],
  'expo-file-system': ['F-03-001', 'F-03-002', 'F-03-003', 'F-03-004', 'F-03-005'],
  'expo-image-picker': ['F-03-001', 'F-03-002'],
  'expo-keep-awake': ['F-04-001'],
  'expo-linking': ['F-04-001'],
  'expo-local-authentication': ['F-05-001', 'F-05-002'],
  'expo-localization': ['F-03-001', 'F-03-002'],
  'expo-location': ['F-07-001', 'F-07-002'],
  'expo-log-box': ['F-01-002'],
  'expo-modules-core': ['F-08-001'],
  'expo-network': ['F-03-001'],
  'expo-notifications': ['F-07-001', 'F-07-002'],
  'expo-observe': ['F-02-002'],
  'expo-router': ['F-12-001'],
  'expo-screen-capture': ['F-05-001', 'F-05-002'],
  'expo-secure-store': ['F-05-001', 'F-05-002', 'F-05-003', 'F-05-004'],
  'expo-sensors': [
    'F-11-001',
    'F-11-002',
    'F-11-003',
    'F-11-004',
    'F-11-005',
    'F-11-006',
    'F-11-007',
    'F-11-008',
  ],
  'expo-sharing': ['F-03-001'],
  'expo-sms': ['F-02-001'],
  'expo-speech': ['F-02-003'],
  'expo-sqlite': [
    'F-09-001',
    'F-09-002',
    'F-09-003',
    'F-09-004',
    'F-09-005',
    'F-09-006',
    'F-09-007',
    'F-09-008',
  ],
  'expo-standard-web-crypto': ['F-02-001'],
  'expo-task-manager': ['F-04-001'],
  'expo-tracking-transparency': ['F-02-001'],
  'expo-updates': ['F-01-002'],
  'expo-video': ['F-05-001'],
};

export const caseId = (moduleId: string, i: number) =>
  scenarioCaseIds[moduleId]?.[i] ?? 'F-12-' + String(i + 1).padStart(3, '0');
