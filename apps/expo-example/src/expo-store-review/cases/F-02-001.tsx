import { Text } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '调用后回显接口结果。面板是否出现由人工确认，测试无需提交评分。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (!(await StoreReview.isAvailableAsync())) {
      throw new CaseConditionError('当前设备不支持原生评价入口。');
    }
    await StoreReview.requestReview();
    return '本次调用已完成。请记录系统评价面板是否出现。';
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备和应用需具备原生评价能力，系统会自行判断是否显示面板。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「完成样例操作」，程序检查系统能力并请求一次评价。'}</Text>
        <Text>{'2. 如果出现系统评价面板，确认能看到评价界面后将其关闭。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'请求系统评价'}>
        <ActionButton
          label={'完成样例操作'}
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
