import JSON5 from 'json5';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { CommandError } from './Options';
import { renderJsonChange } from './harmonyJson';

export type Document = { file: string; source: string; value: any; mode: number };
export function readDocument(file: string, allowMissing = false): Document {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat && allowMissing) return { file, source: '', value: {}, mode: 0o644 };
  if (!stat?.isFile() || stat.nlink !== 1)
    throw new CommandError('Expected a regular configuration file at ' + file);
  const source = fs.readFileSync(file, 'utf8');
  let value;
  try {
    value = JSON5.parse(source);
  } catch {
    throw new CommandError('Cannot parse JSON or JSON5 at ' + file);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new CommandError('Expected a config object at ' + file);
  return { file, source, value, mode: stat.mode & 0o777 };
}

// Prepare all edits before committing any. A failure in one file must not leave
// app.json out of sync with the native manifest or the prebuild ownership record.
export function writeDocuments(docs: Document[]) {
  const pending = docs
    .map((doc) => {
      const { file, source, value, mode } = doc;
      const updated = source
        ? renderJsonChange(source, JSON5.parse(source), value)
        : JSON.stringify(value, null, 2) + '\n';
      const temp = path.join(path.dirname(file), '.uri-scheme-' + randomUUID());
      return { file, source, mode, updated, temp };
    })
    .filter((doc) => doc.source !== doc.updated);
  const committed: typeof pending = [];
  try {
    for (const doc of pending)
      fs.writeFileSync(doc.temp, doc.updated, { flag: 'wx', mode: doc.mode });
    for (const doc of pending) {
      if (doc.source ? readDocument(doc.file).source !== doc.source : fs.existsSync(doc.file))
        throw new CommandError('Configuration changed during editing. Retry the command.');
      fs.renameSync(doc.temp, doc.file);
      committed.push(doc);
    }
  } catch (error) {
    for (const doc of committed.reverse()) {
      if (doc.source) {
        fs.writeFileSync(doc.temp, doc.source, { flag: 'wx', mode: doc.mode });
        fs.renameSync(doc.temp, doc.file);
      } else fs.unlinkSync(doc.file);
    }
    throw error;
  } finally {
    for (const doc of pending) fs.rmSync(doc.temp, { force: true });
  }
}
