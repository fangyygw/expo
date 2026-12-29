// Re-export the runtime NetworkRequestObserver constructor bound to the native module
// (with fallback for pure-JS mock environments).
export type * from './types';
import AppMetrics from './module.harmony';

export const NetworkRequestObserver = AppMetrics.NetworkRequestObserver;
