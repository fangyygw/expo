import { avSession } from '@kit.AVSessionKit';
import { wantAgent } from '@kit.AbilityKit';
import { backgroundTaskManager as background } from '@kit.BackgroundTasksKit';
import { ExpoModuleContext } from './ExpoModule';

export interface PlaybackInfo {
  title?: string;
  artist?: string;
  albumTitle?: string;
  artworkUrl?: string;
  artwork?: string;
}
export interface Controls {
  isLiveStream?: boolean;
  showSeekForward?: boolean;
  showSeekBackward?: boolean;
}

class Owner {
  public pending: Promise<void> = Promise.resolve();
  public current?: PlaybackSession;
}
const owners = new WeakMap<ExpoModuleContext, Owner>();

// A single ability owns the system transport controls. Serialize takeover and
// teardown so a late release of the previous player cannot destroy its successor.
export class PlaybackSession {
  private owner: Owner;
  private session?: avSession.AVSession;
  private task?: number;
  private context: ExpoModuleContext;
  private video: boolean;
  private command: (name: string, value: number) => void;
  private metadata: PlaybackInfo = {};
  private options: Controls = {};
  private active: boolean = false;
  private background: boolean = false;
  private playing: boolean = false;
  private position: number = 0;
  private duration: number = 0;
  private last: number = 0;
  private playerId: number = 0;
  private disposed: boolean = false;

  constructor(context: ExpoModuleContext, video: boolean, command: (name: string, value: number) => void) {
    this.context = context;
    this.video = video;
    this.command = command;
    this.owner = owners.get(context) ?? new Owner();
    owners.set(context, this.owner);
  }

  public configure(id: number, active: boolean, keepPlaying: boolean, info: PlaybackInfo, options: Controls): Promise<void> {
    this.active = active;
    this.playerId = id;
    this.background = keepPlaying;
    this.metadata = info ?? {};
    this.options = options ?? {};
    return this.queue(true);
  }

  public update(playing: boolean, position: number, duration: number): void {
    const changed = playing !== this.playing || duration !== this.duration;
    this.playing = playing;
    this.position = Math.max(0, position);
    this.duration = Math.max(0,duration);
    if (this.disposed || (!this.active && !this.background && !this.session)) return;
    if (!changed && Date.now() - this.last < 1000) return;
    this.last = Date.now();
    if (this.owner.current === this || (changed && playing)) this.queue(false);
  }

  public close(): void {
    this.disposed = true;
    if (this.active || this.background || this.session) this.queue(false);
  }

  private queue(reconfigure: boolean): Promise<void> {
    const result = this.owner.pending.then(async () => {
      if (this.disposed || (!this.active && !(this.background && this.playing))) {
        await this.stop();
        return;
      }
      if (this.owner.current && this.owner.current !== this) {
        if (!reconfigure && !this.playing) return;
        await this.owner.current.stop();
      }
      if (!this.session) {
        this.owner.current = this;
        const session = await avSession.createAVSession(this.context.ability, 'ExpoPlayer-' + this.playerId, this.video ? 'video' : 'audio');
        this.session = session;
        try {
          session.on('play', () => this.control('play', 0));
          session.on('pause', () => this.control('pause', 0));
          session.on('stop', () => this.control('pause', 0));
          await session.activate();
        } catch (error) {
          await this.stop();
          throw error as Error;
        }
      }
      const session = this.session;
      if (reconfigure && this.controlsBound) {
        session.off('seek');
        session.off('fastForward');
        session.off('rewind');
        this.controlsBound = false;
      }
      if (!this.options.isLiveStream && (reconfigure || !this.controlsBound)) {
        session.on('seek', (ms: number) => this.control('seek', ms / 1000));
        if (this.options.showSeekForward) session.on('fastForward', (ms?: number) =>
          this.control('seek', this.position + (ms ?? 15000) / 1000));
        if (this.options.showSeekBackward) session.on('rewind', (ms?: number) =>
          this.control('seek', Math.max(0,this.position - (ms ?? 15000) / 1000)));
        this.controlsBound = true;
      }
      // AVSession distinguishes omitted fields from keys whose value is undefined.
      const info: avSession.AVMetadata = { assetId: String(this.playerId) };
      if (this.metadata.title) info.title = this.metadata.title;
      if (this.metadata.artist) info.artist = this.metadata.artist;
      if (this.metadata.albumTitle) info.album = this.metadata.albumTitle;
      const artwork = this.metadata.artworkUrl ?? this.metadata.artwork;
      if (artwork) info.mediaImage = artwork;
      if (!this.options.isLiveStream && this.duration > 0) info.duration = Math.round(this.duration * 1000);
      const state: avSession.AVPlaybackState = {
        state: this.playing ? avSession.PlaybackState.PLAYBACK_STATE_PLAY : avSession.PlaybackState.PLAYBACK_STATE_PAUSE,
        position: {elapsedTime: Math.round(this.position * 1000), updateTime: Date.now()}
      };
      await session.setAVMetadata(info);
      await session.setAVPlaybackState(state);
      if (this.background && this.playing && this.task === undefined) {
        const ability = this.context.ability;
        const request = new background.ContinuousTaskRequest();
        request.backgroundTaskModes = [background.BackgroundTaskMode.MODE_AUDIO_PLAYBACK];
        request.backgroundTaskSubmodes = [background.BackgroundTaskSubmode.SUBMODE_AVSESSION_AUDIO_PLAYBACK];
        request.wantAgent = await wantAgent.getWantAgent({
          wants:[{bundleName: ability.applicationInfo.name,abilityName: ability.abilityInfo.name}],
          actionType:wantAgent.OperationType.START_ABILITY,requestCode:5715,
          wantAgentFlags:[wantAgent.WantAgentFlags.UPDATE_PRESENT_FLAG]
        });
        this.task = (await background.startBackgroundRunning(ability,request)).continuousTaskId;
      } else if (!this.background || !this.playing) await this.stopTask();
    });
    this.owner.pending = result.catch((error: Error) => {
      console.warn('Expo playback session: ' + error.message);
    });
    return result;
  }

  private controlsBound: boolean = false;
  private control(name: string, value: number): void {
    if (!this.disposed && this.owner.current === this) this.command(name,value);
  }
  private async stopTask(): Promise<void> {
    if (this.task !== undefined) {
      await background.stopBackgroundRunning(this.context.ability,this.task);
      this.task = undefined;
    }
  }
  private async stop(): Promise<void> {
    const session = this.session;
    this.session = undefined;
    this.controlsBound = false;
    if (this.owner.current === this) this.owner.current = undefined;
    try { await this.stopTask(); }
    finally {
      if (session) {
        try { await session.deactivate(); } finally { await session.destroy(); }
      }
    }
  }
}
