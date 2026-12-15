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
];
