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

  public get(key: string): Object | undefined {
    return this.keys().includes(key) ? this.record[key] : undefined;
  }

  public string(key: string): string {
    const value = this.get(key);
    if (typeof value !== 'string' || value.length === 0) {
      throw new TypeError('Invalid string: ' + key);
    }
    return value;
  }

  public optionalString(key: string, fallback: string = ''): string {
    return this.get(key) == null ? fallback : this.string(key);
  }

  public dictionary(key: string): JsonDictionary {
    return new JsonDictionary(this.get(key) as Object);
  }

  public array(key: string): Object[] {
    const items = this.get(key);
    if (!Array.isArray(items)) {
      throw new TypeError('Invalid array: ' + key);
    }
    return items as Object[];
  }
}
