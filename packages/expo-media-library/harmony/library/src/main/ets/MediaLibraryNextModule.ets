import { MediaLibraryModule } from './MediaLibraryModule';

export class MediaLibraryNextModule extends MediaLibraryModule {
  protected override moduleName(): string {
    return 'ExpoMediaLibraryNext';
  }

  protected override isNextModule(): boolean {
    return true;
  }
}
