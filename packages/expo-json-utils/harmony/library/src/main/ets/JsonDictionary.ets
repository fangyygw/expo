/** JSON object access shared by update manifests and host configuration readers. */
export class JsonDictionary {
  private readonly record: Record<string, Object>;

  constructor(value: Object) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError('Expected a JSON dictionary');
    }
    this.record = value as Record<string, Object>;
  }

  public static parse(text: string): JsonDictionary {
    return new JsonDictionary(JSON.parse(text) as Object);
  }

  public keys(): string[] {
    return Object.keys(this.record);
  }

  public has(key: string): boolean {
    return this.keys().includes(key);
  }

  public get(key: string): Object | undefined {
    return this.has(key) ? this.record[key] : undefined;
  }

  public string(key: string): string {
    const value = this.get(key);
    if (typeof value !== 'string' || value.length === 0) {
      throw new TypeError('Invalid string: ' + key);
    }
    return value;
  }

  public optionalString(key: string, fallback: string = ''): string {
    const value = this.get(key);
    if (value === undefined || value === null) {
      return fallback;
    }
    if (typeof value !== 'string') {
      throw new TypeError('Invalid string: ' + key);
    }
    return value.length === 0 ? fallback : value;
  }

  public number(key: string): number {
    const value = this.get(key);
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError('Invalid number: ' + key);
    }
    return value;
  }

  public optionalNumber(key: string, fallback: number | null = null): number | null {
    const value = this.get(key);
    if (value === undefined || value === null) {
      return fallback;
    }
    return this.number(key);
  }

  public boolean(key: string): boolean {
    const value = this.get(key);
    if (typeof value !== 'boolean') {
      throw new TypeError('Invalid boolean: ' + key);
    }
    return value;
  }

  public optionalBoolean(key: string, fallback: boolean | null = null): boolean | null {
    const value = this.get(key);
    if (value === undefined || value === null) {
      return fallback;
    }
    return this.boolean(key);
  }

  public dictionary(key: string): JsonDictionary {
    return new JsonDictionary(this.get(key) as Object);
  }

  public optionalDictionary(key: string): JsonDictionary | null {
    const value = this.get(key);
    if (value === undefined || value === null) {
      return null;
    }
    return this.dictionary(key);
  }

  public array(key: string): Object[] {
    const items = this.get(key);
    if (!Array.isArray(items)) {
      throw new TypeError('Invalid array: ' + key);
    }
    return items as Object[];
  }

  public optionalArray(key: string): Object[] | null {
    const value = this.get(key);
    if (value === undefined || value === null) {
      return null;
    }
    return this.array(key);
  }
}
