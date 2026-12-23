import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const supportsLenses = Platform.OS === 'ios' || String(Platform.OS) === 'harmony';
const expected =
  'iOS / HarmonyOS 返回镜头标识列表；Android 平台直接显示「条件不满足」。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  async function verify() {
    if (!supportsLenses) {
      throw new CaseConditionError(
        'getAvailableLensesAsync 仅 iOS 与 HarmonyOS 提供实现，Android 平台不适用；切换前后摄像头请使用 facing 属性。'
      );
    }
    const lenses = await requirePreview(camera, ready).getAvailableLensesAsync();
    if (!Array.isArray(lenses) || lenses.some((lens) => typeof lens !== 'string' || !lens))
      throw new Error('镜头列表格式错误。');
    return lenses.length ? lenses.join('、') : '设备未报告镜头标识。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS（配合 selectedLens）与 HarmonyOS 提供可用镜头查询；Android 上游未实现此接口。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 iOS / HarmonyOS 真机上授权、打开预览并等待就绪后点击「读取镜头列表」，核对返回镜头数组。'}
          </Text>
          <Text style={styles.text}>
            {'2. 在 Android 上直接点击「读取镜头列表」，核对 Result 显示「条件不满足」及原因说明。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• iOS / HarmonyOS 返回镜头标识列表。'}</Text>
          <Text style={styles.text}>{'• Android 上明确显示「条件不满足」，不崩溃、不误判 PASS。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取可用镜头'}>
        {supportsLenses && (
          <TestCamera
            camera={camera}
            permission={permission}
            request={request}
            visible={visible}
            setVisible={setVisible}
            ready={ready}
            setReady={setReady}
            busy={state.phase === 'running'}
          />
        )}
        <ActionButton
          label={'读取镜头列表'}
          disabled={state.phase === 'running' || (supportsLenses && !ready)}
          onPress={() => void run(verify)}
        />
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
