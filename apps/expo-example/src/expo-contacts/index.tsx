import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-contacts"
        entries={[
          [
            'F-11-001',
            '联系人字段和子项',
            '用临时联系人验证创建、重读、修改地址、删除号码与清理。',
          ],
        ]}
      />
      <CaseList moduleId="expo-contacts" />
    </>
  );
}
