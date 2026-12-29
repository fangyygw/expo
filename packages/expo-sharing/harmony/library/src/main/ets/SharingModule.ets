import { fileIo, fileUri } from '@kit.CoreFileKit';
import { systemShare } from '@kit.ShareKit';
import { uniformTypeDescriptor as utd } from '@kit.ArkData';
import { Want } from '@kit.AbilityKit';
import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnWant,
} from '@expo-rnoh/expo-modules-core';

interface AnchorRect {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

interface Options {
  mimeType?: string;
  dialogTitle?: string;
  anchor?: AnchorRect;
}

function basenameFromUri(uri: string): string {
  const clean = uri.split('?')[0].split('#')[0];
  const slashIndex = clean.lastIndexOf('/');
  const rawName = slashIndex >= 0 ? clean.substring(slashIndex + 1) : clean;
  try {
    return decodeURIComponent(rawName);
  } catch {
    return rawName;
  }
}

function normalizeShareUri(raw: string): string {
  if (typeof raw !== 'string') {
    throw new ExpoError('ERR_SHARING_INVALID_URL', 'Only local file URLs are supported');
  }
  const trimmed = raw.trim();
  if (
    trimmed.length === 0 ||
    new RegExp('^https?://', 'i').test(trimmed)
  ) {
    throw new ExpoError('ERR_SHARING_INVALID_URL', 'Only local file URLs are supported');
  }
  if (trimmed.startsWith('file:///')) {
    const withoutScheme = trimmed.substring('file://'.length).split('?')[0].split('#')[0];
    let decodedPath: string;
    try {
      decodedPath = decodeURIComponent(withoutScheme);
    } catch {
      decodedPath = withoutScheme;
    }
    return fileUri.getUriFromPath(decodedPath);
  }
  if (trimmed.startsWith('/')) {
    return fileUri.getUriFromPath(trimmed);
  }
  if (trimmed.startsWith('file://') || trimmed.startsWith('datashare://')) {
    return trimmed;
  }
  throw new ExpoError('ERR_SHARING_INVALID_URL', 'Only local file URLs are supported');
}

function extractExtension(uri: string): string {
  const clean = uri.split('?')[0].split('#')[0];
  const slashIndex = clean.lastIndexOf('/');
  const base = slashIndex >= 0 ? clean.substring(slashIndex + 1) : clean;
  const lastDot = base.lastIndexOf('.');
  if (lastDot > 0) {
    return base.substring(lastDot);
  }
  return '';
}

function resolveUtd(uri: string, mimeType?: string): string {
  if (mimeType !== undefined && mimeType.length > 0) {
    try {
      const byMime = utd.getUniformDataTypeByMIMEType(mimeType);
      if (byMime && byMime.length > 0) {
        return byMime;
      }
    } catch {
      // Fall through to extension lookup below.
    }
  }
  const ext = extractExtension(uri);
  if (ext.length > 1) {
    try {
      const byExt = utd.getUniformDataTypeByFilenameExtension(ext);
      if (byExt && byExt.length > 0) {
        return byExt;
      }
    } catch {
      // Fall through to general file type below.
    }
  }
  return 'general.file';
}

function isMediaUtd(utdType: string, mimeType?: string): boolean {
  if (mimeType !== undefined && (mimeType.startsWith('image/') || mimeType.startsWith('video/'))) {
    return true;
  }
  try {
    const desc = utd.getTypeDescriptor(utdType);
    const mime = desc?.mimeTypes?.[0] ?? '';
    return mime.startsWith('image/') || mime.startsWith('video/');
  } catch {
    return false;
  }
}

async function resolveContentSize(uri: string): Promise<number | null> {
  let file: fileIo.File | null = null;
  try {
    file = await fileIo.open(uri, fileIo.OpenMode.READ_ONLY);
    const stat = await fileIo.stat(file.fd);
    return stat.size;
  } catch {
    try {
      const filePath = new fileUri.FileUri(uri).path;
      const stat = await fileIo.stat(filePath);
      return stat.size;
    } catch {
      return null;
    }
  } finally {
    if (file !== null) {
      try {
        await fileIo.close(file.fd);
      } catch {
        // Ignore close errors.
      }
    }
  }
}

class Payload {
  public value: string;
  public shareType: string;
  public mimeType?: string;
  public contentUri: string | null;
  public contentType: string;
  public contentMimeType: string | null;
  public originalName: string | null = null;
  public contentSize: number | null = null;

  constructor(record: systemShare.SharedRecord) {
    let mime: string | undefined = undefined;
    try {
      mime = utd.getTypeDescriptor(record.utd)?.mimeTypes[0];
    } catch {
      mime = undefined;
    }
    this.value = record.uri ?? record.content ?? '';
    this.contentUri = record.uri ?? null;
    this.mimeType = mime;
    this.contentMimeType = mime ?? null;
    this.shareType = record.uri ? 'file' : 'text';
    if (mime?.startsWith('image/')) {
      this.shareType = 'image';
    } else if (mime?.startsWith('video/')) {
      this.shareType = 'video';
    } else if (mime?.startsWith('audio/')) {
      this.shareType = 'audio';
    } else if (new RegExp('^https?://').test(this.value)) {
      this.shareType = 'url';
    }
    this.contentType = this.shareType === 'url' ? 'website' : this.shareType;
    if (record.uri) {
      let name: string | null = null;
      try {
        const parsedName = new fileUri.FileUri(record.uri).name;
        name = parsedName.length > 0 ? parsedName : basenameFromUri(record.uri);
      } catch {
        name = basenameFromUri(record.uri);
      }
      if (name === null || name.length === 0) {
        this.originalName = record.title !== undefined && record.title.length > 0 ? record.title : null;
      } else {
        this.originalName = name;
      }
    }
  }
}

export class SharingModule extends Module {
  private payloads: Payload[] = [];
  private pending: Promise<void> = Promise.resolve();
  private generation: number = 0;
  private activeDismiss: (() => void) | null = null;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSharing');
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => {
        return canIUse('SystemCapability.Collaboration.SystemShare');
      });
      AsyncFunction('shareAsync', async (args: Object[]): Promise<null> => {
        if (!canIUse('SystemCapability.Collaboration.SystemShare')) {
          throw new ExpoError('ERR_SHARING_UNAVAILABLE', 'System share is not available on this device');
        }
        const normalizedUri = normalizeShareUri(args[0] as string);
        const options = args[1] as Options | undefined;
        const resolvedUtd = resolveUtd(normalizedUri, options?.mimeType);
        const record: systemShare.SharedRecord = {
          utd: resolvedUtd,
          uri: normalizedUri,
        };
        if (options?.dialogTitle !== undefined) {
          record.title = options.dialogTitle;
        }
        const data = new systemShare.SharedData(record);
        const controller = new systemShare.ShareController(data);
        const previewMode = isMediaUtd(resolvedUtd, options?.mimeType)
          ? systemShare.SharePreviewMode.DETAIL
          : systemShare.SharePreviewMode.DEFAULT;
        const controllerOptions: systemShare.ShareControllerOptions = {
          selectionMode: systemShare.SelectionMode.SINGLE,
          previewMode: previewMode,
        };
        const anchor = options?.anchor;
        if (anchor && (anchor.x !== undefined || anchor.y !== undefined)) {
          const offset: systemShare.Offset = {
            x: anchor.x ?? 0,
            y: anchor.y ?? 0,
          };
          const anchorObj: systemShare.ShareControllerAnchor = {
            windowOffset: offset,
          };
          if (anchor.width !== undefined || anchor.height !== undefined) {
            const size: systemShare.Size = {
              width: anchor.width ?? 0,
              height: anchor.height ?? 0,
            };
            anchorObj.size = size;
          }
          controllerOptions.anchor = anchorObj;
        }
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const onDismiss = (): void => {
            if (settled) {
              return;
            }
            settled = true;
            try {
              controller.off('dismiss', onDismiss);
            } catch {
              // Ignore listener cleanup errors.
            }
            if (this.activeDismiss === onDismiss) {
              this.activeDismiss = null;
            }
            resolve();
          };
          this.activeDismiss = onDismiss;
          controller.on('dismiss', onDismiss);
          controller.show(this.appContext.ability, controllerOptions).catch((error: Object) => {
            if (settled) {
              return;
            }
            settled = true;
            try {
              controller.off('dismiss', onDismiss);
            } catch {
              // Ignore listener cleanup errors.
            }
            if (this.activeDismiss === onDismiss) {
              this.activeDismiss = null;
            }
            reject(error as Error);
          });
        });
        return null;
      });
      Function('getSharedPayloads', () => this.payloads);
      AsyncFunction('getResolvedSharedPayloadsAsync', async () => {
        await this.pending;
        return this.payloads;
      });
      Function('clearSharedPayloads', () => {
        this.generation++;
        this.payloads = [];
        return null;
      });
      OnDestroy(() => {
        if (this.activeDismiss !== null) {
          const fn = this.activeDismiss;
          this.activeDismiss = null;
          fn();
        }
      });
      OnWant((want: Want) => {
        const params = want.parameters;
        const hasShareData =
          want.action === 'ohos.want.action.sendData' ||
          want.action === 'ohos.want.action.sendMultipleData' ||
          (params !== undefined && params['ability.params.udkey'] !== undefined);
        if (!hasShareData) {
          return;
        }
        const current = ++this.generation;
        this.payloads = [];
        this.pending = systemShare.getSharedData(want).then(async (data: systemShare.SharedData) => {
          const list = data.getRecords().map((item: systemShare.SharedRecord) => new Payload(item));
          if (this.generation === current) {
            this.payloads = list;
          }
          for (let i = 0; i < list.length; i++) {
            const payload = list[i];
            if (payload.contentUri !== null && payload.contentUri.length > 0) {
              payload.contentSize = await resolveContentSize(payload.contentUri);
            }
          }
        }).catch((error: Error) => console.warn(error.message));
      });
    });
  }
}
