import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { camera } from '@kit.CameraKit';
import { media } from '@kit.MediaKit';
import { image } from '@kit.ImageKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import { emitExpoViewEvent, ExpoError, resourcesByAbility } from '@expo-rnoh/expo-modules-core';

import { CameraBarcode, CameraBarcodeSettings, CameraScanner } from './CameraScanner';

const EXIF_KEYS: image.PropertyKey[] = [
  image.PropertyKey.IMAGE_WIDTH,
  image.PropertyKey.IMAGE_LENGTH,
  image.PropertyKey.MAKE,
  image.PropertyKey.MODEL,
  image.PropertyKey.ORIENTATION,
  image.PropertyKey.DATE_TIME,
  image.PropertyKey.EXPOSURE_TIME,
  image.PropertyKey.F_NUMBER,
  image.PropertyKey.FOCAL_LENGTH,
  image.PropertyKey.GPS_LATITUDE,
  image.PropertyKey.GPS_LATITUDE_REF,
  image.PropertyKey.GPS_LONGITUDE,
  image.PropertyKey.GPS_LONGITUDE_REF,
];

interface PreviewOptions {
  barcodeScannerEnabled?: boolean;
  barcodeScannerSettings?: CameraBarcodeSettings;
  facing?: string;
  flashMode?: string;
  enableTorch?: boolean;
  zoom?: number;
  autoFocus?: string;
  pictureSize?: string;
  active?: boolean;
  mirror?: boolean;
  mute?: boolean;
  videoQuality?: string;
  videoBitrate?: number;
  videoStabilizationMode?: string;
}
interface CaptureOptions {
  quality?: number;
  base64?: boolean;
  exif?: boolean;
  mirror?: boolean;
  id?: number;
}
interface RecordOptions {
  maxDuration?: number;
  maxFileSize?: number;
}
class CameraEvent {
  public type: string;
  public data: Object;
  constructor(type: string, data: Object) {
    this.type = type;
    this.data = data;
  }
}
class AvailableLensesEvent {
  public lenses: string[];
  constructor(lenses: string[]) {
    this.lenses = lenses;
  }
}
class Capture {
  public width: number;
  public height: number;
  public uri: string;
  public base64?: string;
  public exif?: Record<string, string>;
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

async function readExifProperties(source: image.ImageSource): Promise<Record<string, string>> {
  const exif: Record<string, string> = {};
  try {
    const props = await source.getImageProperties(EXIF_KEYS);
    for (const key of EXIF_KEYS) {
      const value = props[key];
      if (value !== null && value !== undefined && value !== '' && value !== 'default_exif_value') {
        exif[key] = value;
      }
    }
  } catch {
    // Ignore EXIF read failures on images without EXIF metadata.
  }
  return exif;
}

function sameAspectRatio(a: camera.Size, b: camera.Size): boolean {
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) {
    return false;
  }
  return Math.abs((a.width / a.height) - (b.width / b.height)) <= 0.03;
}

function selectPreviewProfile(previews: camera.Profile[], target: camera.Size): camera.Profile {
  const yuv = previews.filter((p: camera.Profile) =>
    p.format === camera.CameraFormat.CAMERA_FORMAT_YUV_420_SP
  );
  const pool = yuv.length > 0 ? yuv : previews;
  const matching = pool.filter((p: camera.Profile) => sameAspectRatio(p.size, target));
  if (matching.length > 0) {
    const exact = matching.find((p: camera.Profile) =>
      p.size.width === target.width && p.size.height === target.height
    );
    if (exact) {
      return exact;
    }
    let best = matching[0];
    for (let i = 1; i < matching.length; i++) {
      const candidate = matching[i];
      const candidatePixels = candidate.size.width * candidate.size.height;
      const bestPixels = best.size.width * best.size.height;
      if (candidate.size.width <= 1920 && (best.size.width > 1920 || candidatePixels > bestPixels)) {
        best = candidate;
      }
    }
    return best;
  }
  return pool[0];
}

function selectVideoProfile(
  profiles: camera.VideoProfile[],
  previews: camera.Profile[],
  quality?: string
): camera.VideoProfile {
  let targetWidth = 1280;
  let targetHeight = 720;
  if (quality === '2160p') {
    targetWidth = 3840;
    targetHeight = 2160;
  } else if (quality === '1080p') {
    targetWidth = 1920;
    targetHeight = 1080;
  } else if (quality === '480p') {
    targetWidth = 720;
    targetHeight = 480;
  } else if (quality === '4:3') {
    targetWidth = 640;
    targetHeight = 480;
  }
  const sdr = profiles.filter((v: camera.VideoProfile) =>
    v.format === camera.CameraFormat.CAMERA_FORMAT_YUV_420_SP
  );
  const formatPool = sdr.length > 0 ? sdr : profiles;
  const compatible = formatPool.filter((v: camera.VideoProfile) =>
    previews.some((p: camera.Profile) => sameAspectRatio(p.size, v.size))
  );
  const pool = compatible.length > 0 ? compatible : formatPool;
  const exact30 = pool.find((v: camera.VideoProfile) =>
    v.size.width === targetWidth &&
    v.size.height === targetHeight &&
    v.frameRateRange.min <= 30 &&
    v.frameRateRange.max >= 30
  );
  if (exact30) {
    return exact30;
  }
  const exact = pool.find((v: camera.VideoProfile) =>
    v.size.width === targetWidth && v.size.height === targetHeight
  );
  if (exact) {
    return exact;
  }
  const byWidth = pool.find((v: camera.VideoProfile) => v.size.width === targetWidth);
  if (byWidth) {
    return byWidth;
  }
  return pool[0];
}

function mapStabilizationMode(mode?: string): camera.VideoStabilizationMode {
  if (mode === 'off') {
    return camera.VideoStabilizationMode.OFF;
  }
  if (mode === 'standard') {
    return camera.VideoStabilizationMode.MIDDLE;
  }
  if (mode === 'cinematic') {
    return camera.VideoStabilizationMode.HIGH;
  }
  return camera.VideoStabilizationMode.AUTO;
}

@Component
export struct CameraSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('refresh') revision: number = 0;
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
  private startingRecord: boolean = false;
  private recording?: media.AVRecorder;
  private videoSession?: camera.VideoSession;
  private videoOutput?: camera.VideoOutput;
  private movieFile?: fs.File;
  private moviePath: string = '';
  private finish?: (data: Object) => void;
  private fail?: (reason: Object) => void;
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
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, type, data);
  }

  private refresh(): void {
    if (!this.surface) return;
    const next = (this.props as Object) as PreviewOptions;
    const reopen = !this.session || next.facing !== this.options.facing ||
      next.pictureSize !== this.options.pictureSize || next.active !== this.options.active;
    this.options = next;
    if (this.recording || this.startingRecord) return;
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
    try {
      const flash = this.options.enableTorch ? camera.FlashMode.FLASH_MODE_ALWAYS_OPEN :
        this.options.flashMode === 'on' ? camera.FlashMode.FLASH_MODE_OPEN :
        this.options.flashMode === 'auto' ? camera.FlashMode.FLASH_MODE_AUTO : camera.FlashMode.FLASH_MODE_CLOSE;
      if (session.hasFlash() && session.isFlashModeSupported(flash)) {
        session.setFlashMode(flash);
      }
    } catch {
      // Ignore flash errors on lenses without flash hardware.
    }
    try {
      const range = session.getZoomRatioRange();
      if (range.length >= 2) {
        const rawZoom = this.options.zoom ?? 0;
        const clampedZoom = Math.max(0, Math.min(1, Number.isFinite(rawZoom) ? rawZoom : 0));
        session.setZoomRatio(range[0] + (range[1] - range[0]) * clampedZoom);
      }
    } catch {
      // Ignore zoom errors when zoom is unsupported.
    }
    try {
      const focusMode = this.options.autoFocus === 'on'
        ? camera.FocusMode.FOCUS_MODE_AUTO
        : camera.FocusMode.FOCUS_MODE_CONTINUOUS_AUTO;
      if (session.isFocusModeSupported(focusMode)) {
        session.setFocusMode(focusMode);
      }
    } catch {
      // Ignore focus mode errors on fixed-focus cameras.
    }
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
    if (!caps.previewProfiles.length || !caps.photoProfiles.length) {
      throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'No camera profiles available');
    }
    this.sizes = caps.photoProfiles.map((p: camera.Profile) => String(p.size.width) + 'x' + String(p.size.height));
    const selected = Math.max(0, this.sizes.indexOf(this.options.pictureSize ?? ''));
    const photoProfile = caps.photoProfiles[selected];
    const previewProfile = selectPreviewProfile(caps.previewProfiles, photoProfile.size);
    const input = manager.createCameraInput(device);
    this.input = input;
    await input.open();
    const preview = manager.createPreviewOutput(previewProfile, this.surface);
    this.preview = preview;
    const output = manager.createPhotoOutput(photoProfile);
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
    this.emit('onAvailableLensesChanged', new AvailableLensesEvent(this.lenses));
    this.emit('onCameraReady', true);
    this.updateScanner();
  }

  private async capture(options: CaptureOptions): Promise<Capture> {
    const output = this.output;
    if (!output || this.capturing) throw new ExpoError('ERR_CAMERA_BUSY', 'Camera is not ready');
    this.capturing = true;
    let timeout = -1;
    try {
      const data = await new Promise<ArrayBuffer>((resolve, reject) => {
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
          quality: quality > 0.7 ? camera.QualityLevel.QUALITY_LEVEL_HIGH :
            quality > 0.3 ? camera.QualityLevel.QUALITY_LEVEL_MEDIUM : camera.QualityLevel.QUALITY_LEVEL_LOW
        };
        try {
          settings.rotation = output.getPhotoRotation(0);
        } catch {
          // Ignore rotation query failure on unsupported devices.
        }
        if (output.isMirrorSupported()) {
          settings.mirror = options?.mirror ?? this.options.mirror ?? false;
        }
        output.capture(settings).catch((err: Error) => reject(err));
      });
      const source = image.createImageSource(data);
      try {
        const size = (await source.getImageInfo()).size;
        const path = this.ctx.uiAbilityContext.cacheDir + '/' + util.generateRandomUUID(true) + '.jpg';
        const file = await fs.open(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
        try {
          await fs.write(file.fd, data);
        } catch (writeError) {
          await fs.close(file).catch(() => {});
          await fs.unlink(path).catch(() => {});
          throw writeError as Error;
        }
        await fs.close(file);
        const result = new Capture(path, size);
        if (options?.exif) {
          result.exif = await readExifProperties(source);
        }
        if (options?.base64) {
          result.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(data));
        }
        if (options?.id !== undefined) {
          this.emit('onPictureSaved', new Saved(result, options.id));
        }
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

  private async record(options?: RecordOptions): Promise<Object> {
    if (this.recording || this.startingRecord || this.capturing) {
      throw new ExpoError('ERR_CAMERA_BUSY', 'Camera busy');
    }
    this.startingRecord = true;
    const maxDuration = options?.maxDuration ?? 0;
    await this.close();
    let recorder: media.AVRecorder | undefined = undefined;
    try {
      const manager = camera.getCameraManager(this.ctx.uiAbilityContext);
      const device = this.device(manager);
      const caps = manager.getSupportedOutputCapability(device, camera.SceneMode.NORMAL_VIDEO);
      if (!caps.previewProfiles.length || !caps.videoProfiles.length) {
        throw new ExpoError('ERR_CAMERA_UNAVAILABLE', 'No video profiles available');
      }
      const video = selectVideoProfile(caps.videoProfiles, caps.previewProfiles, this.options.videoQuality);
      const previewProfile = selectPreviewProfile(caps.previewProfiles, video.size);
      const input = manager.createCameraInput(device);
      this.input = input;
      await input.open();
      recorder = await media.createAVRecorder();
      this.recording = recorder;
      this.startingRecord = false;
      this.moviePath = this.ctx.uiAbilityContext.cacheDir + '/' + util.generateRandomUUID(true) + '.mp4';
      this.movieFile = fs.openSync(this.moviePath, fs.OpenMode.CREATE | fs.OpenMode.READ_WRITE);
      const requestedBitrate = this.options.videoBitrate;
      const bitrate = requestedBitrate !== undefined && Number.isFinite(requestedBitrate) && requestedBitrate > 0
        ? Math.round(requestedBitrate)
        : 5000000;
      const profile: media.AVRecorderProfile = {
        fileFormat: media.ContainerFormatType.CFT_MPEG_4,
        videoCodec: media.CodecMimeType.VIDEO_AVC,
        videoFrameHeight: video.size.height,
        videoFrameWidth: video.size.width,
        videoBitrate: bitrate,
        videoFrameRate: Math.max(video.frameRateRange.min, Math.min(30, video.frameRateRange.max))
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
      const preview = manager.createPreviewOutput(previewProfile, this.surface);
      this.preview = preview;
      const output = manager.createVideoOutput(video, await recorder.getInputSurface());
      this.videoOutput = output;
      session.beginConfig();
      session.addInput(input);
      session.addOutput(preview);
      session.addOutput(output);
      await session.commitConfig();
      try {
        const stabMode = mapStabilizationMode(this.options.videoStabilizationMode);
        if (session.isVideoStabilizationModeSupported(stabMode)) {
          session.setVideoStabilizationMode(stabMode);
        }
      } catch {
        // Ignore unsupported video stabilization mode.
      }
      try {
        if (this.options.facing === 'front' && output.isMirrorSupported()) {
          output.enableMirror(Boolean(this.options.mirror));
        }
      } catch {
        // Ignore mirror errors on unsupported devices.
      }
      try {
        await recorder.updateRotation(output.getVideoRotation(0));
      } catch {
        // Ignore rotation update errors on unsupported devices.
      }
      await session.start();
      await output.start();
      await recorder.start();
      this.paused = false;
      return new Promise<Object>((resolve, reject) => {
        this.finish = resolve;
        this.fail = reject;
        if (maxDuration > 0) {
          this.stopTimer = setTimeout(() => {
            this.stopVideo().catch(() => {});
          }, maxDuration * 1000);
        }
      });
    } catch (error) {
      clearTimeout(this.stopTimer);
      this.stopTimer = -1;
      this.startingRecord = false;
      this.recording = undefined;
      this.finish = undefined;
      this.fail = undefined;
      await recorder?.release().catch(() => {});
      if (this.movieFile) {
        try {
          fs.closeSync(this.movieFile);
        } catch {
          // Ignore close failure during rollback.
        }
        this.movieFile = undefined;
      }
      if (this.moviePath) {
        await fs.unlink(this.moviePath).catch(() => {});
        this.moviePath = '';
      }
      await this.close().catch(() => {});
      await this.open().catch(() => {});
      if (error instanceof ExpoError) {
        throw error;
      }
      throw new ExpoError('ERR_CAMERA_RECORDING', (error as Error).message || 'Failed to start recording');
    }
  }

  private async stopVideo(): Promise<void> {
    clearTimeout(this.stopTimer);
    this.stopTimer = -1;
    if (!this.recording) return;
    const recorder = this.recording;
    this.recording = undefined;
    const resolve = this.finish;
    const reject = this.fail;
    this.finish = undefined;
    this.fail = undefined;
    try {
      await recorder.stop();
      await this.videoOutput?.stop().catch(() => {});
      const result: Record<string, string> = { 'uri': fileUri.getUriFromPath(this.moviePath) };
      resolve?.(result);
    } catch (error) {
      reject?.(new ExpoError('ERR_CAMERA_RECORDING', (error as Error).message || 'Failed to stop recording'));
    } finally {
      await recorder.release().catch(() => {});
      if (this.movieFile) {
        try {
          fs.closeSync(this.movieFile);
        } catch {
          // Ignore close failure.
        }
        this.movieFile = undefined;
      }
      await this.open().catch((error: Error) => {
        this.scanFailure(error.message);
      });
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
        if (!this.previewRunning || !this.session) return null;
        this.previewRunning = false;
        this.scanner.stop();
        await this.session.stop();
        return null;
      case 'resumePreview':
        if (this.previewRunning || !this.session) return null;
        await this.session.start();
        this.previewRunning = true;
        this.updateScanner();
        return null;
      case 'readTextureFrame': return this.readTextureFrame();
      case 'takePicture': return this.capture(args[1] as CaptureOptions);
      case 'record': return this.record(args[1] as RecordOptions);
      case 'stopRecording': await this.stopVideo(); return null;
      case 'toggleRecording':
        if (!this.recording) return null;
        if (this.paused) await this.recording.resume();
        else await this.recording.pause();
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
    await this.preview?.release().catch(() => {});
    await this.output?.release().catch(() => {});
    await this.videoOutput?.release().catch(() => {});
    await session?.release().catch(() => {});
    await this.videoSession?.release().catch(() => {});
    await this.input?.close().catch(() => {});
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
