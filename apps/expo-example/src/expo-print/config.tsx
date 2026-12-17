import type { CaseSection } from '../validation/SectionedCaseList';

export const printSections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 PDF 生成',
    data: [
      {
        id: 'F-01-001',
        title: '生成 PDF 并校验文件',
        desc: '分别生成纵向和横向 PDF，核对文件大小及横向 PDF 的 Base64。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 系统打印',
    data: [
      {
        id: 'F-02-001',
        title: '打开打印面板',
        desc: '打开系统打印面板，确认能看到测试文档，再取消并返回用例页。',
      },
      {
        id: 'F-02-002',
        title: '选择打印机',
        desc: '在 iOS 上选择一台打印机，返回后核对名称和连接地址。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 方向常量',
    data: [
      {
        id: 'F-03-001',
        title: '读取方向常量',
        desc: '一起读取纵向和横向设置，核对结果里同时有 portrait 和 landscape。',
      },
      {
        id: 'F-03-002',
        title: '纵向方向值',
        desc: '只读取纵向设置，核对执行结果是否显示 portrait。',
      },
      {
        id: 'F-03-003',
        title: '横向方向值',
        desc: '只读取横向设置，核对执行结果是否显示 landscape。',
      },
    ],
  },
];
