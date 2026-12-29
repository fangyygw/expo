'use strict';

const { createRunOncePlugin, withHarmonyModuleJson5 } = require('expo/config-plugins');
const pkg = require('./package.json');

const HARMONY_SUPPORTS_RTL_KEY = 'ExpoLocalization_supportsRTL';
const HARMONY_FORCES_RTL_KEY = 'ExpoLocalization_forcesRTL';
const HARMONY_SUPPORTED_LOCALES_KEY = 'ExpoLocalization_supportedLocales';

function isValidBCP47(tag) {
  try {
    return !!new Intl.Locale(tag);
  } catch {
    return false;
  }
}

function assertLocale(value) {
  if (typeof value !== 'string' || !isValidBCP47(value)) {
    throw new Error(
      `Invalid supportedLocales entry ${JSON.stringify(value)}: must be a BCP-47 locale tag.`
    );
  }
}

function upsertMetadata(ability, name, value) {
  const existing = Array.isArray(ability.metadata)
    ? ability.metadata.filter((entry) => entry?.name !== name)
    : [];

  if (value !== null && value !== undefined) {
    existing.push({ name, value });
  }

  if (existing.length > 0) {
    ability.metadata = existing;
  } else {
    delete ability.metadata;
  }
}

function resolveSupportedLocales(merged) {
  const raw = merged.supportedLocales;
  if (Array.isArray(raw)) {
    return raw;
  }
  if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.harmony)) {
      return raw.harmony;
    }
    return null;
  }
  return null;
}

function setHarmonyLocalizationMetadata(config, props, moduleJson5) {
  const merged = { ...(config?.extra || {}), ...(props || {}) };
  const supportedLocales = resolveSupportedLocales(merged);
  if (supportedLocales !== null) {
    supportedLocales.forEach(assertLocale);
  }

  const moduleSection = moduleJson5.module;
  const abilities = Array.isArray(moduleSection?.abilities) ? moduleSection.abilities : undefined;
  const targetAbility =
    abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];

  if (!targetAbility) {
    return moduleJson5;
  }

  upsertMetadata(
    targetAbility,
    HARMONY_SUPPORTS_RTL_KEY,
    typeof merged.supportsRTL === 'boolean' ? String(merged.supportsRTL) : null
  );
  upsertMetadata(
    targetAbility,
    HARMONY_FORCES_RTL_KEY,
    typeof merged.forcesRTL === 'boolean' ? String(merged.forcesRTL) : null
  );
  upsertMetadata(
    targetAbility,
    HARMONY_SUPPORTED_LOCALES_KEY,
    supportedLocales && supportedLocales.length > 0 ? supportedLocales.join(',') : null
  );

  return moduleJson5;
}

function withHarmony(config, props) {
  return withHarmonyModuleJson5(config, (modConfig) => {
    modConfig.modResults = setHarmonyLocalizationMetadata(modConfig, props, modConfig.modResults);
    return modConfig;
  });
}

const plugin = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
plugin.HARMONY_SUPPORTS_RTL_KEY = HARMONY_SUPPORTS_RTL_KEY;
plugin.HARMONY_FORCES_RTL_KEY = HARMONY_FORCES_RTL_KEY;
plugin.HARMONY_SUPPORTED_LOCALES_KEY = HARMONY_SUPPORTED_LOCALES_KEY;
plugin.setHarmonyLocalizationMetadata = setHarmonyLocalizationMetadata;
module.exports = plugin;
