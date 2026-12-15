import { systemShare } from '@kit.ShareKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { Want } from '@kit.AbilityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface Options {
  mimeType?: string;
  dialogTitle?: string;
}

class Payload {
  public value: string;
  public shareType: string;
  public mimeType?: string;
  public contentUri: string | null;
  public contentType: string;
  public contentMimeType: string | null;

  constructor(record: systemShare.SharedRecord) {
    const mime = utd.getTypeDescriptor(record.utd)?.mimeTypes[0];
    this.value = record.uri ?? record.content ?? '';
    this.contentUri = record.uri ?? null;
    this.mimeType = mime;
    this.contentMimeType = mime ?? null;
    this.shareType = record.uri ? 'file' : 'text';
    if (mime?.startsWith('image/')) this.shareType = 'image';
    else if (mime?.startsWith('video/')) this.shareType = 'video';
    else if (mime?.startsWith('audio/')) this.shareType = 'audio';
    else if (/^https?:\/\//.test(this.value)) this.shareType = 'url';
    this.contentType = this.shareType === 'url' ? 'website' : this.shareType;
  }
}

export class SharingModule extends ExpoModule {
  public name: string = 'ExpoSharing';
  private payloads: Payload[] = [];
  private pending: Promise<void> = Promise.resolve();
  private generation: number = 0;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('shareAsync', async (args: Object[]): Promise<null> => {
      const uri = args[0] as string;
      const options = args[1] as Options;
      const extension = uri.slice(uri.lastIndexOf('.'));
      const type = options?.mimeType ? utd.getUniformDataTypeByMIMEType(options.mimeType) :
        utd.getUniformDataTypeByFilenameExtension(extension);
      const data = new systemShare.SharedData({utd: type || 'general.file', uri: uri, title: options?.dialogTitle});
      const controller = new systemShare.ShareController(data);
      await controller.show(context.ability, {});
      return null;
    });
    this.syncMethods.set('getSharedPayloads', () => this.payloads);
    this.methods.set('getResolvedSharedPayloadsAsync', async () => {
      await this.pending;
      return this.payloads;
    });
    this.syncMethods.set('clearSharedPayloads', () => {
      this.generation++;
      this.payloads = [];
      return null;
    });
  }

  public override onWant(want: Want): void {
    if (want.action !== 'ohos.want.action.sendData' && want.action !== 'ohos.want.action.sendMultipleData') return;
    const current = ++this.generation;
    this.payloads = [];
    this.pending = systemShare.getSharedData(want).then((data: systemShare.SharedData) => {
      if (this.generation === current) this.payloads = data.getRecords().map((item: systemShare.SharedRecord) => new Payload(item));
    }).catch((error: Error) => console.warn(error.message));
  }
}
