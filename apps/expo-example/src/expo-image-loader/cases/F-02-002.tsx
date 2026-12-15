import { ImageLoaderCase } from '../ImageLoaderCase';
import { imageLoaderCases } from '../config';

export default function LocalFileCase() {
  return <ImageLoaderCase spec={imageLoaderCases['F-02-002']} />;
}
