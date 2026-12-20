import { NativeModule } from './polyfill/CoreModule';
type Descriptor = {
    name: string;
    constants: Record<string, unknown>;
    methods: string[];
    syncMethods: string[];
};
export interface HarmonyBridge {
    describe(): string;
    uuid(): string;
    releaseObject(id: number): void;
    viewConfigs(): string;
    directories(): string;
    invoke(name: string, method: string, args: string): Promise<string>;
    invokeSync(name: string, method: string, args: string): string;
    observe(name: string, event: string, active: boolean): void;
}
type Subscribe = (name: string, callback: (value: unknown) => void) => {
    remove(): void;
};
declare class HarmonyModule extends NativeModule<Record<string, (value: unknown) => void>> {
    private bridge;
    private subscribe;
    private subscriptions;
    constructor(bridge: HarmonyBridge, subscribe: Subscribe, descriptor: Descriptor);
    startObserving(event: string): void;
    stopObserving(event: string): void;
}
export declare function createHarmonyRegistry(bridge: HarmonyBridge, subscribe: Subscribe): Record<string, HarmonyModule>;
export {};
//# sourceMappingURL=HarmonyRegistry.d.ts.map