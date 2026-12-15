import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class ExpoUIModule extends ExpoModule {
  public name: string = 'ExpoUI';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['Control'] = new ExpoViewConfig(
      ['kind','value','min','max','step','label','disabled','glyph','tint','iconSize','choices',
        'is24Hour','trackTint','thumbTint'],['onValueChange','onPress']);
  }
}
