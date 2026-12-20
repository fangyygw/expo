// The Push Kit client SDK has no FCM-style topic manager. Let the public
// wrapper reject the operation instead of resolving an inactive subscription.
const topicModule = {
    addListener: () => { },
    removeListeners: () => { },
};
export default topicModule;
//# sourceMappingURL=TopicSubscriptionModule.harmony.js.map