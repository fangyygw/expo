import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-camera"
        entries={[
          ['F-11-001', '拍照引用和扫码', '捕获 PictureRef、另存、释放、检查扫码回调和清理。'],
        ]}
      />
      <CaseList moduleId="expo-camera" />
    </>
  );
}
