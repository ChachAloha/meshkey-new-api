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
import { t } from 'i18next'

import { studioContent } from '@/features/studio/media'

import type { CanvasModel } from './catalog'

type ModelExample = { title: string; prompt: string; cover: string }

export function modelExamples(model: CanvasModel): ModelExample[] {
  if (!model.promptSupported) return []

  const { slides, gallery } = studioContent(t)
  const works = [...slides, ...gallery]
  const scene = (id: string, prompt?: string): ModelExample => {
    const work = works.find((item) => item.id === id)
    if (!work) throw new Error(`Unknown canvas example: ${id}`)
    return {
      title: work.title,
      prompt: prompt ?? work.prompt,
      cover: `/mk/v1/${work.id}.webp`,
    }
  }

  if (model.endpoint === 'images') {
    if (model.kind === 'upscale') return [scene('fox'), scene('glass')]
    if (model.id.endsWith('-layer')) {
      return [
        scene(
          'bloom',
          t(
            'Separate the butterfly, peony and dark backdrop into layers. Keep the wings translucent and fill the hidden petals behind them.'
          )
        ),
        scene(
          'coast',
          t(
            'Split the coastal scene into layers for grasses, traveler, train and sea. Preserve fine stems and complete the coastline behind the train.'
          )
        ),
      ]
    }
    if (model.image === 'required') {
      return [
        scene(
          'portrait',
          t(
            'Keep the face and pose from the photo. Frame the cheeks with orange poppies, add soft leaf shadows and preserve the freckles.'
          )
        ),
        scene(
          'glass',
          t(
            'Keep the bottle and its label intact. Replace the tabletop with shallow water. Add two petals and a strip of light along the glass.'
          )
        ),
      ]
    }
    if (model.id.startsWith('seedream')) {
      return [scene('portrait'), scene('coast'), scene('bloom')]
    }
    if (model.id.startsWith('nano-banana')) {
      return [scene('bloom'), scene('peaks'), scene('solar')]
    }
    if (model.id.startsWith('gpt-image')) {
      return [scene('solar'), scene('portrait'), scene('coast')]
    }
    return [scene('peaks'), scene('coast'), scene('portrait')]
  }

  // Some enhanced-output models still need a video or a reference image.
  // Match the operation before selecting a general text-to-video scene.
  if (model.id.endsWith('-extend')) {
    return [
      scene(
        'drive',
        t(
          'Continue from the final frame at the same speed. Follow the car out of the underpass as the rain eases and dawn replaces the neon.'
        )
      ),
      scene(
        'dunes',
        t(
          'Extend the final shot without a cut. The rider crests the dune, dust settles and the camera rises to reveal a ringed planet.'
        )
      ),
    ]
  }
  if (model.id.endsWith('-object-swap')) {
    return [
      scene(
        'glass',
        t(
          'Replace the bottle in the video with the reference bottle. Match the original motion and reflections, keeping the label stable in every frame.'
        )
      ),
      scene(
        'drive',
        t(
          'Swap the moving car for the coupe in the photo. Match wheel speed and road shadows. Keep the rain and camera motion unchanged.'
        )
      ),
    ]
  }
  const silk = (prompt: string): ModelExample => ({
    title: t('Amber Silk'),
    prompt,
    cover: '/mk/v2/silk.webp',
  })
  if (model.advancedRequired.includes('audio_urls')) {
    return [
      scene(
        'portrait',
        t(
          'Sync the speaker’s lips to the supplied audio. Face the camera, blink during a pause and finish with a slight smile in soft daylight.'
        )
      ),
      silk(
        t(
          'Follow the rhythm of the recorded voice with subtle lip movements. Keep a three-quarter view in amber light and nod once on the last word.'
        )
      ),
    ]
  }
  if (model.video === 'required' && model.image === 'required') {
    return [
      scene(
        'peaks',
        t(
          'Transfer the turn from the source video to the traveler in the image. Match each footfall and let the cloak settle after the body stops.'
        )
      ),
      silk(
        t(
          'Apply the head turn and gaze from the video to the portrait. Preserve the face, keep the camera still and let the silk follow the motion.'
        )
      ),
    ]
  }
  if (model.video === 'required') {
    return [
      scene(
        'alpine',
        t(
          'Keep the original camera path and car motion. Turn the road into a snowy mountain pass at dusk, with pink light gliding along the bodywork.'
        )
      ),
      scene(
        'wave',
        t(
          'Keep the surfer and the timing of the original footage. Grade the wave in luminous turquoise and catch warm sunlight in the spray.'
        )
      ),
    ]
  }
  if (model.referenceRequired || /-(r2v|ref)$/.test(model.id)) {
    return [
      scene(
        'peaks',
        t(
          'Keep the reference traveler and red cloak consistent. Circle behind them as the wind lifts the hem and mist parts over a waterfall.'
        )
      ),
      scene(
        'solar',
        t(
          'Match the reference spacesuit and visor. Push in slowly as the astronaut looks up and a golden arc travels across the glass.'
        )
      ),
    ]
  }
  if (model.image === 'required') {
    return [
      scene(
        'bloom',
        t(
          'Start from the supplied image. Hold the flower still as the butterfly slowly opens its wings. Focus shifts from a dewdrop to the gold veins.'
        )
      ),
      scene(
        'fox',
        t(
          'Animate the supplied image without changing the fox’s markings. One ear twitches, a wisp of breath appears and snow drifts past the lens.'
        )
      ),
    ]
  }
  if (model.id.startsWith('seedance')) {
    return [scene('alpine'), scene('wave'), scene('dunes')]
  }
  if (model.id.startsWith('gemini-omni')) {
    return [scene('dunes'), scene('drive'), scene('alpine')]
  }
  return [scene('drive'), scene('wave'), scene('dunes')]
}
