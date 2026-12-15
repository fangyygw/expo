import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { camera } from '@kit.CameraKit';
import { media } from '@kit.MediaKit';
import { image } from '@kit.ImageKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import { ExpoError, resourcesByAbility } from '@expo-rnoh/expo-modules-core';

import { CameraBarcode, CameraBarcodeSettings, CameraScanner } from './CameraScanner';

interface PreviewOptions {
  barcodeScannerEnabled?: boolean;
  barcodeScannerSettings?: CameraBarcodeSettings;
  facing?: string;
  flashMode?: string;
  enableTorch?: boolean;
  zoom?: number;
  pictureSize?: string;
  active?: boolean;
  mirror?: boolean;
  mute?: boolean;
}
interface CaptureOptions {
  quality?: number;
  base64?: boolean;
  id?: number;
}
class CameraEvent {
  public type: string;
  public data: Object;
  constructor(type: string, data: Object) {
    this.type = type;
    this.data = data;
  }
}
class Capture {
  public width: number;
  public height: number;
  public uri: string;
  public base64?: string;
  public format: string = 'jpg';
  constructor(path: string, size: image.Size) {
    this.width = size.width;
    this.height = size.height;
    this.uri = fileUri.getUriFromPath(path);
  }
}
class Saved {
  public data: Capture;
  public id: number;
  constructor(data: Capture, id: number) {
    this.data = data;
    this.id = id;
  }
}
class PreviewFrame {
  public width: number;
  public height: number;
  public rgba: string;
  constructor(width: number, height: number, rgba: string) {
    this.width = width;
    this.height = height;
    this.rgba = rgba;
  }
}

@Component
export struct CameraSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('refresh') payload: string = '{}';
  private controller: XComponentController = new XComponentController();
  private surface: string = '';
  private options: PreviewOptions = {};
  private session?: camera.PhotoSession;
  private input?: camera.CameraInput;
  private preview?: camera.PreviewOutput;
  private output?: camera.PhotoOutput;
  private sizes: string[] = [];
  private lenses: string[] = [];
  private pending: Promise<void> = Promise.resolve();
  private capturing: boolean = false;
  private recording?: media.AVRecorder;
  private videoSession?: camera.VideoSession;
  private videoOutput?: camera.VideoOutput;
  private movieFile?: fs.File;
  private moviePath: string = '';
  private finish?: (data: Object) => void;
  private paused: boolean = false;
  private stopTimer: number = -1;
  private scanner: CameraScanner = new CameraScanner();
  private previewRunning: boolean = false;

  private scanFailure(reason: string): void {
    if (!this.surface) return;
    const message: Record<string, string> = { 'message': reason };
    this.emit('onMountError', message);
  }

  private updateScanner(): void {
    if (!this.previewRunning || !this.surface || !this.options.barcodeScannerEnabled ||
      this.options.active === false || this.recording) {
      this.scanner.stop();
      return;
    }
    try {
      this.scanner.start(this.surface, this.options.barcodeScannerSettings?.barcodeTypes ?? [],
        (barcode: CameraBarcode) => this.emit('onBarcodeScanned', barcode),
        (message: string) => this.scanFailure(message));
    } catch (error) {
      this.scanner.stop();
      this.scanFailure((error as Error).message);
    }
  }

  private emit(type: string, data: Object): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new CameraEvent(type, data));
  }

  private refresh(): void {
    if (!this.surface) return;
    const next = JSON.parse(this.payload) as PreviewOptions;
    const reopen = !this.session || next.facing !== this.options.facing ||
      next.pictureSize !== this.options.pictureSize || next.active !== this.options.active;
    this.options = next;
    if (this.recording) return;
    if (reopen) {
      this.previewRunning = false;
      this.scanner.stop();
      this.pending = this.pending.then(() => this.open()).catch((error: Error) => {
        this.scanFailure(error.message);
      });
    } else {
      this.configure();
      this.updateScanner();
    }
  }

  private configure(): void {
    const session = this.session;
    if (!session) return;
    const flash = this.options.enableTorch ? camera.FlashMode.FLASH_MODE_ALWAYS_OPEN :
      this.options.flashMode === 'on' ? camera.FlashMode.FLASH_MODE_OPEN :
      this.options.flashMode === 'auto' ? camera.FlashMode.FLASH_MODE_AUTO : camera.FlashMode.FLASH_MODE_CLOSE;
    if (session.hasFlash() && session.isFlashModeSupported(flash)) session.setFlashMode(flash);
    const range = session.getZoomRatioRange();
    if (range.length >= 2) session.setZoomRatio(range[0] + (range[1] - range[0]) * (this.options.zoom ?? 0));
  }

  private device(manager: camera.CameraManager): camera.CameraDevice {
    const devices = manager.getSupportedCameras();
    this.lenses = devices.map((item: camera.CameraDevice) => item.cameraId);
    const facing = this.options.facing === 'front' ? camera.CameraPosition.CAMERA_POSITION_FRONT :
      camera.CameraPosition.CAMERA_POSITION_BACK;
    const device = devices.find((item: camera.CameraDevice) => item.cameraPosition === facing);
    if (!device) throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'Camera not found');
    return device;
  }

  private async open(): Promise<void> {
    await this.close();
    if (!this.surface || this.options.active === false) return;
    const manager = camera.getCameraManager(this.ctx.uiAbilityContext);
    const device = this.device(manager);
    const caps = manager.getSupportedOutputCapability(device, camera.SceneMode.NORMAL_PHOTO);
    this.sizes = caps.photoProfiles.map((p: camera.Profile) => String(p.size.width) + 'x' + String(p.size.height));
    const selected = Math.max(0, this.sizes.indexOf(this.options.pictureSize ?? ''));
    const input = manager.createCameraInput(device);
    this.input = input;
    await input.open();
    const preview = manager.createPreviewOutput(caps.previewProfiles[0], this.surface);
    this.preview = preview;
    const output = manager.createPhotoOutput(caps.photoProfiles[selected]);
    this.output = output;
    const session = manager.createSession<camera.PhotoSession>(camera.SceneMode.NORMAL_PHOTO);
    this.session = session;
    session.beginConfig();
    session.addInput(input);
    session.addOutput(preview);
    session.addOutput(output);
    await session.commitConfig();
    this.configure();
    await session.start();
    if (!this.surface || this.session !== session) return;
    this.previewRunning = true;
    this.emit('onCameraReady', true);
    this.updateScanner();
  }

  private async capture(options: CaptureOptions): Promise<Capture> {
    const output = this.output;
    if (!output || this.capturing) throw new ExpoError('ERR_CAMERA_BUSY', 'Camera is not ready');
    this.capturing = true;
    let timeout = -1;
    try {
      const data = await new Promise<ArrayBuffer>((resolve,reject) => {
        timeout = setTimeout(() => reject(new Error('Camera capture timed out')), 15000);
        output.on('photoAvailable', async (error, photo: camera.Photo) => {
          if (error) {
            reject(error);
            return;
          }
          try {
            const part = await photo.main.getComponent(image.ComponentType.JPEG);
            resolve(part.byteBuffer.slice(0));
          } catch (failure) {
            reject(failure as Error);
          } finally {
            await photo.release();
          }
        });
        const quality = options?.quality ?? 1;
        const settings: camera.PhotoCaptureSetting = {
          quality: quality > 0.7 ? camera.QualityLevel.QUALITY_LEVEL_HIGH : camera.QualityLevel.QUALITY_LEVEL_MEDIUM
        };
        if (output.isMirrorSupported()) settings.mirror = this.options.mirror ?? false;
        output.capture(settings).catch((err: Error) => reject(err));
      });
      const source = image.createImageSource(data);
      try {
        const size = (await source.getImageInfo()).size;
        const path = this.ctx.uiAbilityContext.cacheDir + '/' + util.generateRandomUUID(true) + '.jpg';
        const file = await fs.open(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
        try {
          await fs.write(file.fd, data);
        } finally {
          await fs.close(file);
        }
        const result = new Capture(path, size);
        if (options?.base64) result.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(data));
        if (options?.id !== undefined) this.emit('onPictureSaved', new Saved(result, options.id));
        return result;
      } finally {
        await source.release();
      }
    } finally {
      clearTimeout(timeout);
      this.capturing = false;
      output.off('photoAvailable');
    }
  }

  private async record(maxDuration: number): Promise<Object> {
    if (this.recording || this.capturing) throw new ExpoError('ERR_CAMERA_BUSY', 'Camera busy');
    await this.close();
    const manager = camera.getCameraManager(this.ctx.uiAbilityContext);
    const device = this.device(manager);
    const caps = manager.getSupportedOutputCapability(device, camera.SceneMode.NORMAL_VIDEO);
    const video = caps.videoProfiles.find((v: camera.VideoProfile) => v.size.width === 1280) ?? caps.videoProfiles[0];
    const input = manager.createCameraInput(device);
    this.input = input;
    await input.open();
    const recorder = await media.createAVRecorder();
    this.recording = recorder;
    this.moviePath = this.ctx.uiAbilityContext.cacheDir + '/' + util.generateRandomUUID(true) + '.mp4';
    this.movieFile = fs.openSync(this.moviePath, fs.OpenMode.CREATE | fs.OpenMode.READ_WRITE);
    const profile: media.AVRecorderProfile = {
      fileFormat: media.ContainerFormatType.CFT_MPEG_4,
      videoCodec: media.CodecMimeType.VIDEO_AVC,
      videoFrameHeight: video.size.height,
      videoFrameWidth: video.size.width,
      videoBitrate: 5000000,
      videoFrameRate: Math.min(30, video.frameRateRange.max)
    };
    const config: media.AVRecorderConfig = {
      profile: profile,
      videoSourceType: media.VideoSourceType.VIDEO_SOURCE_TYPE_SURFACE_YUV,
      url: 'fd://' + this.movieFile.fd
    };
    if (!this.options.mute) {
      config.audioSourceType = media.AudioSourceType.AUDIO_SOURCE_TYPE_MIC;
      profile.audioChannels = 1;
      profile.audioSampleRate = 44100;
      profile.audioBitrate = 128000;
      profile.audioCodec = media.CodecMimeType.AUDIO_AAC;
    }
    await recorder.prepare(config);
    const session = manager.createSession<camera.VideoSession>(camera.SceneMode.NORMAL_VIDEO);
    this.videoSession = session;
    const preview = manager.createPreviewOutput(caps.previewProfiles[0], this.surface);
    this.preview = preview;
    const output = manager.createVideoOutput(video, await recorder.getInputSurface());
    this.videoOutput = output;
    session.beginConfig();
    session.addInput(input);
    session.addOutput(preview);
    session.addOutput(output);
    await session.commitConfig();
    await session.start();
    await output.start();
    await recorder.start();
    this.paused = false;
    return new Promise<Object>((resolve) => {
      this.finish = resolve;
      if (maxDuration > 0) this.stopTimer = setTimeout(() => this.stopVideo(), maxDuration * 1000);
    });
  }

  private async stopVideo(): Promise<void> {
    clearTimeout(this.stopTimer);
    if (!this.recording) return;
    const recorder = this.recording;
    this.recording = undefined;
    try {
      await this.videoOutput?.stop();
      await recorder.stop();
      const result: Record<string,string> = {'uri': fileUri.getUriFromPath(this.moviePath)};
      this.finish?.(result);
    } finally {
      this.finish = undefined;
      await recorder.release();
      if (this.movieFile) fs.closeSync(this.movieFile);
      this.movieFile = undefined;
      await this.open();
    }
  }

  // Read the active preview. No photo capture, disk writes or second camera session.
  private async readTextureFrame(): Promise<PreviewFrame> {
    const surface = this.surface;
    if (!surface || !this.previewRunning) throw new ExpoError('ERR_CAMERA_BUSY', 'Preview not running');
    const map = await image.createPixelMapFromSurface(surface);
    try {
      const info = await map.getImageInfo();
      const scale = Math.min(1, 192 / Math.max(info.size.width, info.size.height));
      if (scale < 1) await map.scale(scale, scale);
      if (info.pixelFormat !== image.PixelMapFormat.RGBA_8888) {
        await map.convertPixelFormat(image.PixelMapFormat.RGBA_8888);
      }
      const size = (await map.getImageInfo()).size;
      const pixels = new ArrayBuffer(map.getPixelBytesNumber());
      await map.readPixelsToBuffer(pixels);
      if (this.surface !== surface || !this.previewRunning) throw new ExpoError('ERR_CAMERA_BUSY', 'Preview stopped');
      return new PreviewFrame(size.width, size.height, await new util.Base64Helper().encodeToString(new Uint8Array(pixels)));
    } finally {
      await map.release();
    }
  }

  private async command(args: Object[]): Promise<Object | null> {
    await this.pending;
    switch (args[0]) {
      case 'getAvailablePictureSizes': return this.sizes;
      case 'getAvailableLenses': return this.lenses;
      case 'pausePreview':
        this.previewRunning = false;
        this.scanner.stop();
        await this.session?.stop();
        return null;
      case 'resumePreview':
        await this.session?.start();
        this.previewRunning = this.session !== undefined;
        this.updateScanner();
        return null;
      case 'readTextureFrame': return this.readTextureFrame();
      case 'takePicture': return this.capture(args[1] as CaptureOptions);
      case 'record': return this.record((args[1] as Record<string,number>)?.['maxDuration'] ?? 0);
      case 'stopRecording': await this.stopVideo(); return null;
      case 'toggleRecording':
        if (this.paused) await this.recording?.resume();
        else await this.recording?.pause();
        this.paused = !this.paused;
        return null;
      default: throw new ExpoError('ERR_CAMERA_COMMAND', 'Unsupported camera command');
    }
  }

  private async close(): Promise<void> {
    this.previewRunning = false;
    this.scanner.stop();
    const session = this.session;
    this.session = undefined;
    await session?.stop().catch(() => {});
    await this.videoSession?.stop().catch(() => {});
    await this.preview?.release();
    await this.output?.release();
    await this.videoOutput?.release();
    await session?.release();
    await this.videoSession?.release();
    await this.input?.close();
    this.preview = undefined;
    this.input = undefined;
    this.output = undefined;
    this.videoSession = undefined;
    this.videoOutput = undefined;
  }

  build() {
    XComponent({ id: this.viewId, type: XComponentType.SURFACE, controller: this.controller })
      .width('100%')
      .height('100%')
      .onAreaChange((_old: Area, area: Area) => {
        this.scanner.width = Number(area.width);
        this.scanner.height = Number(area.height);
      })
      .onLoad(() => {
        this.surface = this.controller.getXComponentSurfaceId();
        resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(this.viewId, (args: Object[]) => this.command(args));
        this.refresh();
      })
      .onDestroy(() => {
        this.previewRunning = false;
        this.scanner.stop();
        this.surface = '';
        resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.delete(this.viewId);
        this.pending.then(() => this.recording ? this.stopVideo() : this.close()).catch((err: Error) => console.warn(err.message));
      })
  }
}
