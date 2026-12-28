export class ExpoError extends Error {
  public code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export type SharedObjectEventEmitter = (
  objectId: number,
  eventName: string,
  payload: Object | null,
  hasPayload: boolean
) => void;

export interface SharedObjectHostContext {
  emitSharedObjectEvent: SharedObjectEventEmitter | null;
}

export interface IdAllocator {
  allocateId(): number;
}

export class SharedObject {
  public readonly __expo_native_shared_object__: boolean = true;
  public sharedObjectId: number = 0;
  public appContext: SharedObjectHostContext | null = null;
  public __expo_module_name__: string = '';
  public __expo_class_name__: string = '';

  public getSharedObjectModuleName(): string {
    return this.__expo_module_name__;
  }

  public getSharedObjectClassName(): string {
    return this.__expo_class_name__;
  }

  public getAdditionalMemoryPressure(): number {
    return 0;
  }

  public onStartListeningToEvent(eventName: string): void {
    if (eventName.length < 0) {
      return;
    }
  }

  public onStopListeningToEvent(eventName: string): void {
    if (eventName.length < 0) {
      return;
    }
  }

  public sharedObjectDidRegister(): void {}

  public sharedObjectDidRelease(): void {
    this.deallocate();
  }

  public deallocate(): void {}

  public emit(eventName: string): void;
  public emit(eventName: string, payload: Object | null): void;
  public emit(eventName: string, payload?: Object | null): void {
    if (this.sharedObjectId <= 0 || this.appContext === null) {
      return;
    }
    const emitter = this.appContext.emitSharedObjectEvent;
    if (emitter !== null && emitter !== undefined) {
      const hasPayload = payload !== undefined;
      emitter(this.sharedObjectId, eventName, hasPayload ? (payload ?? null) : null, hasPayload);
    }
  }
}

export class SharedRef<RefType> extends SharedObject {
  public readonly __expo_native_shared_ref__: boolean = true;
  public ref: RefType;
  public nativeRefType: string = 'unknown';

  constructor(ref: RefType) {
    super();
    this.ref = ref;
  }
}

export class SharedObjectMetadata {
  public objectId: number = 0;
  public moduleName: string = '';
  public className: string = '';
  public nativeRefType: string = '';
  public memoryPressure: number = 0;
}

export class SharedObjectRegistry {
  private allocator: IdAllocator;
  private objects: Map<number, SharedObject> = new Map();

  constructor(allocator: IdAllocator) {
    this.allocator = allocator;
  }

  public register(
    obj: SharedObject,
    context: SharedObjectHostContext,
    fallbackModuleName: string,
    fallbackClassName: string
  ): SharedObjectMetadata {
    if (obj.appContext === null) {
      obj.appContext = context;
    }
    if (obj.getSharedObjectModuleName().length === 0 && fallbackModuleName.length > 0) {
      obj.__expo_module_name__ = fallbackModuleName;
    }
    if (obj.getSharedObjectClassName().length === 0 && fallbackClassName.length > 0) {
      obj.__expo_class_name__ = fallbackClassName;
    }
    if (obj.sharedObjectId <= 0) {
      const id = this.allocator.allocateId();
      obj.sharedObjectId = id;
      this.objects.set(id, obj);
      obj.sharedObjectDidRegister();
    }
    const metadata = new SharedObjectMetadata();
    metadata.objectId = obj.sharedObjectId;
    metadata.moduleName = obj.getSharedObjectModuleName();
    metadata.className = obj.getSharedObjectClassName();
    if (obj instanceof SharedRef) {
      const refObj = obj as SharedRef<Object>;
      metadata.nativeRefType = refObj.nativeRefType;
    }
    const rawPressure = Math.floor(obj.getAdditionalMemoryPressure());
    metadata.memoryPressure = rawPressure > 0 ? rawPressure : 0;
    return metadata;
  }

  public getMetadataOrNull(id: number): SharedObjectMetadata | null {
    const obj = this.objects.get(id);
    if (obj === undefined) {
      return null;
    }
    const metadata = new SharedObjectMetadata();
    metadata.objectId = obj.sharedObjectId;
    metadata.moduleName = obj.getSharedObjectModuleName();
    metadata.className = obj.getSharedObjectClassName();
    if (obj instanceof SharedRef) {
      const refObj = obj as SharedRef<Object>;
      metadata.nativeRefType = refObj.nativeRefType;
    }
    const rawPressure = Math.floor(obj.getAdditionalMemoryPressure());
    metadata.memoryPressure = rawPressure > 0 ? rawPressure : 0;
    return metadata;
  }

  public get(id: number): SharedObject {
    const entry = this.objects.get(id);
    if (entry === undefined) {
      throw new ExpoError(
        'ERR_SHARED_OBJECT_RELEASED',
        'Unable to find the native shared object associated with given JavaScript object'
      );
    }
    return entry;
  }

  public getOrNull(id: number): SharedObject | null {
    const entry = this.objects.get(id);
    return entry === undefined ? null : entry;
  }

  public delete(id: number): void {
    const entry = this.objects.get(id);
    if (entry === undefined) {
      return;
    }
    this.objects.delete(id);
    entry.sharedObjectId = 0;
    try {
      entry.sharedObjectDidRelease();
    } catch (error) {
      console.warn((error as Error).message);
    }
  }

  public destroy(): void {
    const ids: number[] = [];
    this.objects.forEach((_: SharedObject, key: number) => {
      ids.push(key);
    });
    ids.forEach((id: number) => {
      this.delete(id);
    });
  }
}
