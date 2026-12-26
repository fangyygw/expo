import { BusinessError } from '@kit.BasicServicesKit';
import { camera } from '@kit.CameraKit';
import { detectBarcode, scanBarcode } from '@kit.ScanKit';
import {
  AsyncFunction,
  Constant,
  Events,
  ExpoError,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

import { CameraBarcodeSettings, cameraBarcodes, cameraScanTypes } from './CameraScanner';

const SCAN_CANCELED_CODE = 1000500002;

export class CameraModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCamera');
      Events('onModernBarcodeScanned');
      Constant(
        'isModernBarcodeScannerAvailable',
        (): boolean => canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')
      );
      Constant('toggleRecordingAsyncAvailable', (): boolean => true);
      View('default', () => {
        Props([
          'facing', 'flashMode', 'enableTorch', 'zoom', 'autoFocus', 'pictureSize', 'mode',
          'active', 'mirror', 'mute', 'ratio', 'animateShutter', 'videoQuality', 'videoBitrate',
          'videoStabilizationMode', 'barcodeScannerEnabled', 'barcodeScannerSettings',
        ]);
        Events(['onCameraReady', 'onMountError', 'onPictureSaved', 'onBarcodeScanned', 'onAvailableLensesChanged']);
        AsyncFunction('getAvailablePictureSizes');
        AsyncFunction('getAvailableLenses');
        AsyncFunction('pausePreview');
        AsyncFunction('resumePreview');
        AsyncFunction('takePicture');
        AsyncFunction('record');
        AsyncFunction('toggleRecording');
        AsyncFunction('stopRecording');
        AsyncFunction('readTextureFrame');
      });
      const permissions = new ExpoPermissions(this.appContext);
      AsyncFunction('getCameraPermissionsAsync', async () => permissions.check('ohos.permission.CAMERA'));
      AsyncFunction('requestCameraPermissionsAsync', () => permissions.request(['ohos.permission.CAMERA']));
      AsyncFunction('getMicrophonePermissionsAsync', async () => permissions.check('ohos.permission.MICROPHONE'));
      AsyncFunction('requestMicrophonePermissionsAsync', () => permissions.request(['ohos.permission.MICROPHONE']));
      AsyncFunction('isAvailableAsync', async () => {
        try {
          return camera.getCameraManager(this.appContext.ability).getSupportedCameras().length > 0;
        } catch {
          return false;
        }
      });
      AsyncFunction('getAvailableVideoCodecsAsync', async () => ['avc1']);
      AsyncFunction('scanFromURLAsync', async (args: Object[]) => {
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
      AsyncFunction('launchScanner', async (args: Object[]): Promise<null> => {
        if (!canIUse('SystemCapability.Multimedia.Scan.ScanBarcode')) {
          throw new ExpoError('ERR_CAMERA_SCANNER_UNAVAILABLE', 'ScanKit is not available on this device');
        }
        const settings = args[0] as CameraBarcodeSettings;
        const types = cameraScanTypes(settings?.barcodeTypes);
        try {
          const result = await scanBarcode.startScanForResult(this.appContext.ability, {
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
      AsyncFunction('dismissScanner', async (): Promise<null> => null);
    });
  }
}
