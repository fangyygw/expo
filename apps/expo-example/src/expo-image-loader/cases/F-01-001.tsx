import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function PromiseLoadCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-01-001']} />;
}
