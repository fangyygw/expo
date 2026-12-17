import { createAudioPlayer } from 'expo-audio';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '旧播放器调用报告原生引用已失效，新播放器保持未播放。';

export default function ReleaseAudioPlayerCase() {
  const { state, run } = useCaseResult();

  function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('需要原生播放器引用，请使用移动端测试包。');
    }
    const player = createAudioPlayer(null);
    player.release();
    let failure = '';
    try {
      player.play();
    } catch (error) {
      failure = String(error);
    }
    assertResult(/releas|disposed|invalid|shared object/i.test(failure), '释放后没有收到引用失效错误。');

    const replacement = createAudioPlayer(null);
    try {
      assertResult(replacement.playing === false, '新空播放器的 playing 应为 false。');
      return '旧引用：' + failure + '\n新播放器 playing：false';
    } finally {
      replacement.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>使用安装了 expo-audio 的移动端测试包，样例使用空音源。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「释放播放器」。程序创建播放器，调用 release，再尝试使用旧引用。</Text>
        <Text>2. 查看「执行结果」中的旧引用错误和新播放器 playing 字段。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="手动播放器生命周期">
        <ActionButton
          label="释放播放器"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
