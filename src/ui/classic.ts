import { bodies } from '../scene/bodies'
export const faces = ['☀', '•ᴗ•', '˘ᴗ˘', '◕ᴗ◕', '•̀ᴗ•́', '◠‿◠', '✧ᴗ✧', '•ᴥ•', '˘◡˘']
const lines = [
  'I keep the warmth in every note.',
  'Race me to the next downbeat!',
  'I turn slowly to remember this melody.',
  'I can hear the oceans singing along.',
  'Give me a kick drum and I’ll shake the dust.',
  'That low end could stir a storm.',
  'Every ring gets its own harmony.',
  'I like my rhythm a little sideways.',
  'Even out here, the echoes find me.',
]
const responses: Record<string, string> = {
  Happy: 'A little more sunshine, please!',
  Sad: 'Stay here for a quiet verse.',
  Romantic: 'Let’s drift a little closer.',
  Energetic: 'Another orbit before the chorus!',
  Calm: 'Let the notes hang in the air.',
  Dark: 'I wonder what hides between the beats.',
}
export function story(i: number, mood: string) {
  return bodies[i][6] + ' — “' + lines[i] + ' ' + (responses[mood] ?? '') + '”'
}
