import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

import type { Props } from './withStatusBar';

export const HARMONY_ENTRY_ABILITY_PATH = 'entry/src/main/ets/EntryAbility.ets';

export const HARMONY_BAR_STYLE_COLOR_MAP: Record<NonNullable<Props['style']>, string> = {
  dark: '#000000',
  light: '#E5FFFFFF',
};

const GENERATED_BEGIN = '// @generated begin expo-status-bar - expo prebuild (DO NOT MODIFY)';
const GENERATED_END = '// @generated end expo-status-bar';

const WINDOW_IMPORT_LINE = "import { window } from '@kit.ArkUI';";
const EXISTING_WINDOW_IMPORT_RE =
  /^\s*import\s+(?:\{[^}]*\bwindow\b[^}]*\}|\*\s+as\s+window|window)\s+from\s+['"](?:@kit\.ArkUI|@ohos\.window)['"];?/m;

const GENERATED_BLOCK_RE = new RegExp(
  `[ \\t]*${escapeRegExp(GENERATED_BEGIN)}[\\s\\S]*?${escapeRegExp(GENERATED_END)}[ \\t]*\\r?\\n?`,
  'g'
);

const EXISTING_ON_WINDOW_SETUP_RE =
  /((?:protected|public)?\s*(?:override\s+)?async\s+onWindowSetup\s*\(\s*([A-Za-z_$][\w$]*)\s*:\s*window\.Window\s*\)(?:\s*:\s*Promise<void>)?\s*\{)/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildStatements(props: Props, windowParam: string, indent: string): string[] {
  const lines: string[] = [];

  if (props.hidden != null) {
    lines.push(
      `${indent}try {`,
      `${indent}  await ${windowParam}.setSpecificSystemBarEnabled('status', ${String(!props.hidden)});`,
      `${indent}} catch (_err) {`,
      `${indent}  console.error('expo-status-bar: Failed to apply initial hidden state.');`,
      `${indent}}`
    );
  }

  if (props.style != null) {
    const contentColor = HARMONY_BAR_STYLE_COLOR_MAP[props.style];
    lines.push(
      `${indent}try {`,
      `${indent}  const statusBarProps: window.SystemBarProperties = {`,
      `${indent}    statusBarContentColor: '${contentColor}',`,
      `${indent}  };`,
      `${indent}  await ${windowParam}.setWindowSystemBarProperties(statusBarProps);`,
      `${indent}} catch (_err) {`,
      `${indent}  console.error('expo-status-bar: Failed to apply initial style.');`,
      `${indent}}`
    );
  }

  return lines;
}

function ensureWindowImport(contents: string): string {
  if (EXISTING_WINDOW_IMPORT_RE.test(contents)) {
    return contents;
  }
  return `${WINDOW_IMPORT_LINE}\n${contents}`;
}

export function setHarmonyStatusBarEntryAbility(contents: string, props: Props): string {
  const hadGeneratedBlock = contents.includes(GENERATED_BEGIN);
  let next = contents.replace(GENERATED_BLOCK_RE, '');

  if (props.hidden == null && props.style == null) {
    if (hadGeneratedBlock) {
      // Collapse empty class body back cleanly if nothing else remains inside it.
      next = next.replace(
        /(class\s+EntryAbility\s+extends\s+\w+\s*\{)\s*\n\s*(\})/,
        '$1$2'
      );
    }
    return next;
  }

  next = ensureWindowImport(next);

  const existingMethodMatch = next.match(EXISTING_ON_WINDOW_SETUP_RE);
  if (existingMethodMatch && existingMethodMatch.index != null) {
    const windowParam = existingMethodMatch[2] || 'win';
    const bodyStart = existingMethodMatch.index + existingMethodMatch[0].length;
    const afterSignature = next.slice(bodyStart);
    const superCallMatch = afterSignature.match(/^\s*await\s+super\.onWindowSetup\([^)]*\);?\r?\n?/);
    const insertionOffset = bodyStart + (superCallMatch ? superCallMatch[0].length : 0);

    const blockLines = [
      `    ${GENERATED_BEGIN}`,
      ...buildStatements(props, windowParam, '    '),
      `    ${GENERATED_END}`,
    ];
    const prefix = next.slice(0, insertionOffset);
    const suffix = next.slice(insertionOffset);
    const leadingNewline = prefix.endsWith('\n') ? '' : '\n';
    return `${prefix}${leadingNewline}${blockLines.join('\n')}\n${suffix}`;
  }

  const methodBlock = [
    `  ${GENERATED_BEGIN}`,
    `  protected override async onWindowSetup(win: window.Window): Promise<void> {`,
    `    await super.onWindowSetup(win);`,
    ...buildStatements(props, 'win', '    '),
    `  }`,
    `  ${GENERATED_END}`,
  ].join('\n');

  const emptyClassRe = /(class\s+EntryAbility\s+extends\s+\w+\s*\{)\s*(\})/;
  if (emptyClassRe.test(next)) {
    return next.replace(emptyClassRe, `$1\n${methodBlock}\n$2`);
  }

  const lastBraceIndex = next.lastIndexOf('}');
  if (lastBraceIndex === -1) {
    return next;
  }

  const beforeClose = next.slice(0, lastBraceIndex);
  const afterClose = next.slice(lastBraceIndex);
  const separator = beforeClose.endsWith('\n') ? '' : '\n';
  return `${beforeClose}${separator}${methodBlock}\n${afterClose}`;
}

export const withHarmonyStatusBar: ConfigPlugin<Props> = (config, props) => {
  return withDangerousMod(config, [
    'harmony',
    async (config) => {
      const entryAbilityPath = path.join(
        config.modRequest.platformProjectRoot,
        HARMONY_ENTRY_ABILITY_PATH
      );

      let contents: string;
      try {
        contents = await fs.readFile(entryAbilityPath, 'utf8');
      } catch (error: unknown) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          (error as { code?: string }).code === 'ENOENT'
        ) {
          return config;
        }
        throw error;
      }

      const updated = setHarmonyStatusBarEntryAbility(contents, props);
      if (updated !== contents) {
        await fs.writeFile(entryAbilityPath, updated, 'utf8');
      }

      return config;
    },
  ]);
};
