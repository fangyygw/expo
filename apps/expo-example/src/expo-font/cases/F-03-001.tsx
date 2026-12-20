import AntDesign from '@expo/vector-icons/AntDesign';
import * as Font from 'expo-font';
import { File } from 'expo-file-system';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { bundledFamily, fontSource } from '../fixtures';

const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const codePoint = AntDesign.glyphMap.experiment;
const glyph = typeof codePoint === 'number' ? String.fromCodePoint(codePoint) : codePoint;

async function render(text: string, options: Font.RenderToImageOptions) {
  const result = await Font.renderToImageAsync(text, options);
  if (!result.uri.startsWith('file://')) throw new Error(`无效文件 URI：${result.uri}`);
  const png = new File(result.uri);
  try {
    const bytes = await png.bytes();
    if (bytes.byteLength < 33 || !pngSignature.every((value, index) => bytes[index] === value)) {
      throw new Error('输出文件缺少有效的 PNG 文件头。');
    }
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (header.getUint32(8) !== 13 || header.getUint32(12) !== 0x49484452) {
      throw new Error('PNG 缺少有效的 IHDR 数据块。');
    }
    const width = header.getUint32(16);
    const height = header.getUint32(20);
    if (![result.width, result.height, result.scale].every(value => Number.isFinite(value) && value > 0)
      || !width || !height
      || Math.abs(width - result.width * result.scale) > 1
      || Math.abs(height - result.height * result.scale) > 1) {
      throw new Error(`PNG 尺寸 ${width}×${height} 与返回值 ${result.width}×${result.height} dp 不匹配。`);
    }
    return { width, height };
  } finally {
    png.delete();
  }
}

export async function execute() {
  const small = await render('Expo Font', { size: 24 });
  const large = await render('Expo Font', { size: 48 });
  if (large.width <= small.width) throw new Error(`宽度没有增加：${small.width} → ${large.width}`);
  const styled = await render(glyph, {
    fontFamily: bundledFamily,
    size: 36,
    lineHeight: 48,
    color: '#D70015',
  });
  const spacedFamily = 'Expo Font Spaced';
  await Font.loadAsync(spacedFamily, fontSource);
  let spaced: { width: number; height: number };
  try {
    spaced = await render(glyph, {
      fontFamily: spacedFamily,
      size: 36,
      color: '#1D4ED8',
    });
  } finally {
    await Font.unloadAsync(spacedFamily).catch(() => {});
  }
  return `PNG 宽度：${small.width} px → ${large.width} px，自定义样式 ${styled.width}×${styled.height} px，含空格字体名 ${spaced.width}×${spaced.height} px。`;
}

export default function FontPngCase() {
  return <FontCase spec={fontCases['F-03-001']} execute={execute} />;
}
