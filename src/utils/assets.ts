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

export function getGalleryMediaUrl(pathOrName: string, variant: 'main' | 'thumb' = 'main'): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/images\/|images\/)/, '');
  const manifestKey = `images/${filename}`;
  if (!manifest[manifestKey]) {
    return `/gallery%20images/${encodeURIComponent(filename)}`;
  }
  const url = manifest[manifestKey];
  if (!url.includes('res.cloudinary.com') || url.includes('/video/upload/')) {
    return url;
  }
  const transform =
    variant === 'thumb'
      ? '/upload/f_auto,q_auto:eco,w_240,h_168,c_fill/'
      : '/upload/f_auto,q_auto:good,w_1600,c_limit/';
  return url.replace('/upload/f_auto,q_auto/', transform);
}

export function getServiceUrl(pathOrName: string): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/services\/|services\/)/, '');
  const manifestKey = `services/${filename}`;
  if (manifest[manifestKey]) {
    return manifest[manifestKey];
  }
  return `/src/assets/services/${filename}`;
}
