import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function RawFileCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-02-001']} />;
}
