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
  constructor(source: Source) {
    super();
    this.source = source;
  }
  private add(action: object) {
    if (!this.source) throw new Error('Context has been released');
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
    this.actions = [];
    return this;
  }
  async renderAsync(): Promise<NativeImageRef> {
    const source = this.source;
    if (!source) throw new Error('Context has been released');
    if (
      typeof source !== 'string' &&
      (source.nativeRefType !== 'image' || !source.__expo_shared_object_id__)
    )
      throw new Error('Invalid image reference');
    const input: Source | { uri: string } = typeof source === 'string' ? { uri: source } : source;
    return await native.renderAsync(input, [...this.actions]);
  }
  override release() {
    this.source = null;
    this.actions = [];
    super.release();
  }
}
export default { Context, Image: native.Image, manipulate: (source: Source) => new Context(source) };
