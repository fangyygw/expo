import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function IndependentCopiesCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-03-001']} />;
}
