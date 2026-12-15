// Only committed bytes are resumable. Never serialize request headers or signed URLs.
export type Checkpoint = {
  id: string;
  offset: number;
  resource?: string;
  validator?: string;
  total?: number;
};
export const chunkSize = 1024 * 1024;

export function parseCheckpoint(data: string): Checkpoint {
  const value = JSON.parse(data);
  if (
    value?.version !== 2 ||
    typeof value.resource !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-5[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      value.resource
    ) ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value.id) ||
    !Number.isSafeInteger(value.offset) ||
    value.offset < 0 ||
    (value.offset &&
      (!Number.isSafeInteger(value.total) ||
        value.total < value.offset ||
        typeof value.validator !== 'string' ||
        !value.validator ||
        /[\r\n]/.test(value.validator)))
  ) {
    throw new Error('Invalid download checkpoint');
  }
  return {
    id: value.id,
    resource: value.resource,
    offset: value.offset,
    total: value.total,
    validator: value.validator,
  };
}

export function rangeHeaders(headers: Record<string, string>, checkpoint: Checkpoint) {
  const start = checkpoint.offset;
  return {
    ...headers,
    'Accept-Encoding': 'identity',
    Range: 'bytes=' + start + '-' + (start + chunkSize - 1),
    ...(start && checkpoint.validator ? { 'If-Range': checkpoint.validator } : {}),
  };
}

export function inspectRange(
  status: number,
  headers: Record<string, string>,
  length: number,
  checkpoint: Checkpoint
) {
  if (status === 200 || status === 204) {
    if (
      !headers['content-encoding'] &&
      headers['content-length'] &&
      Number(headers['content-length']) !== length
    )
      throw new Error('Truncated response');
    return { append: false, total: length, complete: true, validator: undefined };
  }
  if (status !== 206) throw new Error('Download returned HTTP ' + status);
  const range = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(headers['content-range'] ?? '');
  if (!range) throw new Error('Missing Content-Range');
  const start = Number(range[1]),
    end = Number(range[2]),
    total = Number(range[3]);
  const validator =
    headers.etag && !headers.etag.startsWith('W/') ? headers.etag : headers['last-modified'];
  if (
    !Number.isSafeInteger(total) ||
    start !== checkpoint.offset ||
    end >= total ||
    end < start ||
    length !== end - start + 1 ||
    (checkpoint.offset > 0 && (checkpoint.total !== total || checkpoint.validator !== validator))
  ) {
    throw new Error('Inconsistent download range or resource changed');
  }
  return { append: start > 0, total, complete: end + 1 === total, validator };
}
