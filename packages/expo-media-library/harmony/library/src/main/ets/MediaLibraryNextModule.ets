import { MediaLibraryModule } from './MediaLibraryModule';

export class MediaLibraryNextModule extends MediaLibraryModule {
  public override name: string = 'ExpoMediaLibraryNext';

  protected override isNextModule(): boolean {
    return true;
  }
}
