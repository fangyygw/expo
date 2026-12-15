import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-dev-launcher"
        entries={[
          ['F-11-001', '连接指定的 Metro 服务', '在开发构建中检查启动器、历史记录和项目切换。'],
        ]}
      />
      <CaseList moduleId="expo-dev-launcher" />
    </>
  );
}
