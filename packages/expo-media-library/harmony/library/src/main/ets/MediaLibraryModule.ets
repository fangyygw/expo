import { photoAccessHelper as photos } from '@kit.MediaLibraryKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { dataSharePredicates } from '@kit.ArkData';
import { ExpoModule, ExpoModuleContext, ExpoError } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions } from '@expo-rnoh/expo-modules-core';

class AssetData {
  public id: string;
  public uri: string;
  public filename: string;
  public mediaType: string;
  public width: number;
  public height: number;
  public duration: number;
  public isFavorite: boolean;
  public creationTime: number;
  public modificationTime: number;
  constructor(asset: photos.PhotoAsset) {
    this.id = asset.uri;
    this.uri = asset.uri;
    this.filename = asset.displayName;
    this.mediaType = asset.photoType === photos.PhotoType.VIDEO ? 'video' : 'photo';
    this.width = Number(asset.get(photos.PhotoKeys.WIDTH));
    this.height = Number(asset.get(photos.PhotoKeys.HEIGHT));
    this.isFavorite = Boolean(asset.get(photos.PhotoKeys.FAVORITE));
    this.duration = Number(asset.get(photos.PhotoKeys.DURATION)) / 1000;
    this.creationTime = Number(asset.get(photos.PhotoKeys.DATE_ADDED)) * 1000;
    this.modificationTime = Number(asset.get(photos.PhotoKeys.DATE_MODIFIED)) * 1000;
  }
}

class Page {
  public assets: AssetData[] = [];
  public endCursor: string = '';
  public hasNextPage: boolean = false;
  public totalCount: number = 0;
}

class AlbumRecord {
  public id: string;
  public title: string;
  public assetCount: number;
  constructor(album: photos.Album) {
    this.id = album.albumUri;
    this.title = album.albumName;
    this.assetCount = album.count;
  }
}
interface Options { album?: string; first?: number; after?: string; mediaType?: string[]; }

export class MediaLibraryModule extends ExpoModule {
  public name: string = 'ExpoMediaLibrary';
  constructor(context: ExpoModuleContext) {
    super(context);
    const permissions = new ExpoPermissions(context);
    this.methods.set('getPermissionsAsync', async () => permissions.check('ohos.permission.READ_IMAGEVIDEO'));
    this.methods.set('requestPermissionsAsync', () => permissions.request(['ohos.permission.READ_IMAGEVIDEO']));
    this.methods.set('getAlbumsAsync', async () => {
      const helper = photos.getPhotoAccessHelper(context.ability);
      const result = await helper.getAlbums(photos.AlbumType.USER,photos.AlbumSubtype.USER_GENERIC);
      try {
        return (await result.getAllObjects()).map((item: photos.Album) => new AlbumRecord(item));
      } finally { result.close(); }
    });
    this.methods.set('deleteAssetsAsync', async (args: Object[]) => {
      await photos.MediaAssetChangeRequest.deleteAssets(context.ability,args[0] as string[]);
      this.sendEvent('mediaLibraryDidChange',true);
      return true;
    });
    this.methods.set('getAssetsAsync', (args: Object[]) => this.query(args[0] as Options));
    this.methods.set('getAssetInfoAsync', async (args: Object[]) => {
      const page = await this.query({first:1},args[0] as string);
      return page.assets[0] ?? null;
    });
    this.methods.set('createAssetAsync', async (args: Object[]) => {
      const uri = await this.save(args[0] as string);
      return (await this.query({first:1},uri)).assets[0];
    });
    this.methods.set('saveToLibraryAsync', async (args: Object[]): Promise<null> => {
      await this.save(args[0] as string);
      return null;
    });
    this.methods.set('presentPermissionsPicker', async (): Promise<null> => {
      const result = await new photos.PhotoViewPicker().select();
      this.sendEvent('mediaLibraryDidChange',result.photoUris);
      return null;
    });
  }

  private async save(uri: string): Promise<string> {
    const name = new fileUri.FileUri(uri).name;
    const ext = name.slice(name.lastIndexOf('.') + 1);
    const video = /^(mp4|mov|mkv|3gp|avi)$/i.test(ext);
    const config: photos.PhotoCreationConfig = {
      title: name.substring(0,name.lastIndexOf('.')), fileNameExtension: ext,
      photoType: video ? photos.PhotoType.VIDEO : photos.PhotoType.IMAGE
    };
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    const selected = await helper.showAssetsCreationDialog([uri],[config]);
    if (!selected.length) throw new ExpoError('ERR_MEDIA_LIBRARY_CANCELED','Save cancelled');
    const input = await fs.open(uri,fs.OpenMode.READ_ONLY);
    try {
      const output = await fs.open(selected[0],fs.OpenMode.WRITE_ONLY);
      try {
        await fs.copyFile(input.fd,output.fd);
      } finally { await fs.close(output); }
    } finally { await fs.close(input); }
    this.sendEvent('mediaLibraryDidChange',true);
    return selected[0];
  }

  private async query(options: Options, uri?: string): Promise<Page> {
    const helper = photos.getPhotoAccessHelper(this.context.ability);
    const predicates = new dataSharePredicates.DataSharePredicates();
    if (uri) predicates.equalTo(photos.PhotoKeys.URI,uri);
    if (options?.mediaType?.length === 1 && options.mediaType[0] !== 'all') {
      predicates.equalTo(photos.PhotoKeys.PHOTO_TYPE,options.mediaType[0] === 'video' ? photos.PhotoType.VIDEO : photos.PhotoType.IMAGE);
    }
    predicates.orderByDesc(photos.PhotoKeys.DATE_ADDED);
    const columns: string[] = [photos.PhotoKeys.WIDTH,photos.PhotoKeys.HEIGHT,photos.PhotoKeys.DURATION,
      photos.PhotoKeys.DATE_ADDED,photos.PhotoKeys.DATE_MODIFIED,photos.PhotoKeys.FAVORITE];
    const query: photos.FetchOptions = {fetchColumns:columns,predicates:predicates};
    let result: photos.FetchResult<photos.PhotoAsset>;
    if (options?.album) {
      const albums = await helper.getAlbums(photos.AlbumType.USER,photos.AlbumSubtype.USER_GENERIC);
      try {
        const album = (await albums.getAllObjects()).find((entry: photos.Album) => entry.albumUri === options.album);
        if (!album) throw new ExpoError('ERR_ALBUM_NOT_FOUND','Unknown album');
        result = await album.getAssets(query);
      } finally { albums.close(); }
    } else {
      result = await helper.getAssets(query);
    }
    try {
      const page = new Page();
      page.totalCount = result.getCount();
      const offset = Number(options?.after ?? 0);
      const end = Math.min(page.totalCount,offset + (options?.first ?? 20));
      for (let i = offset; i < end; i++) {
        page.assets.push(new AssetData(await result.getObjectByPosition(i)));
      }
      page.endCursor = String(end);
      page.hasNextPage = end < page.totalCount;
      return page;
    } finally { result.close(); }
  }
}
