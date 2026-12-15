import { print } from '@kit.BasicServicesKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { printer, PrintOptions } from './PrintRenderer';

export class PrintModule extends ExpoModule {
  public name: string = 'ExpoPrint';
  constructor(context: ExpoModuleContext) {
    super(context);
    const orientation: Record<string,string> = {'portrait':'portrait','landscape':'landscape'};
    this.constants['Orientation'] = orientation;
    this.methods.set('printToFileAsync',(args: Object[]) => printer.generate(context,args[0] as PrintOptions));
    this.methods.set('print',async (args: Object[]): Promise<null> => {
      const options = args[0] as PrintOptions;
      const uri = options.uri ?? (await printer.generate(context,options)).uri;
      await print.print([uri],context.ability);
      return null;
    });
  }
}
