import { Asset } from 'expo-asset';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult, CaseConditionError } from '@/src/registry';
import { useState } from 'react';

import { ActionButton, Field, Panel, json } from '../../ui';
import { loadSource, useCasePlayer, VideoPreview } from '../fixture';

export default function NetworkSourceCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const [uri, setUri] = useState(() => {
    // Keep the original Metro URL even when another case has cached the clip.
    const asset = Asset.fromModule(require('../../../assets/live-photo/video.mp4'));
    return /^https?:\/\//i.test(asset.uri) ? asset.uri : '';
  });
  const [headers, setHeaders] = useState('{}');

  async function verify() {
    let url: URL;
    let parsed: unknown;
    try {
      url = new URL(uri.trim());
      parsed = JSON.parse(headers);
    } catch {
      throw new CaseConditionError('请输入有效的视频地址和 JSON 格式的请求头。');
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new CaseConditionError('视频地址必须使用 HTTP(S)。');
    }
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed) ||
      Object.values(parsed).some((value) => typeof value !== 'string')
    ) {
      throw new CaseConditionError('请求头必须是值均为字符串的 JSON 对象。');
    }

    player.pause();
    await loadSource(player, { uri: url.href, headers: parsed as Record<string, string> });
    return json({
      status: player.status,
      duration: player.duration,
      size: player.videoTrack?.size,
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>设备可以访问待测 HTTP(S) 视频；需要鉴权时备好请求头。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 填写视频 URI。需要鉴权时，把请求头写成 JSON 对象。</Text>
          <Text style={styles.specText}>2. 点击「加载地址」，查看解码状态及 Result。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            源可访问且可解码时，播放器进入 readyToPlay，Result 显示时长和可用的轨道尺寸。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="网络视频源">
        <VideoPreview player={player} />
        <Field label="视频 URI" value={uri} onChangeText={setUri} placeholder="https://…" />
        <Field label="请求头（JSON）" value={headers} onChangeText={setHeaders} />
        <ActionButton
          disabled={!uri.trim() || state.phase === 'running'}
          label="加载地址"
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected="提供有效 HTTP(S) 地址与请求头后，播放器应完成解码并达到 readyToPlay。"
          state={state}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
