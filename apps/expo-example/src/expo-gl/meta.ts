import type { ModuleMeta } from '../registry';

export default {
  id: 'expo-gl',
  title: 'WebGL 图形',
  packageName: 'expo-gl',
  category: 'UI组件与图形',
  summary: '验证 GLView 上下文创建、WebGL 着色器渲染、readPixels 像素校验、takeSnapshotAsync 截图预览、离屏上下文及 worklet/生命周期清理。',
  order: 13,
} satisfies ModuleMeta;
