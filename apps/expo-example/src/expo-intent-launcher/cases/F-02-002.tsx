import * as IntentLauncher from 'expo-intent-launcher';
import { Platform, Text } from 'react-native';
import { useState } from 'react';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';

const expected = '人工确认目标应用确实显示在前台。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [packageName, setPackageName] = useState('');
  function verify() {
    if (String(Platform.OS) !== 'harmony' && Platform.OS !== 'android') {
      throw new CaseConditionError('该用例仅支持鸿蒙和 Android。');
    }
    const target = packageName.trim();
    if (!/^[A-Za-z][\w]*(?:\.[A-Za-z][\w]*)+$/.test(target)) {
      throw new CaseConditionError('请输入已安装应用的完整包名。');
    }
    IntentLauncher.openApplication(target);
    return `已向系统提交跳转请求：${target}`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙或 Android，并准备一个已安装且允许跳转的测试应用包名。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 输入包名后点击「打开目标应用」。'}</Text>
        <Text>{'2. 观察是否切到该应用，然后使用系统返回回到 Demo。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'按包名打开应用'}>
        <Field
          label="目标应用包名"
          value={packageName}
          onChangeText={setPackageName}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <ActionButton
          label={'打开目标应用'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
