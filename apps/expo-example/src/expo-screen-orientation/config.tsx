export type Item = {
  id: string;
  title: string;
  desc: string;
};

export type Group = {
  id: string;
  title: string;
  data: Item[];
};

export const expoScreenOrientationSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 方向锁定',
    data: [
      { id: 'F-01-001', title: '读取方向', desc: '读取屏幕方向、锁定策略和窗口尺寸。' },
      { id: 'F-01-002', title: '锁定与解锁', desc: '验证竖屏和横屏锁定读回，再解锁。' },
      { id: 'F-01-003', title: '策略支持与非法值', desc: '核对支持范围和非法策略拒绝。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 方向事件',
    data: [
      { id: 'F-02-001', title: '订阅与移除', desc: '旋转设备，对比订阅前后事件计数。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 独立方向策略与监听',
    data: [
      { id: 'F-03-001', title: '读取锁定策略', desc: '返回有效 OrientationLock 枚举。' },
      { id: 'F-03-002', title: '读取平台方向策略', desc: 'Android / HarmonyOS 返回整数策略；iOS 返回方向数组；Web 返回锁定字符串。' },
      { id: 'F-03-003', title: '设置平台专属策略', desc: '平台方向策略读回为 1。' },
      { id: 'F-03-004', title: '取消临时旋转锁定', desc: '解锁后策略为 DEFAULT。' },
      { id: 'F-03-005', title: '删除单条方向监听', desc: '已移除订阅的计数为 0，同时对照订阅收到至少一次方向变化。' },
      { id: 'F-03-006', title: '删除所有方向监听', desc: '已移除订阅的计数为 0，同时对照订阅收到至少一次方向变化。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 自动验证',
    data: [
      { id: 'F-04-001', title: '方向和锁定', desc: '读取当前方向、方向锁和竖屏支持状态，不旋转设备。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'Orientation': 'F-01-001',
  'OrientationLock': 'F-01-003',
  'SizeClassIOS': 'F-01-003',
  'WebOrientation': 'F-01-003',
  'WebOrientationLock': 'F-01-003',
  'getOrientationAsync': 'F-01-001',
  'lockAsync': 'F-01-002',
  'supportsOrientationLockAsync': 'F-01-003',
  'addOrientationChangeListener': 'F-02-001',
  'getOrientationLockAsync': 'F-03-001',
  'getPlatformOrientationLockAsync': 'F-03-002',
  'lockPlatformAsync': 'F-03-003',
  'unlockAsync': 'F-03-004',
  'removeOrientationChangeListener': 'F-03-005',
  'removeOrientationChangeListeners': 'F-03-006',
};
