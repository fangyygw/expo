import { ExpoModule, ExpoModuleContext<% if (project.features.includes('View')) { %>, ExpoViewConfig<% } %> } from '@expo-rnoh/expo-modules-core';
<% if (project.features.includes('SharedObject')) { %>
class <%- project.sharedObjectName %> {
  public count: number = 0;
}
<% } -%>

export class <%- project.moduleName %> extends ExpoModule {
  public name: string = '<%- project.name %>';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('helloAsync', async (): Promise<string> => 'Hello from HarmonyOS');
<% if (project.features.includes('View')) { -%>
    this.views['default'] = new ExpoViewConfig([], [<% if (project.features.includes('ViewEvent')) { %>'onTap'<% } %>]);
<% } -%>
<% if (project.features.includes('SharedObject')) { -%>
    const type = '<%- project.sharedObjectName %>';
    this.syncMethods.set('createCounter', (): number => {
      const counter = new <%- project.sharedObjectName %>();
      return context.resources.retain(type, counter, () => { counter.count = 0; });
    });
    this.syncMethods.set('getCount', (args: Object[]): number => {
      const counter = context.resources.get(args[0] as number, type) as <%- project.sharedObjectName %>;
      return counter.count;
    });
    this.syncMethods.set('setCount', (args: Object[]): null => {
      const counter = context.resources.get(args[0] as number, type) as <%- project.sharedObjectName %>;
      counter.count = args[1] as number;
      return null;
    });
<% } -%>
<% if (project.features.includes('Constant')) { -%>
    this.constants['PI'] = Math.PI;
<% } -%>
<% if (project.features.includes('Function')) { -%>
    this.syncMethods.set('hello', (): string => 'Hello world! 👋');
<% } -%>
<% if (project.features.includes('AsyncFunction')) { -%>
    this.methods.set('setValueAsync', async (args: Object[]): Promise<null> => {
<% if (project.features.includes('Event')) { -%>
      const payload: Record<string, Object> = { 'value': args[0] as string };
      this.sendEvent('onChange', payload);
<% } -%>
      return null;
    });
<% } -%>
  }
}
