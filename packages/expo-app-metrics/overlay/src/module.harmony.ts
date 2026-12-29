import { requireNativeModule } from 'expo';

import { attachXhrBridge, NetworkRequestObserver } from './NetworkRequestObserver.harmony';

const nativeModule = requireNativeModule('ExpoAppMetrics');
if (typeof nativeModule?.NetworkRequestObserver === 'function') {
  attachXhrBridge(nativeModule);
}

export default typeof nativeModule?.NetworkRequestObserver === 'function'
  ? nativeModule
  : Object.assign(nativeModule, { NetworkRequestObserver });
