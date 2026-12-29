import type { CaseSection } from '../validation/SectionedCaseList';

export const videoThumbnailSections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 视频取帧',
    data: [
      {
        id: 'F-01-001',
        title: '本地视频取帧',
        desc: '对比取帧时间、压缩质量、超时长与边界参数，预览缩略图并检查尺寸与文件大小。',
      },
      {
        id: 'F-01-002',
        title: '远程视频取帧与请求头',
        desc: '使用国内 HTTPS 视频源并传入自定义 headers 提取远程缩略图，预览并校验尺寸。',
      },
      {
        id: 'F-01-003',
        title: '无效视频源错误路径',
        desc: '自动校验空路径、不存在文件、伪造非视频文件及不可达 URL 均按预期拒绝。',
      },
    ],
  },
];
