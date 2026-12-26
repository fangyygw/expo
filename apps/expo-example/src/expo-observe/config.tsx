import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 配置、指标事件与上报通道',
    data: [
      {
        id: 'F-01-001',
        title: '配置同步、集成查询与 configure 事件',
        desc: '核对 Observe 默认/具名导出、configure 事件回调、getIntegrations 与 registerIntegration。',
      },
      {
        id: 'F-01-002',
        title: '日志事件、首屏交互打点、全局属性与异常记录',
        desc: '调用 setGlobalAttributes、markFirstRender、markInteractive、logEvent 与 reportError 并回读会话。',
      },
      {
        id: 'F-01-003',
        title: '主动触发遥测上报通道 dispatchEvents',
        desc: '校验上报通道状态；未配置传输通道的平台提示条件不满足。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 组件封装、Hook 与导航集成契约',
    data: [
      {
        id: 'F-02-001',
        title: 'ObserveRoot、错误边界、交互标记组件与 useObserve',
        desc: '挂载 ObserveRoot、ObserveInteractiveMarker、useObserve 与 ObserveErrorBoundary 验证捕获与恢复。',
      },
      {
        id: 'F-12-001',
        title: 'React Navigation 集成导出与只读状态契约',
        desc: '只读核对可选导航集成状态及 7 项公开导出，不改动全局初始化状态。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  Observe: 'F-01-001',
  default: 'F-01-001',
  ObserveModule: 'F-01-001',
  'Observe.configure': 'F-01-001',
  'Observe.getIntegrations': 'F-01-001',
  'Observe.registerIntegration': 'F-01-001',
  AppMetrics: 'F-01-002',
  'Observe.logEvent': 'F-01-002',
  'Observe.markFirstRender': 'F-01-002',
  'Observe.markInteractive': 'F-01-002',
  'Observe.setGlobalAttributes': 'F-01-002',
  'Observe.reportError': 'F-01-002',
  'Observe.dispatchEvents': 'F-01-003',
  ObserveRoot: 'F-02-001',
  'ObserveRoot.wrap': 'F-02-001',
  ObserveErrorBoundary: 'F-02-001',
  ObserveInteractiveMarker: 'F-02-001',
  useObserve: 'F-02-001',
  isReactNavigationInstalled: 'F-12-001',
  isReactNavigationInitialized: 'F-12-001',
  initReactNavigationIntegration: 'F-12-001',
  ObserveNavigationContainer: 'F-12-001',
  ObserveNavigationProvider: 'F-12-001',
  ObserveReactNavigationIntegrationContext: 'F-12-001',
  useObserveForReactNavigation: 'F-12-001',
};
