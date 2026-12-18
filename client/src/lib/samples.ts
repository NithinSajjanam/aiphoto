export interface SamplePhoto {
  id: string;
  name: string;
  label: string;
  note: string;
  src: string;
  alt: string;
}

/**
 * Synthetic sample photos, generated for this project and shipped as static assets.
 * They show fictional people only. They exist so anyone can try the tool
 * without uploading a personal photo.
 */
export const SAMPLE_PHOTOS: readonly SamplePhoto[] = [
  {
    id: 'rooftop',
    name: 'sample-rooftop.jpg',
    label: 'Rooftop portrait',
    note: 'Warm light · close framing',
    src: '/samples/sample-rooftop.jpg',
    alt: 'AI-generated sample photo of a smiling fictional adult on a rooftop in warm evening light',
  },
  {
    id: 'cafe',
    name: 'sample-cafe.jpg',
    label: 'Café moment',
    note: 'Phone at ear · busy room',
    src: '/samples/sample-cafe.jpg',
    alt: 'AI-generated sample photo of a fictional adult holding a phone to one ear in a busy café',
  },
  {
    id: 'lakeside',
    name: 'sample-lakeside.jpg',
    label: 'Lakeside wide shot',
    note: 'Small subject · landscape',
    src: '/samples/sample-lakeside.jpg',
    alt: 'AI-generated landscape sample photo of a fictional person standing far away in front of a mountain lake',
  },
];

export async function loadSampleFile(sample: SamplePhoto): Promise<File> {
  const response = await fetch(sample.src);
  if (!response.ok) {
    throw new Error(`Sample photo request failed with ${response.status}`);
  }
  const blob = await response.blob();
  return new File([blob], sample.name, { type: blob.type || 'image/jpeg' });
}
