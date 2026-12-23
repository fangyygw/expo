import {
  ExpoCallback,
  ExpoError,
  ExpoModule,
  ExpoModuleContext,
  ExpoSyncCallback,
  ExpoViewConfig,
} from './ExpoModule';

export class ModuleDefinitionData {
  public name: string = '';
  public constants: Record<string, Object> = {};
  public methods: Map<string, ExpoCallback> = new Map();
  public syncMethods: Map<string, ExpoSyncCallback> = new Map();
  public views: Record<string, ExpoViewConfig> = {};
  public events: string[] = [];
  public onCreateCallbacks: Array<() => void> = [];
  public onDestroyCallbacks: Array<() => void> = [];
  public onStartObservingCallbacks: Array<(event: string) => void> = [];
  public onStopObservingCallbacks: Array<(event: string) => void> = [];
  public onForegroundCallbacks: Array<() => void> = [];
  public onBackgroundCallbacks: Array<() => void> = [];
}

class ViewDefinitionState {
  public customName: string = 'default';
  public props: string[] = [];
  public events: string[] = [];
  public commands: string[] = [];
}

class DefinitionBuilderState {
  public data: ModuleDefinitionData = new ModuleDefinitionData();
  public activeView: ViewDefinitionState | null = null;
}

let activeBuilder: DefinitionBuilderState | null = null;

function currentBuilder(apiName: string): DefinitionBuilderState {
  if (activeBuilder === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      apiName + ' must be called inside ModuleDefinition(() => { ... })'
    );
  }
  return activeBuilder;
}

export function ModuleDefinition(block: () => void): ModuleDefinitionData {
  const previous = activeBuilder;
  const builder = new DefinitionBuilderState();
  activeBuilder = builder;
  try {
    block();
    return builder.data;
  } finally {
    activeBuilder = previous;
  }
}

export function Name(name: string): void {
  const builder = currentBuilder('Name');
  if (builder.activeView !== null) {
    builder.activeView.customName = name;
  } else {
    builder.data.name = name;
  }
}

export function Constant(name: string, getter: () => Object): void {
  const builder = currentBuilder('Constant');
  builder.data.constants[name] = getter();
}

export function Constants(values: Record<string, Object>): void {
  const builder = currentBuilder('Constants');
  Object.keys(values).forEach((key: string) => {
    builder.data.constants[key] = values[key];
  });
}

export function Function(name: string, body: ExpoSyncCallback): void {
  const builder = currentBuilder('Function');
  builder.data.syncMethods.set(name, body);
}

export function Function1<T1>(name: string, body: (arg1: T1) => Object | null): void {
  const builder = currentBuilder('Function1');
  builder.data.syncMethods.set(name, (args: Object[]): Object | null => {
    return body(args[0] as T1);
  });
}

export function Function2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Object | null
): void {
  const builder = currentBuilder('Function2');
  builder.data.syncMethods.set(name, (args: Object[]): Object | null => {
    return body(args[0] as T1, args[1] as T2);
  });
}

export function AsyncFunction(name: string, body: ExpoCallback): void {
  const builder = currentBuilder('AsyncFunction');
  if (builder.activeView !== null) {
    builder.activeView.commands.push(name);
    return;
  }
  builder.data.methods.set(name, body);
}

export function AsyncFunction1<T1>(
  name: string,
  body: (arg1: T1) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction1');
  builder.data.methods.set(name, async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1);
  });
}

export function AsyncFunction2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction2');
  builder.data.methods.set(name, async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1, args[1] as T2);
  });
}

export function Events(...names: string[]): void {
  const builder = currentBuilder('Events');
  if (builder.activeView !== null) {
    const viewState = builder.activeView;
    names.forEach((eventName: string) => {
      viewState.events.push(eventName);
    });
    return;
  }
  names.forEach((eventName: string) => {
    builder.data.events.push(eventName);
  });
}

export function Prop(name: string): void {
  const builder = currentBuilder('Prop');
  if (builder.activeView === null) {
    throw new ExpoError('ERR_INVALID_MODULE_DEFINITION', 'Prop must be called inside View(...)');
  }
  builder.activeView.props.push(name);
}

export function Props(...names: string[]): void {
  const builder = currentBuilder('Props');
  if (builder.activeView === null) {
    throw new ExpoError('ERR_INVALID_MODULE_DEFINITION', 'Props must be called inside View(...)');
  }
  const viewState = builder.activeView;
  names.forEach((propName: string) => {
    viewState.props.push(propName);
  });
}

export function View(componentName: string, block?: () => void): void {
  const builder = currentBuilder('View');
  const previousView = builder.activeView;
  const viewState = new ViewDefinitionState();
  if (componentName.length === 0) {
    viewState.customName = 'default';
  }
  builder.activeView = viewState;
  try {
    if (block !== undefined) {
      block();
    }
    builder.data.views[viewState.customName] = new ExpoViewConfig(
      viewState.props,
      viewState.events,
      viewState.commands
    );
  } finally {
    builder.activeView = previousView;
  }
}

export function Class(className: string, block: () => void): void {
  currentBuilder('Class');
  if (className.length >= 0) {
    block();
  }
}

export function OnCreate(callback: () => void): void {
  currentBuilder('OnCreate').data.onCreateCallbacks.push(callback);
}

export function OnDestroy(callback: () => void): void {
  currentBuilder('OnDestroy').data.onDestroyCallbacks.push(callback);
}

export function OnStartObserving(callback: (event: string) => void): void {
  currentBuilder('OnStartObserving').data.onStartObservingCallbacks.push(callback);
}

export function OnStopObserving(callback: (event: string) => void): void {
  currentBuilder('OnStopObserving').data.onStopObservingCallbacks.push(callback);
}

export function OnAppEntersForeground(callback: () => void): void {
  currentBuilder('OnAppEntersForeground').data.onForegroundCallbacks.push(callback);
}

export function OnAppEntersBackground(callback: () => void): void {
  currentBuilder('OnAppEntersBackground').data.onBackgroundCallbacks.push(callback);
}

export abstract class Module extends ExpoModule {
  public name: string = '';
  private moduleInitialized: boolean = false;
  private definitionData: ModuleDefinitionData | null = null;

  constructor(context: ExpoModuleContext) {
    super(context);
  }

  public get appContext(): ExpoModuleContext {
    return this.context;
  }

  public abstract definition(): ModuleDefinitionData;

  public override initializeModule(): void {
    if (this.moduleInitialized) {
      return;
    }
    this.moduleInitialized = true;
    const data = this.definition();
    this.definitionData = data;
    if (data.name.length > 0) {
      this.name = data.name;
    }
    Object.keys(data.constants).forEach((key: string) => {
      this.constants[key] = data.constants[key];
    });
    data.methods.forEach((fn: ExpoCallback, key: string) => {
      this.methods.set(key, fn);
    });
    data.syncMethods.forEach((fn: ExpoSyncCallback, key: string) => {
      this.syncMethods.set(key, fn);
    });
    Object.keys(data.views).forEach((key: string) => {
      this.views[key] = data.views[key];
    });
    data.onCreateCallbacks.forEach((cb: () => void) => {
      cb();
    });
  }

  public override observe(event: string, active: boolean): void {
    const data = this.definitionData;
    if (data === null) {
      return;
    }
    if (active) {
      data.onStartObservingCallbacks.forEach((cb: (eventName: string) => void) => {
        cb(event);
      });
    } else {
      data.onStopObservingCallbacks.forEach((cb: (eventName: string) => void) => {
        cb(event);
      });
    }
  }

  public onAppStateChange(state: string): void {
    const data = this.definitionData;
    if (data === null) {
      return;
    }
    if (state === 'active') {
      data.onForegroundCallbacks.forEach((cb: () => void) => {
        cb();
      });
    } else if (state === 'background') {
      data.onBackgroundCallbacks.forEach((cb: () => void) => {
        cb();
      });
    }
  }

  public override destroy(): void {
    const data = this.definitionData;
    if (data === null) {
      return;
    }
    data.onDestroyCallbacks.forEach((cb: () => void) => {
      cb();
    });
  }
}
