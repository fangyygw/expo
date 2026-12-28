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

export const expoKeepAwakeSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 常亮标签',
    data: [
      { id: 'F-01-001', title: '常亮能力', desc: '查询官方可用性接口。' },
      { id: 'F-01-002', title: '手动标签', desc: '分别激活和释放两个标签，观察屏幕休眠。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 生命周期',
    data: [
      { id: 'F-02-001', title: '常亮 Hook', desc: '比较 Hook 挂载与卸载后的休眠行为。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 独立标签与 Web 释放监听',
    data: [
      { id: 'F-03-001', title: '使用兼容方法激活常亮', desc: '标签保持期间超过休眠阈值，设备屏幕仍点亮。' },
      { id: 'F-03-002', title: '释放常亮标签', desc: '最后一个常亮标签释放后恢复自动熄屏。' },
      { id: 'F-03-003', title: '监听 Web 常亮释放', desc: '返回 Web Wake Lock 的 release 事件。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 公开接口断言',
    data: [
      { id: 'F-04-001', title: '两个独立常亮标签', desc: '取消一个标签后另一个仍应生效。全部释放后恢复测试前状态。' },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 自动验证',
    data: [
      { id: 'F-05-001', title: '常亮状态', desc: '只读取应用常亮状态，结果为布尔值。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'ExpoKeepAwakeTag': 'F-01-001',
  'KeepAwakeEventState': 'F-03-003',
  'isAvailableAsync': 'F-01-001',
  'activateKeepAwakeAsync': 'F-01-002',
  'useKeepAwake': 'F-02-001',
  'activateKeepAwake': 'F-03-001',
  'deactivateKeepAwake': 'F-03-002',
  'addListener': 'F-03-003',
};
