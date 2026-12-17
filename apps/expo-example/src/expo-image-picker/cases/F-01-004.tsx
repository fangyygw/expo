import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { describePermission } from '../pickerChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'status、granted、canAskAgain、expires 字段一致，若返回访问级别则显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return describePermission(await ImagePicker.requestMediaLibraryPermissionsAsync(false));
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'当前鸿蒙实现通过系统选择器访问媒体，可能直接返回授权状态。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「请求相册权限」，记录返回的授权状态和访问级别。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「仅请求写权限」复测，观察是否出现系统授权提示。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回权限字段有效且互相一致。'}</Text>
          <Text style={styles.text}>
            {'• 鸿蒙可能直接返回系统选择器的局部访问状态，不弹权限框。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求相册权限">
        <ActionButton
          label="请求相册权限"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="仅请求写权限"
          disabled={state.phase === 'running'}
          onPress={() =>
            void run(async () =>
              describePermission(await ImagePicker.requestMediaLibraryPermissionsAsync(true))
            )
          }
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
