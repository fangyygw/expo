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
];
