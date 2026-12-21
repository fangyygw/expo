import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  useAssets: 'F-01-003',
  Asset: 'F-01-004',
  'Asset.fromMetadata': 'F-01-004',
  'Asset.fromModule': 'F-01-001',
  'Asset.fromURI': 'F-01-004',
  'Asset.loadAsync': 'F-01-002',
  'Asset#downloadAsync': 'F-01-001',
  'Asset#downloaded': 'F-01-001',
  'Asset#hash': 'F-01-001',
  'Asset#height': 'F-01-001',
  'Asset#localUri': 'F-01-001',
  'Asset#name': 'F-01-001',
  'Asset#type': 'F-01-001',
  'Asset#uri': 'F-01-001',
  'Asset#width': 'F-01-001',
};

export const expoAssetSections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 资源加载与缓存',
    data: [
      {
        id: 'F-01-001',
        title: '本地图片缓存与属性',
        desc: '验证 Asset.fromModule、8 个属性、并发 downloadAsync 去重与缓存复用。',
      },
      {
        id: 'F-01-002',
        title: '批量与多形态加载',
        desc: '覆盖 Asset.loadAsync 传入数组、单个资源 ID 与字符串 data URI。',
      },
      {
        id: 'F-01-003',
        title: 'useAssets Hook 状态流',
        desc: '验证 Hook 从 [undefined, undefined] 过渡到 [Asset[], undefined] 并预览图片。',
      },
      {
        id: 'F-01-004',
        title: '构造与工厂方法',
        desc: '覆盖 new Asset、fromURI（base64/UTF-8 与引用复用）、fromMetadata 与对象模块。',
      },
      {
        id: 'F-01-005',
        title: 'Config Plugin 预置资源',
        desc: '按平台校验预置资源（HarmonyOS rawfile/expo-assets、iOS Images.xcassets、Android res/drawable）。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验与错误恢复',
    data: [
      {
        id: 'F-02-001',
        title: '异常参数拦截与恢复',
        desc: '依次校验未注册模块 ID、不支持的 URI、非法 MD5 格式，并验证正常资源可恢复加载。',
      },
    ],
  },
];
