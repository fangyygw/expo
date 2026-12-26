import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  getLocales: 'F-01-002',
  getCalendars: 'F-01-003',
  useLocales: 'F-02-001',
  useCalendars: 'F-02-002',
  CalendarIdentifier: 'F-01-003',
  Weekday: 'F-01-003',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 地区与日历',
    data: [
      {
        id: 'F-01-001',
        title: '核对地区与日历',
        desc: '同时读取语言标签、时区和小时制。',
      },
      {
        id: 'F-01-002',
        title: '语言地区',
        desc: '读取并核对设备的语言地区。',
      },
      {
        id: 'F-01-003',
        title: '日历偏好',
        desc: '读取并核对设备的日历偏好。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 设置变化监听',
    data: [
      {
        id: 'F-02-001',
        title: '语言地区变化监听',
        desc: '切换系统设置后，核对页面上的实时语言地区。',
      },
      {
        id: 'F-02-002',
        title: '日历偏好变化监听',
        desc: '切换系统设置后，核对页面上的实时日历偏好。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-03 原有接口断言',
    data: [
      {
        id: 'F-12-001',
        title: '地区列表',
        desc: '查看所有语言标签并确认至少一项。',
      },
      {
        id: 'F-12-002',
        title: '日历记录',
        desc: '核对返回列表中存在时区和小时制偏好。',
      },
    ],
  },
];
