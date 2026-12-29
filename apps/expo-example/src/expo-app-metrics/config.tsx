import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 会话与本地日志',
    data: [
      { id: 'F-01-001', title: '读取主会话信息', desc: '两次读取返回同一个主会话。会话 ID 非空、开始时间有效、类型为 main。' },
      { id: 'F-01-002', title: '写入一条测试事件', desc: '校验 body / severity / attributes / displayName（expo.log.display_name），并过滤 expo. 保留前缀事件名与保留属性键。' },
      { id: 'F-01-003', title: '核对全局测试属性', desc: '设置时写入的日志含 expoDemo 属性，清除后写入的日志不含此值。' },
      { id: 'F-01-004', title: '清理独立 Demo 测试日志', desc: '写入后可找到测试日志，清理后日志数组为空。任何非测试记录都会阻止执行。' },
      { id: 'F-01-005', title: '核对会话扩展与内存快照', desc: '校验 Session.addMetric、getEndDate、getForegroundSession、getInactiveSessions、getAllCrashReports 及内存快照对象结构。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 启动时间标记',
    data: [
      { id: 'F-02-001', title: '核对首次渲染标记', desc: '只存在一条 timeToFirstRender 启动标记，单位为秒且非负。' },
      { id: 'F-02-002', title: '核对进入可交互标记', desc: '只存在一条 timeToInteractive 启动标记，单位为秒且非负并保留 routeName 与 params。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 网络观察器',
    data: [
      { id: 'F-03-001', title: '核对 Hook 自动订阅', desc: '开始和结束事件均恰好有一条 Hook 监听。' },
      { id: 'F-03-002', title: '核对请求开始事件', desc: '捕获 GET 的开始事件且主机和方法与测试输入一致。' },
      { id: 'F-03-003', title: '核对请求结束事件', desc: '结束事件的 HTTP 状态与响应一致，耗时是非负数。' },
      { id: 'F-03-004', title: '验证请求方法筛选', desc: '仅允许 HEAD 时 GET 不触发监听；设置为 GET 后能捕获开始和结束事件。' },
      { id: 'F-03-005', title: '核对观察器构造入口', desc: '新观察器构造成功，初始事件监听为 0。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 根组件与错误边界',
    data: [
      { id: 'F-04-001', title: '验证根组件包装', desc: '包装后的组件仍然收到并展示传入的字符串。' },
      { id: 'F-04-002', title: '验证错误边界回退与恢复', desc: '触发样例渲染错误，确认主会话 logs 记录 js.exception（含 component_stack），再点击恢复子组件。' },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 网络请求真机场景',
    data: [
      { id: 'F-05-001', title: '网络请求观察', desc: '筛选测试主机，核对开始与结束事件。' },
      { id: 'F-05-002', title: '验证 expo/fetch 原生观察', desc: '通过 expo/fetch 发起 GET 请求，校验原生观察器的配对 ID、完整 URL、状态码、耗时与字节数。' },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 观察器生命周期',
    data: [
      { id: 'F-06-001', title: '释放请求观察器', desc: '释放前两个事件各有一个监听，释放后均为零。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'default': 'F-01-001',
  'default.logEvent': 'F-01-002',
  'default.setGlobalAttributes': 'F-01-003',
  'default.clearStoredEntries': 'F-01-004',
  'default.markFirstRender': 'F-02-001',
  'default.markInteractive': 'F-02-002',
  'NetworkRequestObserver': 'F-03-001',
  'default.NetworkRequestObserver': 'F-03-001',
  'useNetworkRequestObserver': 'F-03-001',
  'NetworkRequestObserver#release': 'F-06-001',
  'NetworkRequestObserver#requestStarted': 'F-03-002',
  'NetworkRequestObserver#requestCompleted': 'F-03-003',
  'NetworkRequestObserver#setFilter': 'F-03-004',
  'AppMetricsRoot': 'F-04-001',
  'AppMetricsRoot.wrap': 'F-04-001',
  'AppMetricsRoot@errorBoundaryFallback': 'F-04-001',
  'AppMetricsErrorBoundary': 'F-04-002',
  'AppMetricsErrorBoundary@fallback': 'F-04-002',
};
