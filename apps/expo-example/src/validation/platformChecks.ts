import { requireNativeModule } from 'expo-modules-core';

async function preserveTimeline(name: string, run: () => Promise<string>) {
  const native = requireNativeModule<{
    readTimeline(name: string): string;
    storeTimeline(name: string, data: string): void;
  }>('ExpoWidgets');
  const before = native.readTimeline(name);
  try {
    return await run();
  } finally {
    native.storeTimeline(name, before);
  }
}

const checks: [string, string, string, () => string | Promise<string>][] = [
  [
    'expo-font',
    'F-02-002',
    '拒绝空字体文件',
    () => require('../expo-font/cases/F-02-002').execute(),
  ],
  [
    'expo-font',
    'F-03-001',
    '字体渲染 PNG 与尺寸回读',
    () => require('../expo-font/cases/F-03-001').execute(),
  ],
  [
    'expo-system-ui',
    'F-01-001',
    '设置窗口底色并恢复',
    () => require('../expo-system-ui/cases/F-01-001').verify(),
  ],
  [
    'expo-system-ui',
    'F-01-002',
    '重置系统底色',
    () => require('../expo-system-ui/cases/F-01-002').verify(),
  ],
  [
    'expo-system-ui',
    'F-02-001',
    '非法颜色保留旧值',
    () => require('../expo-system-ui/cases/F-02-001').verify(),
  ],
  [
    'expo-status-bar',
    'F-02-001',
    '样式映射和静态入口',
    () => require('../expo-status-bar/cases/F-02-001').execute(),
  ],
  [
    'expo-status-bar',
    'F-02-002',
    '隐藏状态和动画参数',
    () => require('../expo-status-bar/cases/F-02-002').execute(),
  ],
  [
    'expo-status-bar',
    'F-02-003',
    '默认状态和无效参数',
    () => require('../expo-status-bar/cases/F-02-003').execute(),
  ],
  [
    'expo-screen-orientation',
    'F-01-002',
    '横竖屏策略与恢复',
    () => require('../expo-screen-orientation/cases/F-01-002').verify(),
  ],
  [
    'expo-screen-orientation',
    'F-01-003',
    '方向锁支持及无效输入',
    () => require('../expo-screen-orientation/cases/F-01-003').verify(),
  ],
  [
    'expo-screen-capture',
    'F-02-002',
    '应用切换器保护的平台限制',
    () => require('../expo-screen-capture/cases/F-02-002').verify(),
  ],
  [
    'expo-widgets',
    'F-01-002',
    '无效布局和 JSON 快照',
    () =>
      preserveTimeline('example-json-tree', () =>
        require('../expo-widgets/cases/F-01-002').execute()
      ),
  ],
  [
    'expo-widgets',
    'F-02-001',
    'JSX 组件树和快照回读',
    () =>
      preserveTimeline('example-counter', () =>
        require('../expo-widgets/cases/F-02-001').execute()
      ),
  ],
  [
    'expo-widgets',
    'F-03-001',
    '时间线替换与恢复',
    () =>
      preserveTimeline('example-counter', () =>
        require('../expo-widgets/cases/F-03-001').execute()
      ),
  ],
  [
    'expo-keep-awake',
    'F-01-001',
    '常亮可用性',
    async () => {
      if (!(await require('expo-keep-awake').isAvailableAsync())) throw new Error('设备不支持常亮');
      return '当前设备支持常亮';
    },
  ],
  [
    'expo-screen-orientation',
    'F-01-001',
    '方向和平台策略',
    async () => {
      const api = require('expo-screen-orientation');
      const [value, lock, info] = await Promise.all([
        api.getOrientationAsync(),
        api.getOrientationLockAsync(),
        api.getPlatformOrientationLockAsync(),
      ]);
      if (!info || !api.Orientation[value] || !api.OrientationLock[lock])
        throw new Error('方向或锁定信息无效');
      return api.Orientation[value] + ' / ' + api.OrientationLock[lock];
    },
  ],
];
export const platformChecks = checks.map(([key, code, name, run]) => ({
  key,
  code,
  item: { name, run, expected: '使用同一用例的功能断言。界面和后台投递另行验收。' },
}));
