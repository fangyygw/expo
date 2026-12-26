import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  isAvailable: 'F-01-001',
  getRecentApps: 'F-01-001',
  loadApp: 'F-11-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 启动器状态与隔离',
    data: [
      {
        id: 'F-01-001',
        title: '检查启动器可用性与普通包隔离',
        desc: '普通包调用 getRecentApps() 应拒绝 ERR_DEV_CLIENT_DISABLED；开发包返回服务器列表。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 开发服务器连接',
    data: [
      {
        id: 'F-11-001',
        title: '连接指定的 Metro 服务',
        desc: '在开发构建中检查启动器、历史记录和项目切换。',
      },
    ],
  },
];
