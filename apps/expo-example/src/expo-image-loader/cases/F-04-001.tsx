import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function InvalidSourceCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-04-001']} />;
}
