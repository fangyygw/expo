import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 宿主与运行时',
    data: [
      {
        id: 'F-01-001',
        title: '宿主环境',
        desc: '检查运行平台与 React Native 主入口。',
      },
      {
        id: 'F-01-002',
        title: '模块与用例加载',
        desc: '逐一打开模块和用例定义，检查可加载性。',
      },
      {
        id: 'F-01-003',
        title: '小组件渲染与按钮回调',
        desc: '用内置状态渲染多个尺寸与主题，对照按钮回推。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 接口断言',
    data: [
      {
        id: 'F-12-001',
        title: 'DOM 消息订阅与释放',
        desc: '在原生页面投递测试消息，移除后复测。',
      },
    ],
  },
  {
    id: 'F-13',
    title: 'F-13 宿主与公开方法',
    data: [
      {
        id: 'F-13-001',
        title: '识别当前 Expo 宿主',
        desc: '读取运行标记，核对当前开发包的宿主类型。',
      },
      {
        id: 'F-13-002',
        title: '取得已注册原生模块',
        desc: '查找应用信息模块，然后验证缺失模块抛错。',
      },
      {
        id: 'F-13-003',
        title: '查询可选原生模块',
        desc: '用已知和不存在的两个模块名核对可选查询。',
      },
      {
        id: 'F-13-004',
        title: '挂载已注册原生模糊视图',
        desc: '通过 expo API 查找原生 BlurView，再核对 onLayout。',
      },
      {
        id: 'F-13-005',
        title: '安装并使用 UI Runtime',
        desc: '安装原生模块代理后，在 Worklet 中读取共享引用并核对释放。',
      },
      {
        id: 'F-13-006',
        title: '注册 Web 测试模块',
        desc: '两次注册同一个模块并核对返回同一实例。',
      },
      {
        id: 'F-13-007',
        title: '核对应用重载',
        desc: '发起重载前记录本次运行标记，重新进入用例后核对。',
      },
      {
        id: 'F-13-008',
        title: 'expo/fetch 请求与流式读取',
        desc: 'GET、POST Uint8Array、bytes()、getReader() 流式读取、clone()、blob() 与中止。',
      },
    ],
  },
  {
    id: 'F-14',
    title: 'F-14 事件与权限 Hook',
    data: [
      {
        id: 'F-14-001',
        title: '核对 Hook 最新事件',
        desc: '发送内置测试事件并核对 Hook 的当前值。',
      },
      {
        id: 'F-14-002',
        title: '核对 Hook 事件监听',
        desc: '用合成事件验证监听器接收最新负载。',
      },
      {
        id: 'F-14-003',
        title: '创建并验证权限 Hook',
        desc: '用内置模拟授权请求，核对 Hook 更新后的响应。',
      },
    ],
  },
  {
    id: 'F-15',
    title: 'F-15 事件对象与共享引用',
    data: [
      {
        id: 'F-15-001',
        title: '单独订阅内置事件',
        desc: '向新建事件源发送一次固定值，核对接收。',
      },
      {
        id: 'F-15-002',
        title: '单独投递事件',
        desc: '向两个订阅者投递固定数字，再核对同步回调顺序。',
      },
      {
        id: 'F-15-003',
        title: '查询事件监听次数',
        desc: '按顺序注册和释放两个订阅，读回数量。',
      },
      {
        id: 'F-15-004',
        title: '移除指定事件回调',
        desc: '通过原回调引用移除指定订阅，再投递一次。',
      },
      {
        id: 'F-15-005',
        title: '移除指定事件的全部监听',
        desc: '为两种事件分别加监听，清理其中一种后复测。',
      },
      {
        id: 'F-15-006',
        title: '检查首个订阅触发观察',
        desc: '注册两个监听器，核对只在从零到一时触发观察。',
      },
      {
        id: 'F-15-007',
        title: '检查最后一个订阅关闭观察',
        desc: '先移除一个订阅，再移除最后一个并检查观察停止。',
      },
      {
        id: 'F-15-008',
        title: '释放真实图片共享引用',
        desc: '在 Worklet 读到实际引用后释放，再核对旧 ID 失效。',
      },
    ],
  },
  {
    id: 'F-16',
    title: 'F-16 核心类重导出',
    data: [
      {
        id: 'F-16-001',
        title: 'NativeModule 重导出',
        desc: '继承 NativeModule，核对自定义方法与事件收发。',
      },
      {
        id: 'F-16-002',
        title: 'SharedObject 重导出',
        desc: '继承 SharedObject，核对事件与 release()。',
      },
      {
        id: 'F-16-003',
        title: 'SharedRef 重导出',
        desc: '继承 SharedRef，核对 nativeRefType 与 release()。',
      },
    ],
  },
  {
    id: 'F-17',
    title: 'F-17 expo/dom',
    data: [
      {
        id: 'F-17-001',
        title: '读取 IS_DOM',
        desc: '在原生页面读取 IS_DOM，核对为 false。',
      },
      {
        id: 'F-17-002',
        title: 'useDOMImperativeHandle 句柄',
        desc: '挂载组件后通过 ref 调用句柄方法，卸载后核对释放。',
      },
    ],
  },
  {
    id: 'F-18',
    title: 'F-18 expo/devtools',
    data: [
      {
        id: 'F-18-001',
        title: '切换 DevTools 日志',
        desc: '调用 setEnableLogging(true/false)，并读取连接信息。',
      },
      {
        id: 'F-18-002',
        title: '获取 DevTools 插件客户端',
        desc: '连接开发服务器 DevTools 端点，发送消息后关闭；无端点时条件不满足。',
      },
      {
        id: 'F-18-003',
        title: 'useDevToolsPluginClient Hook',
        desc: '挂载 Hook 组件，核对 null → 已连接客户端；无端点时条件不满足。',
      },
    ],
  },
  {
    id: 'F-19',
    title: 'F-19 WinterCG 全局对象',
    data: [
      {
        id: 'F-19-001',
        title: 'TextDecoder 与文本流',
        desc: '解码 UTF-8、fatal 模式，以及 TextEncoderStream/TextDecoderStream 往返。',
      },
      {
        id: 'F-19-002',
        title: 'URL 与 URLSearchParams',
        desc: '解析 URL 各字段与相对地址，核对查询参数方法。',
      },
      {
        id: 'F-19-003',
        title: 'DOMException 与 structuredClone',
        desc: '核对异常名称与代码，深拷贝 Map/Set/Date/循环引用。',
      },
      {
        id: 'F-19-004',
        title: 'FormData 方法',
        desc: '核对 append/get/getAll/has/set/delete 与迭代方法。',
      },
      {
        id: 'F-19-005',
        title: 'AbortSignal 静态方法',
        desc: '核对 AbortSignal.abort/timeout/any 的中止行为。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  registerRootComponent: 'F-01-001',
  isRunningInExpoGo: 'F-13-001',
  requireNativeModule: 'F-13-002',
  requireOptionalNativeModule: 'F-13-003',
  requireNativeView: 'F-13-004',
  installOnUIRuntime: 'F-13-005',
  registerWebModule: 'F-13-006',
  reloadAppAsync: 'F-13-007',
  fetch: 'F-13-008',
  useEvent: 'F-14-001',
  useEventListener: 'F-14-002',
  createPermissionHook: 'F-14-003',
  'EventEmitterType#addListener': 'F-15-001',
  'EventEmitterType#emit': 'F-15-002',
  'EventEmitterType#listenerCount': 'F-15-003',
  'EventEmitterType#removeListener': 'F-15-004',
  'EventEmitterType#removeAllListeners': 'F-15-005',
  'EventEmitterType#startObserving': 'F-15-006',
  'EventEmitterType#stopObserving': 'F-15-007',
  'SharedObjectType#release': 'F-15-008',
  NativeModule: 'F-16-001',
  SharedObject: 'F-16-002',
  SharedRef: 'F-16-003',
  IS_DOM: 'F-17-001',
  useDOMImperativeHandle: 'F-17-002',
  setEnableLogging: 'F-18-001',
  unstable_getConnectionInfo: 'F-18-001',
  getDevToolsPluginClientAsync: 'F-18-002',
  'DevToolsPluginClient#isConnected': 'F-18-002',
  'DevToolsPluginClient#sendMessage': 'F-18-002',
  'DevToolsPluginClient#addMessageListener': 'F-18-002',
  'DevToolsPluginClient#closeAsync': 'F-18-002',
  'DevToolsPluginClient#connectionInfo': 'F-18-002',
  useDevToolsPluginClient: 'F-18-003',
  TextDecoder: 'F-19-001',
  TextDecoderStream: 'F-19-001',
  TextEncoderStream: 'F-19-001',
  URL: 'F-19-002',
  URLSearchParams: 'F-19-002',
  DOMException: 'F-19-003',
  structuredClone: 'F-19-003',
  FormData: 'F-19-004',
  AbortSignal: 'F-19-005',
};
