import { requireNativeModule, SharedObject, SharedRef } from 'expo';
import type { ActionCrop, ImageResult, SaveOptions } from './ImageManipulator.types';

type Handle = { id: number; width: number; height: number };
type Source = string | { nativeRefType: string; __expo_shared_object_id__?: number };
const native = requireNativeModule<{
  renderAsync(source: { id: number } | { uri: string }, actions: object[]): Promise<Handle>;
  saveAsync(id: number, options: SaveOptions): Promise<ImageResult>;
}>('ExpoImageManipulator');

const Base = SharedRef as unknown as new (
  id: number
) => InstanceType<typeof SharedRef> & { __expo_shared_object_id__?: number };
class ImageRef extends Base {
  nativeRefType = 'image';
  width: number;
  height: number;
  constructor(result: Handle) {
    super(result.id);
    this.width = result.width;
    this.height = result.height;
  }
  async saveAsync(options: SaveOptions = {}) {
    const id = this.__expo_shared_object_id__;
    if (id === undefined) throw new Error('Image has been released');
    return native.saveAsync(id, options);
  }
}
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
  async renderAsync() {
    const source = this.source;
    if (!source) throw new Error('Context has been released');
    if (
      typeof source !== 'string' &&
      (source.nativeRefType !== 'image' || source.__expo_shared_object_id__ === undefined)
    )
      throw new Error('Invalid image reference');
    const input =
      typeof source === 'string' ? { uri: source } : { id: source.__expo_shared_object_id__! };
    return new ImageRef(await native.renderAsync(input, [...this.actions]));
  }
  override release() {
    this.source = null;
    this.actions = [];
    super.release();
  }
}
export default { Context, Image: ImageRef, manipulate: (source: Source) => new Context(source) };
