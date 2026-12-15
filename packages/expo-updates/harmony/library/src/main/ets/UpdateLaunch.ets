import { common } from '@kit.AbilityKit';
import { JSBundleProvider, ResourceJSBundleProvider } from '@rnoh/react-native-openharmony';
import { UpdateStore } from './UpdateStore';

const stores: WeakMap<common.UIAbilityContext, UpdateStore> = new WeakMap();
const providers: WeakMap<common.UIAbilityContext, JSBundleProvider> = new WeakMap();

export function getUpdateStore(ctx: common.UIAbilityContext): UpdateStore {
  const existing = stores.get(ctx);
  if (existing) {
    return existing;
  }
  const store = new UpdateStore(ctx);
  stores.set(ctx, store);
  return store;
}

class VerifiedUpdateProvider extends JSBundleProvider {
  private readonly store: UpdateStore;
  private readonly context: common.UIAbilityContext;
  private launch?: Promise<ArrayBuffer>;

  constructor(ctx: common.UIAbilityContext, store: UpdateStore) {
    super();
    this.context = ctx;
    this.store = store;
  }

  public override getAppKeys(): string[] {
    return ['main'];
  }

  public override getURL(): string {
    return 'index.js';
  }

  public override getBundle(): Promise<ArrayBuffer> {
    if (!this.launch) {
      this.launch = this.select();
    }
    return this.launch;
  }

  private async select(): Promise<ArrayBuffer> {
    const start = Date.now();
    const store = this.store;
    const cursor = store.cursor;
    try {
      store.rejectTrial();
      if (cursor.pending) {
        cursor.trial = cursor.pending;
        cursor.pending = '';
        store.save();
        try {
          return await store.load(cursor.trial);
        } catch (error) {
          store.rejectTrial();
          store.recovery = 'Staged update failed verification';
        }
      }
      if (cursor.current) {
        return await store.load(cursor.current);
      }
    } catch (error) {
      store.recovery = 'Cached update failed verification';
      store.log(store.recovery, 'UpdateFailedToLoad', 'error');
    } finally {
      store.duration = Date.now() - start;
    }
    const embedded = await this.context.resourceManager.getRawFileContent('index.js');
    return embedded.buffer.slice(embedded.byteOffset, embedded.byteOffset + embedded.byteLength) as ArrayBuffer;
  }
}

export function selectUpdateBundle(ctx: common.UIAbilityContext): JSBundleProvider {
  const known = providers.get(ctx);
  if (known) {
    return known;
  }
  const embedded = new ResourceJSBundleProvider(ctx.resourceManager, 'index.js', ['main']);
  try {
    const store = getUpdateStore(ctx);
    if (store.policy.enabled) {
      const provider = new VerifiedUpdateProvider(ctx, store);
      providers.set(ctx, provider);
      return provider;
    }
  } catch (error) {
    console.warn('Update provider unavailable. Using embedded application.');
  }
  return embedded;
}
