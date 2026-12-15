import type { ModuleMeta } from '../registry';

export default {
  id: 'expo-media-library',
  title: '媒体库',
  packageName: 'expo-media-library',
  category: '多媒体与视图',
  summary:
    '通过系统对话框保存内置图片，检查尺寸、EXIF 和收藏状态。系统可能再次提示删除本次保存的图片。',
  order: 125,
} satisfies ModuleMeta;
