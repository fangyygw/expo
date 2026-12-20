import { SharedObject } from 'expo';
import type { NetworkRequestFilter, NetworkRequestObserverEvents } from './types';
export declare class NetworkRequestObserver extends SharedObject<NetworkRequestObserverEvents> {
    private registration?;
    private filter;
    constructor(filter?: NetworkRequestFilter | null);
    setFilter(filter: NetworkRequestFilter | null): void;
    startObserving(): void;
    stopObserving(): void;
    release(): void;
}
//# sourceMappingURL=NetworkRequestObserver.harmony.d.ts.map