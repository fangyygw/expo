import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function CallbackLoadCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-01-002']} />;
}
