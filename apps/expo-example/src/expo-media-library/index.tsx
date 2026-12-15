import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-media-library"
        entries={[
          ['F-11-001', '媒体尺寸和收藏', '通过系统对话框保存内置图片，检查尺寸、EXIF 和收藏状态。'],
        ]}
      />
      <CaseList moduleId="expo-media-library" />
    </>
  );
}
