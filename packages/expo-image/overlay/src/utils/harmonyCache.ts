import type { ImageCacheConfig } from '../Image.types';

export class ImageMemoryCache {
  private items = new Map<string, { uri: string; cost: number }>();
  private maxCost = 0;
  private maxCount = 0;
  private cost = 0;

  configure({ maxMemoryCost, maxMemoryCount }: ImageCacheConfig) {
    this.maxCost = maxMemoryCost ?? this.maxCost;
    this.maxCount = maxMemoryCount ?? this.maxCount;
    this.trim();
  }

  get(key: string) {
    const item = this.items.get(key);
    if (!item) return;
    this.items.delete(key);
    this.items.set(key, item);
    return item.uri;
  }

  delete(key: string) {
    const old = this.items.get(key);
    if (old) this.cost -= old.cost;
    this.items.delete(key);
  }

  put(key: string, uri: string, width: number, height: number) {
    this.delete(key);
    const cost = Math.max(width * height * 4, uri.length);
    if (this.maxCost && cost > this.maxCost) return;
    this.items.set(key, { uri, cost });
    this.cost += cost;
    this.trim();
  }

  private trim() {
    while (
      (this.maxCost && this.cost > this.maxCost) ||
      (this.maxCount && this.items.size > this.maxCount)
    ) {
      const key = this.items.keys().next().value;
      if (key === undefined) break;
      this.delete(key);
    }
  }

  clear() {
    this.items.clear();
    this.cost = 0;
  }
}
