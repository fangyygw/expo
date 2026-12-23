<%
  const coreImports = ['AsyncFunction', 'Module', 'ModuleDefinition', 'ModuleDefinitionData', 'Name'];
  if (project.features.includes('SharedObject')) coreImports.push('Class');
  if (project.features.includes('Constant')) coreImports.push('Constant');
  if (project.features.includes('Event') || project.features.includes('ViewEvent')) coreImports.push('Events');
  if (project.features.includes('Function') || project.features.includes('SharedObject')) coreImports.push('Function');
  if (project.features.includes('View')) coreImports.push('View');
  coreImports.sort();
-%>
import { <%- coreImports.join(', ') %> } from '@expo-rnoh/expo-modules-core';
<% if (project.features.includes('SharedObject')) { %>
class <%- project.sharedObjectName %> {
  public count: number = 0;
}
<% } -%>

export class <%- project.moduleName %> extends Module {
  override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('<%- project.name %>');

      AsyncFunction('helloAsync', async (): Promise<string> => {
        return 'Hello from HarmonyOS';
      });
<% if (project.features.includes('Event')) { %>
      Events('onChange');
<% } -%>
<% if (project.features.includes('Constant')) { %>
      Constant('PI', (): number => {
        return Math.PI;
      });
<% } -%>
<% if (project.features.includes('Function')) { %>
      Function('hello', (): string => {
        return 'Hello world! 👋';
      });
<% } -%>
<% if (project.features.includes('AsyncFunction')) { %>
      AsyncFunction('setValueAsync', async (args: Object[]): Promise<null> => {
<% if (project.features.includes('Event')) { -%>
        const payload: Record<string, Object> = { 'value': args[0] as string };
        this.sendEvent('onChange', payload);
<% } -%>
        return null;
      });
<% } -%>
<% if (project.features.includes('View')) { %>
      View('<%- project.viewName %>', () => {
<% if (project.features.includes('ViewEvent')) { -%>
        Events('onTap');
<% } -%>
      });
<% } -%>
<% if (project.features.includes('SharedObject')) { %>
      Class('<%- project.sharedObjectName %>', () => {
        Function('createCounter', (): number => {
          const counter = new <%- project.sharedObjectName %>();
          return this.appContext.resources.retain('<%- project.sharedObjectName %>', counter, () => {
            counter.count = 0;
          });
        });
        Function('getCount', (args: Object[]): number => {
          const counter = this.appContext.resources.get(args[0] as number, '<%- project.sharedObjectName %>') as <%- project.sharedObjectName %>;
          return counter.count;
        });
        Function('setCount', (args: Object[]): null => {
          const counter = this.appContext.resources.get(args[0] as number, '<%- project.sharedObjectName %>') as <%- project.sharedObjectName %>;
          counter.count = args[1] as number;
          return null;
        });
      });
<% } -%>
    });
  }
}
