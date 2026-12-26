import type { TopicSubscriptionModule } from './TopicSubscriptionModule.types';

// The Push Kit client SDK has no FCM-style topic manager. Let the public
// wrapper reject the operation instead of resolving an inactive subscription.
const topicModule: TopicSubscriptionModule = {
  addListener: () => {},
  removeListeners: () => {},
};
export default topicModule;
