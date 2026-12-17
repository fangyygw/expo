import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 地址构建、解析与清单',
    data: [
      { id: 'F-01-001', title: '解析中文深链', desc: '协议、路径和中文参数都与固定链接一致。' },
      { id: 'F-01-002', title: '创建多参数深链', desc: '创建 URL 可逆解析，保留空格、加号和中文。' },
      { id: 'F-01-003', title: '枚举应用注册协议', desc: '清单返回非空字符串数组，独立 Demo 包含 expoexample。' },
      { id: 'F-01-004', title: '解析构建协议', desc: '传入的显式协议解析为 expoexample。' },
      { id: 'F-01-005', title: '查询 Expo 清单', desc: '返回布尔值，独立 Demo 中常量清单应可读。' },
      { id: 'F-01-006', title: '查询自定义协议', desc: '返回 true，表示当前 Demo 定义了自定义协议。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 启动地址与 Hooks',
    data: [
      { id: 'F-02-001', title: '读取初始地址', desc: '没有深链时返回 null，有深链时返回可解析的 URL。' },
      { id: 'F-02-002', title: '读取最近一次深链', desc: '没有深链时返回 null，有深链时返回可解析的 URL。' },
      { id: 'F-02-003', title: '读取深链 Hook', desc: '没有深链时返回 null，有深链时返回可解析的 URL。' },
      { id: 'F-02-004', title: '读取兼容 URL Hook', desc: '没有深链时返回 null，有深链时返回可解析的 URL。' },
      { id: 'F-02-005', title: '解析首次启动地址', desc: '冷启动地址有值时，解析后协议相同。无地址时所有字段为 null。' },
      { id: 'F-02-006', title: '清除缓存启动地址', desc: '清除前应有深链，清除后缓存读取为 null。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 系统跳转与事件',
    data: [
      { id: 'F-03-001', title: '查询深链处理能力', desc: '已注册的测试链接返回布尔值，当前 Demo 应能打开它。' },
      { id: 'F-03-002', title: '打开本应用测试深链', desc: '操作系统报告打开成功，用户可观察应用跳到首页。' },
      { id: 'F-03-003', title: '打开当前应用设置', desc: '系统显示当前应用的设置页。' },
      { id: 'F-03-004', title: '打开 Android 应用管理设置', desc: 'Android 打开系统应用管理设置界面。' },
      { id: 'F-03-005', title: '观察深链 URL 事件', desc: '收到带本轮标识的 expoexample scheme URL。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 中文参数往返',
    data: [
      { id: 'F-12-001', title: '验证中文、加号与空格', desc: '固定样例经生成和解析后值不变。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'parse': 'F-01-001',
  'createURL': 'F-01-002',
  'collectManifestSchemes': 'F-01-003',
  'resolveScheme': 'F-01-004',
  'hasConstantsManifest': 'F-01-005',
  'hasCustomScheme': 'F-01-006',
  'getInitialURL': 'F-02-001',
  'getLinkingURL': 'F-02-002',
  'useLinkingURL': 'F-02-003',
  'useURL': 'F-02-004',
  'parseInitialURLAsync': 'F-02-005',
  'clearInitialURL': 'F-02-006',
  'canOpenURL': 'F-03-001',
  'openURL': 'F-03-002',
  'openSettings': 'F-03-003',
  'sendIntent': 'F-03-004',
  'addEventListener': 'F-03-005',
};
