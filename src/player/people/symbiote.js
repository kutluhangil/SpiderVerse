// Symbiote: muscular jet-black living ink suit with giant sweeping white
// chest-and-back spider emblem, iconic white dorsal hand patches, huge fierce
// white lenses, and liquid-gloss sunset/midnight rim highlights.
import {
  maskSculpt, suitSoles, spiderMaskPortrait, SPIDER_SDF_GLSL,
} from './spider-common.js'

const portrait = SPIDER_SDF_GLSL + spiderMaskPortrait({
  webStrength: 0, // Pure living black symbiote surface — no web grid!
  frameColor: 'vec3(.02,.02,.05)',
  lensColor: 'vec3(.98,.99,1.0)',
  lensShade: 'vec3(.74,.82,.95)',
  lensScaleX: 1.24,
  lensScaleY: 1.26,
  frameThick: 3.4,
  tiltDeg: 25,
  mode: 'symbiote',
})

const suitDye = /* glsl */`
  if(kind==CLOTH){
    float aa=clamp(.55*max(fwidth(rest.x),fwidth(rest.y)),.25,4.5);
    float ax=abs(rest.x), y=rest.y, z=rest.z;
    // Deep ink-black living symbiote with subtle organic midnight-blue ripple.
    float ripple=noise(vec2(rest.x*.035, y*.035) + vec2(z*.02, 0.));
    vec3 symBlack=mix(vec3(.035,.038,.065), vec3(.07,.08,.14), ripple*.55);
    vec3 symWhite=vec3(.96,.97,1.0);
    dye=symBlack;

    // Giant sweeping white spider emblem on both chest and back, legs wrapping over the ribs & shoulders!
    if(y > 1055. && y < 1430. && ax < 195.){
      float front=ss(10., 45., z);
      float back=ss(-10., -45., z);
      float embF=spiderEmblem(vec2(rest.x, y - 1255.), 1.55, aa*1.1, 1) * front;
      float embB=spiderEmblem(vec2(rest.x, y - 1250.), 1.62, aa*1.1, 1) * back;
      // Shoulder-wrapping white spider legs connecting front and back across top of deltoid.
      float wrapLeg1=lineAA(y - (1368. - .22*ax), 6.2, aa) * ss(78., 110., ax) * ss(182., 158., ax);
      float wrapLeg2=lineAA(y - (1285. - .05*ax), 5.8, aa) * ss(108., 132., ax) * ss(180., 162., ax);
      float whiteEmblem=sat(max(max(embF, embB), max(wrapLeg1, wrapLeg2)*.85));
      dye=mix(dye, symWhite, whiteEmblem);
    }

    // Iconic white organic square web-emitter patches on the back of both hands.
    if(ax > 495. && ax < 562. && y > 980. && y < 1095.){
      float patchDist=max(abs(ax - 528.) - 15., abs(y - 1032.) - 14.);
      float handPatch=ss(aa*1.2, -aa*1.2, patchDist) * ss(105., 135., z + (y - 1032.)*.4);
      dye=mix(dye, symWhite, handPatch);
    }
    ao*=.92 + .08*ss(950., 1350., y);
  }
`

// Liquid-gloss organic symbiote specular & cool violet-blue comic rim light.
const suitSheen = /* glsl */`
  if(kind==CLOTH || kind==FACE){
    float liquid=ss(.82, .94, spec + .03*tooth) * hot;
    float edgeGloss=ss(.42, .85, edge) * ss(-.2, .7, N.y + .25*cool);
    vec3 rimCol=mix(vec3(.24,.34,.72), vec3(.38,.48,.96), night);
    c+=vec3(.65,.76,1.0)*liquid*(.38 + .25*(1.-night))*ao;
    c+=rimCol*edgeGloss*(.24 + .26*night)*ao;
  }
`

function accessories(table) {
  // Pure dark organic soles (no metal wrist shooters — symbiote emits webs organically).
  suitSoles(table, {sole: 0x090912, upper: 0x10111d, height: 14})
}

export const look = {
  fullBody: true,
  fixedSuit: true,
  noNails: true,
  face: maskSculpt,
  skin: 0x0d0e18,
  suitColor: 0x0d0e18,
  portrait,
  accessories,
  height: 1.035,
  shader: {
    fullHeadMask: true,
    maskCloth: true,
    suitCloth: true,
    noNails: true,
    suitDye,
    suitSheen,
  },
}
