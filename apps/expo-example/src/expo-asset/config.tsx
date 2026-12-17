import type { CaseSection } from '../validation/SectionedCaseList';

export const expoAssetSections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 资源加载与缓存',
    data: [
      {
        id: 'F-01-001',
        title: '本地图片缓存',
        desc: '切换两张内置 PNG，核对重复下载是否复用缓存路径。',
      },
      {
        id: 'F-01-002',
        title: '批量加载图片',
        desc: '改变两张图片的传入顺序，核对返回顺序并预览缓存图片。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验',
    data: [
      {
        id: 'F-02-001',
        title: '未注册资源与恢复',
        desc: '检查无效资源 ID 的错误，再调用合法资源确认可以继续加载。',
      },
    ],
  },
];
