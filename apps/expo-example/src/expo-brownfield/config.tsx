import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 跨宿主共享状态与 Hook',
    data: [
      {
        id: 'F-01-001',
        title: '共享状态读写、变更监听与删除清理',
        desc: '测试 setSharedStateValue、getSharedStateValue、addSharedStateListener 与 deleteSharedState。',
      },
      {
        id: 'F-01-002',
        title: 'useSharedState 响应式状态与函数式更新',
        desc: '验证初始值写入、直接赋值、函数式更新与卸载清理。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 原生消息通道与返回控制',
    data: [
      {
        id: 'F-02-001',
        title: '原生消息订阅计数、注销与发送契约',
        desc: '校验 addMessageListener、getMessageListenerCount、removeMessageListener、removeAllMessageListeners 与 sendMessage。',
      },
      {
        id: 'F-02-002',
        title: '原生返回开关与 popToNative 宿主退出保护',
        desc: '验证 setNativeBackEnabled 切换；独立应用默认不调用 popToNative 退出容器。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  setSharedStateValue: 'F-01-001',
  getSharedStateValue: 'F-01-001',
  addSharedStateListener: 'F-01-001',
  deleteSharedState: 'F-01-001',
  useSharedState: 'F-01-002',
  addMessageListener: 'F-02-001',
  removeMessageListener: 'F-02-001',
  removeAllMessageListeners: 'F-02-001',
  getMessageListenerCount: 'F-02-001',
  sendMessage: 'F-02-001',
  setNativeBackEnabled: 'F-02-002',
  popToNative: 'F-02-002',
};
