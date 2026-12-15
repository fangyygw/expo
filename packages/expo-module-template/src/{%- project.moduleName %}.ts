import { NativeModule, requireNativeModule } from 'expo';
<% if (project.features.includes('Event') || project.features.includes('SharedObject')) { -%>

<% } -%>
<% if (project.features.includes('Event')) { -%>
import { <%- project.moduleName %>Events } from './<%- project.name %>.types';
<% } -%>
<% if (project.features.includes('SharedObject')) { -%>
<% if (project.platforms.includes('harmony')) { -%>
import { SharedObject } from 'expo-modules-core';
<% } -%>
import type { <%- project.sharedObjectName %> } from './<%- project.sharedObjectName %>';
<% } -%>

declare class <%- project.moduleName %> extends NativeModule<<% if (project.features.includes('Event')) { %><%- project.moduleName %>Events<% } else { %>{}<% } %>> {
  helloAsync(): Promise<string>;
<% if (project.features.includes('Constant')) { -%>
  PI: number;
<% } -%>
<% if (project.features.includes('Function')) { -%>
  hello(): string;
<% } -%>
<% if (project.features.includes('AsyncFunction')) { -%>
  setValueAsync(value: string): Promise<void>;
<% } -%>
<% if (project.features.includes('SharedObject')) { -%>
  <%- project.sharedObjectName %>: typeof <%- project.sharedObjectName %>;
<% } -%>
}

<% if (project.features.includes('SharedObject') && project.platforms.includes('harmony')) { -%>
type HarmonyCounter = {
  createCounter(): number;
  getCount(id: number): number;
  setCount(id: number, value: number): void;
};

const native = requireNativeModule<<%- project.moduleName %>>('<%- project.name %>');
if ('createCounter' in native) {
  const bridge = native as <%- project.moduleName %> & HarmonyCounter;
  // The HarmonyOS SharedObject constructor registers the native id for release.
  const HarmonyObject = SharedObject as new (id: number) => InstanceType<typeof SharedObject>;
  native.<%- project.sharedObjectName %> = class extends HarmonyObject {
    private readonly id: number;
    constructor() {
      const id = bridge.createCounter();
      super(id);
      this.id = id;
    }
    get count() { return bridge.getCount(this.id); }
    set count(value: number) { bridge.setCount(this.id, value); }
  };
}
export default native;
<% } else { -%>
export default requireNativeModule<<%- project.moduleName %>>('<%- project.name %>');
<% } -%>
