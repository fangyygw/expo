import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 原生启动器模块',
    data: [
      {
        id: 'F-01-001',
        title: '原生模块注册与非法地址保护',
        desc: '调用原生 ExpoDevLauncher.loadApp("not a valid url") 验证拒绝非法地址且不跳转。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 开发服务器连接',
    data: [
      {
        id: 'F-02-001',
        title: '连接指定的 Metro 开发服务器',
        desc: '通过原生 ExpoDevLauncher.loadApp 验证非法地址拦截与受信任 Metro 服务切换。',
      },
    ],
  },
];
