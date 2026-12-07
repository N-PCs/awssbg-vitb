import cloudinaryManifest from './cloudinaryManifest.json';

const manifest = cloudinaryManifest as Record<string, string>;

// Keep tiny lazy fallback map only for offline/unlisted assets without bloating the main bundle
const imageModules = import.meta.glob<string>(
  '/src/assets/images/**/*.{png,jpg,jpeg,webp,svg,mp4,JPG}',
  { eager: false, query: '?url', import: 'default' }
);

export function getImageUrl(pathOrName: string): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/images\/|images\/)/, '');
  const manifestKey = `images/${filename}`;
  if (manifest[manifestKey]) {
    return manifest[manifestKey];
  }
  const exactKey = `/src/assets/images/${filename}`;
  if (exactKey in imageModules) {
    return exactKey;
  }
  return `/src/assets/images/${filename}`;
}

export function getServiceUrl(pathOrName: string): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/services\/|services\/)/, '');
  const manifestKey = `services/${filename}`;
  if (manifest[manifestKey]) {
    return manifest[manifestKey];
  }
  return `/src/assets/services/${filename}`;
}
