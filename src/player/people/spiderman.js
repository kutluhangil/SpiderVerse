// Spider-Man: classic crimson-and-cobalt tight suit with analytical spider-web
// lines, chest and back spider emblems, sleek wrist web-shooters, and dynamic
// expressive white mask lenses.
import {
  maskSculpt, webShooter, suitSoles, spiderMaskPortrait, SPIDER_SDF_GLSL,
} from './spider-common.js'

const portrait = SPIDER_SDF_GLSL + spiderMaskPortrait({
  webColor: 'vec3(.04,.03,.06)',
  webStrength: 0.90,
  webDensity: 1.0,
  frameColor: 'vec3(.04,.03,.06)',
  lensColor: 'vec3(.97,.98,1.0)',
  lensShade: 'vec3(.70,.77,.90)',
  lensScaleX: 1.04,
  lensScaleY: 1.04,
  frameThick: 4.8,
  tiltDeg: 21,
  mode: 'classic',
})

const suitDye = /* glsl */`
  if(kind==CLOTH){
    float aa=clamp(.55*max(fwidth(rest.x),fwidth(rest.y)),.25,4.5);
    float ax=abs(rest.x), y=rest.y, z=rest.z;
    vec3 crimson=vec3(.82,.10,.13);
    vec3 cobalt=vec3(.09,.17,.42);
    vec3 inkLine=vec3(.04,.03,.06);

    // Classic red vs blue panel layout in millimetres (bind space).
    float isArm=ss(145., 185., ax) * ss(900., 1060., y);
    // Torso red bib: chest/shoulders + narrowing torso front/back + pointed V-belt.
    float waistV=975. - 36.*exp(-ax*ax/2600.);
    float belt=ss(waistV-22.-aa, waistV-22.+aa, y) * ss(waistV+24.+aa, waistV+24.-aa, y);
    float torsoWidth=mix(88., 162., ss(1040., 1330., y));
    float chestPanel=ss(torsoWidth+aa, torsoWidth-aa, ax) * ss(waistV-aa, waistV+aa, y);
    float shoulderCap=ss(1285.-aa, 1345.+aa, y);
    // Outer sleeve red stripe running from shoulder down to crimson gloves.
    float armProgress=clamp((ax - 158.)/355., 0., 1.);
    float armYCenter=mix(1389., 1035., armProgress);
    float armTop=ss(-14., 18., y - armYCenter + 12.);
    float glove=ss(.74-aa*.003, .78+aa*.003, armProgress);
    float armRed=max(glove, armTop * ss(120., 175., ax));
    // Knee-high crimson boots (below y = 365mm, slightly higher at front shin).
    float bootTop=358. + 18.*ss(-10., 45., z);
    float boot=ss(bootTop+aa, bootTop-aa, y) * ss(260., 210., ax);

    float redMask=sat(max(max(max(chestPanel, shoulderCap*(1.-isArm)), belt), max(armRed*isArm, boot)));
    dye=mix(cobalt, crimson, redMask);

    // Crisp seam ink line along the red/blue panel boundary.
    float seamEdge=ss(.06, .48, redMask) * ss(.94, .52, redMask);
    dye=mix(dye, inkLine, .72*seamEdge);

    // Analytical spider webbing across all red suit zones (chest, shoulders, belt, gloves, boots).
    if(redMask > .08){
      float web=0.;
      if(isArm > .4){
        // Web lines running along and around the arm/glove.
        float along=ax*.042;
        float around=atan(y-armYCenter, z)/6.2831853*10.;
        float l1=lineAA((fract(along)-.5)/(.042), 1.15, aa);
        float l2=lineAA((fract(around)-.5)*22., 1.05, aa);
        web=max(l1, l2);
      } else if(y < 420.){
        // Web lines on the crimson boots.
        float legX=ax - 94.;
        float around=atan(legX, z)/6.2831853*10.;
        float rings=y*.032;
        float l1=lineAA((fract(rings)-.5)/(.032), 1.15, aa);
        float l2=lineAA((fract(around)-.5)*26., 1.05, aa);
        web=max(l1, l2);
      } else {
        // Torso webbing radiating from the chest/back center.
        vec2 tc=vec2(rest.x, y - 1275.);
        float ang=atan(tc.x, tc.y)/6.2831853*14.;
        float rad=length(tc);
        float sag=3.2*(1. - pow(abs(fract(ang)-.5)*2., 2.));
        float l1=lineAA((fract(ang)-.5)*max(rad, 35.)*6.2831853/14., 1.15, aa)*ss(18., 44., rad);
        float l2=lineAA((fract((rad - sag)/28.)-.5)*28., 1.10, aa)*ss(24., 46., rad);
        web=max(l1, l2);
      }
      dye=mix(dye, inkLine, .82*web*redMask);
    }

    // Chest black spider emblem (front) + iconic large red-outlined/black back spider emblem.
    if(z > 35. && y > 1130. && y < 1390. && ax < 135.){
      float emb=spiderEmblem(vec2(rest.x, y - 1268.), 1.05, aa*1.1, 0);
      dye=mix(dye, inkLine, emb);
    }
    if(z < -35. && y > 1070. && y < 1385. && ax < 155.){
      float embOut=spiderEmblem(vec2(rest.x, y - 1245.), 1.55, aa*1.1, 0);
      float embIn=spiderEmblem(vec2(rest.x, y - 1245.), 1.38, aa*1.1, 0);
      dye=mix(dye, inkLine, embOut);
      dye=mix(dye, vec3(.90,.12,.15), embIn*.88);
    }
    // Subtle athletic torso/muscle contour AO.
    ao*=.88 + .12*ss(1040., 1340., y);
  }
`

function accessories(table) {
  webShooter(table, {band: 0x161828, trim: 0xc81d25, metal: 0xc4cee0})
  suitSoles(table, {sole: 0x151422, upper: 0xb81a24, accent: 0x16244d, height: 18})
}

export const look = {
  fullBody: true,
  fixedSuit: true,
  noNails: true,
  face: maskSculpt,
  skin: 0xd41c24,
  suitColor: 0xd41c24,
  portrait,
  accessories,
  height: 1.015,
  shader: {
    fullHeadMask: true,
    maskCloth: true,
    suitCloth: true,
    noNails: true,
    suitDye,
  },
}
