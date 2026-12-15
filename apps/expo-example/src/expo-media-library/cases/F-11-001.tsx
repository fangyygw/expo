import { Asset as BundledAsset } from 'expo-asset';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Image } from 'expo-image';
import { DataCase } from '../../validation/dataCases';
const sample = require('../../../assets/image/sample.png');
export default function PhotoCheck() {
  return (
    <DataCase
      name="媒体库图片回读"
      detail="确认保存下面的样例图片。只对刚保存的这张照片操作，最后确认系统删除提示。收藏写入要求 API 26。"
      preview={<Image source={sample} style={{ width: 160, height: 96 }} />}
      request={() => requestPermissionsAsync()}
      execute={async (note) => {
        const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
        if (!localUri) throw new Error('样例资源不可读');
        const item = await Asset.create(localUri);
        note('已保存示例图片');
        try {
          const size = await item.getShape();
          if (size?.width !== 160 || size.height !== 96) throw new Error('尺寸不符');
          note('160 × 96，元数据字段数 ' + Object.keys(await item.getExif()).length);
          await item.setFavorite(true);
          if (!(await item.getFavorite())) throw new Error('设置收藏没有生效');
          await item.setFavorite(false);
          if (await item.getFavorite()) throw new Error('取消收藏没有生效');
          note('收藏往返通过');
        } finally {
          await item.delete();
          note('已完成系统删除操作');
        }
        return '图片尺寸、元数据读取和收藏回读均通过。';
      }}
    />
  );
}
