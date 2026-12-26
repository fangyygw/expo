import { textToSpeech as tts } from '@kit.CoreSpeechKit';
import { util } from '@kit.ArkTS';
import { i18n } from '@kit.LocalizationKit';
import {
  AsyncFunction,
  Constant,
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy
} from '@expo-rnoh/expo-modules-core';

interface SpeechOptions {
  voice?: string;
  language?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}
class Utterance {
  public id: string;
  public text: string;
  public options: SpeechOptions;
  constructor(args: Object[]) {
    this.id = args[0] as string;
    this.text = args[1] as string;
    const emptyOpts: SpeechOptions = {};
    this.options = (args[2] as SpeechOptions | undefined) ?? emptyOpts;
  }
}
class Voice {
  public name: string;
  public identifier: string;
  public language: string;
  public quality: string = 'Default';
  constructor(input: tts.VoiceInfo) {
    this.name = input.description || input.language + '-' + String(input.person);
    this.language = input.language;
    this.identifier = String(input.person);
  }
}
class SpeechEvent {
  public id: string;
  public error?: string;
  constructor(id: string, error?: string) {
    this.id = id;
    this.error = error;
  }
}

export class SpeechModule extends Module {
  private queue: Utterance[] = [];
  private active?: Utterance;
  private engine?: tts.TextToSpeechEngine;
  private voices: Voice[] = [];

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSpeech');
      Constant('maxSpeechInputLength', (): number => 4096);
      Events(
        'Exponent.speakingStarted',
        'Exponent.speakingDone',
        'Exponent.speakingStopped',
        'Exponent.speakingError'
      );
      AsyncFunction('getVoices', () => this.getVoices());
      AsyncFunction('isSpeaking', async (): Promise<boolean> => this.active !== undefined);
      AsyncFunction('speak', async (args: Object[]): Promise<null> => {
        this.queue.push(new Utterance(args));
        this.pump();
        return null;
      });
      AsyncFunction('stop', async (): Promise<null> => {
        this.stop();
        return null;
      });
      OnDestroy(() => {
        this.stop();
      });
    });
  }

  private async getVoices(): Promise<Voice[]> {
    if (this.voices.length) return this.voices;
    const voices = await tts.listVoices({ requestId: util.generateRandomUUID(true), online: 1 });
    this.voices = voices.map((v: tts.VoiceInfo) => new Voice(v));
    return this.voices;
  }

  private clamp(val: number | undefined, min: number, max: number, fallback: number): number {
    if (val === undefined || !Number.isFinite(val)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, val));
  }

  private finish(item: Utterance, kind: string, error?: string): void {
    if (this.active !== item) return;
    this.active = undefined;
    this.sendEvent('Exponent.speaking' + kind, new SpeechEvent(item.id, error));
    this.engine?.shutdown();
    this.engine = undefined;
    this.pump();
  }

  private async pump(): Promise<void> {
    if (this.active) return;
    const item = this.queue.shift();
    if (!item) return;
    this.active = item;
    try {
      const voices = await this.getVoices();
      if (this.active !== item) return;
      const language = item.options.language ?? i18n.System.getSystemLanguage();
      const voice = voices.find((v: Voice) => v.identifier === item.options.voice) ??
        voices.find((v: Voice) => v.language.startsWith(language.split('-')[0])) ?? voices[0];
      if (!voice) throw new Error('No installed voice');
      let engine: tts.TextToSpeechEngine;
      try {
        engine = await tts.createEngine({
          language: voice.language,
          person: Number(voice.identifier),
          online: 1,
        });
      } catch (firstErr) {
        if (item.options.voice) {
          throw firstErr as Error;
        }
        engine = await tts.createEngine({ language: 'zh-CN', person: 0, online: 1 });
      }
      if (this.active !== item) {
        engine.shutdown();
        return;
      }
      this.engine = engine;
      const listener: tts.SpeakListener = {
        onStart: (_reqId: string, _resp: tts.StartResponse): void => {
          this.sendEvent('Exponent.speakingStarted', new SpeechEvent(item.id));
        },
        onComplete: (_reqId: string, _resp: tts.CompleteResponse): void => {
          this.finish(item, 'Done');
        },
        onStop: (_reqId: string, _resp: tts.StopResponse): void => {
          this.finish(item, 'Stopped');
        },
        onData: (_reqId: string, _audio: ArrayBuffer, _resp: tts.SynthesisResponse): void => {},
        onError: (_reqId: string, _code: number, message: string): void => {
          this.finish(item, 'Error', message);
        },
      };
      engine.setListener(listener);
      const params: Record<string, Object> = {
        'speed': this.clamp(item.options.rate, 0.5, 2, 1),
        'pitch': this.clamp(item.options.pitch, 0.5, 2, 1),
        'volume': this.clamp(item.options.volume, 0, 2, 1),
      };
      const requestId = item.id + '-' + util.generateRandomUUID(true);
      engine.speak(item.text, { requestId: requestId, extraParams: params });
    } catch (error) {
      this.finish(item,'Error',(error as Error).message);
    }
  }

  private stop(): void {
    const queue = this.queue;
    if (this.active) queue.unshift(this.active);
    this.queue = [];
    this.active = undefined;
    this.engine?.stop();
    this.engine?.shutdown();
    this.engine = undefined;
    queue.forEach((item: Utterance) => this.sendEvent('Exponent.speakingStopped',new SpeechEvent(item.id)));
  }
}
