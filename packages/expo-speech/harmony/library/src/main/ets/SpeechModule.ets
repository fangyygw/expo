import { textToSpeech as tts } from '@kit.CoreSpeechKit';
import { util } from '@kit.ArkTS';
import { i18n } from '@kit.LocalizationKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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
    this.options = args[2] as SpeechOptions;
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

export class SpeechModule extends ExpoModule {
  public name: string = 'ExpoSpeech';
  private queue: Utterance[] = [];
  private active?: Utterance;
  private engine?: tts.TextToSpeechEngine;
  private voices: Voice[] = [];

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['maxSpeechInputLength'] = 4096;
    this.methods.set('getVoices', () => this.getVoices());
    this.methods.set('isSpeaking', async () => this.active !== undefined);
    this.methods.set('speak', async (args: Object[]): Promise<null> => {
      this.queue.push(new Utterance(args));
      this.pump();
      return null;
    });
    this.methods.set('stop', async (): Promise<null> => {
      this.stop();
      return null;
    });
  }

  private async getVoices(): Promise<Voice[]> {
    if (this.voices.length) return this.voices;
    const voices = await tts.listVoices({requestId: util.generateRandomUUID(true), online: 0});
    this.voices = voices.map((v: tts.VoiceInfo) => new Voice(v));
    return this.voices;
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
      const engine = await tts.createEngine({language: voice.language, person: Number(voice.identifier), online: 0});
      if (this.active !== item) {
        engine.shutdown();
        return;
      }
      this.engine = engine;
      const listener: tts.SpeakListener = {
        onStart: () => this.sendEvent('Exponent.speakingStarted',new SpeechEvent(item.id)),
        onComplete: () => this.finish(item,'Done'),
        onStop: () => this.finish(item,'Stopped'),
        onError: (id: string, code: number, message: string) => this.finish(item,'Error',message)
      };
      engine.setListener(listener);
      const params: Record<string,Object> = {
        'speed': item.options.rate ?? 1, 'pitch': item.options.pitch ?? 1, 'volume': item.options.volume ?? 1
      };
      engine.speak(item.text, {requestId:item.id, extraParams:params});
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
  public override destroy(): void { this.stop(); }
}
