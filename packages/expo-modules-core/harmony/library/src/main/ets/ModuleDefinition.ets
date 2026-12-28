import { Want } from '@kit.AbilityKit';
import {
  ExpoCallback,
  ExpoClassDefinition,
  ExpoError,
  ExpoModule,
  ExpoModuleContext,
  ExpoPropertyDefinition,
  ExpoPropertyGetter,
  ExpoPropertySetter,
  ExpoSyncCallback,
  ExpoViewConfig,
} from './ExpoModule';
import { ExpoTypeConverter } from './ExpoTypes';

export type ObservingCallback = (event: string) => void;
export type SpecificEventObservingCallback = () => void;
export type WantCallback = (want: Want) => void;
export type URLCallback = (url: string) => void;

export class ModuleDefinitionData {
  public name: string = '';
  public constants: Record<string, Object> = {};
  public properties: Map<string, ExpoPropertyDefinition> = new Map();
  public classes: Map<string, ExpoClassDefinition> = new Map();
  public methods: Map<string, ExpoCallback> = new Map();
  public syncMethods: Map<string, ExpoSyncCallback> = new Map();
  public views: Record<string, ExpoViewConfig> = {};
  public events: string[] = [];
  public onCreateCallbacks: Array<() => void> = [];
  public onDestroyCallbacks: Array<() => void> = [];
  public onStartObservingCallbacks: Array<ObservingCallback> = [];
  public onStopObservingCallbacks: Array<ObservingCallback> = [];
  public onForegroundCallbacks: Array<() => void> = [];
  public onBackgroundCallbacks: Array<() => void> = [];
  public onWantCallbacks: Array<WantCallback> = [];
  public onURLCallbacks: Array<URLCallback> = [];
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
  public activeClass: ExpoClassDefinition | null = null;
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

export function isInsideModuleDefinition(): boolean {
  return activeBuilder !== null;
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

export function Constant(name: string, getter: () => Object | undefined): void {
  const builder = currentBuilder('Constant');
  const value = getter();
  if (value !== undefined) {
    if (builder.activeClass !== null) {
      builder.activeClass.constants[name] = value;
    } else {
      builder.data.constants[name] = value;
    }
  }
}

export function Constants(values: Record<string, Object>): void {
  const builder = currentBuilder('Constants');
  Object.keys(values).forEach((key: string) => {
    if (builder.activeClass !== null) {
      builder.activeClass.constants[key] = values[key];
    } else {
      builder.data.constants[key] = values[key];
    }
  });
}

export function Constructor(body: ExpoSyncCallback): void {
  const builder = currentBuilder('Constructor');
  if (builder.activeClass === null) {
    throw new ExpoError('ERR_INVALID_MODULE_DEFINITION', 'Constructor must be called inside Class(...)');
  }
  builder.activeClass.constructorFn = body;
}

export function Constructor1<T1>(body: (arg1: T1) => Object | null | undefined): void {
  const builder = currentBuilder('Constructor1');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'Constructor1 must be called inside Class(...)'
    );
  }
  builder.activeClass.constructorFn = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1);
  };
}

export function Constructor2<T1, T2>(
  body: (arg1: T1, arg2: T2) => Object | null | undefined
): void {
  const builder = currentBuilder('Constructor2');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'Constructor2 must be called inside Class(...)'
    );
  }
  builder.activeClass.constructorFn = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2);
  };
}

export function Constructor3<T1, T2, T3>(
  body: (arg1: T1, arg2: T2, arg3: T3) => Object | null | undefined
): void {
  const builder = currentBuilder('Constructor3');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'Constructor3 must be called inside Class(...)'
    );
  }
  builder.activeClass.constructorFn = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2, args[2] as T3);
  };
}

export function TypedConstructor1<T1>(
  c1: ExpoTypeConverter<T1>,
  body: (arg1: T1) => Object | null | undefined
): void {
  const builder = currentBuilder('TypedConstructor1');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'TypedConstructor1 must be called inside Class(...)'
    );
  }
  builder.activeClass.constructorFn = (args: Object[]): Object | null | undefined => {
    return body(c1.convert(args[0], 'arg0'));
  };
}

export function TypedConstructor2<T1, T2>(
  c1: ExpoTypeConverter<T1>,
  c2: ExpoTypeConverter<T2>,
  body: (arg1: T1, arg2: T2) => Object | null | undefined
): void {
  const builder = currentBuilder('TypedConstructor2');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'TypedConstructor2 must be called inside Class(...)'
    );
  }
  builder.activeClass.constructorFn = (args: Object[]): Object | null | undefined => {
    return body(c1.convert(args[0], 'arg0'), c2.convert(args[1], 'arg1'));
  };
}

export function Property(
  name: string,
  getter: ExpoPropertyGetter,
  setter?: ExpoPropertySetter
): void {
  const builder = currentBuilder('Property');
  const prop = new ExpoPropertyDefinition(getter, setter === undefined ? null : setter);
  if (builder.activeClass !== null) {
    builder.activeClass.properties.set(name, prop);
  } else {
    builder.data.properties.set(name, prop);
  }
}

export function StaticFunction(name: string, body: ExpoSyncCallback): void {
  const builder = currentBuilder('StaticFunction');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticFunction must be called inside Class(...)'
    );
  }
  builder.activeClass.staticSyncMethods.set(name, body);
}

export function StaticFunction1<T1>(
  name: string,
  body: (arg1: T1) => Object | null | undefined
): void {
  const builder = currentBuilder('StaticFunction1');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticFunction1 must be called inside Class(...)'
    );
  }
  builder.activeClass.staticSyncMethods.set(name, (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1);
  });
}

export function StaticFunction2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Object | null | undefined
): void {
  const builder = currentBuilder('StaticFunction2');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticFunction2 must be called inside Class(...)'
    );
  }
  builder.activeClass.staticSyncMethods.set(name, (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2);
  });
}

export function StaticAsyncFunction(name: string, body: ExpoCallback): void {
  const builder = currentBuilder('StaticAsyncFunction');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticAsyncFunction must be called inside Class(...)'
    );
  }
  builder.activeClass.staticMethods.set(name, body);
}

export function StaticAsyncFunction1<T1>(
  name: string,
  body: (arg1: T1) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('StaticAsyncFunction1');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticAsyncFunction1 must be called inside Class(...)'
    );
  }
  builder.activeClass.staticMethods.set(
    name,
    async (args: Object[]): Promise<Object | null | undefined> => {
      return await body(args[0] as T1);
    }
  );
}

export function StaticAsyncFunction2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('StaticAsyncFunction2');
  if (builder.activeClass === null) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'StaticAsyncFunction2 must be called inside Class(...)'
    );
  }
  builder.activeClass.staticMethods.set(
    name,
    async (args: Object[]): Promise<Object | null | undefined> => {
      return await body(args[0] as T1, args[1] as T2);
    }
  );
}

export function Function(name: string, body: ExpoSyncCallback): void {
  const builder = currentBuilder('Function');
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, body);
  } else {
    builder.data.syncMethods.set(name, body);
  }
}

export function Function1<T1>(name: string, body: (arg1: T1) => Object | null | undefined): void {
  const builder = currentBuilder('Function1');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function Function2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Object | null | undefined
): void {
  const builder = currentBuilder('Function2');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function Function3<T1, T2, T3>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3) => Object | null | undefined
): void {
  const builder = currentBuilder('Function3');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2, args[2] as T3);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function Function4<T1, T2, T3, T4>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3, arg4: T4) => Object | null | undefined
): void {
  const builder = currentBuilder('Function4');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2, args[2] as T3, args[3] as T4);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function Function5<T1, T2, T3, T4, T5>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3, arg4: T4, arg5: T5) => Object | null | undefined
): void {
  const builder = currentBuilder('Function5');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(args[0] as T1, args[1] as T2, args[2] as T3, args[3] as T4, args[4] as T5);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function TypedFunction1<T1>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  body: (arg1: T1) => Object | null | undefined
): void {
  const builder = currentBuilder('TypedFunction1');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(c1.convert(args[0], name + '.arg0'));
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function TypedFunction2<T1, T2>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  c2: ExpoTypeConverter<T2>,
  body: (arg1: T1, arg2: T2) => Object | null | undefined
): void {
  const builder = currentBuilder('TypedFunction2');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(c1.convert(args[0], name + '.arg0'), c2.convert(args[1], name + '.arg1'));
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function TypedFunction3<T1, T2, T3>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  c2: ExpoTypeConverter<T2>,
  c3: ExpoTypeConverter<T3>,
  body: (arg1: T1, arg2: T2, arg3: T3) => Object | null | undefined
): void {
  const builder = currentBuilder('TypedFunction3');
  const wrapper: ExpoSyncCallback = (args: Object[]): Object | null | undefined => {
    return body(
      c1.convert(args[0], name + '.arg0'),
      c2.convert(args[1], name + '.arg1'),
      c3.convert(args[2], name + '.arg2')
    );
  };
  if (builder.activeClass !== null) {
    builder.activeClass.syncMethods.set(name, wrapper);
  } else {
    builder.data.syncMethods.set(name, wrapper);
  }
}

export function AsyncFunction(name: string): void;
export function AsyncFunction(name: string, body: ExpoCallback): void;
export function AsyncFunction(name: string, body?: ExpoCallback): void {
  const builder = currentBuilder('AsyncFunction');
  if (builder.activeView !== null) {
    builder.activeView.commands.push(name);
    return;
  }
  if (body === undefined) {
    throw new ExpoError(
      'ERR_INVALID_MODULE_DEFINITION',
      'AsyncFunction outside View(...) requires a callback body'
    );
  }
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, body);
  } else {
    builder.data.methods.set(name, body);
  }
}

export function AsyncFunction1<T1>(
  name: string,
  body: (arg1: T1) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction1');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function AsyncFunction2<T1, T2>(
  name: string,
  body: (arg1: T1, arg2: T2) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction2');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1, args[1] as T2);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function AsyncFunction3<T1, T2, T3>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction3');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1, args[1] as T2, args[2] as T3);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function AsyncFunction4<T1, T2, T3, T4>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3, arg4: T4) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction4');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1, args[1] as T2, args[2] as T3, args[3] as T4);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function AsyncFunction5<T1, T2, T3, T4, T5>(
  name: string,
  body: (arg1: T1, arg2: T2, arg3: T3, arg4: T4, arg5: T5) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('AsyncFunction5');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(args[0] as T1, args[1] as T2, args[2] as T3, args[3] as T4, args[4] as T5);
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function TypedAsyncFunction1<T1>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  body: (arg1: T1) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('TypedAsyncFunction1');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(c1.convert(args[0], name + '.arg0'));
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function TypedAsyncFunction2<T1, T2>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  c2: ExpoTypeConverter<T2>,
  body: (arg1: T1, arg2: T2) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('TypedAsyncFunction2');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(c1.convert(args[0], name + '.arg0'), c2.convert(args[1], name + '.arg1'));
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function TypedAsyncFunction3<T1, T2, T3>(
  name: string,
  c1: ExpoTypeConverter<T1>,
  c2: ExpoTypeConverter<T2>,
  c3: ExpoTypeConverter<T3>,
  body: (arg1: T1, arg2: T2, arg3: T3) => Promise<Object | null | undefined>
): void {
  const builder = currentBuilder('TypedAsyncFunction3');
  const wrapper: ExpoCallback = async (args: Object[]): Promise<Object | null | undefined> => {
    return await body(
      c1.convert(args[0], name + '.arg0'),
      c2.convert(args[1], name + '.arg1'),
      c3.convert(args[2], name + '.arg2')
    );
  };
  if (builder.activeClass !== null) {
    builder.activeClass.methods.set(name, wrapper);
  } else {
    builder.data.methods.set(name, wrapper);
  }
}

export function Events(names: string[]): void;
export function Events(...names: string[]): void;
export function Events(first?: string | string[], ...rest: string[]): void {
  const builder = currentBuilder('Events');
  const allNames: string[] = [];
  if (Array.isArray(first)) {
    first.forEach((item: string) => {
      allNames.push(item);
    });
  } else if (typeof first === 'string') {
    allNames.push(first);
  }
  rest.forEach((item: string) => {
    allNames.push(item);
  });
  if (builder.activeView !== null) {
    const viewState = builder.activeView;
    allNames.forEach((eventName: string) => {
      viewState.events.push(eventName);
    });
    return;
  }
  if (builder.activeClass !== null) {
    const classState = builder.activeClass;
    allNames.forEach((eventName: string) => {
      classState.events.push(eventName);
    });
    return;
  }
  allNames.forEach((eventName: string) => {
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

export function Props(names: string[]): void;
export function Props(...names: string[]): void;
export function Props(first?: string | string[], ...rest: string[]): void {
  const builder = currentBuilder('Props');
  if (builder.activeView === null) {
    throw new ExpoError('ERR_INVALID_MODULE_DEFINITION', 'Props must be called inside View(...)');
  }
  const viewState = builder.activeView;
  if (Array.isArray(first)) {
    first.forEach((propName: string) => {
      viewState.props.push(propName);
    });
  } else if (typeof first === 'string') {
    viewState.props.push(first);
  }
  rest.forEach((propName: string) => {
    viewState.props.push(propName);
  });
}

export function View(componentName: string, block?: () => void): void {
  const builder = currentBuilder('View');
  const previousView = builder.activeView;
  const viewState = new ViewDefinitionState();
  viewState.customName = componentName.length === 0 ? 'default' : componentName;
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

export function Class(className: string, block: () => void): void;
export function Class(className: string, isSharedRef: boolean, block: () => void): void;
export function Class(
  className: string,
  second: boolean | (() => void),
  third?: () => void
): void {
  const builder = currentBuilder('Class');
  const isSharedRef = typeof second === 'boolean' ? second : false;
  const block = typeof second === 'boolean' ? third : second;
  if (className.length === 0) {
    throw new ExpoError('ERR_INVALID_MODULE_DEFINITION', 'Class name must be non-empty');
  }
  const previousClass = builder.activeClass;
  const classState = new ExpoClassDefinition(className, isSharedRef);
  builder.activeClass = classState;
  try {
    if (block !== undefined) {
      block();
    }
    builder.data.classes.set(className, classState);
  } finally {
    builder.activeClass = previousClass;
  }
}

export function OnCreate(callback: () => void): void {
  currentBuilder('OnCreate').data.onCreateCallbacks.push(callback);
}

export function OnDestroy(callback: () => void): void {
  currentBuilder('OnDestroy').data.onDestroyCallbacks.push(callback);
}

export function OnStartObserving(callback: ObservingCallback): void;
export function OnStartObserving(eventName: string, callback: SpecificEventObservingCallback): void;
export function OnStartObserving(
  first: string | ObservingCallback,
  second?: SpecificEventObservingCallback
): void {
  const builder = currentBuilder('OnStartObserving');
  if (typeof first === 'string') {
    const targetEvent = first;
    const cb = second;
    if (cb !== undefined) {
      builder.data.onStartObservingCallbacks.push((event: string) => {
        if (event === targetEvent) {
          cb();
        }
      });
    }
  } else {
    builder.data.onStartObservingCallbacks.push(first);
  }
}

export function OnStopObserving(callback: ObservingCallback): void;
export function OnStopObserving(eventName: string, callback: SpecificEventObservingCallback): void;
export function OnStopObserving(
  first: string | ObservingCallback,
  second?: SpecificEventObservingCallback
): void {
  const builder = currentBuilder('OnStopObserving');
  if (typeof first === 'string') {
    const targetEvent = first;
    const cb = second;
    if (cb !== undefined) {
      builder.data.onStopObservingCallbacks.push((event: string) => {
        if (event === targetEvent) {
          cb();
        }
      });
    }
  } else {
    builder.data.onStopObservingCallbacks.push(first);
  }
}

export function OnAppBecomesActive(callback: () => void): void {
  currentBuilder('OnAppBecomesActive').data.onForegroundCallbacks.push(callback);
}

export function OnAppEntersForeground(callback: () => void): void {
  currentBuilder('OnAppEntersForeground').data.onForegroundCallbacks.push(callback);
}

export function OnAppEntersBackground(callback: () => void): void {
  currentBuilder('OnAppEntersBackground').data.onBackgroundCallbacks.push(callback);
}

export function OnWant(callback: WantCallback): void {
  currentBuilder('OnWant').data.onWantCallbacks.push(callback);
}

export function OnURL(callback: URLCallback): void {
  currentBuilder('OnURL').data.onURLCallbacks.push(callback);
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
    data.properties.forEach((prop: ExpoPropertyDefinition, key: string) => {
      this.properties.set(key, prop);
    });
    data.classes.forEach((cls: ExpoClassDefinition, key: string) => {
      this.classes.set(key, cls);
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

  public override onAppStateChange(state: string): void {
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

  public override onWant(want: Want): void {
    const data = this.definitionData;
    if (data === null) {
      return;
    }
    data.onWantCallbacks.forEach((cb: WantCallback) => {
      cb(want);
    });
  }

  public override onURL(url: string): void {
    const data = this.definitionData;
    if (data === null) {
      return;
    }
    data.onURLCallbacks.forEach((cb: URLCallback) => {
      cb(url);
    });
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
