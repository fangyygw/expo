import {
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View
} from '@expo-rnoh/expo-modules-core';

export class ExpoUIModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoUI');
      View('Control', () => {
        Props(
          'kind',
          'value',
          'min',
          'max',
          'step',
          'label',
          'disabled',
          'glyph',
          'tint',
          'iconSize',
          'choices',
          'is24Hour',
          'trackTint',
          'thumbTint',
          'variant',
          'mode',
          'openGeneration',
          'closeGeneration',
          'disabledIndices',
          'menuJson',
          'longPress',
          'slotId',
          'slotIds',
          'detents',
          'fitToContents',
          'showDragBar',
          'dismissOnBack',
          'dismissOnOutside',
          'dismissOnSwipe',
          'cornerRadius',
          'pageMargin',
          'pageAnimated',
          'offscreenPageLimit',
          'appearance'
        );
        Events(
          'onValueChange',
          'onPress',
          'onDismiss',
          'onOpen',
          'onClose',
          'onPageScroll',
          'onPageScrollStateChanged'
        );
      });
    });
  }
}
