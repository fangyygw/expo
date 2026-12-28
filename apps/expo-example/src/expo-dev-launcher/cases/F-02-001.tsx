import { requireOptionalNativeModule } from 'expo-modules-core';
import { useState } from 'react';
import { Alert } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Note, Panel } from '../../ui';

type NativeDevLauncher = {
  loadApp?: (url: string) => Promise<void>;
};

function getNativeLauncher(): Required<NativeDevLauncher> {
  const mod = requireOptionalNativeModule<NativeDevLauncher>('ExpoDevLauncher');
  if (!mod || typeof mod.loadApp !== 'function') {
    throw new CaseConditionError('当前宿主未注册 ExpoDevLauncher 原生模块。');
  }
  return mod as Required<NativeDevLauncher>;
}

export default function DevelopmentProject() {
  const [address, setAddress] = useState('');
  const { state, run } = useCaseResult();

  async function rejectInvalid() {
    const mod = getNativeLauncher();
    try {
      await mod.loadApp('not a valid url');
    } catch (error) {
      const code = (error as Error & { code?: string })?.code;
      const message = error instanceof Error ? error.message : String(error);
      return `已拦截非法地址（${code ? `code=${code}, ` : ''}${message}）`;
    }
    throw new Error('ExpoDevLauncher.loadApp 不应接受非法地址');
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
              const mod = getNativeLauncher();
              if (!server) throw new CaseConditionError('请先填写开发服务器地址');
              try {
                await mod.loadApp(server);
              } catch (error) {
                const code = (error as Error & { code?: string })?.code;
                if (code === 'ERR_DEV_CLIENT_DISABLED') {
                  throw new CaseConditionError(
                    '当前为普通包，未启用开发启动器（ERR_DEV_CLIENT_DISABLED）。请在 --dev-client 构建中重试。'
                  );
                }
                throw error;
              }
              return '已提交 loadApp 请求，请核对目标应用是否显示。';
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
          上游 SDK 57 的 expo-dev-launcher 不再导出 JS 入口，仅保留原生 ExpoDevLauncher.loadApp。可先点击「测试非法地址拦截」验证校验逻辑；连接实际项目需在启用 --dev-client 的开发包中填写可访问的 Metro 主机与端口。
        </Note>
      </Panel>
      <Panel eyebrow="交互测试">
        <ActionButton
          label="测试非法地址拦截"
          disabled={busy}
          onPress={() => void run(rejectInvalid)}
        />
        <Field
          label="开发主机和端口"
          value={address}
          onChangeText={setAddress}
          autoCapitalize="none"
          editable={!busy}
        />
        <ActionButton
          label="连接并切换（loadApp）"
          disabled={busy || !address.trim()}
          onPress={switchProject}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          expected="非法地址被原生拒绝且不跳转；开发包连接受信任 Metro 地址后切换至目标应用，普通包返回 ERR_DEV_CLIENT_DISABLED（条件不满足）。"
          state={state}
        />
      </Panel>
    </>
  );
}
