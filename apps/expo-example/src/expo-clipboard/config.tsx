import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  hasStringAsync: 'F-01-001',
  setStringAsync: 'F-01-002',
  getStringAsync: 'F-01-003',
  setUrlAsync: 'F-01-004',
  getUrlAsync: 'F-01-005',
  hasUrlAsync: 'F-01-006',
  setImageAsync: 'F-02-001',
  getImageAsync: 'F-02-002',
  hasImageAsync: 'F-02-003',
  addClipboardListener: 'F-03-001',
  removeClipboardListener: 'F-03-002',
  'Subscription#remove': 'F-03-003',
  ClipboardPasteButton: 'F-02-004',
  isPasteButtonAvailable: 'F-02-004',
  ContentType: 'F-03-001',
  StringFormat: 'F-01-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 文本与 URL',
    data: [
      {
        id: 'F-01-001',
        title: '检查文本是否存在',
        desc: '分别复制测试文本和图片，比较剪贴板是否包含文本。',
      },
      {
        id: 'F-01-002',
        title: '复制纯文本或 HTML',
        desc: '分别写入纯文本和 HTML 样本，回读核对内容与格式。',
      },
      {
        id: 'F-01-003',
        title: '读取纯文本或 HTML',
        desc: '先写入对应的测试样本，再分别按纯文本和 HTML 格式读取。',
      },
      {
        id: 'F-01-004',
        title: '写入 URL 类型',
        desc: '在 iOS 写入测试 URL，回读核对地址是否一致。',
      },
      {
        id: 'F-01-005',
        title: '读取 URL 类型',
        desc: '在 iOS 读取剪贴板 URL，对比已有地址和无 URL 两种结果。',
      },
      {
        id: 'F-01-006',
        title: '检测 URL 类型',
        desc: '在 iOS 分别复制 URL 和纯文本，比较 URL 类型检测结果。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 图像与粘贴按钮',
    data: [
      {
        id: 'F-02-001',
        title: '复制内置 PNG',
        desc: '把内置 PNG 写入剪贴板，回读并预览 160×96 的图片。',
      },
      {
        id: 'F-02-002',
        title: '读取 PNG 或 JPEG',
        desc: '对同一张测试图片分别按 PNG 和 JPEG 读取，核对预览和尺寸。',
      },
      {
        id: 'F-02-003',
        title: '检查剪贴板是否含图片',
        desc: '分别复制测试图片和文本，比较剪贴板是否包含图片。',
      },
      {
        id: 'F-02-004',
        title: '系统粘贴按钮',
        desc: '在支持的 iOS 上使用系统粘贴按钮，观察文本或图片回调。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 剪贴板事件',
    data: [
      {
        id: 'F-03-001',
        title: '订阅剪贴板事件',
        desc: '开始监听后写入测试文本，查看收到的剪贴板内容类型。',
      },
      {
        id: 'F-03-002',
        title: '调用兼容退订方法',
        desc: '用兼容接口退订后写入测试文本，核对旧监听不再接收事件。',
      },
      {
        id: 'F-03-003',
        title: '调用订阅对象 remove',
        desc: '对订阅对象调用 remove() 后再写入，核对新旧监听的事件差异。',
      },
    ],
  },
];
