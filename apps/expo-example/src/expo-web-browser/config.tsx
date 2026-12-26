import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  openBrowserAsync: 'F-01-001',
  dismissBrowser: 'F-01-002',
  openAuthSessionAsync: 'F-02-001',
  dismissAuthSession: 'F-02-002',
  maybeCompleteAuthSession: 'F-02-003',
  getCustomTabsSupportingBrowsersAsync: 'F-03-001',
  warmUpAsync: 'F-03-002',
  mayInitWithUrlAsync: 'F-03-003',
  coolDownAsync: 'F-03-004',
  WebBrowserPresentationStyle: 'F-01-001',
  WebBrowserResultType: 'F-01-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 浏览器打开与关闭',
    data: [
      {
        id: 'F-01-001',
        title: '打开网页并观察返回',
        desc: '打开示例网页并返回，再检查无效协议是否会被拒绝。',
      },
      {
        id: 'F-01-002',
        title: '关闭应用内浏览器',
        desc: '在 iOS 打开应用内浏览器，观察定时关闭后是否返回 Demo。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 认证会话',
    data: [
      {
        id: 'F-02-001',
        title: '打开测试认证会话',
        desc: '用测试 HTTPS 页面发起会话，观察回跳成功或手动取消的结果。',
      },
      {
        id: 'F-02-002',
        title: '结束测试认证会话',
        desc: '打开测试认证会话后主动结束，核对是否返回 dismiss。',
      },
      {
        id: 'F-02-003',
        title: '检查 Web 回调完成状态',
        desc: '在 Web 的测试回调页完成会话，核对是否返回 success。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 Android 自定义标签页',
    data: [
      {
        id: 'F-03-001',
        title: '列出自定义标签页浏览器',
        desc: '在 Android 查询支持自定义标签页的浏览器，查看包名和默认值。',
      },
      {
        id: 'F-03-002',
        title: '预热自定义标签页',
        desc: '在 Android 预热默认浏览器服务，核对包名后释放连接。',
      },
      {
        id: 'F-03-003',
        title: '预初始化测试网页',
        desc: '在 Android 提交示例 URL 预初始化，检查服务包名并解除绑定。',
      },
      {
        id: 'F-03-004',
        title: '解除浏览器预热绑定',
        desc: '在 Android 先预热浏览器，再按包名断开并核对返回值。',
      },
    ],
  },
];
