import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 语音引擎与音色查询',
    data: [
      {
        id: 'F-01-001',
        title: '引擎状态、最大长度与音色枚举',
        desc: '校验 isSpeakingAsync、maxSpeechInputLength 与 VoiceQuality 枚举。',
      },
      {
        id: 'F-01-002',
        title: '查询系统可用音色列表',
        desc: '调用 getAvailableVoicesAsync 并核对音色字段结构。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 语音播报、停止与平台控制',
    data: [
      {
        id: 'F-02-001',
        title: '播报队列中断与停止回调',
        desc: '发起低音量播报后调用 stop()，核对停止回调与状态复位。',
      },
      {
        id: 'F-02-002',
        title: '语音播报完成与听感核验',
        desc: '支持选择语速播报短句，确认起止回调正常后人工核对听感。',
      },
      {
        id: 'F-02-003',
        title: '暂停与恢复播报平台能力',
        desc: 'iOS/Web 验证真实 pause/resume；Android/HarmonyOS 核对 UnavailabilityError。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isSpeakingAsync: 'F-01-001',
  maxSpeechInputLength: 'F-01-001',
  VoiceQuality: 'F-01-001',
  getAvailableVoicesAsync: 'F-01-002',
  speak: 'F-02-001',
  stop: 'F-02-001',
  pause: 'F-02-003',
  resume: 'F-02-003',
};
