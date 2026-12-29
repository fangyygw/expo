import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 电池和省电状态',
    data: [
      { id: 'F-01-001', title: '读取电源快照', desc: '电量有效；电池状态属于枚举；省电模式为布尔值。' },
      { id: 'F-01-002', title: '读取省电模式', desc: '返回当前省电模式的布尔状态。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 事件与退订',
    data: [
      { id: 'F-02-001', title: '等待省电模式事件', desc: '收到省电模式回调，布尔状态与即时读取匹配。' },
      { id: 'F-02-002', title: '验证电池事件退订', desc: '对照监听收到充电事件，已退订监听回调数为 0。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 状态 Hooks',
    data: [
      { id: 'F-03-001', title: '核对电量 Hook', desc: 'Hook 读数与同一时段的电量查询一致。' },
      { id: 'F-03-002', title: '核对充电状态 Hook', desc: 'Hook 状态与同一时段的充电状态查询一致。' },
      { id: 'F-03-003', title: '核对省电模式 Hook', desc: 'Hook 返回布尔值且与同一时段的省电模式查询一致。' },
      { id: 'F-03-004', title: '核对电源状态 Hook', desc: 'Hook 的电量、充电状态和省电开关均与即时读取一致。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 电池服务方法',
    data: [
      { id: 'F-04-001', title: '检查电池服务', desc: '返回布尔值；原生移动端支持电池服务，Web 按浏览器支持返回。' },
      { id: 'F-04-002', title: '读取电量比例', desc: '返回 0 到 1 的小数；未知电量为 -1。' },
      { id: 'F-04-003', title: '读取充电状态', desc: '返回有效的 BatteryState 枚举值；不支持电池 API 的浏览器返回 UNKNOWN。' },
      { id: 'F-04-004', title: '查询电池优化', desc: 'Android 返回对当前应用的电池优化布尔值；非 Android 报条件不满足。' },
      { id: 'F-04-005', title: '等待电量事件', desc: '收到符合约定的电量比例并与即时读数相符。' },
      { id: 'F-04-006', title: '等待充电状态事件', desc: '收到新充电状态，回调与即时读取匹配。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'BatteryState': 'F-04-003',
  'getPowerStateAsync': 'F-01-001',
  'isLowPowerModeEnabledAsync': 'F-01-002',
  'isAvailableAsync': 'F-04-001',
  'getBatteryLevelAsync': 'F-04-002',
  'getBatteryStateAsync': 'F-04-003',
  'isBatteryOptimizationEnabledAsync': 'F-04-004',
  'useBatteryLevel': 'F-03-001',
  'useBatteryState': 'F-03-002',
  'useLowPowerMode': 'F-03-003',
  'usePowerState': 'F-03-004',
  'addBatteryLevelListener': 'F-04-005',
  'addBatteryStateListener': 'F-04-006',
  'addLowPowerModeListener': 'F-02-001',
  'Subscription#remove': 'F-02-002',
};
