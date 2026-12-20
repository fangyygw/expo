import { BusinessError } from '@kit.BasicServicesKit';
import { camera } from '@kit.CameraKit';
import { detectBarcode, scanBarcode } from '@kit.ScanKit';
import { ExpoError, ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

import { CameraBarcodeSettings, cameraBarcodes, cameraScanTypes } from './CameraScanner';

const SCAN_CANCELED_CODE = 1000500002;

export class CameraModule extends ExpoModule {
  public name: string = 'ExpoCamera';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      [
        'facing', 'flashMode', 'enableTorch', 'zoom', 'autoFocus', 'pictureSize', 'mode',
        'active', 'mirror', 'mute', 'ratio', 'animateShutter', 'videoQuality', 'videoBitrate',
        'videoStabilizationMode', 'barcodeScannerEnabled', 'barcodeScannerSettings',
      ],
      ['onCameraReady', 'onMountError', 'onPictureSaved', 'onBarcodeScanned', 'onAvailableLensesChanged'],
      [
        'getAvailablePictureSizes', 'getAvailableLenses', 'pausePreview', 'resumePreview',
        'takePicture', 'record', 'toggleRecording', 'stopRecording', 'readTextureFrame',
      ]
    );
    const permissions = new ExpoPermissions(context);
    this.methods.set('getCameraPermissionsAsync', async () => permissions.check('ohos.permission.CAMERA'));
    this.methods.set('requestCameraPermissionsAsync', () => permissions.request(['ohos.permission.CAMERA']));
    this.methods.set('getMicrophonePermissionsAsync', async () => permissions.check('ohos.permission.MICROPHONE'));
    this.methods.set('requestMicrophonePermissionsAsync', () => permissions.request(['ohos.permission.MICROPHONE']));
    this.methods.set('isAvailableAsync', async () => {
      try {
        return camera.getCameraManager(context.ability).getSupportedCameras().length > 0;
      } catch {
        return false;
      }
    });
    this.constants['isModernBarcodeScannerAvailable'] = canIUse('SystemCapability.Multimedia.Scan.ScanBarcode');
    this.constants['toggleRecordingAsyncAvailable'] = true;
    this.methods.set('getAvailableVideoCodecsAsync', async () => ['avc1']);
    this.methods.set('scanFromURLAsync', async (args: Object[]) => {
      const uri = args[0] as string;
      if (typeof uri !== 'string' || !uri.trim()) {
        throw new ExpoError('ERR_CAMERA_INVALID_URL', 'Image URL must be a non-empty string');
      }
      if (!canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')) {
        throw new ExpoError('ERR_CAMERA_SCANNER_UNAVAILABLE', 'ScanKit is not available on this device');
      }
      const types = cameraScanTypes((args[1] as string[]) ?? []);
      try {
        const results = await detectBarcode.decode(
          { uri: uri },
          { scanTypes: types, enableMultiMode: true }
        );
        return cameraBarcodes(results, types);
      } catch (error) {
        if (error instanceof ExpoError) {
          throw error;
        }
        const err = error as BusinessError;
        throw new ExpoError('ERR_CAMERA_SCAN_FAILED', err.message || 'Failed to scan barcode from URL');
      }
    });
    this.methods.set('launchScanner', async (args: Object[]): Promise<null> => {
      if (!canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')) {
        throw new ExpoError('ERR_CAMERA_SCANNER_UNAVAILABLE', 'ScanKit is not available on this device');
      }
      const settings = args[0] as CameraBarcodeSettings;
      const types = cameraScanTypes(settings?.barcodeTypes);
      try {
        const result = await scanBarcode.startScanForResult(context.ability, {
          scanTypes: types,
          enableAlbum: true,
        });
        const scans = cameraBarcodes([result], types);
        if (scans.length) {
          this.sendEvent('onModernBarcodeScanned', scans[0]);
        }
        return null;
      } catch (error) {
        const err = error as BusinessError;
        if (err.code === SCAN_CANCELED_CODE) {
          return null;
        }
        throw new ExpoError('ERR_CAMERA_SCANNER', err.message || 'Barcode scanning failed');
      }
    });
    this.methods.set('dismissScanner', async (): Promise<null> => null);
  }
}
