import fs from 'node:fs';
import path from 'node:path';

import type { Feature } from './features';

const asyncFunctionPattern = /(?:^|\s)AsyncFunction\d*\s*(?:<[^>]*>)?\s*\(/;
const functionPattern = /(?:^|\s)Function\d*\s*(?:<[^>]*>)?\s*\(/;
const eventsPattern = /(?:^|\s)Events\s*\(/;
const classPattern = /(?:^|\s)Class\s*\(/;
const classNamePattern = /Class\s*\(\s*(?:(\w+)(?:\.self|::class)|["'](\w+)["'])/;
// Swift form: `ExpoUIView(<Name>.self)`. Excludes Kotlin's generic form `ExpoUIView<...>(`.
const swiftUIViewPattern = /(?:^|\s)ExpoUIView\s*\(/;
// Kotlin form: `ExpoUIView<Props>("Name") { ... }`.
const composeViewPattern = /(?:^|\s)ExpoUIView\s*</;
const swiftUIModifierPattern = /ViewModifierRegistry\s*\.\s*register\s*\(/;
// Word boundary excludes `ViewModifierRegistry.register` from matching here.
const composeModifierPattern = /\bModifierRegistry\s*\.\s*register\s*\(/;
const IGNORED_SEARCH_DIRS = new Set([
  'build',
  'Pods',
  '.gradle',
  'node_modules',
  'DerivedData',
  'oh_modules',
  '.hvigor',
  '.cxx',
  '.deps',
]);

export type DetectedFeatures = {
  features: Feature[];
  /** Class name extracted from `Class(Name.self)` or `Class(Name::class)`, or null. */
  sharedObjectName: string | null;
};

/**
 * Reads a native module definition file and detects which Expo Modules API
 * features it uses.
 */
export async function detectFeaturesFromFile(filePath: string): Promise<DetectedFeatures> {
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return detectFeaturesFromContent(content);
}

/**
 * Parses module definition content to detect features.
 * Exported for unit testing.
 */
export function detectFeaturesFromContent(content: string): DetectedFeatures {
  const lines = content.split('\n');
  const features = new Set<Feature>();
  let sharedObjectName: string | null = null;

  type ViewBlockState = 'NOT_IN_VIEW' | 'WAITING_FOR_OPEN' | 'IN_VIEW';
  type ClassBlockState = 'NOT_IN_CLASS' | 'WAITING_FOR_OPEN' | 'IN_CLASS';

  let braceDepth = 0;
  let viewBlockState: ViewBlockState = 'NOT_IN_VIEW';
  let viewBlockEntryBraceDepth = -1; // braceDepth when View block { was seen
  let classBlockState: ClassBlockState = 'NOT_IN_CLASS';
  let classBlockEntryBraceDepth = -1; // braceDepth when Class block { was seen

  for (const line of lines) {
    // Strip inline comments and surrounding whitespace.
    const stripped = line.replace(/\/\/.*$/, '').trim();
    if (!stripped) continue;

    // The DSL uses `Constant("name") { ... }` (singular) per snippet templates.
    // Match only at statement position to avoid false positives.
    if (/(?:^|\s)Constant\s*\(/.test(stripped)) {
      features.add('Constant');
    }
    // AsyncFunction must be checked before Function to avoid false positives.
    // helloAsync is always present in a generated module. It does not imply
    // that the optional setValueAsync example was selected.
    // Methods nested inside Class(...) belong to SharedObject, not top-level module features.
    if (classBlockState !== 'IN_CLASS') {
      if (
        asyncFunctionPattern.test(stripped) &&
        !/AsyncFunction\d*\s*(?:<[^>]*>)?\s*\(\s*["']helloAsync["']/.test(stripped)
      ) {
        features.add('AsyncFunction');
      } else if (functionPattern.test(stripped)) {
        features.add('Function');
      }
    }
    if (/this\.constants\[['"]PI['"]\]/.test(stripped)) features.add('Constant');
    if (/this\.syncMethods\.set\(['"]hello['"]/.test(stripped)) features.add('Function');
    if (/this\.methods\.set\(['"]setValueAsync['"]/.test(stripped)) features.add('AsyncFunction');
    if (/this\.sendEvent\(['"]onChange['"]/.test(stripped)) features.add('Event');
    if (/this\.views\[.*\].*new ExpoViewConfig\(/.test(stripped)) {
      features.add('View');
      if (stripped.includes('onTap')) features.add('ViewEvent');
    }
    if (/this\.syncMethods\.set\(['"]createCounter['"]/.test(stripped))
      features.add('SharedObject');

    // Require View( to be at the start of a statement or preceded by whitespace
    // to avoid false positives from UIView(, NSView(, ScrollView(, etc.
    if (/(?:^|\s)View\s*\(/.test(stripped)) {
      features.add('View');
      viewBlockState = 'WAITING_FOR_OPEN';
    }

    if (eventsPattern.test(stripped)) {
      if (viewBlockState === 'IN_VIEW') {
        features.add('ViewEvent');
      } else {
        features.add('Event');
      }
    }

    if (classPattern.test(stripped)) {
      features.add('SharedObject');
      classBlockState = 'WAITING_FOR_OPEN';
      // Extract: Class(MyName.self), Class(MyName::class), or Class('MyName', ...)
      const match = stripped.match(classNamePattern);
      const extracted = match?.[1] ?? match?.[2];
      if (extracted) {
        sharedObjectName = extracted;
      }
    }

    // Compose check before SwiftUI: `ExpoUIView<` should not also fall through
    // to the SwiftUI pattern (which matches `ExpoUIView(`).
    if (composeViewPattern.test(stripped)) {
      features.add('ComposeView');
    } else if (swiftUIViewPattern.test(stripped)) {
      features.add('SwiftUIView');
    }

    // SwiftUI check before Compose: avoid `ViewModifierRegistry.register`
    // matching the more general `ModifierRegistry.register` pattern.
    if (swiftUIModifierPattern.test(stripped)) {
      features.add('SwiftUIModifier');
    } else if (composeModifierPattern.test(stripped)) {
      features.add('ComposeModifier');
    }

    // ── Update brace depth ───────────────────────────────────────────────
    const opens = (stripped.match(/\{/g) ?? []).length;
    const closes = (stripped.match(/\}/g) ?? []).length;
    braceDepth += opens - closes;

    // Transition from WAITING_FOR_OPEN to IN_VIEW once we see a { on this line.
    if (viewBlockState === 'WAITING_FOR_OPEN' && opens > 0) {
      viewBlockState = 'IN_VIEW';
      viewBlockEntryBraceDepth = braceDepth;
    }

    // Exit view block when depth drops below where it was when the block opened.
    if (viewBlockState === 'IN_VIEW' && braceDepth < viewBlockEntryBraceDepth) {
      viewBlockState = 'NOT_IN_VIEW';
      viewBlockEntryBraceDepth = -1;
    }

    if (classBlockState === 'WAITING_FOR_OPEN' && opens > 0) {
      classBlockState = 'IN_CLASS';
      classBlockEntryBraceDepth = braceDepth;
    }

    if (classBlockState === 'IN_CLASS' && braceDepth < classBlockEntryBraceDepth) {
      classBlockState = 'NOT_IN_CLASS';
      classBlockEntryBraceDepth = -1;
    }
  }

  return { features: Array.from(features), sharedObjectName };
}

/**
 * Searches a module's platform directory for the file containing `ModuleDefinition`.
 * Returns the absolute path or null if not found.
 *
 * apple → scans ios/**\/*.swift
 * android → scans android/src/**\/*.kt
 * harmony → scans harmony/**\/*.ets
 */
export async function findModuleDefinitionFile(
  moduleRoot: string,
  platform: 'apple' | 'android' | 'harmony'
): Promise<string | null> {
  const searchDir =
    platform === 'apple'
      ? path.join(moduleRoot, 'ios')
      : platform === 'android'
        ? path.join(moduleRoot, 'android', 'src')
        : path.join(moduleRoot, 'harmony');

  const ext = platform === 'apple' ? '.swift' : platform === 'android' ? '.kt' : '.ets';
  return findFileWithContent(searchDir, ext, 'ModuleDefinition');
}

async function findFileWithContent(
  dir: string,
  ext: string,
  needle: string
): Promise<string | null> {
  let entries: fs.Dirent[];
  try {
    entries = await fs.promises.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_SEARCH_DIRS.has(entry.name)) {
        continue;
      }
      const result = await findFileWithContent(fullPath, ext, needle);
      if (result) return result;
    } else if (entry.name.endsWith(ext)) {
      const content = await fs.promises.readFile(fullPath, 'utf-8');
      if (content.includes(needle)) return fullPath;
    }
  }
  return null;
}
