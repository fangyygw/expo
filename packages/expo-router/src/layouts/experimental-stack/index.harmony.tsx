'use client';

// RNOH Screens provides native Stack, but its JS package lacks the experimental entry point.
export { default, default as ExperimentalStack } from '../Stack';
export type {
  ExperimentalStackNavigationOptions,
  ExperimentalStackNavigationEventMap,
  ExperimentalStackNavigationProp,
  ExperimentalStackScreenProps,
  ExperimentalStackNavigationHelpers,
} from './types';
