import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  '7 个公开枚举键值均与 SDK 57 规范一致；4 组非法参数均在调起相机前抛出 ERR_INVALID_ARGUMENT。';

function assertEqual(actual: unknown, want: unknown, label: string) {
  if (actual !== want) {
    throw new Error(`${label} 不匹配：期望 ${String(want)}，实际 ${String(actual)}`);
  }
}

function assertEnumMatches(
  name: string,
  actual: Record<string, string | number>,
  spec: Record<string, string | number>
) {
  for (const [key, value] of Object.entries(spec)) {
    assertEqual(actual[key], value, `${name}.${key}`);
  }
  return `${name}(${Object.keys(spec).length}项)=OK`;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    try {
      stepLogs.push(
        assertEnumMatches('CameraType', ImagePicker.CameraType, {
          back: 'back',
          front: 'front',
        })
      );
      stepLogs.push(
        assertEnumMatches('PermissionStatus', ImagePicker.PermissionStatus, {
          GRANTED: 'granted',
          UNDETERMINED: 'undetermined',
          DENIED: 'denied',
        })
      );
      stepLogs.push(
        assertEnumMatches('MediaTypeOptions', ImagePicker.MediaTypeOptions, {
          All: 'All',
          Videos: 'Videos',
          Images: 'Images',
        })
      );
      stepLogs.push(
        assertEnumMatches('VideoExportPreset', ImagePicker.VideoExportPreset, {
          Passthrough: 0,
          LowQuality: 1,
          MediumQuality: 2,
          HighestQuality: 3,
          H264_640x480: 4,
          H264_960x540: 5,
          H264_1280x720: 6,
          H264_1920x1080: 7,
          H264_3840x2160: 8,
          HEVC_1920x1080: 9,
          HEVC_3840x2160: 10,
        })
      );
      stepLogs.push(
        assertEnumMatches(
          'UIImagePickerControllerQualityType',
          ImagePicker.UIImagePickerControllerQualityType,
          {
            High: 0,
            Medium: 1,
            Low: 2,
            VGA640x480: 3,
            IFrame1280x720: 4,
            IFrame960x540: 5,
          }
        )
      );
      stepLogs.push(
        assertEnumMatches('UIImagePickerPresentationStyle', ImagePicker.UIImagePickerPresentationStyle, {
          FULL_SCREEN: 'fullScreen',
          PAGE_SHEET: 'pageSheet',
          FORM_SHEET: 'formSheet',
          CURRENT_CONTEXT: 'currentContext',
          OVER_FULL_SCREEN: 'overFullScreen',
          OVER_CURRENT_CONTEXT: 'overCurrentContext',
          POPOVER: 'popover',
          AUTOMATIC: 'automatic',
        })
      );
      stepLogs.push(
        assertEnumMatches(
          'UIImagePickerPreferredAssetRepresentationMode',
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode,
          {
            Automatic: 'automatic',
            Compatible: 'compatible',
            Current: 'current',
          }
        )
      );

      const invalidInputs: [string, ImagePicker.ImagePickerOptions][] = [
        ['aspect=[0,1]', { aspect: [0, 1] }],
        ['quality=1.5', { quality: 1.5 }],
        ['quality=-0.2', { quality: -0.2 }],
        ['videoMaxDuration=-1', { videoMaxDuration: -1 }],
      ];
      for (const [label, options] of invalidInputs) {
        let caughtCode: string | undefined;
        try {
          await ImagePicker.launchCameraAsync(options);
        } catch (error) {
          caughtCode = (error as { code?: string })?.code;
        }
        assertEqual(caughtCode, 'ERR_INVALID_ARGUMENT', `launchCameraAsync(${label}).code`);
        stepLogs.push(`参数校验 ${label} → ERR_INVALID_ARGUMENT`);
      }

      return `枚举校验 7/7 通过，非法参数校验 4/4 通过。\n${stepLogs.join('\n')}`;
    } finally {
      setLogs(stepLogs);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 均可运行，无需弹窗或授权。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「校验公开枚举与非法参数」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 观察下方 11 条校验日志及 Result 是否为 PASS。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• CameraType、PermissionStatus、MediaTypeOptions、VideoExportPreset 等 7 个公开枚举键值完整正确。'}
          </Text>
          <Text style={styles.text}>
            {'• aspect=[0,1]、quality=1.5、quality=-0.2、videoMaxDuration=-1 均在调起相机前抛出 ERR_INVALID_ARGUMENT。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="公开枚举与参数校验">
        <ActionButton
          label="校验公开枚举与非法参数"
          disabled={state.phase === 'running'}
          onPress={() => {
            setLogs([]);
            void run(verify);
          }}
        />
        {logs.map((line, index) => (
          <DataRow key={line} label={`步骤 ${index + 1}`} value={line} />
        ))}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
