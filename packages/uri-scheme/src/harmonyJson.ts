import { parseExpression } from '@babel/parser';
import JSON5 from 'json5';
import { isDeepStrictEqual as equal } from 'node:util';

type Span = { start?: number | null; end?: number | null };
type Expression = NonNullable<
  Extract<ReturnType<typeof parseExpression>, { type: 'ArrayExpression' }>['elements'][number]
>;
type Edit = { start: number; end: number; text: string };

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// An unchanged sibling or an existing skill that lost one of its URIs.
function matches(old: unknown, next: unknown) {
  if (equal(old, next)) return true;
  if (typeof old === 'string' && typeof next === 'string') return old.trim().toLowerCase() === next;
  if (!object(old) || !object(next)) return false;
  const { uris, ...fields } = old;
  const { uris: kept, ...rest } = next;
  if (!Array.isArray(uris) || !Array.isArray(kept) || !equal(fields, rest)) return false;
  let index = 0;
  for (const uri of uris) if (equal(uri, kept[index])) index++;
  return index === kept.length;
}

/** Edit only changed JSON5 nodes. Reject stale inputs and unsupported changes before returning text. */
export function renderJsonChange(source: string, before: unknown, after: unknown): string {
  if (!equal(JSON5.parse(source), before))
    throw new Error('JSON5 source does not match the original configuration');
  if (equal(before, after)) return source;
  const tree = parseExpression(source, { tokens: true });
  const edits: Edit[] = [];
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const unit = source.match(/\n([ \t]+)\S/)?.[1] ?? '  ';
  const indentation = (offset: number) =>
    source.slice(source.lastIndexOf('\n', offset - 1) + 1, offset).match(/^[ \t]*/)?.[0] ?? '';
  const raw = (node: Span) => source.slice(node.start!, node.end!);
  const tokens = (tree.tokens ?? []) as Span[];
  const commas = tokens.filter((token) => raw(token) === ',');
  const quotes = tokens.filter((token) => /^['"]/.test(raw(token)));
  const defaultQuote = quotes.length ? raw(quotes[0]!)[0]! : '"';
  const style = (node: Span) => {
    const first = quotes.find((token) => token.start! >= node.start! && token.end! <= node.end!);
    return first ? raw(first)[0]! : defaultQuote;
  };
  const commaBetween = (start: number, end: number) =>
    commas.find((t) => t.start! >= start && t.end! <= end);
  function edit(start: number, end: number, text = '') {
    edits.push({ start, end, text });
  }

  // Extra fields use the surrounding quote and indentation conventions. For
  // double quotes always emit valid JSON, including when app.json is strict.
  function format(value: unknown, quote: string, indent?: string): string {
    if (quote === "'")
      return JSON5.stringify(value, { quote, space: indent === undefined ? null : unit }).replace(
        /\n/g,
        newline + (indent ?? '')
      );
    return JSON.stringify(value, null, indent === undefined ? undefined : unit).replace(
      /\n/g,
      newline + (indent ?? '')
    );
  }

  function append(
    container: Span,
    children: Span[],
    additions: { key?: string; value: unknown }[],
    bare = false
  ) {
    if (!additions.length) return;
    const last = children.at(-1);
    const tail = last?.end ?? container.start! + 1;
    const close = container.end! - 1;
    const trailing = commaBetween(tail, close);
    const suffix = source.slice(tail, close);
    const multi = /\n[ \t]*$/.test(suffix);
    const parentIndent = indentation(close);
    const lastIndent = last ? indentation(last.start!) : '';
    const indent = lastIndent.length > parentIndent.length ? lastIndent : parentIndent + unit;
    const quote = style(container);
    const fields = additions.map(({ key, value }) => {
      const prefix =
        key === undefined
          ? ''
          : (bare && /^[a-zA-Z_$][\w$]*$/.test(key) ? key : format(key, quote)) + ': ';
      return prefix + format(value, quote, multi ? indent : undefined);
    });
    if (last && !trailing) edit(tail, tail, ',');
    if (multi) {
      const at = close - parentIndent.length;
      edit(at, at, indent + fields.join(',' + newline + indent) + (trailing ? ',' : '') + newline);
    } else {
      const pad = suffix.match(/[ \t]*$/)![0].length;
      const at = close - pad;
      edit(
        at,
        at,
        (last || at > tail || pad ? ' ' : '') + fields.join(', ') + (trailing ? ',' : '')
      );
    }
  }

  // A comma can be inside a comment or a quoted URI. Only Babel punctuation
  // tokens separate entries. Leave comments outside the removed entry in place.
  function remove(container: Span, children: Span[], removed: Set<number>) {
    const separators = new Set<Span>();
    for (const i of removed) {
      const child = children[i]!;
      const next = children[i + 1];
      const comma = commaBetween(child.end!, next?.start ?? container.end!);
      if (comma) separators.add(comma);
      else if (i > 0) {
        let kept = i - 1;
        while (kept >= 0 && removed.has(kept)) kept--;
        if (kept >= 0) {
          const previous = commaBetween(children[kept]!.end!, children[kept + 1]!.start!);
          if (previous) separators.add(previous);
        }
      }
      edit(child.start!, child.end!);
    }
    for (const comma of separators) edit(comma.start!, comma.end!);
  }

  function visit(node: Expression, old: unknown, next: unknown, field = '') {
    if (equal(old, next)) return;
    if (node.type === 'ObjectExpression' && object(old) && object(next)) {
      const seen = new Set<string>();
      const removed = new Set<number>();
      for (const [i, prop] of node.properties.entries()) {
        if (prop.type !== 'ObjectProperty' || prop.computed)
          throw new Error('Expected a JSON5 property');
        const key = prop.key.type === 'Identifier' ? prop.key.name : JSON5.parse(raw(prop.key));
        if (seen.has(key)) throw new Error('Duplicate JSON5 property ' + key);
        seen.add(key);
        if (!Object.hasOwn(next, key)) {
          if (key !== 'scheme') throw new Error('Unexpected JSON5 property removal: ' + key);
          removed.add(i);
        } else visit(prop.value as Expression, old[key], next[key], key);
      }
      remove(node, node.properties, removed);
      const additions = Object.keys(next)
        .filter((key) => !seen.has(key))
        .map((key) => ({ key, value: next[key] }));
      const last = node.properties.at(-1);
      append(
        node,
        node.properties,
        additions,
        last?.type === 'ObjectProperty' && last.key.type === 'Identifier'
      );
      return;
    }
    if (node.type === 'ArrayExpression' && Array.isArray(old) && Array.isArray(next)) {
      const children = node.elements as Expression[];
      const removed = new Set<number>();
      let target = 0;
      for (const [i, child] of children.entries()) {
        if (
          old.length > next.length &&
          (target === next.length || !matches(old[i], next[target]))
        ) {
          removed.add(i);
        } else {
          visit(child, old[i], next[target], field);
          target++;
        }
      }
      if (old.length > next.length && target !== next.length)
        throw new Error('Cannot match retained JSON5 array entries');
      remove(node, children, removed);
      append(
        node,
        children,
        next.slice(target).map((value) => ({ value }))
      );
      return;
    }
    if (
      (field === 'scheme' || field === 'schemes') &&
      (typeof next === 'string' || Array.isArray(next))
    ) {
      const quote = style(node);
      if (node.type === 'ArrayExpression' && typeof next === 'string') {
        // Retain inline comments when collapsing a list to one string.
        const keep = Array.isArray(old) ? old.indexOf(next) : -1;
        const index = keep >= 0 ? keep : 0;
        const children = node.elements as Expression[];
        if (!tree.comments?.some((c) => c.start! > node.start! && c.end! < node.end!)) {
          edit(node.start!, node.end!, keep >= 0 ? raw(children[keep]!) : format(next, quote));
          return;
        }
        edit(node.start!, node.start! + 1, children.length ? '' : format(next, quote));
        edit(node.end! - 1, node.end!);
        for (const [i, child] of children.entries()) {
          if (i !== index) edit(child.start!, child.end!);
          else if (keep < 0) edit(child.start!, child.end!, format(next, quote));
        }
        for (const comma of commas) {
          if (comma.start! > node.start! && comma.end! < node.end!) edit(comma.start!, comma.end!);
        }
      } else {
        const text = Array.isArray(next)
          ? '[' +
            next.map((item) => (item === old ? raw(node) : format(item, quote))).join(', ') +
            ']'
          : format(next, quote);
        edit(node.start!, node.end!, text);
      }
      return;
    }
    throw new Error('Unsupported JSON5 change at ' + field);
  }

  visit(tree, before, after);
  let result = source;
  let boundary = source.length;
  for (const { start, end, text } of edits.reverse().sort((a, b) => b.start - a.start)) {
    if (end > boundary) throw new Error('Overlapping JSON5 changes');
    result = result.slice(0, start) + text + result.slice(end);
    boundary = start;
  }
  if (!equal(JSON5.parse(result), after))
    throw new Error('JSON5 change did not produce the requested configuration');
  return result;
}
