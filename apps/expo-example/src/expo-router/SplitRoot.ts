import { createContext } from 'react';

// Expo publishes the new pathname after mounting the destination layout.
// Only mount the iOS split navigator after the root stack has yielded to Slot.
export const SplitRoot = createContext(false);
