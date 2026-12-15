import { SharedObject } from './polyfill/CoreModule';
import type { EventsMap } from './ts-declarations/EventEmitter';

export function createHarmonyObjects(releaseNative: (id: number) => void): {
  SharedObject: typeof import('./polyfill/CoreModule').SharedObject;
  SharedRef: typeof import('./polyfill/CoreModule').SharedRef;
} {
  const finalizers =
    typeof FinalizationRegistry === 'function'
      ? new FinalizationRegistry<number>(releaseNative)
      : null;

  class HarmonyObject<
    Events extends EventsMap = Record<never, never>,
  > extends SharedObject<Events> {
    __expo_shared_object_id__?: number;
    constructor(id?: number) {
      super();
      if (id !== undefined) {
        Object.defineProperty(this, '__expo_shared_object_id__', { value: id, configurable: true });
        finalizers?.register(this, id, this);
      }
    }
    override release() {
      const id = this.__expo_shared_object_id__;
      if (id === undefined) return;
      finalizers?.unregister(this);
      delete this.__expo_shared_object_id__;
      releaseNative(id);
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
