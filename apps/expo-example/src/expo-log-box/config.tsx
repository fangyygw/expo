import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  withoutANSIColorStyles: 'F-01-001',
  parseWebBuildErrors: 'F-01-001',
  isEnabled: 'F-01-002',
  addMessageListener: 'F-01-002',
  show: 'F-02-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 日志工具与诊断开关',
    data: [
      {
        id: 'F-01-001',
        title: '验证 ANSI 清理与错误解析工具',
        desc: '调用 withoutANSIColorStyles、parseWebBuildErrors 与 setupLogBox，核对文本清洗与幂等行为。',
      },
      {
        id: 'F-01-002',
        title: '诊断开关与消息监听生命周期',
        desc: '检查 diagnostics.isEnabled 与 addMessageListener 的订阅及移除；非伴生平台显示条件不满足。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 诊断展示与回归断言',
    data: [
      {
        id: 'F-02-001',
        title: '诊断消息校验与展示',
        desc: '校验空消息拦截（ERR_LOGBOX_MESSAGE），并可手动触发诊断消息弹窗。',
      },
      {
        id: 'F-12-001',
        title: '多段日志颜色与原始对象断言',
        desc: '复测 ANSI 颜色转义清理并保留中文、换行和非文本对象引用。',
      },
    ],
  },
];
