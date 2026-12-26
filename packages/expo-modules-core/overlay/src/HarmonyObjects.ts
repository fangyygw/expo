import { SharedObject } from './polyfill/CoreModule';
import type { EventsMap } from './ts-declarations/EventEmitter';

export function createHarmonyObjects(releaseNative: (id: number) => void): {
  SharedObject: typeof import('./polyfill/CoreModule').SharedObject;
  SharedRef: typeof import('./polyfill/CoreModule').SharedRef;
} {
  const references = new Map<number, WeakRef<object>>();
  const dispose = (id: number) => {
    references.delete(id);
    releaseNative(id);
  };
  const finalizers =
    typeof FinalizationRegistry === 'function' ? new FinalizationRegistry<number>(dispose) : null;

  class HarmonyObject<
    Events extends EventsMap = Record<never, never>,
  > extends SharedObject<Events> {
    __expo_shared_object_id__?: number;
    static __resolveInWorklet(id: number) {
      const owner = references.get(id)?.deref();
      if (!owner) throw new Error('Unknown or released Expo shared reference ' + id);
      return owner;
    }
    static register(data: { id: number }) {
      return this.__resolveInWorklet(data.id);
    }
    constructor(id?: number) {
      super();
      if (id !== undefined) {
        Object.defineProperty(this, '__expo_shared_object_id__', { value: id, configurable: true });
        if (typeof WeakRef === 'function') references.set(id, new WeakRef(this));
        finalizers?.register(this, id, this);
      }
    }
    override release() {
      const id = this.__expo_shared_object_id__;
      if (id === undefined) return;
      finalizers?.unregister(this);
      delete this.__expo_shared_object_id__;
      dispose(id);
    }
  }
  class HarmonyRef<
    Type extends string = 'unknown',
    Events extends EventsMap = Record<never, never>,
  > extends HarmonyObject<Events> {
    nativeRefType: string = 'unknown' as Type;
  }
  return { SharedObject: HarmonyObject, SharedRef: HarmonyRef };
}
