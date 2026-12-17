import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 任务可用性与全局登记',
    data: [
      { id: 'F-01-001', title: '检查已知与未知任务', desc: '入口定义的后台任务为 true，虚构任务为 false。' },
      { id: 'F-01-002', title: '验证全局任务定义', desc: '模块顶层已经执行 defineTask，读取已定义状态且任务无需注册。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 任务注册数据与注销',
    data: [
      { id: 'F-02-001', title: '枚举已注册任务', desc: '仅找到一条对应专用测试任务记录。' },
      { id: 'F-02-002', title: '读取任务注册参数', desc: '已登记配置回读 minimumInterval 120。' },
      { id: 'F-02-003', title: '区分已注册和未知标识', desc: '已注册测试任务为 true，未知的任务为 false。' },
      { id: 'F-02-004', title: '注销单个测试任务', desc: '注销后返回未注册，不影响其它手动任务。' },
      { id: 'F-02-005', title: '清理独立的测试任务清单', desc: '只在任务清单仅包含本用例任务时执行。注销后清单为空。' },
    ],
  },
  {
    id: 'F-11',
    title: 'F-11 系统后台调度',
    data: [
      { id: 'F-11-001', title: '后台工作和定时获取', desc: '注册本示例的任务，核对系统调度、事件时间和取消结果。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 原生能力',
    data: [
      { id: 'F-12-001', title: '检查后台任务管理能力', desc: '返回布尔值。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'isAvailableAsync': 'F-12-001',
  'isTaskDefined': 'F-01-001',
  'defineTask': 'F-01-002',
  'getRegisteredTasksAsync': 'F-02-001',
  'getTaskOptionsAsync': 'F-02-002',
  'isTaskRegisteredAsync': 'F-02-003',
  'unregisterTaskAsync': 'F-02-004',
  'unregisterAllTasksAsync': 'F-02-005',
};
