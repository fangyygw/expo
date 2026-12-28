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
      { id: 'F-02-002', title: '平台专属接口', desc: '验证非 iOS 平台上应用切换器接口抛出 UnavailabilityError。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 独立截图权限与事件',
    data: [
      { id: 'F-03-001', title: '读取截图检测权限', desc: 'status、granted 与 canAskAgain 符合权限返回约定。' },
      { id: 'F-03-002', title: '请求截图检测权限', desc: 'status、granted 与 canAskAgain 符合权限返回约定。' },
      { id: 'F-03-003', title: '刷新截图检测权限 Hook', desc: 'status、granted 与 canAskAgain 符合权限返回约定。' },
      { id: 'F-03-004', title: '监听截图事件', desc: '对照订阅接收到截图回调。' },
      { id: 'F-03-005', title: '移除截图监听', desc: '对照订阅接收到截图回调。已移除的监听没有收到事件。' },
      { id: 'F-03-006', title: '使用订阅对象退订', desc: '对照订阅接收到截图回调。已移除的监听没有收到事件。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 屏幕保护和应用切换器',
    data: [
      { id: 'F-04-001', title: '验证恢复截图', desc: '保护标签释放后系统截图能显示测试页标题。' },
      { id: 'F-04-002', title: '显示应用切换器保护', desc: '在系统应用切换器中预览应被模糊，返回应用时可正常查看。' },
      { id: 'F-04-003', title: '关闭应用切换器保护', desc: '关闭保护后应用切换器预览不再被 Demo 模糊覆盖。' },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 公开接口断言',
    data: [
      { id: 'F-05-001', title: '截屏服务能力', desc: '返回布尔值，表示截屏保护能力是否可用。' },
      { id: 'F-05-002', title: '截屏监听权限', desc: '查询截屏监听权限状态对象。' },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 自动验证',
    data: [
      { id: 'F-06-001', title: '截屏能力和订阅', desc: '查询能力并注册、取消截屏监听，不触发截屏。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'PermissionStatus': 'F-03-001',
  'isAvailableAsync': 'F-01-001',
  'preventScreenCaptureAsync': 'F-01-002',
  'usePreventScreenCapture': 'F-01-003',
  'useScreenshotListener': 'F-02-001',
  'getPermissionsAsync': 'F-03-001',
  'requestPermissionsAsync': 'F-03-002',
  'usePermissions': 'F-03-003',
  'addScreenshotListener': 'F-03-004',
  'removeScreenshotListener': 'F-03-005',
  'Subscription#remove': 'F-03-006',
  'allowScreenCaptureAsync': 'F-04-001',
  'enableAppSwitcherProtectionAsync': 'F-04-002',
  'disableAppSwitcherProtectionAsync': 'F-04-003',
};
