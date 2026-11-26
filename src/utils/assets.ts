// Vite glob import ensures all images and videos in src/assets are tracked and bundled as URLs
const imageModules = import.meta.glob<string>(
  '/src/assets/images/**/*.{png,jpg,jpeg,webp,svg,mp4,JPG}',
  { eager: true, query: '?url', import: 'default' }
);

const serviceModules = import.meta.glob<string>(
  '/src/assets/services/**/*.{png,jpg,jpeg,webp,svg}',
  { eager: true, query: '?url', import: 'default' }
);

export function getImageUrl(pathOrName: string): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/images\/|images\/)/, '');
  const exactKey = `/src/assets/images/${filename}`;
  if (imageModules[exactKey]) {
    return imageModules[exactKey];
  }
  return `/src/assets/images/${filename}`;
}

export function getServiceUrl(pathOrName: string): string {
  const filename = pathOrName.replace(/^\/?(src\/assets\/services\/|services\/)/, '');
  const exactKey = `/src/assets/services/${filename}`;
  if (serviceModules[exactKey]) {
    return serviceModules[exactKey];
  }
  return `/src/assets/services/${filename}`;
}
