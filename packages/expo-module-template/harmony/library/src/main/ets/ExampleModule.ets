<%
  const coreImports = ['AsyncFunction', 'Module', 'ModuleDefinition', 'ModuleDefinitionData', 'Name'];
  if (project.features.includes('SharedObject')) coreImports.push('Class', 'Constructor', 'Property', 'SharedObject');
  if (project.features.includes('Constant')) coreImports.push('Constant');
  if (project.features.includes('Event') || project.features.includes('ViewEvent')) coreImports.push('Events');
  if (project.features.includes('Function') || project.features.includes('SharedObject')) coreImports.push('Function');
  if (project.features.includes('View')) coreImports.push('View');
  coreImports.sort();
-%>
import { <%- coreImports.join(', ') %> } from '@expo-rnoh/expo-modules-core';
<% if (project.features.includes('SharedObject')) { %>
class <%- project.sharedObjectName %> extends SharedObject {
  public count: number = 0;

  public override getSharedObjectModuleName(): string {
    return '<%- project.name %>';
  }

  public override getSharedObjectClassName(): string {
    return '<%- project.sharedObjectName %>';
  }

  public override sharedObjectDidRelease(): void {
    this.count = 0;
  }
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
        Constructor((args: Object[]): <%- project.sharedObjectName %> => {
          const counter = new <%- project.sharedObjectName %>();
          if (args.length > 0 && typeof args[0] === 'number') {
            counter.count = args[0] as number;
          }
          return counter;
        });
        Property(
          'count',
          (args: Object[]): number => {
            const counter = args[0] as <%- project.sharedObjectName %>;
            return counter.count;
          },
          (args: Object[]): void => {
            const counter = args[0] as <%- project.sharedObjectName %>;
            counter.count = args[1] as number;
          }
        );
        Function('increment', (args: Object[]): number => {
          const counter = args[0] as <%- project.sharedObjectName %>;
          const delta = args.length > 1 && typeof args[1] === 'number' ? args[1] as number : 1;
          counter.count += delta;
          return counter.count;
        });
      });
<% } -%>
    });
  }
}
