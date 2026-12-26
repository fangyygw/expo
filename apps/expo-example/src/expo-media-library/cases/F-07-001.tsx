import { useState } from 'react';
import { Text } from 'react-native';
import * as RootMedia from 'expo-media-library';
import * as NextMedia from 'expo-media-library/next';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'expo-media-library/next 与根入口导出一致，AssetField / MediaType / MediaSubtype / PermissionStatus 枚举完整，new Album(id) 保留非空 ID 且空白 ID 会被拒绝或查询失败/为空。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    const logs: string[] = [];
    const sharedExports = [
      'Asset',
      'Album',
      'Query',
      'AssetField',
      'MediaType',
      'MediaSubtype',
      'PermissionStatus',
      'getPermissionsAsync',
      'requestPermissionsAsync',
      'usePermissions',
      'presentPermissionsPicker',
      'addListener',
      'removeAllListeners',
    ] as const;

    for (const key of sharedExports) {
      assertResult(
        RootMedia[key] === NextMedia[key],
        `根入口与 ./next 导出不一致：${key}`
      );
    }
    logs.push(`导出一致性：${sharedExports.length} 项根入口与 ./next 引用完全一致`);

    const assetFields: Record<string, string> = {
      CREATION_TIME: 'creationTime',
      MODIFICATION_TIME: 'modificationTime',
      MEDIA_TYPE: 'mediaType',
      WIDTH: 'width',
      HEIGHT: 'height',
      DURATION: 'duration',
      IS_FAVORITE: 'isFavorite',
    };
    for (const [k, v] of Object.entries(assetFields)) {
      assertResult(
        NextMedia.AssetField[k as keyof typeof NextMedia.AssetField] === v,
        `AssetField.${k} 预期 ${v}，实际 ${String(NextMedia.AssetField[k as keyof typeof NextMedia.AssetField])}`
      );
    }
    logs.push(`AssetField：${Object.keys(assetFields).length} 项枚举值核对通过`);

    const mediaTypes: Record<string, string> = {
      UNKNOWN: 'unknown',
      IMAGE: 'image',
      AUDIO: 'audio',
      VIDEO: 'video',
    };
    for (const [k, v] of Object.entries(mediaTypes)) {
      assertResult(
        NextMedia.MediaType[k as keyof typeof NextMedia.MediaType] === v,
        `MediaType.${k} 预期 ${v}，实际 ${String(NextMedia.MediaType[k as keyof typeof NextMedia.MediaType])}`
      );
    }
    logs.push(`MediaType：${Object.keys(mediaTypes).length} 项枚举值核对通过`);

    const subtypes: Record<string, string> = {
      DEPTH_EFFECT: 'depthEffect',
      HDR: 'hdr',
      HIGH_FRAME_RATE: 'highFrameRate',
      LIVE_PHOTO: 'livePhoto',
      PANORAMA: 'panorama',
      SCREENSHOT: 'screenshot',
      STREAM: 'stream',
      TIME_LAPSE: 'timelapse',
      SPATIAL_MEDIA: 'spatialMedia',
      VIDEO_CINEMATIC: 'videoCinematic',
    };
    for (const [k, v] of Object.entries(subtypes)) {
      assertResult(
        NextMedia.MediaSubtype[k as keyof typeof NextMedia.MediaSubtype] === v,
        `MediaSubtype.${k} 预期 ${v}，实际 ${String(NextMedia.MediaSubtype[k as keyof typeof NextMedia.MediaSubtype])}`
      );
    }
    logs.push(`MediaSubtype：${Object.keys(subtypes).length} 项枚举值核对通过`);

    assertResult(
      NextMedia.PermissionStatus.GRANTED === 'granted' &&
        NextMedia.PermissionStatus.DENIED === 'denied' &&
        NextMedia.PermissionStatus.UNDETERMINED === 'undetermined',
      'PermissionStatus 枚举值不符'
    );
    logs.push('PermissionStatus：GRANTED / DENIED / UNDETERMINED 核对通过');

    const probe = new NextMedia.Album('probe-album-id');
    assertResult(probe.id === 'probe-album-id', `album.id 预期 probe-album-id，实际 ${probe.id}`);
    let blankRejected = false;
    try {
      const blankAlbum = new NextMedia.Album('   ');
      try {
        const blankTitle = await blankAlbum.getTitle();
        blankRejected = blankTitle == null || blankTitle === '';
      } catch {
        blankRejected = true;
      }
    } catch {
      blankRejected = true;
    }
    assertResult(blankRejected, 'new Album("   ") 应抛出异常或查询失败/为空');
    logs.push(`new Album(id)：album.id=${probe.id}，空白 ID 已拒绝`);

    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS，纯 JS/对象构造校验，无需授予图库权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验 Next 导出与枚举」。'}</Text>
        <Text>{'2. 程序对比 expo-media-library 与 expo-media-library/next 的导出引用，校验全部枚举值以及 new Album(id) / album.id。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Next 子路径导出、枚举与 Album 构造'}>
        <ActionButton
          label={'校验 Next 导出与枚举'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {steps.map((step, index) => (
          <DataRow key={index} label={String(index + 1)} value={step} />
        ))}
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
