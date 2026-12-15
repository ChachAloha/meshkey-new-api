/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import type { TFunction } from 'i18next'

export type Kind = 'image' | 'video' | 'upscale'
export type Work = { id: string; kind: Kind; title: string; prompt: string }
export function studioContent(t: TFunction): {
  slides: Work[]
  gallery: Work[]
} {
  return {
    slides: [
      {
        id: 'solar',
        kind: 'image',
        title: t('Beyond the Sun'),
        prompt: t(
          'An astronaut in profile looks up at a giant orange sun rising behind a rocky ridge. A gold arc reflects in her clear visor. Ivory suit in deep shadow, subject on the right, widescreen film still.'
        ),
      },
      {
        id: 'drive',
        kind: 'video',
        title: t('Neon Run'),
        prompt: t(
          'Follow a silver coupe from a low rear angle as it accelerates under a rainy overpass. Water sprays into the lens. Red taillights and blue neon stretch across the wet road.'
        ),
      },
      {
        id: 'bloom',
        kind: 'image',
        title: t('Gilded Wings'),
        prompt: t(
          'A golden butterfly on the edge of a crimson peony. Sunlight passes through its wings, with dew drops sparkling along the petals. Macro photography on velvet black, shallow depth of field.'
        ),
      },
    ],
    gallery: [
      {
        id: 'peaks',
        kind: 'image',
        title: t('Above the Clouds'),
        prompt: t(
          'A traveler in a red cloak stands on a cliff facing floating mountains and waterfalls. Golden sunlight breaks through teal mist as a flock crosses the valley. Wide fantasy film still.'
        ),
      },
      {
        id: 'portrait',
        kind: 'image',
        title: t('Petal Light'),
        prompt: t(
          'Close portrait of a woman resting among orange poppies and white daisies. Dappled light on her cheeks, loose hair and freckles in focus, soft analog film grain.'
        ),
      },
      {
        id: 'alpine',
        kind: 'video',
        title: t('Chasing Dusk'),
        prompt: t(
          'Track an orange vintage sports car from a low rear angle as it takes an alpine bend at dusk. Pink light catches the snowy peaks and red tail lights leave trails above the rushing asphalt.'
        ),
      },
      {
        id: 'fox',
        kind: 'upscale',
        title: t('Winter Spirit'),
        prompt: t(
          'Use the white fox close-up as an input image and upscale to 4K. Inspect its eyes, whiskers and fine backlit fur at full size.'
        ),
      },
      {
        id: 'coast',
        kind: 'image',
        title: t('Summer Train'),
        prompt: t(
          'A traveler wearing yellow waits by a seaside railway crossing as a red train approaches. Towering clouds, lilies on a grassy slope, sparkling blue sea. Hand-painted animation background.'
        ),
      },
      {
        id: 'wave',
        kind: 'video',
        title: t('Inside the Wave'),
        prompt: t(
          'Follow a surfer from water level as they dart out of a luminous turquoise barrel. Morning light passes through the wave. The crest folds over in slow motion as bright spray fills the frame.'
        ),
      },
      {
        id: 'glass',
        kind: 'upscale',
        title: t('Glass & Petals'),
        prompt: t(
          'Upscale the perfume still life to 4K. Inspect the fluted glass, the cap silhouette and reflections on the water.'
        ),
      },
      {
        id: 'dunes',
        kind: 'video',
        title: t('Under the Rings'),
        prompt: t(
          'A lone rider crosses rust-red dunes beneath a giant ringed planet. Pull back from dust kicked up by the horse, revealing towering stone monoliths in warm light.'
        ),
      },
    ],
  }
}
