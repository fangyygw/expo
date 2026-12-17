import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  'DomWebViewRef#injectJavaScript': 'F-02-001',
  'DomWebViewRef#reload': 'F-02-002',
  'DomWebViewRef#scrollTo': 'F-02-003',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 容器与消息',
    data: [
      {
        id: 'F-01-001',
        title: '验证 Web 容器注册',
        desc: '检查 Web 视图的内容源、消息通道和脚本接口注册。',
      },
      {
        id: 'F-01-002',
        title: '加载内置页面与消息',
        desc: '用 DomWebView 渲染内置页面，核对来自 Web 的消息。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 视图 Ref 方法',
    data: [
      {
        id: 'F-02-001',
        title: '执行脚本并回传',
        desc: '运行固定脚本改变网页标题，核对回传消息。',
      },
      {
        id: 'F-02-002',
        title: '重载内置网页',
        desc: '重载当前网页，对比重载前后页面就绪消息计数。',
      },
      {
        id: 'F-02-003',
        title: '滚动到目标区域',
        desc: '调用 scrollTo 滚动内置长页，在预览中找到目标。',
      },
    ],
  },
];
