// Gwen (Ghost-Spider): crisp white upper suit & mask, jet-black lower suit &
// inner arms, vivid hot-pink webbed side panels & hood lining, electric
// turquoise trim & ballet-sneaker soles, and a real 3D pulled-up white hood.
import {
  maskSculpt, webShooter, suitSoles, spiderHood, spiderMaskPortrait, SPIDER_SDF_GLSL,
} from './spider-common.js'

const portrait = SPIDER_SDF_GLSL + spiderMaskPortrait({
  webColor: 'vec3(.94,.24,.56)',
  webStrength: 0.55,
  webDensity: 1.0,
  frameColor: 'vec3(.07,.06,.11)',
  lensColor: 'vec3(.98,.99,1.0)',
  lensShade: 'vec3(.76,.84,.94)',
  lensScaleX: 1.06,
  lensScaleY: 1.02,
  frameThick: 4.4,
  tiltDeg: 22,
  mode: 'gwen',
})

const suitDye = /* glsl */`
  if(kind==CLOTH){
    float aa=clamp(.55*max(fwidth(rest.x),fwidth(rest.y)),.25,4.5);
    float ax=abs(rest.x), y=rest.y, z=rest.z;
    vec3 whiteCol=vec3(.94,.93,.97);
    vec3 jet=vec3(.08,.08,.13);
    vec3 pink=vec3(.95,.22,.56);
    vec3 teal=vec3(.16,.88,.84);
    vec3 inkLine=vec3(.05,.04,.09);

    float isArm=ss(140., 180., ax) * ss(900., 1060., y);
    float armProgress=clamp((ax - 158.)/355., 0., 1.);
    float armYCenter=mix(1389., 1035., armProgress);

    // Signature Ghost-Spider white upper V-yoke + white outer sleeves & gloves,
    // contrasting sharply with jet-black torso sides, waist & legs.
    float yokeY=1165. - 90.*exp(-ax*ax/5500.) + 45.*ss(40., -40., z);
    float upperWhite=ss(yokeY-aa, yokeY+aa, y) * (1.-isArm);
    // White outer arm + white forearms/hands, black inner bicep panel.
    float armWhite=max(ss(.52, .62, armProgress), ss(-8., 16., y - armYCenter + 6.));
    // Turquoise ballet shoes below ankle.
    float shoe=ss(132.+aa, 120.-aa, y) * ss(220., 170., ax);

    float whiteMask=sat(max(upperWhite, armWhite*isArm));
    dye=mix(jet, whiteCol, whiteMask);

    // Hot-pink webbed accent panels along the black torso flanks and inner arms!
    float flank=ss(95., 128., ax) * ss(172., 145., ax) * ss(960., 1040., y) * ss(1250., 1180., y);
    float innerArm=isArm * (1.-armWhite) * ss(.08, .18, armProgress) * ss(.55, .42, armProgress);
    float pinkZone=sat(max(flank, innerArm));
    if(pinkZone > .05){
      float gridA=lineAA((fract(y*.045)-.5)/.045, 1.1, aa);
      float gridB=lineAA((fract((ax+z)*.045)-.5)/.045, 1.1, aa);
      vec3 panelCol=mix(pink, inkLine, .72*max(gridA, gridB));
      dye=mix(dye, panelCol, pinkZone);
    }

    // Electric turquoise seam lines framing the white-to-black V-cut and forearm cuffs.
    float seamV=lineAA(y - yokeY, 3.8, aa) * (1.-isArm) * ss(170., 135., ax);
    float cuffLine=isArm * lineAA((armProgress - .72)*355., 4.2, aa);
    float legStripe=ss(920., 840., y) * ss(155., 210., y) * lineAA(ax - (112. + 22.*ss(500., 880., y)), 3.5, aa) * ss(-15., 35., z);
    float tealMask=sat(max(max(seamV, cuffLine), legStripe));
    dye=mix(dye, teal, tealMask);

    // Clean comic ink trim on white/black border.
    float edgeInk=ss(.1, .48, whiteMask)*ss(.9, .52, whiteMask)*(1.-tealMask);
    dye=mix(dye, inkLine, .68*edgeInk);

    // Turquoise Ghost-Spider shoes with white ribbon crisscross over top of foot.
    if(shoe > .05){
      float strap=lineAA(abs(rest.x - sign(rest.x)*88.) - (18. - .15*max(0., y-55.)), 2.8, aa) * ss(48., 65., y);
      vec3 shoeCol=mix(teal, whiteCol, strap);
      dye=mix(dye, shoeCol, shoe);
    }
    ao*=.90 + .10*ss(1050., 1350., y);
  }
`

function accessories(table) {
  spiderHood(table, {
    outer: 0xf2f0f6, outerShade: 0xd0d2e6,
    inner: 0xf03888, webInk: 0x201024, trim: 0x2de6d6,
  })
  webShooter(table, {band: 0x161424, trim: 0x2de6d6, metal: 0xe6eaf4, glow: 0xf03888})
  suitSoles(table, {sole: 0x161524, upper: 0x28dcd0, accent: 0xf2f0f6, height: 20})
}

export const look = {
  fullBody: true,
  fixedSuit: true,
  noNails: true,
  face: maskSculpt,
  skin: 0xf2f0f6,
  suitColor: 0xf2f0f6,
  portrait,
  accessories,
  height: 0.975,
  shader: {
    fullHeadMask: true,
    maskCloth: true,
    suitCloth: true,
    noNails: true,
    suitDye,
  },
}
