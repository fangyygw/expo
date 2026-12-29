export const MAX_EVENT_NAME_LENGTH: number = 256;
export const RESERVED_EVENT_NAME_PREFIX: string = 'expo.';
export const MAX_EVENT_BODY_LENGTH: number = 4096;
export const MAX_DISPLAY_NAME_LENGTH: number = 128;
export const MAX_ATTRIBUTE_COUNT: number = 128;
export const DISPLAY_NAME_ATTRIBUTE_KEY: string = 'expo.log.display_name';

export class LogRecordItem {
  public timestamp: string;
  public name: string;
  public body: string | null;
  public severity: string;
  public attributes: Record<string, Object> | null;

  constructor(
    name: string,
    body: string | null = null,
    severity: string = 'info',
    attributes: Record<string, Object> | null = null,
    timestamp: string = new Date().toISOString()
  ) {
    this.timestamp = timestamp;
    this.name = name;
    this.body = body;
    this.severity = severity;
    this.attributes = attributes;
  }
}

export class SanitizedLogAttributes {
  public attributes: Record<string, Object> | null;
  public droppedCount: number;

  constructor(attributes: Record<string, Object> | null, droppedCount: number) {
    this.attributes = attributes;
    this.droppedCount = droppedCount;
  }
}

export function truncateWithEllipsis(value: string, maxLen: number): string {
  if (value.length <= maxLen) {
    return value;
  }
  if (maxLen <= 3) {
    return value.slice(0, maxLen);
  }
  return value.slice(0, maxLen - 3) + '...';
}

export function validateEventName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    console.warn('[AppMetrics] logEvent dropped: event name must not be empty.');
    return null;
  }
  if (trimmed.startsWith(RESERVED_EVENT_NAME_PREFIX)) {
    console.warn('[AppMetrics] logEvent dropped: event name uses the reserved expo. prefix: ' + trimmed);
    return null;
  }
  if (trimmed.length > MAX_EVENT_NAME_LENGTH) {
    console.warn('[AppMetrics] logEvent dropped: event name exceeds ' + String(MAX_EVENT_NAME_LENGTH) + ' chars.');
    return null;
  }
  return trimmed;
}

export function validateEventBody(body: string | null | undefined): string | null {
  if (body === null || body === undefined) {
    return null;
  }
  if (body.length > MAX_EVENT_BODY_LENGTH) {
    console.warn('[AppMetrics] logEvent truncated body from ' + String(body.length) + ' chars.');
    return truncateWithEllipsis(body, MAX_EVENT_BODY_LENGTH);
  }
  return body;
}

export function validateDisplayName(displayName: string | null | undefined): string | null {
  if (displayName === null || displayName === undefined) {
    return null;
  }
  const trimmed = displayName.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    console.warn('[AppMetrics] logEvent truncated displayName from ' + String(trimmed.length) + ' chars.');
    return truncateWithEllipsis(trimmed, MAX_DISPLAY_NAME_LENGTH);
  }
  return trimmed;
}

export function validateSeverity(raw: string | null | undefined): string {
  if (raw === null || raw === undefined) {
    return 'info';
  }
  const lower = raw.trim().toLowerCase();
  if (
    lower === 'trace' ||
    lower === 'debug' ||
    lower === 'info' ||
    lower === 'warn' ||
    lower === 'error' ||
    lower === 'fatal'
  ) {
    return lower;
  }
  return 'info';
}

function isReservedAttributeKey(key: string): boolean {
  if (key.startsWith(RESERVED_EVENT_NAME_PREFIX) && key.length > RESERVED_EVENT_NAME_PREFIX.length) {
    return true;
  }
  return key === 'session.id' || key === 'event.name';
}

export function sanitizeAttributeValue(val: Object | null | undefined): Object | null | undefined {
  if (val === undefined || val === null) {
    return undefined;
  }
  const kind = typeof val;
  if (kind === 'string' || kind === 'boolean') {
    return val;
  }
  if (kind === 'number') {
    return Number.isFinite(val as number) ? val : undefined;
  }
  if (Array.isArray(val)) {
    const items = val as Object[];
    const cleaned: Object[] = [];
    for (let i = 0; i < items.length; i++) {
      const sanitizedItem = sanitizeAttributeValue(items[i]);
      if (sanitizedItem !== undefined && sanitizedItem !== null) {
        cleaned.push(sanitizedItem);
      }
    }
    return cleaned;
  }
  if (kind === 'object') {
    const record: Record<string, Object> = {};
    const entries = Object.entries(val as Record<string, Object>);
    for (let i = 0; i < entries.length; i++) {
      const key = entries[i][0];
      const sanitizedVal = sanitizeAttributeValue(entries[i][1]);
      if (sanitizedVal !== undefined && sanitizedVal !== null) {
        record[key] = sanitizedVal;
      }
    }
    return record;
  }
  return undefined;
}

export function sanitizeLogEventAttributes(attrs: Object | null | undefined): SanitizedLogAttributes {
  if (attrs === null || attrs === undefined || typeof attrs !== 'object' || Array.isArray(attrs)) {
    return new SanitizedLogAttributes(null, 0);
  }
  const entries = Object.entries(attrs as Record<string, Object>);
  const candidate: Record<string, Object> = {};
  let emptyKeyDrops = 0;
  let reservedKeyDrops = 0;

  for (let i = 0; i < entries.length; i++) {
    const trimmedKey = entries[i][0].trim();
    if (trimmedKey.length === 0) {
      emptyKeyDrops += 1;
      continue;
    }
    if (isReservedAttributeKey(trimmedKey)) {
      reservedKeyDrops += 1;
      continue;
    }
    const cleanedVal = sanitizeAttributeValue(entries[i][1]);
    if (cleanedVal !== undefined && cleanedVal !== null) {
      candidate[trimmedKey] = cleanedVal;
    }
  }

  const keys = Object.keys(candidate);
  let overflowDrops = 0;
  let finalRecord: Record<string, Object> = candidate;
  if (keys.length > MAX_ATTRIBUTE_COUNT) {
    keys.sort();
    overflowDrops = keys.length - MAX_ATTRIBUTE_COUNT;
    finalRecord = {};
    for (let i = 0; i < MAX_ATTRIBUTE_COUNT; i++) {
      const k = keys[i];
      finalRecord[k] = candidate[k];
    }
  }

  if (emptyKeyDrops > 0) {
    console.warn('[AppMetrics] logEvent dropped ' + String(emptyKeyDrops) + ' empty attribute key(s).');
  }
  if (reservedKeyDrops > 0) {
    console.warn('[AppMetrics] logEvent dropped ' + String(reservedKeyDrops) + ' reserved attribute key(s).');
  }
  if (overflowDrops > 0) {
    console.warn('[AppMetrics] logEvent dropped ' + String(overflowDrops) + ' attribute(s) past cap.');
  }

  const keptKeys = Object.keys(finalRecord);
  const droppedCount = emptyKeyDrops + reservedKeyDrops + overflowDrops;
  return new SanitizedLogAttributes(keptKeys.length === 0 ? null : finalRecord, droppedCount);
}

export function withDisplayNameAttribute(
  attrs: Record<string, Object> | null,
  displayName: string | null
): Record<string, Object> | null {
  if (displayName === null) {
    return attrs;
  }
  const result: Record<string, Object> = {};
  if (attrs !== null) {
    const entries = Object.entries(attrs);
    for (let i = 0; i < entries.length; i++) {
      result[entries[i][0]] = entries[i][1];
    }
  }
  result[DISPLAY_NAME_ATTRIBUTE_KEY] = displayName;
  return result;
}

export function mergeAttributes(
  globalAttrs: Record<string, Object> | null,
  eventAttrs: Record<string, Object> | null
): Record<string, Object> | null {
  if (globalAttrs === null && eventAttrs === null) {
    return null;
  }
  const result: Record<string, Object> = {};
  let hasEntries = false;
  if (globalAttrs !== null) {
    const gEntries = Object.entries(globalAttrs);
    for (let i = 0; i < gEntries.length; i++) {
      result[gEntries[i][0]] = gEntries[i][1];
      hasEntries = true;
    }
  }
  if (eventAttrs !== null) {
    const eEntries = Object.entries(eventAttrs);
    for (let i = 0; i < eEntries.length; i++) {
      result[eEntries[i][0]] = eEntries[i][1];
      hasEntries = true;
    }
  }
  return hasEntries ? result : null;
}

export function buildExceptionLogRecord(
  source: string,
  errorType: string | null,
  message: string,
  stacktrace: string | null,
  componentStack: string | null,
  isFatal: boolean,
  timestamp: string = new Date().toISOString()
): LogRecordItem {
  const attrs: Record<string, Object> = {};
  attrs['expo.error.source'] = source;
  attrs['expo.error.is_fatal'] = isFatal;
  if (errorType !== null) {
    attrs['exception.type'] = errorType;
  }
  attrs['exception.message'] = message;
  if (stacktrace !== null) {
    attrs['exception.stacktrace'] = stacktrace;
  }
  if (componentStack !== null && componentStack.length > 0) {
    attrs['expo.error.component_stack'] = componentStack;
  }
  return new LogRecordItem('js.exception', null, isFatal ? 'fatal' : 'error', attrs, timestamp);
}
