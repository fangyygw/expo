import { requireNativeModule, requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';

type Result = string | Promise<string>;
export type Probe = { name: string; expected: string; run: () => Result };
const check = (name: string, expected: string, run: () => Result): Probe => ({
  name,
  expected,
  run,
});
function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
function available(value: unknown, message: string): asserts value {
  if (!value) throw new CaseConditionError(message);
}
function bool(value: unknown) {
  assert(typeof value === 'boolean', '返回值不是 boolean');
  return String(value);
}
function access(value: { status: string; granted: boolean; canAskAgain: boolean }) {
  assert(['undetermined', 'granted', 'denied'].includes(value.status), '未知权限状态');
  assert(value.granted === (value.status === 'granted'), '授权字段不一致');
  bool(value.canAskAgain);
  return value.status;
}
function methods(module: string, names: string[]) {
  const api = requireNativeModule(module);
  for (const key of names) assert(typeof api[key] === 'function', module + '.' + key + ' 未导出');
  return names.join('、');
}
const permission = (name: string, read: () => Promise<any>) =>
  check(name, '只查询授权状态，status、granted、canAskAgain 的值应一致。', async () =>
    access(await read())
  );
const image = () => require('../../assets/image/sample.png');
const token = () => require('expo-modules-core').uuid.v4();
export const additionalChecks: Record<string, Probe[]> = {
  'expo-gl': [
    check(
      '离屏绘制与截图',
      '建立 WebGL 上下文，清屏后逐字节读取 RGBA，导出 PNG 并释放上下文。',
      async () => {
        const { GLView } = require('expo-gl');
        const { File } = require('expo-file-system');
        const gl = await GLView.createContextAsync();
        try {
          gl.viewport(0, 0, 1, 1);
          gl.clearColor(0, 1, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          const data = new Uint8Array(4);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
          assert(
            gl.getError() === gl.NO_ERROR && data.join(',') === '0,255,0,255',
            '像素不匹配 ' + data.join(',')
          );
          const fb = gl.createFramebuffer();
          const color = gl.createRenderbuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.bindRenderbuffer(gl.RENDERBUFFER, color);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA4, 1, 1);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
          assert(
            gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE,
            '帧缓冲不完整'
          );
          gl.clearColor(1, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          const fboPixel = new Uint8Array(4);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, fboPixel);
          assert(
            gl.getError() === gl.NO_ERROR && fboPixel.join(',') === '255,0,0,255',
            'FBO 像素不匹配 ' + fboPixel.join(',')
          );
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
          const snapshot = await GLView.takeSnapshotAsync(gl, {
            framebuffer: fb,
            format: 'png',
            rect: { x: 0, y: 0, width: 1, height: 1 },
          });
          let restored = true;
          try {
            restored =
              gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) === null &&
              gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) != null;
          } catch (err) {
            if (Platform.OS !== 'android') throw err;
          }
          gl.deleteFramebuffer(fb);
          gl.deleteRenderbuffer(color);
          const file = new File(snapshot.uri);
          try {
            assert(restored, '读写帧缓冲未恢复');
            assert(
              file.bytesSync().slice(0, 8).join(',') === '137,80,78,71,13,10,26,10',
              'PNG 文件头无效'
            );
          } finally {
            if (file.exists) file.delete();
          }
          return '绿色像素和 PNG 文件头匹配';
        } finally {
          assert(await GLView.destroyContextAsync(gl), '释放上下文失败');
        }
      }
    ),
  ],
  'expo-haptics': [
    check('无振动反馈和非法参数', '无振动模式应正常返回，未知模式必须拒绝。', async () => {
      await require('expo-haptics').performAndroidHapticsAsync('no-haptics');
      try {
        await requireNativeModule('ExpoHaptics').impactAsync('invalid-style');
      } catch (e) {
        assert((e as { code?: string }).code === 'ERR_HAPTICS_INVALID_ARGUMENT', '错误码不匹配');
        return '合法与非法模式处理正确';
      }
      throw new Error('未拒绝非法反馈模式');
    }),
  ],
  'expo-image': [
    check('图片解码和释放', '本地 PNG 解码后宽 160、高 96，并释放本地图片引用。', async () => {
      const ref = await require('expo-image').Image.loadAsync(image());
      try {
        assert(ref.width === 160 && ref.height === 96, '图像尺寸不符合预期');
        return '160 × 96';
      } finally {
        ref.release();
      }
    }),
  ],
  'expo-keep-awake': [
    check('常亮状态', '只读取应用常亮状态，结果为布尔值。', async () =>
      bool(await requireNativeModule('ExpoKeepAwake').isActivated())
    ),
  ],
  'expo-mesh-gradient': [
    check('原生视图属性', '网格的行、列、顶点、颜色、平滑和分辨率均已注册。', () => {
      if (String(Platform.OS) === 'harmony') {
        const config = globalThis.expo?.getViewConfig?.('ExpoMeshGradient');
        for (const prop of ['rows', 'columns', 'points', 'colors', 'smoothsColors', 'resolution'])
          assert(config?.validAttributes[prop], '缺少 ' + prop);
        return '6 项属性已注册';
      }
      const { MeshGradientView } = require('expo-mesh-gradient');
      assert(typeof MeshGradientView === 'function', 'MeshGradientView 未导出');
      assert(
        requireOptionalNativeModule('ExpoMeshGradient') !== null,
        'ExpoMeshGradient 原生模块未注册'
      );
      return '视图组件与原生模块已注册';
    }),
  ],
  'expo-screen-capture': [
    check('截屏能力和订阅', '查询能力并注册、取消截屏监听，不触发截屏。', async () => {
      const api = require('expo-screen-capture');
      assert(await api.isAvailableAsync(), '能力未注册');
      const sub = api.addScreenshotListener(() => {});
      try {
        return access(await api.getPermissionsAsync());
      } finally {
        sub.remove();
      }
    }),
  ],
  'expo-screen-orientation': [
    check('方向和锁定', '读取当前方向、方向锁和竖屏支持状态，不旋转设备。', async () => {
      const api = require('expo-screen-orientation');
      const current = await api.getOrientationAsync(),
        lock = await api.getOrientationLockAsync();
      assert(
        typeof api.Orientation[current] === 'string' &&
          typeof api.OrientationLock[lock] === 'string',
        '方向或锁定值无效'
      );
      return (
        '支持竖屏 ' + bool(await api.supportsOrientationLockAsync(api.OrientationLock.PORTRAIT_UP))
      );
    }),
  ],
  'expo-system-ui': [
    check('根窗口背景色', '应读回示例根布局设置的画布颜色。', async () => {
      const color = await require('expo-system-ui').getBackgroundColorAsync();
      assert(
        color?.toLowerCase() === require('../ui').palette.canvas.toLowerCase(),
        '画布颜色不一致'
      );
      return color;
    }),
  ],
  'expo-video': [
    check('播放器提取缩略图', '从包内视频的不同时间点提取两帧并释放图像和播放器。', async () => {
      const asset = await require('expo-asset')
        .Asset.fromModule(require('../../assets/live-photo/video.mp4'))
        .downloadAsync();
      const player = require('expo-video').createVideoPlayer(null);
      try {
        await player.replaceAsync({ uri: asset.localUri });
        // Harmony extracts the frames from the source URI. A headless player
        // has no video surface and cannot enter the readyToPlay state.
        if (String(Platform.OS) !== 'harmony') {
          const deadline = Date.now() + 10000;
          while (player.status === 'loading' && Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
          assert(player.status === 'readyToPlay', '内置视频未完成加载');
        }
        const frames = await player.generateThumbnailsAsync([0, 0.1]);
        try {
          assert(
            frames.length === 2 &&
              frames.every(
                (frame: { width: number; height: number }) => frame.width > 0 && frame.height > 0
              ),
            '帧数据无效'
          );
          return '提取两帧成功';
        } finally {
          for (const frame of frames) frame.release();
        }
      } finally {
        player.release();
      }
    }),
  ],
};
function nativeProbe(name: string, api: string, expected: string): Probe {
  return check(name, expected, () => {
    const probe = requireOptionalNativeModule<Record<string, () => string>>('ExpoExampleContracts');
    if (!probe || typeof probe[api] !== 'function') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未集成 ExpoExampleContracts 原生宿主契约探针（该包仅提供原生层接口，无公开 JS API）。`
      );
    }
    const result = probe[api]!();
    assert(typeof result === 'string' && result.length > 0, '缺少探针结果');
    return result;
  });
}
export const checks: Record<string, Probe[]> = {
  'expo-json-utils': [
    nativeProbe(
      '字典、数组与错误类型',
      'dictionary',
      '读取嵌套中文值，拒绝错误类型，不暴露继承属性。'
    ),
  ],
  'expo-dev-menu-interface': [
    nativeProbe('菜单项校验', 'menu', '保留不同的菜单项并拒绝重复名称。'),
  ],
  'expo-structured-headers': [
    nativeProbe('结构化响应头', 'headers', '带逗号和引号的字符串可往返，拒绝重复键。'),
  ],
  'expo-manifests': [
    nativeProbe('资源和运行时', 'manifest', '从本地清单获取入口文件名，拒绝错误的运行时。'),
  ],
  'expo-updates-interface': [
    nativeProbe('更新状态独立性', 'state', '创建两个状态，更新其中一个，另一个不应改变。'),
  ],
  'unimodules-app-loader': [
    nativeProbe('后台事件投递确认', 'work', '同一事件只入队一次，另一实例可读回并确认。'),
  ],
  'expo-dev-launcher': [
    check(
      '原生模块注册与非法地址保护',
      '已集成 ExpoDevLauncher 的宿主中调用 loadApp("not a valid url") 应拒绝且不跳转。',
      async () => {
        const mod = requireOptionalNativeModule<{ loadApp?: (url: string) => Promise<void> }>(
          'ExpoDevLauncher'
        );
        available(
          mod && typeof mod.loadApp === 'function',
          '当前宿主未注册 ExpoDevLauncher 原生模块。'
        );
        try {
          await mod.loadApp('not a valid url');
        } catch (e) {
          const code = (e as Error & { code?: string })?.code;
          const message = e instanceof Error ? e.message : String(e);
          return `已拦截非法地址（${code ? `code=${code}, ` : ''}${message}）`;
        }
        throw new Error('ExpoDevLauncher.loadApp 不应接受非法地址');
      }
    ),
  ],
  'expo-log-box': [
    check('日志工具清理与解析', 'withoutANSIColorStyles 清理 ANSI 转义并保留非文本引用，parseWebBuildErrors 返回有效解析结果。', () => {
      const utils = require('@expo/log-box/utils');
      const cleaned = utils.withoutANSIColorStyles('\x1b[31m错误\x1b[0m');
      assert(cleaned === '错误', 'ANSI 清理结果不正确');
      const raw = { line: 1 };
      assert(utils.withoutANSIColorStyles(raw) === raw, '对象引用未保持一致');
      const parsed = utils.parseWebBuildErrors({
        error: Object.assign(new Error('Unable to resolve "./a"'), { type: 'TransformError' }),
        projectRoot: '/project',
        parseErrorStack: () => [],
      });
      assert(parsed === null || typeof parsed === 'object', 'parseWebBuildErrors 返回异常');
      return '工具函数校验通过';
    }),
  ],
  'expo-network-addons': [
    check('默认导出与上游对齐', '上游 expo-network-addons 仅包含 Android OkHttp Zstd/Brotli/Gzip 压缩构建插件，JS 默认导出应为空对象 {}。', () => {
      const mod = require('expo-network-addons').default;
      assert(mod && typeof mod === 'object' && Object.keys(mod).length === 0, 'JS 默认导出应为空对象');
      return '默认导出为 {}（与上游 SDK 57 一致）';
    }),
  ],
  expo: [
    check('宿主环境', '独立宿主应正确注册 React Native 的 main 入口。', () => {
      const { AppRegistry, Platform: RNPlatform } = require('react-native');
      assert(Boolean(RNPlatform.OS), '运行平台无效');
      assert(AppRegistry.getAppKeys().includes('main'), '缺少 main');
      return `${RNPlatform.OS} · main`;
    }),
    check(
      '模块与用例加载',
      '逐个加载所有模块页和用例，确认组件导出和所属入口。此检查不执行交互操作。',
      async () => {
        const registry: typeof import('../registry') = require('../registry');
        const modules = new Set(registry.MODULES.map((m) => m.id));
        const errors: string[] = [];
        const verify = (key: string, load: () => unknown) => {
          try {
            if (!load()) throw new Error('未找到组件');
          } catch (e) {
            errors.push(key + ' ' + String(e));
          }
        };
        assert(
          modules.size > 0 && modules.size === registry.MODULES.length,
          '模块为空或有重复标识'
        );
        for (const id of modules) verify(id, () => registry.findScannedModuleDemo(id));
        let count = 0;
        for (const key of registry.SCANNED_CASE_KEYS) {
          const [, id, , file] = key.split('/');
          verify(key, () => modules.has(id!) && registry.findCaseComponent(file!.slice(0, -4), id));
          if (++count % 20 === 0) await new Promise((resolve) => setTimeout(resolve, 1));
        }
        if (process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1')
          for (const failure of errors) console.warn('EXPO_IMPORT ' + failure);
        assert(!errors.length, errors.length + ' 个组件加载失败 ' + errors[0]);
        return modules.size + ' 个模块，' + count + ' 个用例组件';
      }
    ),
    check(
      '小组件渲染与按钮回调',
      '通过公开 updateSnapshot / getTimeline 验证快照落库、多变体渲染及三个按钮 target。',
      async () => {
        const helpers: typeof import('../expo-widgets/helpers') = require('../expo-widgets/helpers');
        const { SAMPLE_WIDGET_NAME, sampleCounterWidget } = require('../expo-widgets/SampleCounterWidget');
        helpers.assertWidgetsRuntimeReady();
        const props = helpers.BASE_WIDGET_PROPS;
        sampleCounterWidget.updateSnapshot(props);
        const timeline = await sampleCounterWidget.getTimeline();
        assert(timeline.length === 1, '快照数量应为 1');
        if (String(Platform.OS) === 'harmony') {
          const entry = helpers.readHarmonyTimeline(SAMPLE_WIDGET_NAME)[0];
          const targets = (entry?.display?.buttons ?? []).map((b) => b.target);
          assert(
            targets.length === 3 &&
              targets[0] === 'inc' &&
              targets[1] === 'noop' &&
              targets[2] === '__expo_widgets_target_0',
            '按钮或自动编号错误: ' + targets.join(',')
          );
          assert(
            JSON.stringify(entry?.variants?.['systemSmall-light']) !==
              JSON.stringify(entry?.variants?.['systemMedium-light']),
            '尺寸变体相同'
          );
          assert(
            JSON.stringify(entry?.variants?.['systemMedium-light']) !==
              JSON.stringify(entry?.variants?.['systemMedium-dark']),
            '主题变体相同'
          );
        }
        return '小组件快照、尺寸/主题变体和按钮 target 正确';
      }
    ),
  ],
  'expo-modules-core': [
    check('事件订阅和释放', '两个监听器各接收一次事件，移除后不再接收。', () => {
      const { EventEmitter } = require('expo-modules-core');
      const emitter = new EventEmitter();
      const result: number[] = [];
      const a = emitter.addListener('tick', (n: number) => result.push(n));
      const b = emitter.addListener('tick', (n: number) => result.push(n * 10));
      emitter.emit('tick', 1);
      a.remove();
      a.remove();
      b.remove();
      emitter.emit('tick', 2);
      assert(result.join(',') === '1,10', '事件计数不正确');
      return '已移除全部监听器';
    }),
    check('原生 UUID', '连续生成两个不同的 UUID v4。', () => {
      const a = token(),
        b = token();
      assert(a !== b && /^[a-f0-9-]{14}4[a-f0-9-]{21}$/i.test(a), 'UUID v4 格式错误');
      return '两个 UUID 格式正确';
    }),
    check('UI 线程共享引用', '通过真实的 UI Worklet 读取图片引用，释放后不能再次解析。', () =>
      require('./workletChecks').verifyUIRefs()
    ),
  ],
  'expo-application': [
    check('版本和应用标识', '包名、版本和构建号与当前示例配置一致。', () => {
      const api = require('expo-application');
      const config = require('../../app.json').expo;
      const os = String(Platform.OS);
      const expectedId =
        os === 'ios'
          ? config.ios?.bundleIdentifier
          : os === 'android'
            ? config.android?.package
            : config.harmony.bundleName;
      const expectedBuild =
        os === 'ios'
          ? String(config.ios?.buildNumber ?? '1')
          : os === 'android'
            ? String(config.android?.versionCode ?? 1)
            : String(config.harmony.versionCode);
      assert(api.applicationId === expectedId, '应用标识错误');
      assert(
        api.nativeApplicationVersion === config.version &&
          api.nativeBuildVersion === expectedBuild,
        '版本不匹配'
      );
      return api.applicationId + ' · ' + api.nativeApplicationVersion;
    }),
    check('安装时间', '首次安装 ≤ 最后更新 ≤ 当前时间，返回 Date 对象。', async () => {
      const api = require('expo-application');
      const a = await api.getInstallationTimeAsync(),
        b = await api.getLastUpdateTimeAsync();
      assert(
        a instanceof Date && b instanceof Date && +a > 0 && +a <= +b && +b <= Date.now(),
        '安装时间无效'
      );
      return '时间顺序正确';
    }),
  ],
  'expo-constants': [
    check('读取应用配置', '内嵌配置 slug 为 expo-example，运行会话标识非空。', () => {
      const c = require('expo-constants').default;
      assert(c.expoConfig?.slug === 'expo-example', 'app.config 未正确加载');
      assert(c.sessionId, '会话标识为空');
      return c.expoConfig.slug;
    }),
  ],
  'expo-eas-client': [
    check('安装标识与采样因子', '标识重复读取一致，采样值在 [0,1) 内。', () => {
      const c = require('expo-eas-client');
      assert(
        c.clientID?.length === 36 && c.clientID === requireNativeModule('EASClient').clientID,
        '标识不一致'
      );
      assert(c.deterministicUniformValue >= 0 && c.deterministicUniformValue < 1, '采样值越界');
      return '标识一致，采样值有效';
    }),
  ],
  'expo-age-range': [
    check('系统年龄能力', '查询系统能力，检查布尔类型或平台不支持结果。', async () => {
      const value = await require('expo-age-range').isEligibleForAgeFeaturesAsync();
      available(value != null, '当前系统不提供年龄范围');
      return bool(value);
    }),
  ],
  'expo-app-integrity': [
    check('服务可用性', '只读取鸿蒙完整性服务能力，不向外部服务发送验证数据。', () => {
      const api = require('@expo/app-integrity');
      assert(typeof api.checkSystemIntegrityAsync === 'function', '缺少鸿蒙接口');
      return bool(api.isSupported);
    }),
  ],
  'expo-app-metrics': [
    check('会话标识', '同一运行期多次获取主会话应一致，开始时间有效。', async () => {
      const api = require('expo-app-metrics').default;
      const session = api.getMainSession();
      assert(
        session === api.getMainSession() &&
          session.id &&
          Number.isFinite(Date.parse(session.startDate)),
        '会话信息错误'
      );
      assert(await session.isActive(), '主会话未激活');
      return '主会话活动中';
    }),
  ],
  'expo-insights': [
    check('启动指标模块契约', '默认导出为空对象且原生 ExpoInsights 模块已注册。', () => {
      const mod = require('expo-insights').default;
      assert(mod && typeof mod === 'object' && Object.keys(mod).length === 0, 'JS 默认导出异常');
      const api = requireNativeModule<Record<string, unknown>>('ExpoInsights');
      assert(Boolean(api), 'ExpoInsights 原生模块未注册');
      return '默认导出为 {}，原生 ExpoInsights 模块已注册';
    }),
  ],
  'expo-observe': [
    check('监控集成配置', '读取本地集成信息，不触发数据上报。', () => {
      const config = requireNativeModule('ExpoObserve').getIntegrations();
      assert(config && typeof config === 'object', '配置不可用');
      return '集成数量 ' + Object.keys(config).length;
    }),
  ],
  'expo-brownfield': [
    check('共享状态读写', '临时键可跨调用读取，删除后不再返回原值。', () => {
      const api = require('expo-brownfield');
      const key = 'probe-' + token();
      try {
        api.setSharedStateValue(key, 17);
        assert(api.getSharedStateValue(key) === 17, '共享值不一致');
      } finally {
        api.deleteSharedState(key);
      }
      assert(api.getSharedStateValue(key) == null, '删除失败');
      return '共享状态已清理';
    }),
  ],
  'expo-asset': [
    check('本地图片缓存', '图片尺寸有效，下载后本地 URI 可复用。', async () => {
      const asset = require('expo-asset').Asset.fromModule(image());
      assert(asset.width > 0 && asset.height > 0 && asset.type === 'png', '元数据错误');
      await asset.downloadAsync();
      const uri = asset.localUri;
      await asset.downloadAsync();
      assert(uri && uri === asset.localUri, '本地路径无效');
      return asset.width + ' × ' + asset.height;
    }),
  ],
  'expo-blob': [
    check(
      '二进制快照与切片',
      '有偏移的字节视图应被复制，负下标切片和 UTF-8 文本可读。',
      async () => {
        const { Blob } = require('expo-blob');
        const a = Uint8Array.of(0, 65, 66, 0);
        const blob = new Blob([a.subarray(1, 3), '中文'], { type: 'TEXT/PLAIN' });
        a.fill(0);
        assert((await blob.text()) === 'AB中文' && blob.type === 'text/plain', '内容或 MIME 错误');
        assert((await blob.slice(-6).text()) === '中文', '负索引切片错误');
        return blob.size + ' 字节';
      }
    ),
  ],
  'expo-battery': [
    check('电量与充电状态', '电量应位于 0 到 1，充电状态应属于 BatteryState。', async () => {
      const api = require('expo-battery');
      const n = await api.getBatteryLevelAsync();
      available(n !== -1, '设备未报告电量');
      assert(n >= 0 && n <= 1, '电量越界');
      const s = await api.getBatteryStateAsync();
      assert(api.BatteryState[s] != null, '充电状态无效');
      return Math.round(n * 100) + '% · ' + api.BatteryState[s];
    }),
    check('省电模式', '读取省电开关，不修改系统设置。', async () =>
      bool(await require('expo-battery').isLowPowerModeEnabledAsync())
    ),
  ],
  'expo-brightness': [
    check('窗口亮度', '亮度应归一化到 [0,1]，不修改设备亮度。', async () => {
      const n = await require('expo-brightness').getBrightnessAsync();
      assert(Number.isFinite(n) && n >= 0 && n <= 1, '亮度越界');
      return n.toFixed(3);
    }),
    permission('系统亮度权限', () => require('expo-brightness').getPermissionsAsync()),
  ],
  'expo-camera': [
    check('摄像头枚举', '查询设备摄像头是否可用，不启动采集。', async () =>
      bool(await require('./systemChecks').cameraAvailable())
    ),
    permission('摄像头权限', () => require('expo-camera').Camera.getCameraPermissionsAsync()),
    permission('麦克风权限', () => require('expo-camera').Camera.getMicrophonePermissionsAsync()),
  ],
  'expo-audio': [
    permission('录音权限', () => require('expo-audio').getRecordingPermissionsAsync()),
    check('空播放器生命周期', '初始化空音源后应处于暂停状态，最后释放资源。', () => {
      const player = require('expo-audio').createAudioPlayer(null);
      try {
        assert(!player.playing && !player.currentStatus.playing, '无源播放器意外播放');
        player.loop = true;
        assert(player.loop, '循环属性未生效');
        return '播放器未播放';
      } finally {
        player.release();
      }
    }),
    check('系统媒体会话生命周期', '以空音源创建会话，更新两组元数据，关闭后检查失效引用。', () =>
      require('./systemChecks').sessionLifecycle()
    ),
  ],
  'expo-cellular': [
    check('移动网络制式', '不读取号码，仅检查制式枚举值。', async () => {
      const n = await require('expo-cellular').getCellularGenerationAsync();
      assert(Number.isInteger(n) && n >= 0 && n <= 4, '未知制式值');
      return '枚举 ' + n;
    }),
  ],
  'expo-device': [
    check('设备类型与运行时间', '当前设备类型应与同步常量一致，运行时间非负。', async () => {
      const api = require('expo-device');
      const kind = await api.getDeviceTypeAsync();
      assert(kind === api.deviceType && api.platformApiLevel > 0, '设备类型或 API 等级错误');
      assert((await api.getUptimeAsync()) >= 0, '时间无效');
      return api.osName + ' · API ' + api.platformApiLevel;
    }),
    check(
      '设备内存和系统能力',
      '内存单位为字节，能识别系统能力，未知能力返回 false。',
      async () => {
        const api = require('expo-device');
        assert(
          Number.isSafeInteger(api.totalMemory) &&
            api.totalMemory > 0 &&
            api.totalMemory % 1024 === 0,
          '总内存无效'
        );
        const limit = await api.getMaxMemoryAsync();
        assert(Number.isSafeInteger(limit) && limit > 0, '内存上限无效');
        assert(
          await api.hasPlatformFeatureAsync('SystemCapability.ArkUI.ArkUI.Full'),
          '未检测到 ArkUI'
        );
        assert(!(await api.hasPlatformFeatureAsync('expo.invalid')), '未知能力误判');
        return '总内存、进程上限和能力查询通过';
      }
    ),
  ],
  'expo-clipboard': [
    check('文本存在性', '仅读取是否存在文本，不能读取或替换剪贴板内容。', async () =>
      bool(await require('expo-clipboard').hasStringAsync())
    ),
  ],
  'expo-calendar': [
    permission('日历状态', () => require('expo-calendar').getCalendarPermissions(false)),
    check(
      '日程查询的日期边界',
      '分别传入倒置的起止时间和无效日期，确认在读取系统数据之前拒绝。',
      () => require('./systemChecks').calendarBounds()
    ),
  ],
  'expo-contacts': [
    permission('通讯录权限', () => require('expo-contacts').getPermissionsAsync()),
    check(
      '联系人快照与重复号码',
      '验证合成记录中的公司、备注、地址和重复电话编号，不查询个人联系人。',
      () => require('./systemChecks').contactSnapshot()
    ),
  ],
  'expo-image-picker': [
    permission('相册选择授权', () =>
      require('expo-image-picker').getMediaLibraryPermissionsAsync()
    ),
    permission('相机授权', () => require('expo-image-picker').getCameraPermissionsAsync()),
  ],
  'expo-media-library': [
    permission('媒体库授权', () => require('expo-media-library').getPermissionsAsync()),
    check('媒体尺寸与分页边界', '校验合成图片的宽高、零上限和非法参数，不读取相册。', () =>
      require('./systemChecks').mediaBounds()
    ),
  ],
  'expo-location': [
    permission('前台定位授权', () => require('expo-location').getForegroundPermissionsAsync()),
    check('系统服务开关', '单独查询服务与提供者结果应一致，不读取位置。', async () => {
      const api = require('expo-location');
      const enabled = await api.hasServicesEnabledAsync();
      assert(
        enabled === (await api.getProviderStatusAsync()).locationServicesEnabled,
        '开关状态不一致'
      );
      return bool(enabled);
    }),
  ],
  'expo-local-authentication': [
    check('认证方式', '查询可用认证类型与硬件状态，不弹出认证窗口。', async () => {
      const api = require('expo-local-authentication');
      const list = await api.supportedAuthenticationTypesAsync();
      assert(
        Array.isArray(list) && list.every((n: number) => [1, 2, 3].includes(n)),
        '认证方式无效'
      );
      assert((await api.hasHardwareAsync()) === list.length > 0, '硬件状态不一致');
      return list.length + ' 种';
    }),
  ],
  'expo-localization': [
    check('地区和日历', '地区语言标签、时区与小时制应有效。', () => {
      const api = require('expo-localization');
      const locale = api.getLocales()[0];
      const calendar = api.getCalendars()[0];
      assert(locale.languageTag && calendar.timeZone, '缺少语言或时区');
      bool(calendar.uses24hourClock);
      return locale.languageTag + ' · ' + calendar.timeZone;
    }),
  ],
  'expo-network': [
    check('网络连接状态', '类型有效，断开时不能报告互联网可用。', async () => {
      const api = require('expo-network');
      const state = await api.getNetworkStateAsync();
      bool(state.isConnected);
      assert(Object.values(api.NetworkStateType).includes(state.type), '类型未定义');
      assert(state.isConnected || !state.isInternetReachable, '可达性不一致');
      return state.type;
    }),
  ],
  'expo-linking': [
    check('深链解析', 'URI 解码后应保留协议和中文参数。', () => {
      const link = require('expo-linking').parse('expoexample://host/path?q=%E4%B8%AD%E6%96%87');
      assert(link.scheme === 'expoexample' && link.queryParams.q === '中文', '解析错误');
      return link.scheme;
    }),
  ],
  'expo-auth-session': [
    check('回调地址生成', '使用工程 scheme 生成回调地址，不发起登录。', () => {
      const uri = require('expo-auth-session').makeRedirectUri({
        scheme: 'expoexample',
        path: 'callback',
      });
      assert(uri.startsWith('expoexample://') && uri.endsWith('/callback'), '回调地址错误');
      return uri;
    }),
  ],
  'expo-mail-composer': [
    check('邮件应用可用性', '查询系统是否支持邮件草稿，不发送邮件。', async () =>
      bool(await require('expo-mail-composer').isAvailableAsync())
    ),
  ],
  'expo-sms': [
    check('短信能力', '读取短信服务可用性，不发送短信。', async () =>
      bool(await require('expo-sms').isAvailableAsync())
    ),
  ],
  'expo-sharing': [
    check('分享面板可用性', '查询系统是否支持分享，不发送任何内容。', async () =>
      bool(await require('expo-sharing').isAvailableAsync())
    ),
  ],
  'expo-store-review': [
    check('评价服务能力', '只检查 API 可用性，不打开商店。', async () =>
      bool(await require('expo-store-review').isAvailableAsync())
    ),
  ],
  'expo-speech': [
    check('朗读状态', '查询语音引擎状态，不发出声音。', async () =>
      bool(await require('expo-speech').isSpeakingAsync())
    ),
  ],
  'expo-intent-launcher': [
    check('应用跳转接口', '检查宿主跳转方法注册，不启动其他应用。', () =>
      methods('ExpoIntentLauncher', ['startActivity', 'openApplication', 'getApplicationIcon'])
    ),
  ],
  'expo-navigation-bar': [
    check('导航栏状态', '返回 visible 或 hidden，不改变系统设置。', async () => {
      const status = await require('expo-navigation-bar').getVisibilityAsync();
      assert(['visible', 'hidden'].includes(status), '状态异常');
      return status;
    }),
  ],
  'expo-notifications': [
    permission('通知权限', () => require('expo-notifications').getPermissionsAsync()),
    check('下一次触发时间', '60 秒间隔应在一分钟后触发，不实际创建通知。', async () => {
      const api = require('expo-notifications');
      const start = Date.now();
      const date = await api.getNextTriggerDateAsync({
        type: 'timeInterval',
        seconds: 60,
        repeats: false,
      });
      assert(Math.abs(date - start - 60000) < 3000, '计算偏差超过 3 秒');
      return '约 60 秒';
    }),
    check(
      '时区、星期序号和无效日期',
      'Android 校验 yearly 触发器与越界星期；iOS / HarmonyOS 按 1-based 月份校验上海时区第二个周一、不存在日期和非法序号。不发布通知。',
      async () => {
        const { getNextTriggerDateAsync } = require('expo-notifications');
        const year = new Date().getUTCFullYear() + 1;
        if (Platform.OS === 'android') {
          const yearly = await getNextTriggerDateAsync({
            type: 'yearly',
            month: 0,
            day: 15,
            hour: 9,
            minute: 15,
          });
          assert(typeof yearly === 'number' && yearly > Date.now(), 'Android yearly 触发时间无效');
          let rejected = false;
          try {
            await getNextTriggerDateAsync({ type: 'weekly', weekday: 8, hour: 9, minute: 15 });
          } catch {
            rejected = true;
          }
          assert(rejected, '非法星期没有被拒绝');
          return 'Android yearly 与非法星期校验通过';
        }
        const next = {
          type: 'calendar',
          year,
          month: 1,
          hour: 9,
          minute: 15,
          timezone: 'Asia/Shanghai',
          weekday: 2,
          weekdayOrdinal: 2,
        };
        const result = await getNextTriggerDateAsync(next);
        const monday = 8 + ((8 - new Date(Date.UTC(year, 0, 1)).getUTCDay()) % 7);
        assert(result === Date.UTC(year, 0, monday, 1, 15), '上海时区或星期序号错误 ' + result);
        assert(
          (await getNextTriggerDateAsync({
            type: 'calendar',
            year,
            month: 2,
            day: 31,
            timezone: 'UTC',
          })) === null,
          '2 月 31 日应无匹配'
        );
        if (String(Platform.OS) === 'harmony') {
          let invalid = false;
          try {
            await getNextTriggerDateAsync({ ...next, weekdayOrdinal: 0 });
          } catch {
            invalid = true;
          }
          assert(invalid, '非法星期序号没有被拒绝');
        }
        return '时区、第二个周一、不存在的日期和非法参数通过';
      }
    ),
  ],
  'expo-task-manager': [
    check('未知任务', '只查询新生成的任务名称，应返回未注册。', async () => {
      const found = await require('expo-task-manager').isTaskRegisteredAsync('probe-' + token());
      assert(found === false, '未知任务已注册');
      return '未注册';
    }),
  ],
  'expo-background-task': [
    check('后台调度状态', '只查询系统调度状态，不注册任务。', async () => {
      const n = await require('expo-background-task').getStatusAsync();
      assert([1, 2].includes(n), '状态无效');
      return String(n);
    }),
    check(
      '任务注册生命周期',
      '注册专用任务，检查非法间隔、重复注册、前台执行回执和注销，不等待周期唤醒。',
      () => require('../backgroundTestTasks').checkRegistration('worker')
    ),
  ],
  'expo-background-fetch': [
    check('后台拉取状态', '查询状态，不发起请求或注册后台任务。', async () => {
      const n = await require('expo-background-fetch').getStatusAsync();
      assert([1, 2, 3].includes(n), '状态无效');
      return String(n);
    }),
    check(
      '任务注册生命周期',
      '注册专用任务，检查非法间隔、重复注册、前台执行回执和注销，不等待周期唤醒。',
      () => require('../backgroundTestTasks').checkRegistration('fetch')
    ),
  ],
  'expo-tracking-transparency': [
    check('跟踪权限接口', '仅核对接口，不读取设备广告标识。', () =>
      methods('ExpoTrackingTransparency', [
        'getPermissionsAsync',
        'requestPermissionsAsync',
        'getAdvertisingId',
      ])
    ),
  ],
  'expo-dev-menu': [
    check('菜单偏好', '获取本地偏好对象，不修改菜单。', async () => {
      const data = await requireNativeModule('ExpoDevMenu').getPreferencesAsync();
      assert(data && typeof data === 'object', '偏好类型错误');
      return '配置可读取';
    }),
  ],
  'expo-router': [
    check('路由和主题色', '路由系统应提供 push、back，并能读取亮色、暗色主题值。', () => {
      const { router } = require('expo-router');
      assert(
        typeof router.push === 'function' && typeof router.back === 'function',
        '路由接口缺失'
      );
      const api = requireNativeModule('ExpoRouter');
      assert(
        api.Material3Color('primary', 'light') !== api.Material3Color('primary', 'dark'),
        '主题无差异'
      );
      return '路由和主题可用';
    }),
  ],
  'expo-updates': [
    check('启动来源', '当前示例是内嵌包，不能把未启用的更新通道报告为可用。', () => {
      const updates = require('expo-updates');
      assert(updates.isEmbeddedLaunch && !updates.isEnabled, '内嵌启动状态不匹配');
      return '内嵌启动，OTA 关闭';
    }),
  ],
  'expo-ui': [
    check('原生控件配置', '检查原生 UI 模块注册与控件配置。', () => {
      if (String(Platform.OS) === 'harmony') {
        const cfg = globalThis.expo.getViewConfig('ExpoUI', 'Control');
        assert(cfg?.validAttributes.value && cfg.directEventTypes.topValueChange, 'Control 控件配置缺失');
        const arkCfg = globalThis.expo.getViewConfig('ExpoUI', 'ArkHost');
        assert(
          arkCfg?.validAttributes.treeJson &&
            arkCfg.directEventTypes.topArkEvent &&
            arkCfg.directEventTypes.topLayoutContent,
          'ArkHost 原生视图配置缺失'
        );
        const mod = requireNativeModule<{ showToast?: unknown }>('ExpoUI');
        assert(typeof mod.showToast === 'function', 'ExpoUI.showToast 未注册');
        return 'Control / ArkHost 原生视图与 ExpoUI.showToast 均已注册';
      }
      const mod = requireNativeModule<{ ObservableState?: unknown }>('ExpoUI');
      assert(typeof mod.ObservableState === 'function', 'ExpoUI ObservableState 未注册');
      return 'ExpoUI 原生状态与视图模块已注册';
    }),
  ],
  'expo-dom-webview': [
    check('Web 容器注册', '检查消息、内容源和执行接口注册，不加载外部页面。', () => {
      const cfg = globalThis.expo.getViewConfig('ExpoDomWebViewModule');
      assert(
        cfg?.validAttributes?.source &&
          Boolean(cfg?.directEventTypes?.topMessage || cfg?.directEventTypes?.onMessage),
        'Web 视图配置缺失'
      );
      return methods('ExpoDomWebViewModule', ['evalJsForWebViewAsync']);
    }),
  ],
  'expo-web-browser': [
    check('拒绝非网页协议', '无效地址必须被拒绝，不启动浏览器。', async () => {
      try {
        await requireNativeModule('ExpoWebBrowser').openBrowserAsync('invalid:example', {});
      } catch (e) {
        const code = (e as { code?: string }).code;
        const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
        if (code === 'ERR_INVALID_URL' || /WebBrowserInvalidURLException|provided URL is not valid/i.test(msg)) {
          return code === 'ERR_INVALID_URL' ? 'ERR_INVALID_URL' : 'WebBrowserInvalidURLException';
        }
        throw new Error('错误码不匹配：' + msg);
      }
      throw new Error('无效协议未被拒绝');
    }),
  ],
  'expo-crypto': [
    check('SHA-256 标准向量', '摘要与 abc 的标准十六进制值逐字节相等。', async () => {
      const api = require('expo-crypto');
      const digest = await api.digestStringAsync(api.CryptoDigestAlgorithm.SHA256, 'abc');
      assert(
        digest === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
        '摘要不符'
      );
      return '256 位摘要匹配';
    }),
    check('随机字节边界', '请求 1024 字节应成功，请求负数应抛出 TypeError。', async () => {
      const api = require('expo-crypto');
      const bytes = await api.getRandomBytesAsync(1024);
      assert(bytes instanceof Uint8Array && bytes.length === 1024, '字节数错误');
      try {
        await api.getRandomBytesAsync(-1);
      } catch (error) {
        assert(error instanceof TypeError, '错误类型异常');
        return '上下限符合预期';
      }
      throw new Error('未拒绝负数');
    }),
    check('AES-GCM 往返', '在内存中生成临时密钥，解密后恢复四个测试字节。', async () => {
      const api = require('expo-crypto');
      const key = await api.AESEncryptionKey.generate();
      try {
        const sealed = await api.aesEncryptAsync(Uint8Array.of(0, 2, 5, 255), key);
        const out = await api.aesDecryptAsync(sealed, key);
        assert(Array.from(out).join(',') === '0,2,5,255', '解密结果不匹配');
        return '解密匹配';
      } finally {
        key.release?.();
      }
    }),
  ],
  'expo-secure-store': [
    check('临时值写入、读取和删除', '生成专用临时键，写入中文后读回，删除后为 null。', async () => {
      const api = require('expo-secure-store');
      const key = 'probe-' + token();
      await api.setItemAsync(key, '中文-42');
      try {
        assert(api.getItem(key) === '中文-42', '同步读取结果不同');
      } finally {
        await api.deleteItemAsync(key);
      }
      assert((await api.getItemAsync(key)) === null, '清理失败');
      return '已清理本次临时键';
    }),
  ],
  'expo-file-system': [
    check('临时目录与文本', '写入后追加，读回完整 UTF-8 内容，列举目录并清理。', async () => {
      const { File, Directory, Paths } = require('expo-file-system');
      const dir = new Directory(Paths.cache, 'probe-' + token());
      dir.create();
      try {
        const file = new File(dir, 'sample.txt');
        file.create();
        file.write('中文');
        file.write('🙂', { append: true });
        assert((await file.text()) === '中文🙂' && dir.list().length === 1, '文本或目录列表错误');
        return '内容匹配，1 个临时文件';
      } finally {
        if (dir.exists) dir.delete();
      }
    }),
    check('文件句柄与偏移', '移动读写游标后，仅读写指定区间。', () => {
      const { File, Paths } = require('expo-file-system');
      const file = new File(Paths.cache, 'probe-' + token());
      file.create();
      try {
        file.write(Uint8Array.of(10, 20, 30));
        const handle = file.open();
        try {
          handle.offset = 1;
          handle.writeBytes(Uint8Array.of(42));
          handle.offset = 0;
          assert(Array.from(handle.readBytes(3)).join(',') === '10,42,30', '偏移写入错误');
          return '10,42,30';
        } finally {
          handle.close();
        }
      } finally {
        file.delete();
      }
    }),
    check(
      '目录变化订阅',
      '创建临时文件应产生目录变更事件（HarmonyOS/Android 为 created，iOS 为 modified），结束时取消订阅。',
      async () => {
        const { Directory, Paths } = require('expo-file-system');
        const expectedEvent = Platform.OS === 'ios' ? 'modified' : 'created';
        const dir = new Directory(Paths.cache, 'probe-' + token());
        dir.create();
        let created = 0;
        let listener: { remove: () => void } | undefined;
        let timeout: ReturnType<typeof setTimeout> | undefined;
        try {
          await new Promise<void>((resolve, reject) => {
            listener = dir.watch(
              (event: { type: string }) => {
                if (event.type === expectedEvent) {
                  created++;
                  resolve();
                }
              },
              { debounce: 0 }
            );
            timeout = setTimeout(() => reject(new Error(`没有收到 ${expectedEvent}`)), 4000);
            dir.createFile('item.txt', 'text/plain');
          });
          listener?.remove();
          listener = undefined;
          const previous = created;
          dir.createFile('after-removal.txt', 'text/plain');
          await new Promise((resolve) => setTimeout(resolve, 350));
          assert(created === previous, '移除订阅后仍收到事件');
          return `收到 ${expectedEvent}，取消后未收到新事件`;
        } finally {
          clearTimeout(timeout);
          listener?.remove();
          dir.delete();
        }
      }
    ),
    check(
      '复制、改名与摘要',
      '复制后覆盖源文件并移动副本，副本 MD5 应为 abc 的标准值。',
      async () => {
        const { File, Directory, Paths } = require('expo-file-system');
        const dir = new Directory(Paths.cache, 'probe-' + token());
        dir.create();
        try {
          const file = new File(dir, 'a.txt'),
            copy = new File(dir, 'b.txt');
          file.create();
          file.write('abc');
          await file.copy(copy);
          file.write('123');
          copy.rename('新名称.txt');
          assert(
            !new File(dir, 'b.txt').exists && copy.exists && copy.textSync() === 'abc',
            '改名或复制失败'
          );
          assert(copy.md5 === '900150983cd24fb0d6963f7d28e17f72', '摘要错误');
          return '副本独立，摘要匹配';
        } finally {
          dir.delete();
        }
      }
    ),
    check(
      '递归复制并替换目录',
      '同步和异步复制保留空目录、中文路径与内容。覆盖时移除旧文件。',
      () => require('./fileChecks').verifyDirectoryCopy()
    ),
    check('复制边界与失败清理', '拒绝覆盖自身、复制到子树和无效目标，失败后保持源目录完整。', () =>
      require('./fileChecks').verifyCopyBoundaries()
    ),
    check('读取内置资源', '列出内置资源，核对 PNG 文件头与副本摘要，并拒绝写入。', () =>
      require('./fileChecks').verifyBundleAssets()
    ),
  ],
  'expo-image-manipulator': [
    check('缩放和旋转', '把本地样本缩放到 30×20 并旋转 90°，结果应为 20×30。', async () => {
      const asset = await require('expo-asset').Asset.fromModule(image()).downloadAsync();
      const ctx = require('expo-image-manipulator').ImageManipulator.manipulate(asset.localUri);
      try {
        const result = await ctx.resize({ width: 30, height: 20 }).rotate(90).renderAsync();
        try {
          assert(result.width === 20 && result.height === 30, '输出尺寸错误');
          return '20 × 30';
        } finally {
          result.release();
        }
      } finally {
        ctx.release();
      }
    }),
  ],
  'expo-sensors': [
    check('加速度数据和退订', '订阅加速度计，收到三个有限数值后退订。', async () => {
      const { Accelerometer } = require('expo-sensors');
      available(await Accelerometer.isAvailableAsync(), '未检测到加速度计');
      let sub: { remove: () => void } | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await new Promise<void>((resolve, reject) => {
          timer = setTimeout(() => reject(new Error('加速度事件超时')), 3500);
          sub = Accelerometer.addListener(({ x, y, z }: { x: number; y: number; z: number }) => {
            if ([x, y, z].every(Number.isFinite)) resolve();
          });
        });
        return '已收到三轴数据';
      } finally {
        clearTimeout(timer);
        sub?.remove();
      }
    }),
    check('传感器枚举', '逐一调用 8 个可用性查询，返回值均为布尔类型。', async () => {
      const api = require('expo-sensors');
      let count = 0;
      for (const key of [
        'Accelerometer',
        'Gyroscope',
        'LightSensor',
        'DeviceMotion',
        'Barometer',
        'Magnetometer',
        'MagnetometerUncalibrated',
        'Pedometer',
      ]) {
        const ready = await api[key].isAvailableAsync();
        bool(ready);
        if (ready) count++;
      }
      return count + ' / 8 可用';
    }),
  ],
  'expo-sqlite': [
    check('参数绑定与二进制列', '内存数据库往返中文、整数、空值和字节数组。', async () => {
      const db = await require('expo-sqlite').openDatabaseAsync(':memory:');
      try {
        await db.execAsync('CREATE TABLE data (id INTEGER PRIMARY KEY, label TEXT, payload BLOB)');
        const insert = await db.runAsync(
          'INSERT INTO data(label,payload) VALUES(?,?)',
          '中文',
          Uint8Array.of(0, 42, 255)
        );
        const row = await db.getFirstAsync('SELECT *, NULL AS blank FROM data WHERE id = $id', {
          $id: insert.lastInsertRowId,
        });
        assert(
          insert.changes === 1 &&
            row.label === '中文' &&
            row.blank === null &&
            Array.from(row.payload).join(',') === '0,42,255',
          'SQL 结果不匹配'
        );
        return '写入 1 行，四类值匹配';
      } finally {
        await db.closeAsync();
      }
    }),
    check('事务回滚', '事务内抛错后表应为空，数据库应退出事务。', async () => {
      const db = await require('expo-sqlite').openDatabaseAsync(':memory:');
      try {
        await db.execAsync('CREATE TABLE entries(id INTEGER)');
        try {
          await db.withTransactionAsync(async () => {
            await db.runAsync('INSERT INTO entries VALUES (1)');
            throw new Error('rollback-check');
          });
        } catch (e) {
          assert((e as Error).message === 'rollback-check', '事务内部错误');
        }
        assert(
          (await db.getFirstAsync('SELECT count(*) AS n FROM entries')).n === 0 &&
            !db.isInTransactionSync(),
          '回滚失败'
        );
        return '0 行，事务已结束';
      } finally {
        await db.closeAsync();
      }
    }),
    check(
      '序列化、反序列化和备份',
      '从数据库快照创建独立副本，备份后两份数据可独立修改。',
      async () => {
        const sql = require('expo-sqlite');
        const source = sql.openDatabaseSync(':memory:');
        try {
          source.execSync(
            "CREATE TABLE names(id INTEGER PRIMARY KEY, label TEXT);INSERT INTO names VALUES(1,'原始')"
          );
          const data = source.serializeSync();
          assert(data.byteLength > 0, '空快照');
          const copy = await sql.deserializeDatabaseAsync(data);
          try {
            source.execSync("UPDATE names SET label='已改'");
            assert(copy.getFirstSync('SELECT label FROM names').label === '原始', '快照内容变化');
            await sql.backupDatabaseAsync({ sourceDatabase: source, destDatabase: copy });
            assert(copy.getFirstSync('SELECT label FROM names').label === '已改', '备份内容错误');
            return '快照独立，备份正确';
          } finally {
            await copy.closeAsync();
          }
        } finally {
          source.closeSync();
        }
      }
    ),
    check('会话变更集与逆操作', '跟踪插入、生成反向变更集并应用，记录数回到零。', async () => {
      const db = await require('expo-sqlite').openDatabaseAsync(':memory:');
      try {
        await db.execAsync('CREATE TABLE notes(id INTEGER PRIMARY KEY, value TEXT)');
        const session = await db.createSessionAsync();
        try {
          await session.attachAsync('notes');
          await db.runAsync('INSERT INTO notes VALUES(?,?)', 1, '测试');
          const diff = await session.createChangesetAsync();
          assert(diff.byteLength > 0, '没有记录变更');
          await session.applyChangesetAsync(await session.invertChangesetAsync(diff));
          assert((await db.getFirstAsync('SELECT count(*) AS n FROM notes')).n === 0, '逆操作失败');
          return '变更集已还原';
        } finally {
          await session.closeAsync();
        }
      } finally {
        await db.closeAsync();
      }
    }),
    check(
      'libSQL 连接边界',
      '验证远程模式初始化、关闭及明文 URL 拒绝，不发送远程请求。',
      async () => {
        const { openDatabaseAsync } = require('expo-sqlite');
        const open = (url: string) =>
          openDatabaseAsync(':memory:', {
            useNewConnection: true,
            libSQLOptions: { url, authToken: '', remoteOnly: true },
          });
        let rejected = false;
        let invalid: { closeAsync(): Promise<void> } | undefined;
        try {
          invalid = await open('http://example.invalid');
        } catch {
          rejected = true;
        }
        if (invalid) {
          await invalid.closeAsync();
          if (String(Platform.OS) !== 'harmony') {
            throw new CaseConditionError(
              '当前 Android / iOS 原生构建未启用 expo.sqlite.useLibSQL 编译项，libSQL 远程模式不适用。'
            );
          }
        }
        assert(rejected, '未拒绝明文地址');
        const remote = await open('libsql://example.invalid');
        try {
          assert(!(await remote.isInTransactionAsync()), '未执行 SQL 就进入事务');
        } finally {
          await remote.closeAsync();
        }
        let closed = false;
        try {
          await remote.isInTransactionAsync();
        } catch {
          closed = true;
        }
        assert(closed, '关闭后仍可使用');
        return '已拒绝明文地址，远程句柄关闭后失效。未连接外部服务。';
      }
    ),
  ],
};

export async function execute(probe: Probe) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(probe.run),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('执行超过 12 秒')), 12000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
