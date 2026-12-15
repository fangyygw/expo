// Shared by uri-scheme and the standalone HarmonyOS host generator. No build-time dependencies.
// HarmonyOS Deep Linking is an inbound ability skill. querySchemes is only for outgoing queries.
const viewData = 'ohos.want.action.viewData';
const browsable = 'entity.system.browsable';
const schemePattern = /^[a-zA-Z][a-zA-Z0-9+.-]*$/;

function normalizeScheme(value) {
  if (typeof value !== 'string' || !schemePattern.test(value.trim())) {
    throw new TypeError('Expected a URI scheme such as my-app, without a colon, host or path.');
  }
  return value.trim().toLowerCase();
}

function isWeb(scheme) {
  return scheme === 'http' || scheme === 'https';
}

function expoSchemes(exp) {
  // An explicit empty list opts this platform out without changing iOS or Android.
  const source = exp?.harmony?.scheme ?? exp?.scheme;
  if (source == null) return [];
  const result = new Set();
  for (const item of Array.isArray(source) ? source : [source]) {
    const scheme = normalizeScheme(item);
    if (!isWeb(scheme)) result.add(scheme);
  }
  return [...result];
}

function targetAbility(manifest, abilityName) {
  const module = manifest?.module;
  if (!Array.isArray(module?.abilities))
    throw new TypeError('Expected module.abilities in module.json5');
  const name = abilityName ?? module.mainElement ?? 'EntryAbility';
  const matches = module.abilities.filter((ability) => ability?.name === name);
  if (matches.length !== 1) throw new Error('Expected one HarmonyOS ability named ' + name);
  const ability = matches[0];
  if (ability.skills !== undefined && !Array.isArray(ability.skills))
    throw new TypeError('Expected an array of skills for ' + name);
  return ability;
}

function isLink(skill) {
  return (
    Array.isArray(skill?.actions) &&
    skill.actions.includes(viewData) &&
    Array.isArray(skill.entities) &&
    skill.entities.includes(browsable) &&
    Array.isArray(skill.uris)
  );
}

function uriScheme(uri) {
  return typeof uri?.scheme === 'string' && schemePattern.test(uri.scheme)
    ? uri.scheme.toLowerCase()
    : undefined;
}

function getSchemes(manifest, abilityName) {
  const result = new Set();
  for (const skill of targetAbility(manifest, abilityName).skills ?? []) {
    if (!isLink(skill)) continue;
    for (const uri of skill.uris) {
      const scheme = uriScheme(uri);
      if (scheme && !isWeb(scheme)) result.add(scheme);
    }
  }
  return [...result];
}

function schemeStatus(manifest, scheme, abilityName) {
  const name = normalizeScheme(scheme);
  if (isWeb(name)) return 'web';
  let status = 'absent';
  // Inspect all matching URIs before editing. A second registration could constrain
  // the same scheme by host, path, MIME type, verification or another action.
  for (const skill of targetAbility(manifest, abilityName).skills ?? []) {
    if (!Array.isArray(skill?.uris)) continue;
    const matches = skill.uris.filter((uri) => uriScheme(uri) === name);
    if (!matches.length) continue;
    if (
      !isLink(skill) ||
      skill.actions.length !== 1 ||
      skill.entities.length !== 1 ||
      Object.keys(skill).some((key) => !['entities', 'actions', 'uris'].includes(key)) ||
      matches.some((uri) => Object.keys(uri).length !== 1)
    )
      return 'restricted';
    status = 'registered';
  }
  return status;
}

function addScheme(manifest, scheme, abilityName) {
  const name = normalizeScheme(scheme);
  if (schemeStatus(manifest, name, abilityName) !== 'absent') return false;
  const ability = targetAbility(manifest, abilityName);
  (ability.skills ??= []).push({
    actions: [viewData],
    entities: [browsable],
    uris: [{ scheme: name }],
  });
  return true;
}

function removeScheme(manifest, scheme, abilityName) {
  const name = normalizeScheme(scheme);
  if (schemeStatus(manifest, name, abilityName) !== 'registered') return false;
  const { skills } = targetAbility(manifest, abilityName);
  let changed = false;
  for (let i = skills.length - 1; i >= 0; i--) {
    const skill = skills[i];
    if (!isLink(skill)) continue;
    const keep = skill.uris.filter((uri) => uriScheme(uri) !== name);
    if (keep.length === skill.uris.length) continue;
    if (keep.length) skill.uris = keep;
    else skills.splice(i, 1);
    changed = true;
  }
  return changed;
}

module.exports = {
  normalizeScheme,
  schemeStatus,
  getSchemes,
  addScheme,
  removeScheme,
  expoSchemes,
};
