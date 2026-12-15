// Read the installed manifest at runtime so ncc cannot inline a build-time name.
export const CLI_NAME: string = process.getBuiltinModule('module').createRequire(__filename)(
  '../package.json'
).name;
