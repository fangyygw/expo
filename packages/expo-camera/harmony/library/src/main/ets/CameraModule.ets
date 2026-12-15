import { camera } from '@kit.CameraKit';
import { detectBarcode, scanBarcode } from '@kit.ScanKit';
import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

import { CameraBarcodeSettings, cameraBarcodes, cameraScanTypes } from './CameraScanner';

export class CameraModule extends ExpoModule {
  public name: string = 'ExpoCamera';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      ['facing','flashMode','enableTorch','zoom','autoFocus','pictureSize','mode','active','mirror','mute','ratio',
        'barcodeScannerEnabled','barcodeScannerSettings'],
      ['onCameraReady','onMountError','onPictureSaved','onBarcodeScanned','onAvailableLensesChanged'],
      ['getAvailablePictureSizes','getAvailableLenses','pausePreview','resumePreview','takePicture',
        'record','toggleRecording','stopRecording','readTextureFrame']);
    const permissions = new ExpoPermissions(context);
    this.methods.set('getCameraPermissionsAsync', async () => permissions.check('ohos.permission.CAMERA'));
    this.methods.set('requestCameraPermissionsAsync', () => permissions.request(['ohos.permission.CAMERA']));
    this.methods.set('getMicrophonePermissionsAsync', async () => permissions.check('ohos.permission.MICROPHONE'));
    this.methods.set('requestMicrophonePermissionsAsync', () => permissions.request(['ohos.permission.MICROPHONE']));
    this.methods.set('isAvailableAsync', async () => {
      return camera.getCameraManager(context.ability).getSupportedCameras().length > 0;
    });
    this.constants['isModernBarcodeScannerAvailable'] = canIUse('SystemCapability.Multimedia.Scan.ScanBarcode');
    this.constants['toggleRecordingAsyncAvailable'] = true;
    this.methods.set('getAvailableVideoCodecsAsync', async () => ['avc1']);
    this.methods.set('scanFromURLAsync', async (args: Object[]) => {
      const types = cameraScanTypes((args[1] as string[]) ?? []);
      const results = await detectBarcode.decode({ uri: args[0] as string },
        { scanTypes: types, enableMultiMode: true });
      return cameraBarcodes(results, types);
    });
    this.methods.set('launchScanner', async (args: Object[]): Promise<null> => {
      const settings = args[0] as CameraBarcodeSettings;
      const types = cameraScanTypes(settings?.barcodeTypes);
      const result = await scanBarcode.startScan({ scanTypes: types, enableAlbum: true });
      const scans = cameraBarcodes([result], types);
      if (scans.length) this.sendEvent('onModernBarcodeScanned', scans[0]);
      return null;
    });
  }
}
