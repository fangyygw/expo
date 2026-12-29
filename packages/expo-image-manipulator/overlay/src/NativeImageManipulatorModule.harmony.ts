import { requireNativeModule, SharedObject } from 'expo';
import type { ActionCrop, ImageResult, SaveOptions } from './ImageManipulator.types';

interface NativeImageRef {
  readonly nativeRefType: string;
  readonly width: number;
  readonly height: number;
  readonly __expo_shared_object_id__?: number;
  saveAsync(options?: SaveOptions): Promise<ImageResult>;
  release(): void;
}
type Source = string | { nativeRefType: string; __expo_shared_object_id__?: number };
const native = requireNativeModule<{
  Image: new (...args: never[]) => NativeImageRef;
  renderAsync(source: Source | { uri: string }, actions: object[]): Promise<NativeImageRef>;
  saveAsync(id: number | NativeImageRef, options: SaveOptions): Promise<ImageResult>;
}>('ExpoImageManipulator');

class Context extends SharedObject {
  private actions: object[] = [];
  private source: Source | null;
  private released = false;
  private retained?: Promise<NativeImageRef>;
  constructor(source: Source) {
    super();
    this.source = source;
    if (
      source !== null &&
      typeof source === 'object' &&
      source.nativeRefType === 'image' &&
      typeof source.__expo_shared_object_id__ === 'number'
    ) {
      this.retained = native.renderAsync(source, []);
      this.retained.catch(() => {});
    }
  }
  private ensureAlive() {
    if (this.released) throw new Error('Context has been released');
  }
  private add(action: object) {
    this.ensureAlive();
    this.actions.push(action);
    return this;
  }
  resize(size: { width?: number | null; height?: number | null }) {
    return this.add({ ...size, kind: 'resize' });
  }
  rotate(degrees: number) {
    return this.add({ degrees, kind: 'rotate' });
  }
  crop(rect: ActionCrop['crop']) {
    return this.add({ ...rect, kind: 'crop' });
  }
  flip(direction: 'horizontal' | 'vertical') {
    return this.add({ direction, kind: 'flip' });
  }
  reset() {
    this.ensureAlive();
    this.actions = [];
    return this;
  }
  async renderAsync(): Promise<NativeImageRef> {
    this.ensureAlive();
    const source = this.source;
    if (source === null || source === undefined || (typeof source !== 'string' && typeof source !== 'object')) {
      throw new Error('Invalid image reference');
    }
    if (this.retained) {
      const retainedRef = await this.retained;
      this.ensureAlive();
      return await native.renderAsync(retainedRef, [...this.actions]);
    }
    if (
      typeof source !== 'string' &&
      (source.nativeRefType !== 'image' || !source.__expo_shared_object_id__)
    )
      throw new Error('Invalid image reference');
    const input: Source | { uri: string } = typeof source === 'string' ? { uri: source } : source;
    return await native.renderAsync(input, [...this.actions]);
  }
  override release() {
    if (this.released) return;
    this.released = true;
    const retained = this.retained;
    this.retained = undefined;
    if (retained) {
      retained.then(
        (ref) => {
          try {
            ref.release();
          } catch {
            // ignore already released
          }
        },
        () => {}
      );
    }
    this.source = null;
    this.actions = [];
    super.release();
  }
}
export default { Context, Image: native.Image, manipulate: (source: Source) => new Context(source) };
