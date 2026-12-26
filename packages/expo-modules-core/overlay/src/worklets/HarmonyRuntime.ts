// RNOH worklets provide a synchronous dispatcher, not a transferable Hermes
// pointer. Keep ownership in the RN runtime and expose borrowed handles on UI.
type SharedHandle = {
  __expo_shared_object_id__: number;
  nativeRefType: string;
  width?: number;
  height?: number;
  scale?: number;
  __expo_worklet_methods__?: readonly string[];
};
type Packed = {
  id: number;
  type?: string;
  width?: number;
  height?: number;
  scale?: number;
  methods?: readonly string[];
};
type UIRegistry = {
  __resolveInWorklet(id: number): SharedHandle;
  register(data: Packed): SharedHandle;
  release(id: number): void;
};
type UIEnvironment = {
  expo?: { SharedObject?: UIRegistry; cacheDir?: string; documentsDir?: string };
};

let forget: ((id: number) => void) | undefined;
// Only asynchronous commands opted in by the owning module can cross back to RN.
// Never serialize the module's event listeners, source headers or native bridge.
function dispatch(id: number, method: string, args: unknown[]) {
  const registry = (globalThis as unknown as UIEnvironment).expo?.SharedObject;
  let target: SharedHandle;
  try {
    target = registry!.__resolveInWorklet(id);
  } catch {
    return; // Queued before release, delivered after release.
  }
  if (!target.__expo_worklet_methods__?.includes(method)) return;
  const fn = Reflect.get(target, method);
  if (typeof fn === 'function') fn.apply(target, args);
}
export function forgetUIReference(id: number) {
  forget?.(id);
}

export function installHarmonyUIRuntime(holder: object) {
  if (forget) return;
  if (!holder || typeof holder !== 'object') throw new TypeError('Expected a UI runtime holder');
  let worklets: typeof import('react-native-worklets');
  try {
    worklets = require('react-native-worklets');
  } catch {
    throw new Error(
      'Install react-native-worklets and its RNOH implementation to use the UI runtime'
    );
  }
  const { executeOnUIRuntimeSync, registerCustomSerializable, scheduleOnRN } = worklets;
  const cacheDir = globalThis.expo.cacheDir;
  const documentsDir = globalThis.expo.documentsDir;
  executeOnUIRuntimeSync(() => {
    'worklet';
    const runtime = globalThis as unknown as UIEnvironment;
    const expo = runtime.expo ?? (runtime.expo = { cacheDir, documentsDir });
    if (expo.SharedObject?.__resolveInWorklet) return;
    const handles = new Map<number, SharedHandle>();
    expo.SharedObject = {
      register(data: Packed) {
        const previous = handles.get(data.id);
        if (previous) return previous;
        const ref: SharedHandle = {
          __expo_shared_object_id__: data.id,
          nativeRefType: data.type ?? 'sharedObject',
          width: data.width,
          height: data.height,
          scale: data.scale,
        };
        for (const method of data.methods ?? []) {
          if (method in ref || method === 'release') continue;
          Object.defineProperty(ref, method, {
            value: (...args: unknown[]) => {
              if (!ref.__expo_shared_object_id__) throw new Error('Released Expo object');
              scheduleOnRN(dispatch, ref.__expo_shared_object_id__, method, args);
            },
          });
        }
        handles.set(data.id, ref);
        return ref;
      },
      __resolveInWorklet(id: number) {
        const ref = handles.get(id);
        if (!ref) throw new Error('Unknown or released Expo shared reference ' + id);
        return ref;
      },
      release(id: number) {
        const ref = handles.get(id);
        if (ref) ref.__expo_shared_object_id__ = 0;
        handles.delete(id);
      },
    };
  })();
  registerCustomSerializable<SharedHandle, Packed>({
    name: 'ExpoHarmonySharedRef',
    determine: (value: object): value is SharedHandle => {
      'worklet';
      const ref = value as SharedHandle;
      return (
        !!ref &&
        ref.__expo_shared_object_id__ > 0 &&
        (typeof ref.nativeRefType === 'string' || Array.isArray(ref.__expo_worklet_methods__))
      );
    },
    pack: (ref) => {
      'worklet';
      return {
        id: ref.__expo_shared_object_id__,
        type: ref.nativeRefType,
        width: ref.width,
        height: ref.height,
        scale: ref.scale,
        methods: ref.__expo_worklet_methods__?.slice(),
      };
    },
    unpack: (data) => {
      'worklet';
      return (globalThis as unknown as UIEnvironment).expo!.SharedObject!.register(data);
    },
  });
  forget = executeOnUIRuntimeSync((id: number) => {
    'worklet';
    (globalThis as unknown as UIEnvironment).expo?.SharedObject?.release(id);
  });
}
