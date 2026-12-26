import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  FlipType: 'F-01-004',
  SaveFormat: 'F-02-002',
  ImageManipulator: 'F-01-002',
  ImageManipulatorContext: 'F-01-002',
  ImageRef: 'F-02-001',
  'ImageManipulatorContext#release': 'F-01-002',
  'ImageRef#release': 'F-02-001',
  'ImageManipulatorContext#rotate': 'F-01-001',
  'ImageManipulator.manipulate': 'F-01-002',
  'ImageManipulatorContext#crop': 'F-01-003',
  'ImageManipulatorContext#flip': 'F-01-004',
  'ImageManipulatorContext#resize': 'F-01-005',
  'ImageManipulatorContext#reset': 'F-01-006',
  'ImageManipulatorContext#extent': 'F-01-007',
  useImageManipulator: 'F-01-008',
  'ImageManipulatorContext#renderAsync': 'F-02-001',
  'ImageRef#saveAsync': 'F-02-002',
  manipulateAsync: 'F-02-003',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 加载与变换',
    data: [
      {
        id: 'F-01-001',
        title: '旋转图片',
        desc: '分两步缩放和旋转，分别核对 30×20、20×30 的尺寸及颜色方向。',
      },
      {
        id: 'F-01-002',
        title: '创建图片处理上下文',
        desc: '用内置 PNG 创建处理上下文，渲染原图并核对尺寸。',
      },
      {
        id: 'F-01-003',
        title: '裁剪图片',
        desc: '截取原图左上角，观察预览是否只保留 80×48 的选区。',
      },
      {
        id: 'F-01-004',
        title: '水平翻转',
        desc: '水平翻转内置图片，对比左右颜色是否互换、尺寸是否保持。',
      },
      {
        id: 'F-01-005',
        title: '缩放图片',
        desc: '只把宽度设为 80，核对高度是否按比例缩到 48。',
      },
      {
        id: 'F-01-006',
        title: '重置排队的变换',
        desc: '排队缩放和旋转后重置，确认仍能预览原图和原尺寸。',
      },
      {
        id: 'F-01-007',
        title: '调整画布范围',
        desc: '在 Web 扩展画布到 200×120，观察原图位置和补出的留白。',
      },
      {
        id: 'F-01-008',
        title: '图片处理 Hook',
        desc: '用 Hook 加载样本并水平翻转，核对预览和原图尺寸。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 渲染与保存',
    data: [
      {
        id: 'F-02-001',
        title: '渲染排队的变换',
        desc: '排队旋转后渲染图片引用，检查宽高、引用类型和预览。',
      },
      {
        id: 'F-02-002',
        title: '保存 PNG 并返回 Base64',
        desc: '把渲染结果保存为 PNG，检查缓存路径、Base64 和预览。',
      },
      {
        id: 'F-02-003',
        title: '用兼容方法旋转并保存',
        desc: '用兼容接口旋转并保存 PNG，核对 96×160 的结果和 Base64。',
      },
    ],
  },
];
