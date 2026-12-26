// Package scopes come from manifests, never from the current process's environment.
// This module is also shipped in the standalone companion source workspace.
function scopeOf(name, expected) {
  const parts = typeof name === 'string' && /^(@[a-z0-9][a-z0-9._-]*)\/([a-z0-9][a-z0-9._-]*)$/.exec(name);
  if (parts && (expected === undefined || parts[2] === expected)) return parts[1];
}

function sdkName(scope, upstream) {
  if (typeof upstream !== 'string' || !/^(?:@expo\/)?[a-z0-9][a-z0-9._-]*$/.test(upstream))
    throw Error('Invalid upstream name: ' + upstream);
  const name = scope + '/' + upstream.replace(/^@expo\//, '');
  if (!scope || scopeOf(name) !== scope) throw Error('Invalid SDK scope: ' + scope);
  return name;
}

function sdkScope(name) {
  const scope = scopeOf(name, 'expo');
  if (!scope || scope === '@expo') throw Error('Invalid Harmony SDK entry: ' + name);
  return scope;
}

module.exports = { scopeOf, sdkName, sdkScope };
