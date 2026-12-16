// Miles: Into-the-Spider-Verse street style — black spider mask with vivid
// crimson webbing and dynamic white lenses, hooded street jacket with a
// hand-sprayed graffiti spider logo on the back, red-and-black webbed gloves,
// and high-top sneakers.
import {
  maskSculpt, spiderMaskPortrait, spiderBackPrint,
} from './spider-common.js'

const portrait = spiderMaskPortrait({
  webColor: 'vec3(.92,.13,.18)',
  webStrength: 0.96,
  webDensity: 1.05,
  frameColor: 'vec3(.88,.12,.17)',
  lensColor: 'vec3(.98,.98,1.0)',
  lensShade: 'vec3(.76,.78,.88)',
  lensScaleX: 1.08,
  lensScaleY: 1.06,
  frameThick: 4.5,
  tiltDeg: 19,
  mode: 'classic',
})

// Miles wears black webbed spider gloves with red fingertips/palm accents.
const handColor = p => (Math.abs(p.x) > 545 ? 0xd81c28 : 0x181622)

// Miles keeps his head fully masked cleanly under the jacket collar (no bare hair).
function hair() {}

export const look = {
  face: maskSculpt,
  hair,
  skin: 0x181624,
  handColor,
  noNails: true,
  noRings: true,
  portrait,
  print: () => spiderBackPrint({
    main: '#e8222e', highlight: '#ff6a52', shadow: '#6e0d1d',
    outline: '#110a18', splatter: '#ff3040', accent: '#ffeacc',
  }),
  accent: 0xe8222e,
  height: 0.985,
  shader: {
    fullHeadMask: true,
    maskCloth: true,
    noNails: true,
  },
}
