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

export const expoScreenCaptureSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 能力与保护',
    data: [
      { id: 'F-01-001', title: '可用性与权限', desc: '查询原生可用性和权限，按需请求。' },
      { id: 'F-01-002', title: '多标签保护', desc: '释放其中一个标签后，另一标签继续保护。' },
      { id: 'F-01-003', title: '保护 Hook', desc: '挂载或卸载 Hook 后尝试系统截图。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 截图事件与边界',
    data: [
      { id: 'F-02-001', title: '截图订阅', desc: '添加和移除监听，观察系统截图事件。' },
      { id: 'F-02-002', title: '平台专属接口', desc: '验证 HarmonyOS 上应用切换器接口拒绝调用。' },
    ],
  },
];
