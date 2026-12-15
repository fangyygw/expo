<% if (project.platforms.includes('web')) { -%>
import { registerWebModule, NativeModule } from 'expo';
<%- webEventImport %>
class <%- project.moduleName %> extends NativeModule<<%- webEventType %>> {
  async helloAsync() { return "Hello from Web"; }
<%- webModuleSnippets %>}

export default registerWebModule(<%- project.moduleName %>, '<%- project.name %>');
<% } else { -%>
import { registerWebModule, NativeModule } from 'expo';
<%- webEventImport %>
// <%- project.moduleName %> is not available on the web platform.
class <%- project.moduleName %> extends NativeModule<<%- webEventType %>> {}

export default registerWebModule(<%- project.moduleName %>, '<%- project.name %>');
<% } -%>
