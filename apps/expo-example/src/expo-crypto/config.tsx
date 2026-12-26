import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  digestStringAsync: 'F-01-001',
  getRandomBytesAsync: 'F-01-002',
  digest: 'F-01-004',
  getRandomBytes: 'F-01-005',
  getRandomValues: 'F-01-006',
  randomUUID: 'F-01-007',
  'AESEncryptionKey.generate': 'F-02-001',
  'AESEncryptionKey.import': 'F-02-002',
  'AESEncryptionKey#bytes': 'F-02-003',
  'AESEncryptionKey#encoded': 'F-02-004',
  aesEncryptAsync: 'F-03-001',
  aesDecryptAsync: 'F-03-002',
  'AESSealedData.fromCombined': 'F-04-001',
  'AESSealedData.fromParts': 'F-04-002',
  'AESSealedData#ciphertext': 'F-04-003',
  'AESSealedData#combined': 'F-04-004',
  'AESSealedData#iv': 'F-04-005',
  'AESSealedData#tag': 'F-04-006',
  AESKeySize: 'F-02-001',
  CryptoDigestAlgorithm: 'F-01-001',
  CryptoEncoding: 'F-01-001',
  AESEncryptionKey: 'F-02-001',
  AESSealedData: 'F-04-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 摘要、随机数与原有往返',
    data: [
      {
        id: 'F-01-001',
        title: 'SHA-256 标准向量',
        desc: '对固定字符串 abc 求摘要，核对标准十六进制值。',
      },
      {
        id: 'F-01-002',
        title: '异步随机字节与边界',
        desc: '请求 1024 字节并检查负数输入是否被拒绝。',
      },
      {
        id: 'F-01-003',
        title: 'AES-GCM 往返',
        desc: '用临时密钥加密，再核对恢复的四个原始字节。',
      },
      {
        id: 'F-01-004',
        title: '计算二进制 SHA-256',
        desc: '用 abc 的三个二进制字节计算摘要，与标准向量比较。',
      },
      {
        id: 'F-01-005',
        title: '读取同步随机字节',
        desc: '同步请求 32 字节，核对返回类型和长度。',
      },
      {
        id: 'F-01-006',
        title: '原地写入随机值',
        desc: '填充 32 字节数组，并确认返回同一个引用。',
      },
      {
        id: 'F-01-007',
        title: '生成 UUID v4',
        desc: '生成并检查 UUID 的格式、版本与变体。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 AES 密钥',
    data: [
      {
        id: 'F-02-001',
        title: '生成指定长度的 AES 密钥',
        desc: '生成 128 位和 256 位临时密钥，检查 size。',
      },
      {
        id: 'F-02-002',
        title: '导入字节和十六进制密钥',
        desc: '以两种格式导入相同的公开样本，核对位数和导出值。',
      },
      {
        id: 'F-02-003',
        title: '读取密钥字节',
        desc: '导出公开样本密钥，逐字节核对 0 到 15。',
      },
      {
        id: 'F-02-004',
        title: '读取编码后的密钥',
        desc: '分别导出 hex 与 Base64，逐字核对固定样本。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 AES 加解密',
    data: [
      {
        id: 'F-03-001',
        title: '加密内置字节',
        desc: '加密四个字节，检查密文、IV 与认证标签的长度。',
      },
      {
        id: 'F-03-002',
        title: '解密为字节与 Base64',
        desc: '解密同一个测试封装并核对两种返回格式。',
      },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 AES 封装数据',
    data: [
      {
        id: 'F-04-001',
        title: '解析合并的封装数据',
        desc: '将 31 字节按 12、3、16 拆分，并核对原样返回。',
      },
      {
        id: 'F-04-002',
        title: '从分段字节构建封装',
        desc: '用单独标签与已附标签两种方式构建，比较字节结果。',
      },
      {
        id: 'F-04-003',
        title: '读取密文与附加标签',
        desc: '比较返回密文本体与 includeTag=true 的长度。',
      },
      {
        id: 'F-04-004',
        title: '读取合并封装数据',
        desc: '输出合并字节和 Base64，核对 IV、密文和标签的拼接顺序。',
      },
      {
        id: 'F-04-005',
        title: '读取 IV',
        desc: '读取封装中的 12 字节 IV，并核对 Base64。',
      },
      {
        id: 'F-04-006',
        title: '读取认证标签',
        desc: '读取封装末尾的 16 字节标签，并核对 Base64。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-05 原有接口断言',
    data: [
      {
        id: 'F-12-001',
        title: 'UUID 格式',
        desc: '生成 UUID 并校验版本位和变体。',
      },
      {
        id: 'F-12-002',
        title: 'SHA-256 固定输入',
        desc: '将 abc 的摘要与固定向量完整匹配。',
      },
      {
        id: 'F-12-003',
        title: '原地填充',
        desc: '比较随机接口与传入数组是否为同一引用。',
      },
      {
        id: 'F-12-004',
        title: '同步请求 32 字节',
        desc: '复测同步接口的返回长度。',
      },
      {
        id: 'F-12-005',
        title: '同步负长度',
        desc: '传入 -1 并检查同步异常。',
      },
      {
        id: 'F-12-006',
        title: '异步请求 32 字节',
        desc: '复测异步接口的返回长度。',
      },
      {
        id: 'F-12-007',
        title: '异步负长度',
        desc: '传入 -1 并检查 Promise 的拒绝结果。',
      },
      {
        id: 'F-12-008',
        title: 'AES-GCM 本地往返',
        desc: '复测临时密钥加解密，核对四个样本字节。',
      },
    ],
  },
];
