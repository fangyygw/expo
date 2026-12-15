import { cameraPicker, camera } from '@kit.CameraKit';
import { photoAccessHelper as photos } from '@kit.MediaLibraryKit';
import { media } from '@kit.MediaKit';
import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions, ExpoPermission } from '@expo-rnoh/expo-modules-core';

interface Options {
  allowsMultipleSelection?: boolean;
  selectionLimit?: number;
  allowsEditing?: boolean;
  cameraType?: string;
  mediaTypes?: string[];
  videoMaxDuration?: number;
  base64?: boolean;
}
class Selection {
  public canceled: boolean = true;
  public assets: MediaAsset[] | null = null;
}
class MediaAsset {
  public uri: string;
  public fileName: string;
  public type: string = 'image';
  public width: number = 0;
  public height: number = 0;
  public fileSize: number = 0;
  public duration?: number;
  public mimeType?: string;
  public base64?: string;
  public assetId: string | null = null;

  constructor(uri: string) {
    this.fileName = new fileUri.FileUri(uri).name;
    this.uri = uri;
  }
}

export class ImagePickerModule extends ExpoModule {
  public name: string = 'ExponentImagePicker';
  private busy: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    const permissions = new ExpoPermissions(context);
    this.methods.set('getCameraPermissionsAsync', async () => permissions.check('ohos.permission.CAMERA'));
    this.methods.set('requestCameraPermissionsAsync', () => permissions.request(['ohos.permission.CAMERA']));
    // System picker grants access to selected items only.
    this.methods.set('getMediaLibraryPermissionsAsync', async () => this.pickerAccess());
    this.methods.set('requestMediaLibraryPermissionsAsync', async () => this.pickerAccess());
    this.methods.set('launchCameraAsync', (args: Object[]) => this.launch(args[0] as Options, true));
    this.methods.set('launchImageLibraryAsync', (args: Object[]) => this.launch(args[0] as Options, false));
    this.methods.set('getPendingResultAsync', async (): Promise<null> => null);
  }

  private pickerAccess(): ExpoPermission {
    const result = new ExpoPermission(canIUse('SystemCapability.FileManagement.PhotoAccessHelper.Core'), false);
    result.accessPrivileges = result.granted ? 'limited' : 'none';
    return result;
  }

  private async launch(options: Options, capture: boolean): Promise<Selection> {
    if (this.busy) throw new ExpoError('ERR_PICKER_BUSY', 'Another selection is open');
    this.busy = true;
    try {
      const result = new Selection();
      const types = options?.mediaTypes ?? ['images'];
      const video = types.includes('videos');
      const photo = types.includes('images') || !video;
      let uris: string[] = [];
      if (capture) {
        const kinds: cameraPicker.PickerMediaType[] = [];
        if (photo) kinds.push(cameraPicker.PickerMediaType.PHOTO);
        if (video) kinds.push(cameraPicker.PickerMediaType.VIDEO);
        const profile = new cameraPicker.PickerProfile();
        profile.cameraPosition = options?.cameraType === 'front' ?
          camera.CameraPosition.CAMERA_POSITION_FRONT : camera.CameraPosition.CAMERA_POSITION_BACK;
        if (options?.videoMaxDuration) profile.videoDuration = options.videoMaxDuration;
        const picked = await cameraPicker.pick(this.context.ability, kinds, profile);
        if (picked.resultCode !== 0 || !picked.resultUri) return result;
        uris.push(picked.resultUri);
      } else {
        const config = new photos.PhotoSelectOptions();
        config.maxSelectNumber = options?.allowsMultipleSelection ? (options.selectionLimit || 500) : 1;
        config.MIMEType = video && photo ? photos.PhotoViewMIMETypes.IMAGE_VIDEO_TYPE :
          video ? photos.PhotoViewMIMETypes.VIDEO_TYPE : photos.PhotoViewMIMETypes.IMAGE_TYPE;
        config.isEditSupported = !!options?.allowsEditing && !options?.allowsMultipleSelection;
        uris = (await new photos.PhotoViewPicker().select(config)).photoUris;
      }
      if (!uris.length) return result;
      const assets: MediaAsset[] = [];
      for (const uri of uris) {
        assets.push(await this.read(uri, options?.base64 ?? false));
      }
      result.assets = assets;
      result.canceled = false;
      return result;
    } finally {
      this.busy = false;
    }
  }

  private async read(uri: string, base64: boolean): Promise<MediaAsset> {
    const asset = new MediaAsset(uri);
    const ext = asset.fileName.match(/\.[A-Za-z0-9]+$/)?.[0] ?? '';
    if (ext) {
      const id = utd.getUniformDataTypeByFilenameExtension(ext.toLowerCase());
      asset.mimeType = utd.getTypeDescriptor(id)?.mimeTypes[0];
    }
    const path = this.context.ability.cacheDir + '/' + util.generateRandomUUID(true) + ext;
    const input = await fs.open(uri, fs.OpenMode.READ_ONLY);
    try {
      await fs.copyFile(input.fd, path);
    } finally {
      await fs.close(input);
    }
    asset.fileSize = (await fs.stat(path)).size;
    asset.uri = fileUri.getUriFromPath(path);
    const file = await fs.open(path, fs.OpenMode.READ_ONLY);
    try {
      if (asset.mimeType?.startsWith('video/') || /\.(mov|mp4|mkv|3gp|avi)$/i.test(ext)) {
        asset.type = 'video';
        const extractor = await media.createAVMetadataExtractor();
        try {
          extractor.fdSrc = { fd: file.fd, offset: 0, length: asset.fileSize };
          const metadata = await extractor.fetchMetadata();
          asset.width = Number(metadata.videoWidth ?? 0);
          asset.height = Number(metadata.videoHeight ?? 0);
          asset.duration = Number(metadata.duration ?? 0);
        } finally {
          await extractor.release();
        }
      } else {
        const source = image.createImageSource(file.fd);
        try {
          const info = await source.getImageInfo();
          asset.width = info.size.width;
          asset.height = info.size.height;
          if (base64) {
            const buffer = new ArrayBuffer(asset.fileSize);
            const count = await fs.read(file.fd, buffer, { offset: 0 });
            if (count !== asset.fileSize) throw new ExpoError('ERR_IMAGE_READ', 'Incomplete image read');
            asset.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(buffer));
          }
        } finally {
          await source.release();
        }
      }
      return asset;
    } finally {
      await fs.close(file);
    }
  }
}
