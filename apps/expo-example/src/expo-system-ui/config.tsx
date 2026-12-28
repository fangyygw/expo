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

export const expoSystemUISections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 根窗口背景',
    data: [
      { id: 'F-01-001', title: '背景色读写', desc: '验证设置后读回规范化颜色。' },
      { id: 'F-01-002', title: '重置背景色', desc: '设置颜色后清除覆盖并读取回落值。' },
      { id: 'F-01-003', title: '根窗口观察', desc: '切换蓝色和绿色，对照接口读回值与窗口观察区。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验',
    data: [
      { id: 'F-02-001', title: '非法颜色', desc: '确认拒绝非法色且保留原值。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 根窗口颜色查询',
    data: [
      { id: 'F-03-001', title: '读取根窗口底色', desc: '返回合法的颜色值，或 null 表示未设置根窗口背景色。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 自动验证',
    data: [
      { id: 'F-04-001', title: '根窗口背景色', desc: '应读回示例根布局设置的画布颜色。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'setBackgroundColorAsync': 'F-01-001',
  'getBackgroundColorAsync': 'F-03-001',
};
