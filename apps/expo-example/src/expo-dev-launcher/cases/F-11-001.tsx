import {launcher} from '../../validation/harmonyExtras';
import { useState } from 'react';
import { Alert } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Note, Panel } from '../../ui';

export default function DevelopmentProject() {
  const [address, setAddress] = useState('');
  const { state, run } = useCaseResult();
  function check() {
    if (!launcher().isAvailable())
      throw new CaseConditionError('请安装带 --dev-client 的开发包，打开内置应用后重试。');
  }
  async function recent() {
    check();
    const servers = await launcher().getRecentApps();
    if (
      !Array.isArray(servers) ||
      servers.length > 5 ||
      !servers.every((item) => typeof item === 'string')
    )
      throw new Error('历史记录格式不正确');
    return '启动器已连接，历史项目数为 ' + servers.length;
  }
  function switchProject() {
    const server = address.trim();
    Alert.alert(
      '切换开发项目',
      '即将执行来自 ' + server + ' 的 JavaScript。仅连接你信任的开发服务器，当前页面将被替换。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '连接',
          onPress: () =>
            void run(async () => {
              check();
              if (!server) throw new CaseConditionError('请先填写开发服务器地址');
              await launcher().loadApp(server);
              return '已提交请求，请核对目标应用是否显示，并重新进入核对历史记录。';
            }),
        },
      ]
    );
  }
  const busy = state.phase === 'running';
  return (
    <>
      <Panel eyebrow="用例说明" title="开发服务器切换">
        <Note>
          在安装 --dev-client 的开发包中运行。启动对应平台的 Metro 服务，输入测试设备可访问的主机与端口。先输入非法端口验证拦截，再连接实际项目观察页面、刷新和返回。
        </Note>
      </Panel>
      <Panel eyebrow="交互测试">
        <ActionButton
          label="检查启动器和历史记录"
          disabled={busy}
          onPress={() => void run(recent)}
        />
        <Field
          label="开发主机和端口"
          value={address}
          onChangeText={setAddress}
          autoCapitalize="none"
          editable={!busy}
        />
        <ActionButton
          label="连接并切换"
          disabled={busy || !address.trim()}
          onPress={switchProject}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected="非法地址被拒绝。连接后显示目标应用，重启后保留历史记录。"
          state={state}
        />
      </Panel>
    </>
  );
}
