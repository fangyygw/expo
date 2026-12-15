import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, ActionRow, Note } from '../ui';
import { CaseConditionError } from '../registry';
import { display, moduleFor } from './fixtures';
import type { MountedRun } from './preview';

export function releaseCapture(run: MountedRun, uri: string) {
  // Only invoked for new files returned by capture APIs. Keep imported samples intact.
  run.fx.ctx.dispose(() => {
    const file = new (moduleFor('expo-file-system').File)(uri);
    if (file.exists) file.delete();
  });
}

function position(player: any) {
  return (
    [player.currentTime, player.duration]
      .map((n) => (Number.isFinite(n) ? n.toFixed(1) : '—'))
      .join(' / ') + ' 秒'
  );
}

export function PlayerActions({
  run,
  player,
  kind,
}: {
  run: MountedRun;
  player: any;
  kind: 'audio' | 'playlist' | 'video';
}) {
  const [playing, setPlaying] = useState(Boolean(player.playing));
  const [time, setTime] = useState(() => position(player));
  const [muted, setMuted] = useState(Boolean(player.muted));
  const [status, setStatus] = useState(String(player.status ?? ''));
  const [ended, setEnded] = useState(0);
  useEffect(() => {
    let lastPlaying = Boolean(player.playing);
    let lastTick = 0;
    const ctx = run.fx.ctx;
    const events =
      kind === 'video'
        ? ['playingChange', 'statusChange', 'playToEnd', 'timeUpdate', 'mutedChange']
        : kind === 'playlist'
          ? ['playlistStatusUpdate']
          : ['playbackStatusUpdate'];
    const previousInterval = player.timeUpdateEventInterval;
    if (kind === 'video') player.timeUpdateEventInterval = 0.5;
    const subscriptions = events.map((name) =>
      player.addListener(name, (value: any) => {
        if (!ctx.active()) return;
        const isPlaying = Boolean(value?.isPlaying ?? value?.playing ?? player.playing);
        const changed = lastPlaying !== isPlaying;
        const tick = /StatusUpdate$|^timeUpdate$/.test(name);
        if (tick && !changed && !value?.didJustFinish && Date.now() - lastTick < 450) return;
        if (tick) lastTick = Date.now();
        setPlaying(isPlaying);
        setMuted(Boolean(player.muted));
        setTime(position(player));
        setStatus(String(value?.status ?? player.status ?? ''));
        if (name === 'playToEnd' || value?.didJustFinish) setEnded((n) => n + 1);
        if (!tick || changed || value?.didJustFinish)
          ctx.report(
            name +
              ' · ' +
              (tick ? position(player) + (isPlaying ? ' 播放中' : ' 暂停') : display(value))
          );
        lastPlaying = isPlaying;
        if (value?.error) run.onError(new Error(value.error.message ?? String(value.error)));
      })
    );
    return () => {
      for (const sub of subscriptions) sub.remove();
      if (kind === 'video' && ctx.active()) player.timeUpdateEventInterval = previousInterval;
    };
  }, [player, kind, run.fx, run.onError]);
  async function act(name: string, action: () => any) {
    try {
      await action();
      if (!run.fx.ctx.active()) return;
      setTime(position(player));
      setMuted(Boolean(player.muted));
      run.fx.ctx.report(name + ' · 已调用');
    } catch (error) {
      run.onError(error);
    }
  }
  return (
    <>
      <Note>
        {status} · {playing ? '播放中' : '未播放'} · {time} · 播放结束 {ended} 次
      </Note>
      <ActionRow>
        <ActionButton
          label={playing ? '暂停' : '播放'}
          onPress={() =>
            void act(playing ? 'pause' : 'play', () => (playing ? player.pause() : player.play()))
          }
        />
        <ActionButton
          label="回到开头"
          tone="secondary"
          onPress={() =>
            void act('seekTo(0)', () => {
              if (kind === 'video') player.currentTime = 0;
              else return player.seekTo(0);
            })
          }
        />
        <ActionButton
          label={muted ? '恢复声音' : '静音'}
          tone="secondary"
          onPress={() =>
            void act('muted', () => {
              player.muted = !player.muted;
            })
          }
        />
      </ActionRow>
    </>
  );
}

export function RecorderActions({ run, recorder }: { run: MountedRun; recorder: any }) {
  const [state, setState] = useState('idle');
  const [duration, setDuration] = useState(0);
  const busy = useRef(false);
  useEffect(() => {
    const sub = recorder.addListener('recordingStatusUpdate', (event: any) => {
      if (!run.fx.ctx.active()) return;
      run.fx.ctx.report(
        'recordingStatusUpdate · ' +
          (event.hasError ? '失败' : event.isFinished ? '已结束' : '状态变化')
      );
      if (event.hasError) run.onError(new Error(event.error ?? '录音失败'));
      if (event.isFinished || event.hasError) setState('idle');
    });
    const timer = setInterval(() => {
      if (run.fx.ctx.active()) setDuration(recorder.getStatus().durationMillis ?? 0);
    }, 500);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [recorder, run.fx, run.onError]);
  async function act(action: 'record' | 'pause' | 'stop') {
    if (busy.current) return;
    busy.current = true;
    try {
      if (action === 'record' && state === 'idle') {
        const api = moduleFor('expo-audio');
        if (!(await api.getRecordingPermissionsAsync()).granted)
          throw new CaseConditionError('请先在录音权限用例中授予麦克风权限。');
        if (!run.fx.ctx.active()) return;
        await recorder.prepareToRecordAsync();
        if (recorder.uri) releaseCapture(run, recorder.uri);
      }
      if (!run.fx.ctx.active()) return;
      await recorder[action]();
      if (!run.fx.ctx.active()) return;
      setState(action === 'stop' ? 'idle' : action);
      run.fx.ctx.report('AudioRecorder.' + action + ' · 已调用');
    } catch (e) {
      run.onError(e);
    } finally {
      busy.current = false;
    }
  }
  return (
    <>
      <Note>
        录音时长 {(duration / 1000).toFixed(1)} 秒。仅在点击按钮后启动录音，停止用例时清理文件。
      </Note>
      <ActionRow>
        <ActionButton
          label={state === 'record' ? '暂停录音' : state === 'pause' ? '继续录音' : '开始录音'}
          onPress={() => void act(state === 'record' ? 'pause' : 'record')}
        />
        <ActionButton
          label="停止录音"
          disabled={state === 'idle'}
          onPress={() => void act('stop')}
        />
      </ActionRow>
    </>
  );
}
