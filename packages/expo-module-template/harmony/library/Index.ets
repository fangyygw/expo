export { <%- project.moduleName %> } from './src/main/ets/<%- project.moduleName %>';
<% if (project.features.includes('View')) { -%>
export { <%- project.viewName %> } from './src/main/ets/<%- project.viewName %>';
<% } -%>
