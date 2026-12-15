import { image } from '@kit.ImageKit';
import { fileIo as fs } from '@kit.CoreFileKit';
import { http } from '@kit.NetworkKit';
import { util } from '@kit.ArkTS';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { rawAssetPath, ExpoError } from '@expo-rnoh/expo-modules-core';

interface Options {
  uri: string;
  headers?: Record<string,string>;
  paused?: boolean;
}

class AnimationEvent {
  public type: string;
  public data: Object;
  constructor(type: string, data: Object) {
    this.type = type;
    this.data = data;
  }
}

class AnimationInfo {
  public width: number;
  public height: number;
  public isAnimated: boolean;
  constructor(size: image.Size, count: number) {
    this.width = size.width;
    this.height = size.height;
    this.isAnimated = count > 1;
  }
}

@Component
export struct AnimationSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('refresh') payload: string = '{}';
  @State private frames: ImageFrameInfo[] = [];
  @State private playing: AnimationStatus = AnimationStatus.Initial;
  @State private duration: number = 0;
  private sourceKey: string = '';
  private generation: number = 0;
  private maps: image.PixelMap[] = [];

  aboutToAppear(): void {
    this.refresh();
  }

  aboutToDisappear(): void {
    this.generation++;
    this.sourceKey = '';
    this.cleanup();
  }

  private cleanup(): void {
    this.frames = [];
    this.maps.forEach((map: image.PixelMap) => { map.release().catch((e: Error) => console.warn(e.message)); });
    this.maps = [];
  }

  private emit(type: string, data: Object): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new AnimationEvent(type, data));
  }

  private refresh(): void {
    const options = JSON.parse(this.payload) as Options;
    this.playing = options.paused ? AnimationStatus.Paused : AnimationStatus.Running;
    const key = JSON.stringify([options.uri,options.headers]);
    if (this.sourceKey === key) return;
    this.sourceKey = key;
    this.cleanup();
    const generation = ++this.generation;
    if (!options.uri) return;
    this.decode(options,generation).catch((error: Error) => {
      if (generation === this.generation) this.emit('onAnimationError', error.message);
    });
  }

  private async decode(options: Options, generation: number): Promise<void> {
    const uri = options.uri;
    let file: fs.File | undefined = undefined;
    let source: image.ImageSource | undefined = undefined;
    try {
      if (/^https?:\/\//i.test(uri)) {
        const request = http.createHttp();
        try {
          const reply = await request.request(uri, { header: options.headers, expectDataType: http.HttpDataType.ARRAY_BUFFER });
          if (reply.responseCode < 200 || reply.responseCode >= 300) throw new ExpoError('ERR_IMAGE_LOAD','HTTP '+String(reply.responseCode));
          source = image.createImageSource(reply.result as ArrayBuffer);
        } finally {
          request.destroy();
        }
      } else if (/^(asset:|rawfile:|resource:)/.test(uri)) {
        const bytes = await this.ctx.uiAbilityContext.resourceManager.getRawFileContent(rawAssetPath(uri));
        source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
      } else if (uri.startsWith('data:image/gif;base64,')) {
        const bytes = await new util.Base64Helper().decode(uri.substring(uri.indexOf(',')+1));
        source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
      } else {
        file = await fs.open(uri,fs.OpenMode.READ_ONLY);
        source = image.createImageSource(file.fd);
      }
      const count = await source.getFrameCount();
      const size = (await source.getImageInfo()).size;
      if (generation !== this.generation) return;
      if (count < 1 || count * size.width * size.height * 4 > 64 * 1024 * 1024) {
        throw new ExpoError('ERR_IMAGE_ANIMATION_SIZE','Animation exceeds decoded frame budget');
      }
      const delays = await source.getDelayTimeList();
      const maps = await source.createPixelMapList();
      if (generation !== this.generation) {
        for (const map of maps) await map.release();
        return;
      }
      this.maps = maps;
      let duration = 0;
      const frames: ImageFrameInfo[] = [];
      for (let i = 0; i < maps.length; i++) {
        const delay = delays[i] > 0 ? delays[i] : 100;
        duration += delay;
        frames.push({src: maps[i], duration: delay});
      }
      this.duration = duration;
      this.frames = frames;
      this.emit('onAnimationLoad', new AnimationInfo(size,maps.length));
    } finally {
      if (source) await source.release();
      if (file) fs.closeSync(file);
    }
  }

  build() {
    if (this.frames.length > 0) {
      ImageAnimator().images(this.frames).duration(this.duration).iterations(-1)
        .state(this.playing).fixedSize(true).width('100%').height('100%')
    }
  }
}
