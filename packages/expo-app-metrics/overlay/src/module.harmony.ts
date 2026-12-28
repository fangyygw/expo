import { requireNativeModule } from 'expo';

import { NetworkRequestObserver } from './NetworkRequestObserver.harmony';

export default Object.assign(requireNativeModule('ExpoAppMetrics'), {
  NetworkRequestObserver,
});
