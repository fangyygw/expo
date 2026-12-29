import { mountedChecks } from './validation/mountedChecks';
import { platformChecks } from './validation/platformChecks';
import { imageViewChecks } from './validation/imageViewChecks';
import { imageChecks } from './validation/imageChecks';
import { videoChecks } from './validation/videoChecks';
import { inspectExports, type Inventory } from './validation/exports';
import { scenarios, caseId } from './validation/scenarios';
import { additionalChecks, checks, execute } from './validation/checks';
import { CaseConditionError, MODULES, SCANNED_CASE_KEYS } from './registry';

const additionalCheckIds: Readonly<Record<string, string>> = {
  'expo-gl': 'F-05-001',
  'expo-haptics': 'F-04-001',
  'expo-image': 'F-12-001',
  'expo-keep-awake': 'F-05-001',
  'expo-mesh-gradient': 'F-04-001',
  'expo-screen-capture': 'F-06-001',
  'expo-screen-orientation': 'F-04-001',
  'expo-system-ui': 'F-04-001',
  'expo-video': 'F-08-001',
};

// Explicit allowlist. Loading a component does not automatically execute its test.
export const probes = [
  ...imageChecks,
  ...imageViewChecks,
  ...videoChecks,
  ...mountedChecks,
  ...platformChecks,
  {
    key: 'expo-gl',
    code: 'F-04-002',
    item: {
      name: '合成帧纹理上传',
      expected: '纹理绑定还原、像素回读及资源释放',
      run: () => require('./validation/glChecks').verifyTextureUpload(),
    },
  },
  {
    key: 'expo-gl',
    code: 'F-03-002',
    item: {
      name: 'Worklet 上下文',
      expected: 'UI 线程可回读开启共享的上下文，未开启时不可见',
      run: () => require('./validation/glChecks').verifyWorkletContext(),
    },
  },
  {
    key: 'expo-gl',
    code: 'F-04-001',
    item: {
      name: '分块截图',
      expected: '300×300 双色帧跨块像素与参考色一致',
      run: () => require('./validation/glChecks').verifyChunkedSnapshot(),
    },
  },
  ...Object.entries(scenarios).flatMap(([key, items]) =>
    items.map((item, i) => ({ key, item, code: caseId(key, i) }))
  ),
  ...Object.entries(additionalChecks).map(([key, items]) => ({
    key,
    item: items[0]!,
    code: additionalCheckIds[key]!,
  })),
  ...['F-01-001', 'F-01-002', 'F-02-001', 'F-02-002', 'F-03-001', 'F-04-001'].map((code) => ({
    key: 'expo-image-loader',
    code,
    item: {
      name: '图片加载 ' + code,
      expected: '原生像素、尺寸与异常断言',
      run: async () => {
        const { imageLoaderProbe } = require('../modules/image-loader-probe');
        if (!imageLoaderProbe) {
          throw new CaseConditionError(
            'ExpoExampleImageLoaderProbe 原生探针仅在 HarmonyOS 宿主提供，当前平台不适用。'
          );
        }
        const result = JSON.parse(await imageLoaderProbe.runCase(code));
        if (!result.message) throw new Error('缺少图片校验结果');
        return String(result.message);
      },
    },
  })),
  ...Object.entries(checks).flatMap(([key, items]) =>
    items.map((item, i) => ({ key, item, code: 'F-01-' + String(i + 1).padStart(3, '0') }))
  ),
  {
    key: 'expo-blur',
    code: 'F-01-001',
    item: {
      name: 'expo-blur F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-blur/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-checkbox',
    code: 'F-01-001',
    item: {
      name: 'expo-checkbox F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-checkbox/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-font',
    code: 'F-01-001',
    item: {
      name: 'expo-font F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-font/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-font',
    code: 'F-01-002',
    item: {
      name: 'expo-font F-01-002',
      expected: '原用例断言',
      run: () => require('./expo-font/cases/F-01-002').execute(),
    },
  },
  {
    key: 'expo-font',
    code: 'F-02-001',
    item: {
      name: 'expo-font F-02-001',
      expected: '原用例断言',
      run: () => require('./expo-font/cases/F-02-001').execute(),
    },
  },
  {
    key: 'expo-font',
    code: 'F-03-002',
    item: {
      name: 'expo-font F-03-002',
      expected: '原用例断言',
      run: () => require('./expo-font/cases/F-03-002').execute(),
    },
  },
  {
    key: 'expo-glass-effect',
    code: 'F-01-001',
    item: {
      name: 'expo-glass-effect F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-glass-effect/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-glass-effect',
    code: 'F-01-002',
    item: {
      name: 'expo-glass-effect F-01-002',
      expected: '原用例断言',
      run: () => require('./expo-glass-effect/cases/F-01-002').execute(),
    },
  },
  {
    key: 'expo-linear-gradient',
    code: 'F-01-001',
    item: {
      name: 'expo-linear-gradient F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-linear-gradient/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-live-photo',
    code: 'F-01-001',
    item: {
      name: 'expo-live-photo F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-live-photo/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-maps',
    code: 'F-01-001',
    item: {
      name: 'expo-maps F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-maps/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-01-001',
    item: {
      name: 'expo-splash-screen F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-01-002',
    item: {
      name: 'expo-splash-screen F-01-002',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-01-002').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-01-003',
    item: {
      name: 'expo-splash-screen F-01-003',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-01-003').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-02-001',
    item: {
      name: 'expo-splash-screen F-02-001',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-02-001').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-02-002',
    item: {
      name: 'expo-splash-screen F-02-002',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-02-002').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-02-003',
    item: {
      name: 'expo-splash-screen F-02-003',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-02-003').execute(),
    },
  },
  {
    key: 'expo-splash-screen',
    code: 'F-03-001',
    item: {
      name: 'expo-splash-screen F-03-001',
      expected: '原用例断言',
      run: () => require('./expo-splash-screen/cases/F-03-001').execute(),
    },
  },
  {
    key: 'expo-status-bar',
    code: 'F-01-001',
    item: {
      name: 'expo-status-bar F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-status-bar/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-status-bar',
    code: 'F-01-002',
    item: {
      name: 'expo-status-bar F-01-002',
      expected: '原用例断言',
      run: () => require('./expo-status-bar/cases/F-01-002').execute(),
    },
  },
  {
    key: 'expo-symbols',
    code: 'F-01-001',
    item: {
      name: 'expo-symbols F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-symbols/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-symbols',
    code: 'F-01-003',
    item: {
      name: 'expo-symbols F-01-003',
      expected: '原用例断言',
      run: () => require('./expo-symbols/cases/F-01-003').execute(),
    },
  },
  {
    key: 'expo-widgets',
    code: 'F-01-001',
    item: {
      name: 'expo-widgets F-01-001',
      expected: '原用例断言',
      run: () => require('./expo-widgets/cases/F-01-001').execute(),
    },
  },
  {
    key: 'expo-widgets',
    code: 'F-04-001',
    item: {
      name: 'expo-widgets F-04-001',
      expected: '原用例断言',
      run: () => require('./expo-widgets/cases/F-04-001').execute(),
    },
  },
];
export type Row = {
  status: 'PASS' | 'FAIL' | 'BLOCKED';
  key: string;
  title: string;
  message: string;
};

let inFlight: Promise<Inventory> | undefined;
export function runChecks(
  setCurrent: (name: string) => void = () => {},
  setRows: (rows: Row[]) => void = () => {}
) {
  if (!inFlight)
    inFlight = run(setCurrent, setRows).finally(() => {
      inFlight = undefined;
    });
  return inFlight;
}
async function run(setCurrent: (name: string) => void, setRows: (rows: Row[]) => void) {
  if (process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1')
    console.info(
      'EXPO_CHECK_BEGIN ' +
        require('expo-constants').default.expoConfig.extra.harmonyVerificationId +
        ' ' +
        probes.length +
        ' ' +
        MODULES.length +
        ' ' +
        SCANNED_CASE_KEYS.length
    );
  const results: Row[] = [];
  for (const { key, item, code: id } of probes) {
    const code = key + ' / ' + id;
    setCurrent(item.name);
    await new Promise((resolve) => setTimeout(resolve, 35));
    let message: string, status: Row['status'];
    try {
      message = await execute(item);
      status = 'PASS';
    } catch (error) {
      message = (error instanceof Error ? error.message : String(error)).slice(0, 155);
      status = error instanceof CaseConditionError ? 'BLOCKED' : 'FAIL';
    }
    if (process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1')
      console.info('EXPO_CHECK ' + status + ' ' + code + (status === 'PASS' ? '' : ' ' + message));
    results.push({ key: code, status, message, title: item.name });
    if (results.length % 5 === 0) setRows(results.slice());
  }
  setRows(results);

  setCurrent('核对公开入口');
  const inventory = inspectExports();
  if (process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1') {
    for (const name of inventory.unloaded) console.info('EXPO_EXPORT_IMPORT ' + name);
    for (const name of inventory.missing) console.info('EXPO_EXPORT_MISSING ' + name);
    console.info(
      'EXPO_EXPORT_TOTAL ' +
        [
          inventory.entries,
          inventory.declared,
          inventory.found,
          inventory.unloaded.length,
          inventory.missing.length,
          inventory.indirect,
        ].join(' ')
    );
    console.info('EXPO_CHECK_END ' + results.length);
  }
  return inventory;
}
