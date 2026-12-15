/** String-valued structured field dictionaries for the Expo Updates protocol. */
export class ExpoHeaders {
  private static validName(name: string): boolean {
    return new RegExp('^[a-z*][a-z0-9_.*-]*$').test(name) && name !== 'constructor' && name !== 'prototype';
  }

  public static serialize(values: Record<string, string>): string {
    const fields: string[] = [];
    for (const key of Object.keys(values).sort()) {
      const value = values[key];
      if (!ExpoHeaders.validName(key) || typeof value !== 'string' ||
          !new RegExp('^[\\x20-\\x7e]*$').test(value)) {
        throw new TypeError('Invalid structured string field');
      }
      const escaped = value.split('\\').join('\\\\').split('"').join('\\"');
      fields.push(key + '="' + escaped + '"');
    }
    return fields.join(', ');
  }

  public static parse(value: string): Record<string, string> {
    const result: Record<string, string> = {};
    let offset = 0;
    if (value.length > 8192) {
      throw new Error('Oversized structured field');
    }
    while (offset < value.length) {
      const sep = value.indexOf('=', offset);
      if (sep < 0 || value[sep + 1] !== '"') {
        throw new Error('Expected a quoted structured string');
      }
      const name = value.substring(offset, sep).trim();
      if (!ExpoHeaders.validName(name) || Object.keys(result).includes(name)) {
        throw new Error('Invalid or duplicate dictionary member');
      }
      let item = '';
      offset = sep + 2;
      while (offset < value.length && value[offset] !== '"') {
        if (value[offset] === '\\') {
          offset++;
          if (value[offset] !== '\\' && value[offset] !== '"') {
            throw new Error('Bad escape sequence');
          }
        }
        if (value.charCodeAt(offset) < 32 || value.charCodeAt(offset) > 126) {
          throw new Error('Invalid character in structured field');
        }
        item += value[offset++];
      }
      if (offset >= value.length) {
        throw new Error('Unterminated string');
      }
      result[name] = item;
      offset++;
      while (offset < value.length && (value[offset] === ' ' || value[offset] === '\t')) {
        offset++;
      }
      if (offset < value.length && (value[offset++] !== ',' || offset === value.length)) {
        throw new Error('Invalid dictionary separator');
      }
    }
    return result;
  }
}
