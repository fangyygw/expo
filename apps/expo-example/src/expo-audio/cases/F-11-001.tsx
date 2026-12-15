import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useState } from 'react';
import { ActionButton, DataRow, Note, Panel } from '../../ui';

export default function SessionCheck() {
  const player = useAudioPlayer(require('../../../assets/live-photo/video.mp4'));
  const status = useAudioPlayerStatus(player);
  const [title, setTitle] = useState('尚未启用');
  const [error, setError] = useState('');
  function perform(operation: () => void) {
    setError('');
    try {
      operation();
    } catch (e) {
      setError(String(e));
    }
  }
  return (
    <Panel title="系统媒体播放控制">
      <Note>
        播放静音内置音轨，在系统控制中心核对标题。尝试暂停、继续与跳转，再修改标题。最后关闭控制并检查卡片消失。
      </Note>
      <DataRow label="播放状态" value={status.playing ? '正在播放' : '暂停或尚未开始'} />
      <DataRow label="当前进度" value={String(status.currentTime.toFixed(1)) + ' 秒'} />
      <DataRow label="预期标题" value={title} />
      <ActionButton
        label="启用控制并静音播放"
        onPress={() =>
          perform(() => {
            player.muted = true;
            player.loop = true;
            player.setActiveForLockScreen(
              true,
              { title: 'Expo 试听 A', artist: 'SDK 57' },
              { showSeekForward: true, showSeekBackward: true }
            );
            setTitle('Expo 试听 A');
            player.play();
          })
        }
      />
      <ActionButton
        label="切换元数据"
        onPress={() =>
          perform(() => {
            const next = title === 'Expo 试听 A' ? 'Expo 试听 B' : 'Expo 试听 A';
            player.updateLockScreenMetadata({ title: next, artist: 'SDK 57' });
            setTitle(next);
          })
        }
        disabled={title === '尚未启用'}
      />
      <ActionButton
        label="停止并移除卡片"
        onPress={() =>
          perform(() => {
            player.pause();
            player.clearLockScreenControls();
            setTitle('尚未启用');
          })
        }
      />
      <Note>{error || '系统卡片需要目检，页面按钮本身不代表系统已显示。'}</Note>
    </Panel>
  );
}
