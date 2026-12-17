import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 核心能力与 Worklet',
    data: [
      {
        id: 'F-01-001',
        title: '事件订阅与释放',
        desc: '向测试事件投递数值，核对两个监听器和清理。',
      },
      {
        id: 'F-01-002',
        title: '原生 UUID v4',
        desc: '生成两次并检查版本格式及两个值的差异。',
      },
      {
        id: 'F-01-003',
        title: 'UI 线程共享引用',
        desc: '在真实 Worklet 读取图片引用，释放后重试，并验证跨线程播放器指令。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 接口断言',
    data: [
      {
        id: 'F-12-001',
        title: '原生 UUID 已知向量',
        desc: '核对随机 UUID 的版本位和固定 v5 命名向量。',
      },
    ],
  },
  {
    id: 'F-13',
    title: 'F-13 模块查找与运行时',
    data: [
      {
        id: 'F-13-001',
        title: '取得已注册原生模块',
        desc: '查找应用信息模块，然后验证缺失模块抛错。',
      },
      {
        id: 'F-13-002',
        title: '查询可选原生模块',
        desc: '用已知和不存在的两个模块名核对可选查询。',
      },
      {
        id: 'F-13-003',
        title: '挂载已注册原生模糊视图',
        desc: '通过 expo API 查找原生 BlurView，再核对 onLayout。',
      },
      {
        id: 'F-13-004',
        title: '安装并使用 UI Runtime',
        desc: '安装原生模块代理后，在 Worklet 中读取共享引用并核对释放。',
      },
      {
        id: 'F-13-005',
        title: '注册 Web 测试模块',
        desc: '两次注册同一个模块并核对返回同一实例。',
      },
      {
        id: 'F-13-006',
        title: '核对应用重载',
        desc: '发起重载前记录本次运行标记，重新进入用例后核对。',
      },
      {
        id: 'F-13-007',
        title: '创建并验证权限 Hook',
        desc: '用内置模拟授权请求，核对 Hook 更新后的响应。',
      },
      {
        id: 'F-13-008',
        title: '生成并核对 UUID v4',
        desc: '读取两个随机标识，检查版本位、变体位与重复。',
      },
      {
        id: 'F-13-009',
        title: '核对 UUID v5 标准向量',
        desc: '比较 DNS 命名空间的字符串和字节数组结果，再检查非法长度。',
      },
      {
        id: 'F-13-010',
        title: '挂载并清理快照引用',
        desc: '挂载和卸载测试视图，核对引用初始值、挂载值和清理后的值。',
      },
    ],
  },
  {
    id: 'F-14',
    title: 'F-14 事件对象与共享引用',
    data: [
      {
        id: 'F-14-001',
        title: '单独订阅内置事件',
        desc: '向新建事件源发送一次固定值，核对接收。',
      },
      {
        id: 'F-14-002',
        title: '单独投递事件',
        desc: '向两个订阅者投递固定数字，再核对同步回调顺序。',
      },
      {
        id: 'F-14-003',
        title: '查询事件监听次数',
        desc: '按顺序注册和释放两个订阅，读回数量。',
      },
      {
        id: 'F-14-004',
        title: '移除指定事件回调',
        desc: '通过原回调引用移除指定订阅，再投递一次。',
      },
      {
        id: 'F-14-005',
        title: '移除指定事件的全部监听',
        desc: '为两种事件分别加监听，清理其中一种后复测。',
      },
      {
        id: 'F-14-006',
        title: '检查首个订阅触发观察',
        desc: '注册两个监听器，核对只在从零到一时触发观察。',
      },
      {
        id: 'F-14-007',
        title: '检查最后一个订阅关闭观察',
        desc: '先移除一个订阅，再移除最后一个并检查观察停止。',
      },
      {
        id: 'F-14-008',
        title: '释放真实图片共享引用',
        desc: '在 Worklet 读到实际引用后释放，再核对旧 ID 失效。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  requireNativeModule: 'F-13-001',
  requireOptionalNativeModule: 'F-13-002',
  requireNativeViewManager: 'F-13-003',
  installOnUIRuntime: 'F-13-004',
  registerWebModule: 'F-13-005',
  reloadAppAsync: 'F-13-006',
  createPermissionHook: 'F-13-007',
  createSnapshotFriendlyRef: 'F-13-010',
  'uuid.v4': 'F-13-008',
  'uuid.v5': 'F-13-009',
  'ExpoGlobal.EventEmitter#addListener': 'F-14-001',
  'ExpoGlobal.EventEmitter#emit': 'F-14-002',
  'ExpoGlobal.EventEmitter#listenerCount': 'F-14-003',
  'ExpoGlobal.EventEmitter#removeListener': 'F-14-004',
  'ExpoGlobal.EventEmitter#removeAllListeners': 'F-14-005',
  'ExpoGlobal.EventEmitter#startObserving': 'F-14-006',
  'ExpoGlobal.EventEmitter#stopObserving': 'F-14-007',
  'ExpoGlobal.SharedObject#release': 'F-14-008',
};
