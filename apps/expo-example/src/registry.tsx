/* eslint-disable @stylistic/indent */
/* eslint-disable @stylistic/multiline-ternary */

import type { ComponentType } from 'react';

import { useState } from 'react';
import { useCaseOutcome } from './validation/caseDriver';

import { ResultPanel, type AsyncResultState } from './ui';

type RequireContext = {
  (id: string): unknown;
  keys(): string[];
};

declare global {
  interface NodeRequire {
    context(
      directory: string,
      useSubdirectories?: boolean,
      regExp?: RegExp
    ): RequireContext;
  }
}

export type ModuleMeta = {
  id: string;
  title: string;
  packageName: string;
  category: string;
  summary: string;
  order?: number;
};

export type CaseProps = {
  id: string;
  title?: string;
};

export type CaseComponent = ComponentType<CaseProps>;

type ComponentModule = {
  default?: unknown;
  [key: string]: unknown;
};

type MetaModule = {
  default?: unknown;
  meta?: unknown;
  moduleMeta?: unknown;
};

function normalizeKey(rawKey: string): string {
  return rawKey.replace(/\\/g, '/');
}

function resolveComponent<P>(mod: ComponentModule): ComponentType<P> | null {
  if (typeof mod.default === 'function') {
    return mod.default as ComponentType<P>;
  }

  const fallback = Object.values(mod).find(
    (exported): exported is ComponentType<P> => typeof exported === 'function'
  );
  return fallback ?? null;
}

function isModuleMeta(value: unknown): value is ModuleMeta {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string'
    && typeof candidate.title === 'string'
    && typeof candidate.packageName === 'string'
    && typeof candidate.category === 'string'
    && typeof candidate.summary === 'string'
  );
}

// 1. 扫描模块元数据：src/<module>/meta.ts（纯数据文件，启动时一次性读取）
const metaContext = require.context('.', true, /^\.\/[^/]+\/meta\.ts$/);

export const MODULES: readonly ModuleMeta[] = metaContext
  .keys()
  .map((rawKey) => {
    const mod = metaContext(rawKey) as MetaModule;
    const rawMeta = mod.moduleMeta ?? mod.meta ?? mod.default;
    return isModuleMeta(rawMeta) ? rawMeta : null;
  })
  .filter((item): item is ModuleMeta => item !== null)
  .sort((a, b) => {
    const orderDiff
      = (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);
    return orderDiff !== 0 ? orderDiff : a.id.localeCompare(b.id);
  });

export const MODULE_CATEGORIES = [...new Set(MODULES.map(module => module.category))];

const moduleById = new Map(MODULES.map(module => [module.id, module]));

export function findModule(value: string | string[] | undefined): ModuleMeta | undefined {
  const id = Array.isArray(value) ? value[0] : value;
  return id ? moduleById.get(id) : undefined;
}

// 2. 扫描模块入口页：src/<module>/index.tsx（仅建索引，进入模块页时按需加载）
const moduleDemoContext = require.context('.', true, /^\.\/[^/]+\/index\.tsx$/);
const moduleDemoKeyMap = new Map<string, string>();

for (const rawKey of moduleDemoContext.keys()) {
  const normalized = normalizeKey(rawKey);
  const moduleName = normalized.match(/^\.\/([^/]+)\/index\.tsx$/)?.[1];
  if (moduleName) {
    moduleDemoKeyMap.set(moduleName, rawKey);
  }
}

export function findScannedModuleDemo(id: string): ComponentType | null {
  const rawKey = moduleDemoKeyMap.get(id);
  if (!rawKey) {
    return null;
  }

  const mod = moduleDemoContext(rawKey) as ComponentModule;
  return resolveComponent<Record<string, never>>(mod);
}

export function ModuleDemo({ id }: { id: string }) {
  const Demo = findScannedModuleDemo(id);
  return Demo ? <Demo /> : null;
}

// 3. 扫描用例组件：src/<module>/cases/<id>.tsx（仅建索引，进入用例页时按需加载）
const caseContext = require.context('.', true, /^\.\/[^/]+\/cases\/[^/]+\.tsx$/);
const caseKeyByExactPath = new Map<string, string>();
const caseKeyByIdFallback = new Map<string, string>();
const scannedCaseKeys: string[] = [];

for (const rawKey of caseContext.keys()) {
  const normalized = normalizeKey(rawKey);
  scannedCaseKeys.push(normalized);
  caseKeyByExactPath.set(normalized, rawKey);

  const caseId = normalized.match(/^\.\/[^/]+\/cases\/([^/]+)\.tsx$/)?.[1];
  if (caseId && !caseKeyByIdFallback.has(caseId)) {
    caseKeyByIdFallback.set(caseId, rawKey);
  }
}

export const SCANNED_CASE_KEYS: readonly string[] = scannedCaseKeys;

export function findCaseComponent(
  id: string,
  moduleId?: string
): CaseComponent | null {
  const rawKey = moduleId
    ? caseKeyByExactPath.get(`./${moduleId}/cases/${id}.tsx`)
    : caseKeyByIdFallback.get(id);

  if (!rawKey) {
    return null;
  }

  const mod = caseContext(rawKey) as ComponentModule;
  return resolveComponent<CaseProps>(mod);
}

export class CaseConditionError extends Error {}

export type CaseResultState = AsyncResultState & { conditionUnmet?: boolean };

export function useCaseResult() {
  const [state, setState] = useState<CaseResultState>({ phase: 'idle' });

  async function run(operation: () => Promise<string> | string) {
    setState({ phase: 'running' });
    try {
      const output = await operation();
      setState({ phase: 'success', output });
      return output;
    } catch (error) {
      setState({
        phase: 'error',
        output: error instanceof Error ? error.message : String(error),
        conditionUnmet: error instanceof CaseConditionError,
      });
      return undefined;
    }
  }

  return { state, run };
}

const idle: CaseResultState = { phase: 'idle' };

export function CaseResult({ state = idle, expected, manual = false, ready = true }: {
  state?: CaseResultState;
  expected: string;
  manual?: boolean;
  ready?: boolean;
}) {
  useCaseOutcome(state.phase, state.output, manual, state.conditionUnmet);
  const label = state.phase === 'running' ? '执行中'
    : state.conditionUnmet ? '条件不满足'
    : state.phase === 'error' ? 'FAIL'
    : manual ? (ready ? '待人工审核' : '待执行')
    : state.phase === 'success' ? 'PASS' : '待执行';
  const phase = label === 'PASS' ? 'success' : label === 'FAIL' ? 'error'
    : state.phase === 'running' ? 'running' : 'idle';
  const actual = state.output ? `实际：${state.output}\n` : '';

  return <ResultPanel label={label} state={{ phase, output: `${actual}判定：${expected}` }} />;
}
