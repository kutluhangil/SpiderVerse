// Spider-2099 (Miguel O'Hara): broad-shouldered futuristic cobalt-navy suit,
// sharp jagged crimson skull-spider emblem, glowing crimson circuit ribs,
// razor-sharp red V-lenses, 3D forearm blades, and cyber web-cape streamers.
import {
  maskSculpt, webShooter, suitSoles, spider2099Gear, spiderMaskPortrait, SPIDER_SDF_GLSL,
} from './spider-common.js'

const portrait = SPIDER_SDF_GLSL + spiderMaskPortrait({
  webStrength: 0,
  frameColor: 'vec3(.04,.06,.14)',
  lensColor: 'vec3(1.0,.18,.24)',
  lensShade: 'vec3(.68,.06,.12)',
  lensScaleX: 1.15,
  lensScaleY: 0.92,
  frameThick: 3.8,
  tiltDeg: 27,
  mode: '2099',
})

const suitDye = /* glsl */`
  if(kind==CLOTH){
    float aa=clamp(.55*max(fwidth(rest.x),fwidth(rest.y)),.25,4.5);
    float ax=abs(rest.x), y=rest.y, z=rest.z;
    vec3 navy=vec3(.07,.13,.36);
    vec3 deepNavy=vec3(.04,.07,.20);
    vec3 crimson=vec3(.92,.11,.17);
    vec3 glowRed=vec3(1.0,.24,.28);

    // Subtle armored futuristic seam paneling in deep cobalt navy.
    float armorRib=lineAA(fract(y*.018 + ax*.006)-.5, .045, aa*.015);
    dye=mix(navy, deepNavy, .38*armorRib + .28*ss(1100., 700., y));

    float isArm=ss(145., 185., ax) * ss(900., 1060., y);
    float armProgress=clamp((ax - 158.)/355., 0., 1.);
    float armYCenter=mix(1389., 1035., armProgress);

    // Iconic jagged crimson 2099 skull-spider emblem across chest and back.
    if(y > 1020. && y < 1435. && ax < 190.){
      float front=ss(15., 48., z);
      float back=ss(-15., -48., z);
      float embF=spiderEmblem(vec2(rest.x, y - 1252.), 1.50, aa*1.1, 2) * front;
      float embB=spiderEmblem(vec2(rest.x, y - 1252.), 1.56, aa*1.1, 2) * back;
      dye=mix(dye, crimson, sat(max(embF, embB)));
    }

    // Crimson futuristic energy stripes streaming down outer arms, forearms, ribs, and shins.
    float armStripe=isArm * lineAA(y - (armYCenter + 14.), 8.5, aa) * ss(.08, .22, armProgress);
    float gauntlet=isArm * ss(.72, .80, armProgress) * lineAA(fract(ax*.04)-.5, .18, aa*.04);
    float ribPipe=(1.-isArm) * ss(980., 1060., y) * ss(1240., 1160., y) * lineAA(ax - (118. + .16*(y-1080.)), 5.0, aa);
    float legPipe=ss(940., 850., y) * ss(135., 210., y) * lineAA(ax - (114. + 18.*ss(500., 900., y)), 5.8, aa) * ss(-20., 35., z);
    float shinSpike=ss(440., 340., y) * ss(90., 140., y) * lineAA(ax - 92., 8.0, aa) * ss(20., 55., z);
    float redEnergy=sat(max(max(armStripe, gauntlet), max(max(ribPipe, legPipe), shinSpike)));
    dye=mix(dye, glowRed, redEnergy);
    ao*=.90 + .10*ss(980., 1380., y);
  }
`

// Crisp futuristic cobalt sheen + glowing crimson 2099 energy accents (especially electric at night!).
const suitSheen = /* glsl */`
  if(kind==CLOTH){
    float isRed=ss(.38, .65, dye.r - max(dye.g, dye.b));
    c+=vec3(.55,.04,.06)*isRed*(.28 + .62*night);
    float techSpec=ss(.84, .95, spec + .02*tooth) * hot;
    c+=vec3(.32,.52,1.0)*techSpec*.26*ao;
  }
`

function accessories(table) {
  spider2099Gear(table)
  webShooter(table, {band: 0x0d1536, trim: 0xe8182c, metal: 0x3a4a7a, glow: 0xff3040})
  suitSoles(table, {sole: 0x0b1028, upper: 0x101c4a, accent: 0xe8182c, height: 18})
}

export const look = {
  fullBody: true,
  fixedSuit: true,
  noNails: true,
  face: maskSculpt,
  skin: 0x101c4a,
  suitColor: 0x101c4a,
  portrait,
  accessories,
  height: 1.03,
  shader: {
    fullHeadMask: true,
    maskCloth: true,
    suitCloth: true,
    noNails: true,
    suitDye,
    suitSheen,
  },
}
