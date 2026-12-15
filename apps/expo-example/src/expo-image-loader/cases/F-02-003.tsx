import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function RemoteHttpCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-02-003']} />;
}
