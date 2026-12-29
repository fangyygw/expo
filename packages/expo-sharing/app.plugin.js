'use strict';

const { createRunOncePlugin, withHarmonyModuleJson5 } = require('expo/config-plugins');
const pkg = require('./package.json');

const SEND_DATA_ACTION = 'ohos.want.action.sendData';
const DEFAULT_MAX_FILES = 10;
const DEFAULT_UTDS = [
  'general.image',
  'general.text',
  'general.hyperlink',
  'general.video',
  'general.audio',
  'general.file',
];

function mimeTypeToUtds(mime) {
  const normalized = String(mime || '').trim().toLowerCase();
  switch (normalized) {
    case 'image/*':
      return ['general.image'];
    case 'image/png':
      return ['general.png'];
    case 'image/jpeg':
    case 'image/jpg':
      return ['general.jpeg'];
    case 'image/webp':
      return ['general.webp'];
    case 'image/gif':
      return ['general.gif'];
    case 'video/*':
      return ['general.video'];
    case 'audio/*':
      return ['general.audio'];
    case 'text/plain':
    case 'text/*':
      return ['general.text', 'general.hyperlink'];
    case 'text/html':
      return ['general.html'];
    case 'application/pdf':
      return ['com.adobe.pdf'];
    case '*/*':
    case 'application/*':
      return ['general.file'];
    default:
      return ['general.file'];
  }
}

function upsertUri(byUtd, entry) {
  if (!entry || typeof entry.utd !== 'string' || entry.utd.trim().length === 0) {
    return;
  }
  const utd = entry.utd.trim();
  const scheme = typeof entry.scheme === 'string' && entry.scheme.trim().length > 0
    ? entry.scheme.trim()
    : 'file';
  const maxFileSupported = Number.isInteger(entry.maxFileSupported) && entry.maxFileSupported > 0
    ? entry.maxFileSupported
    : DEFAULT_MAX_FILES;
  const existing = byUtd.get(utd);
  if (existing) {
    existing.maxFileSupported = Math.max(existing.maxFileSupported, maxFileSupported);
    return;
  }
  byUtd.set(utd, { scheme, utd, maxFileSupported });
}

function resolveUris(props) {
  const harmonyProps = props?.harmony;
  const defaultMax =
    Number.isInteger(harmonyProps?.maxFileSupported) && harmonyProps.maxFileSupported > 0
      ? harmonyProps.maxFileSupported
      : DEFAULT_MAX_FILES;
  const byUtd = new Map();

  if (Array.isArray(harmonyProps?.uris) && harmonyProps.uris.length > 0) {
    for (const item of harmonyProps.uris) {
      upsertUri(byUtd, {
        scheme: item?.scheme ?? 'file',
        utd: item?.utd,
        maxFileSupported: item?.maxFileSupported ?? defaultMax,
      });
    }
  } else if (Array.isArray(harmonyProps?.utds) && harmonyProps.utds.length > 0) {
    for (const utd of harmonyProps.utds) {
      upsertUri(byUtd, { scheme: 'file', utd, maxFileSupported: defaultMax });
    }
  } else if (
    props?.android?.enabled === true &&
    (Array.isArray(props.android.singleShareMimeTypes) ||
      Array.isArray(props.android.multipleShareMimeTypes))
  ) {
    for (const mime of props.android.singleShareMimeTypes ?? []) {
      for (const utd of mimeTypeToUtds(mime)) {
        upsertUri(byUtd, { scheme: 'file', utd, maxFileSupported: 1 });
      }
    }
    for (const mime of props.android.multipleShareMimeTypes ?? []) {
      for (const utd of mimeTypeToUtds(mime)) {
        upsertUri(byUtd, { scheme: 'file', utd, maxFileSupported: defaultMax });
      }
    }
  }

  if (byUtd.size === 0) {
    for (const utd of DEFAULT_UTDS) {
      upsertUri(byUtd, { scheme: 'file', utd, maxFileSupported: defaultMax });
    }
  }

  return [...byUtd.values()];
}

function withHarmony(config, props) {
  const harmonyProps = props?.harmony;
  if (harmonyProps?.enabled === false) {
    return config;
  }
  const enabled =
    harmonyProps?.enabled === true ||
    (harmonyProps === undefined && props?.android?.enabled === true);
  if (!enabled) {
    return config;
  }

  const targetUris = resolveUris(props);
  return withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities = (moduleConfig.abilities ??= []);
    const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    if (!entryAbility) {
      return modConfig;
    }

    entryAbility.exported = true;
    const skills = (entryAbility.skills ??= []);
    let shareSkill = skills.find(
      (skill) => Array.isArray(skill.actions) && skill.actions.includes(SEND_DATA_ACTION)
    );
    if (!shareSkill) {
      shareSkill = {
        actions: [SEND_DATA_ACTION],
        uris: [],
      };
      skills.push(shareSkill);
    }

    const uris = (shareSkill.uris ??= []);
    for (const entry of targetUris) {
      const existing = uris.find((item) => item.utd === entry.utd);
      if (existing) {
        existing.scheme = existing.scheme || entry.scheme;
        existing.maxFileSupported = Math.max(
          Number.isInteger(existing.maxFileSupported) ? existing.maxFileSupported : 0,
          entry.maxFileSupported
        );
      } else {
        uris.push({
          scheme: entry.scheme,
          utd: entry.utd,
          maxFileSupported: entry.maxFileSupported,
        });
      }
    }
    return modConfig;
  });
}

module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
