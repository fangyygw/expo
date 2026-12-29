import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { LivePhotoAsset } from 'expo-live-photo';
import * as MediaLibrary from 'expo-media-library';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import altPhotoAsset from '../../assets/app-icon.png';
import samplePhotoAsset from '../../assets/image/sample.png';
import sampleVideoAsset from '../../assets/live-photo/video.mp4';
import { CaseConditionError } from '../registry';

export type HarmonyLivePhotoNativeModule = {
  isAvailable?: () => boolean;
};

export type LivePhotoSampleVariant = 'default' | 'alt' | 'special' | 'absPath';

export type LivePhotoEventCounts = {
  onLoadStart: number;
  onPreviewPhotoLoad: number;
  onLoadComplete: number;
  onLoadError: number;
  onPlaybackStart: number;
  onPlaybackStop: number;
};

export const INITIAL_EVENT_COUNTS: LivePhotoEventCounts = {
  onLoadStart: 0,
  onPreviewPhotoLoad: 0,
  onLoadComplete: 0,
  onLoadError: 0,
  onPlaybackStart: 0,
  onPlaybackStop: 0,
};

export function getLivePhotoNativeModule(): HarmonyLivePhotoNativeModule | null {
  return requireOptionalNativeModule<HarmonyLivePhotoNativeModule>('ExpoLivePhoto');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function ensureJpegPhoto(localUri: string, cacheName: string): Promise<string> {
  const dir = new Directory(Paths.cache, 'expo-live-photo-example');
  dir.create({ idempotent: true });
  const target = new File(dir, cacheName);
  if (target.exists) {
    return target.uri;
  }

  try {
    const context = ImageManipulator.manipulate(localUri);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
    rendered.release();
    context.release();
    const sourceFile = new File(saved.uri);
    try {
      sourceFile.copy(target);
    } finally {
      try {
        if (sourceFile.exists) sourceFile.delete();
      } catch {
        // Ignore cleanup failure for intermediate JPEG output.
      }
    }
    return target.uri;
  } catch {
    return localUri;
  }
}

function fileUriToAbsPath(uri: string): string {
  if (uri.startsWith('/')) {
    return uri;
  }
  const stripped = uri.replace(/^file:\/\/[^/]*/, '');
  try {
    return decodeURIComponent(stripped);
  } catch {
    return stripped;
  }
}

const IOS_LIVE_PHOTO_CONDITION =
  'iOS PHLivePhoto 要求照片与视频包含匹配的 Apple ContentIdentifier 元数据，请先在系统相册保存至少一张实况照片并授予相册权限。';

export async function prepareLivePhotoSample(
  variant: LivePhotoSampleVariant = 'default'
): Promise<LivePhotoAsset> {
  if (Platform.OS === 'ios') {
    const permission = await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) {
      throw new CaseConditionError(IOS_LIVE_PHOTO_CONDITION);
    }
    const assets = await new MediaLibrary.Query()
      .eq(MediaLibrary.AssetField.MEDIA_TYPE, MediaLibrary.MediaType.IMAGE)
      .orderBy({ key: MediaLibrary.AssetField.CREATION_TIME, ascending: false })
      .exe();
    for (const asset of assets) {
      try {
        const subtypes = await asset.getMediaSubtypes();
        if (!subtypes.includes(MediaLibrary.MediaSubtype.LIVE_PHOTO)) {
          continue;
        }
        const [photoUri, pairedVideoUri] = await Promise.all([
          asset.getUri(),
          asset.getLivePhotoVideoUri(),
        ]);
        if (photoUri && pairedVideoUri) {
          return { photoUri, pairedVideoUri };
        }
      } catch {
        continue;
      }
    }
    throw new CaseConditionError(IOS_LIVE_PHOTO_CONDITION);
  }

  const photoModule = variant === 'alt' ? altPhotoAsset : samplePhotoAsset;
  const [photo, video] = await Asset.loadAsync([photoModule, sampleVideoAsset]);
  if (!photo?.localUri || !video?.localUri) {
    throw new Error('内置样例尚未准备到应用沙箱目录。');
  }

  const jpgUri = await ensureJpegPhoto(
    photo.localUri,
    variant === 'alt' ? 'sample-alt.jpg' : 'sample-default.jpg'
  );

  if (variant === 'special') {
    const dir = new Directory(Paths.cache, 'expo-live-photo-example');
    dir.create({ idempotent: true });
    const specialImage = new File(dir, '实况 照片 100% #.jpg');
    const specialVideo = new File(dir, '实况 视频 100% #.mp4');
    if (specialImage.exists) specialImage.delete();
    if (specialVideo.exists) specialVideo.delete();
    new File(jpgUri).copy(specialImage);
    new File(video.localUri).copy(specialVideo);
    return {
      photoUri: specialImage.uri,
      pairedVideoUri: specialVideo.uri,
    };
  }

  if (variant === 'absPath') {
    return {
      photoUri: fileUriToAbsPath(jpgUri),
      pairedVideoUri: fileUriToAbsPath(video.localUri),
    };
  }

  return {
    photoUri: jpgUri,
    pairedVideoUri: video.localUri,
  };
}
