import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { describePermission } from '../pickerChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'status、granted、canAskAgain、expires 字段一致，若返回访问级别则显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return describePermission(await ImagePicker.getMediaLibraryPermissionsAsync(false));
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {
              '1. 点击「查询相册权限」，记录 Result 的 status、granted 和 accessPrivileges（若有）。'
            }
          </Text>
          <Text style={styles.text}>{'2. 点击「仅查询写权限」，对比两次返回。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• granted=true 时 status=granted，其他状态下 granted=false。'}
          </Text>
          <Text style={styles.text}>
            {
              '• iOS：读写查询按照片库授权返回 all/limited/none，writeOnly=true 查询仅添加权限；Android：API 33+ 使用系统选择器或媒体权限；HarmonyOS：PhotoViewPicker 提供局部访问，可能均返回 limited。'
            }
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询相册权限">
        <ActionButton
          label="查询相册权限"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="仅查询写权限"
          disabled={state.phase === 'running'}
          onPress={() =>
            void run(async () =>
              describePermission(await ImagePicker.getMediaLibraryPermissionsAsync(true))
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
