// A painted face, written as the GLSL `portrait` the figure's shader calls
// (see layers.js): brows, eyes with lids, iris and glints, a nose drawn in
// a few lines, lips, cheek colour and, for some, freckles or eyeliner. It
// follows the game's signals like Atlas's and Sora's own: look.z blinks,
// look.w and the speed (motion.w) set the expression, recognition eases
// the eyes into a smile. Coordinates are bind-space millimetres on the
// face, x across from the nose, y up from the floor.
// A GLSL float literal: always with its point.
const f = v => (+v.toFixed(3)).toString().replace(/^(-?\d+)$/, '$1.')
const rgb = ([r, g, b]) => `vec3(${f(r)},${f(g)},${f(b)})`
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255)

// ink: the line colour; blush: cheek colour and how strong; iris: the dark
// rim and the lit colour of the eye; brow: weight, lift (mm) and arch;
// liner: how far a wing flicks out (0 for none); freckles: 0 to 1; lips:
// upper and lower colour; mouth: half its width; beard: a shadow over the
// jaw (0 to 1); seed: the phase of the idle expression.
export function paintedFace({ink = 0x0c0610, blush = [0x220402, 0.42], iris = [0x120c06, 0x5a3c14], brow = {},
  liner = 0, freckles = 0, lips = [0x3e1716, 0x7a3a34], mouth = 25.4, beard = 0, seed = 0.79} = {}) {
  const {weight = 4.1, lift = 0, arch = 1.9} = brow
  return /* glsl */`
float lineAA(float dist,float radius,float aa){
  return ss(radius+aa,radius-aa,abs(dist))*sat(radius/aa*1.4);
}
float spot(vec2 p,vec2 centre,vec2 size){
  return ss(1.,.18,length((p-centre)/size));
}
float flick(vec2 p,vec2 a,vec2 b,float w,float aa){
  vec2 ab=b-a;
  float u=sat(dot(p-a,ab)/dot(ab,ab));
  return lineAA(length(p-a-ab*u),w*(1.-.85*u),aa);
}
vec3 portrait(vec3 c,vec2 p,float lamp,float sky){
  float x=abs(p.x), y=p.y, s=sign(p.x);
  float expression=.65*look.w+.10*sin(time*${f(seed)})-.48*ss(1.56,3.1,motion.w);
  float ease=recognition.x*(s<0.?1.:.65);
  float smile=recognition.y*(s<0.?1.:.52);
  float setBrow=recognition.z;
  vec2 a=vec2(x,y);
  float aa=clamp(.45*max(fwidth(p.x),fwidth(p.y)),.075,5.);
  float light=sat(lamp*1.15+.12*sky+(1.-paint)*.7);
  vec3 ink=${rgb(hex(ink))};
  vec3 blush=${rgb(hex(blush[0]))};
  vec3 sunFleck=vec3(1.,.74,.5)*(.48+.52*light)*(1.-.55*night);
  vec3 coldFleck=vec3(.44,.45,.76)*(.43+.39*sky)*(1.-.24*night);
  c*=1.-.25*ss(1644.,1690.,y);
  c+=${f(blush[1])}*blush*spot(a,vec2(41.,1588.),vec2(31.,17.));
  c+=.2*smile*blush*spot(a,vec2(35.,1594.),vec2(18.,10.));
  c+=.22*coldFleck*spot(a,vec2(41.,1597.),vec2(19.,7.));
  c*=1.-.2*spot(a,vec2(26.,1618.),vec2(27.,18.));
  c*=1.-${f(0.2 + 0.12 * beard)}*spot(a,vec2(6.,1534.),vec2(22.,6.));
  c*=1.-${f(0.3 * beard)}*spot(a,vec2(30.,1530.),vec2(46.,26.));
${freckles ? `
  // Freckles: a scatter of small dots over the nose and both cheeks.
  vec2 cell=floor(p/3.6);
  float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  vec2 dot2=cell*3.6+vec2(fract(h*7.13),fract(h*13.71))*2.2+.7;
  float fleck=ss(1.05,.45,length(p-dot2))*step(.55,h);
  fleck*=max(spot(a,vec2(33.,1597.),vec2(26.,14.)),spot(p,vec2(0.,1598.),vec2(13.,9.)));
  c=mix(c,c*vec3(.66,.44,.33),${f(freckles)}*fleck);` : ''}

  if(y>1591.&&y<1660.){
    float blink=look.z;
    float q=sat((x-10.8)/38.5);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.0:5.4)+s*1.2-1.2*blink+2.0*ease-1.7*setBrow;
    float by=y-${f(1632.8 + lift)}-tilt*(1.-.65*q);
    float eyebrow=1.0-1.1*q+${f(arch)}*arch+1.8*ss(.28,.72,q)-4.4*ss(.70,1.12,q)-22.*max(0.,(x-50.)/40.);
    eyebrow-=.65*ease*arch;
    float weight=(${f(weight)}-1.15*q)*ss(-.018,.085,(x-8.8)/40.)*ss(56.,39.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(8.8-aa,8.8+aa,x)*ss(55.+aa,54.,x);
    float loose=flick(vec2(x,by),vec2(11.5,1.8),vec2(9.6,5.2),.62,aa);
    c=mix(c,ink,max(brow,loose)*(.96-.09*light));

    float baseline=1610.6+4.4*q+s*.24;
    float aperture=1.-blink;
    float lid=baseline+arch*(7.4+.65*q+1.65*look.y+s*.18+.75*expression)+.58*sin(q*3.141593)*cos(6.28318*q);
    float lower=baseline-arch*(4.2+2.9*q-.50*look.y-.65*expression);
    lid-=arch*(.48*ease+.36*setBrow);
    lower+=arch*(.82*ease+.62*smile)*(.68+.62*q);
    float shut=baseline-arch*3.5;
    float top=mix(shut,lid,aperture), bottom=mix(shut,lower,aperture);
    float start=ss(11.1-aa,11.1+aa,x), end=ss(49.2+aa,49.2-aa,x);
    float opening=start*end*ss(bottom-aa,bottom+aa,y)*ss(top+aa,top-aa,y)*ss(.0,.19,aperture);
    float fold=top+2.1+arch*(3.2+2.6*blink);
    c=mix(c,ink,.46*lineAA(y-fold,.62,aa)*ss(.04,.22,q)*ss(1.,.62,q));

    float irisX=s*29.1+look.x*7.1;
    vec2 r=p-vec2(irisX,1614.0+4.6*look.y+s*.18);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.20,.12,.16),vec3(.56,.49,.52),pearly)+vec3(.20,.20,.22)*light;
    vec3 iris=mix(${rgb(hex(iris[0]))},${rgb(hex(iris[1]))},ss(-1.,-7.,r.y));
    iris+=${rgb(hex(iris[1]).map(v => v * 0.3))}*ss(.0,1.,light);
    float fleck=.5+.5*sin(atan(r.x,r.y)*29.+dist*.5);
    iris+=${rgb(hex(iris[1]).map(v => v * 0.28))}*fleck*ss(4.5,7.2,dist)*ss(0.,-6.,r.y);
    iris=mix(iris,ink,lineAA(dist-9.0,1.08,aa));
    float pupil=5.7+1.2*night;
    iris=mix(iris,ink,ss(pupil+aa,pupil-aa,dist));
    vec3 eyeball=mix(white,iris,ss(9.7+aa,9.7-aa,dist));
    eyeball*=mix(vec3(1.),vec3(.56,.60,.86),night*paint);
    float glint=lineAA(length((r-vec2(3.4,3.1))*vec2(.84,1.3)),1.22,aa);
    glint=max(glint,lineAA(length(r-vec2(6.1,2.0)),.56,aa));
    eyeball+=mix(vec3(1.,.90,.70),vec3(.55,.70,.95),night)*glint*(.72+.36*light+.18*ease);
    c=mix(c,eyeball,opening);
    c=mix(c,ink,.76*lineAA(y-bottom,.28+.38*q,aa)*start*end*aperture);
    c=mix(c,ink,lineAA(y-top,.82+${f(1.45 + 0.6 * liner)}*q,aa)*start*end);
    c=mix(c,ink,${f(0.55 + 0.4 * liner)}*flick(a,vec2(46.,1615.8+s*.28),vec2(${f(50.2 + 7 * liner)},${f(1617.2 + 4.5 * liner)}+s*.28),${f(1.05 + 0.5 * liner)},aa)*ss(44.,48.,x));
    c+=coldFleck*.45*lineAA(y-bottom+1.3,.70,aa)*ss(.05,.31,q)*ss(.68,.4,q);
  }

  float ridge=6.2+3.7*sq((y-1595.)*.05)+1.6*ss(1608.,1624.,y);
  c=mix(c,ink,.5*lineAA(x-ridge,.38,aa)*ss(1588.,1603.,y)*ss(1625.,1616.,y));
  c+=coldFleck*.29*spot(p,vec2(-3.,1595.),vec2(5.,24.));
  c+=sunFleck*.28*spot(p,vec2(1.8,1585.),vec2(6.8,4.4));
  float wing=length((a-vec2(11.6,1579.7))*vec2(1.,.81));
  c=mix(c,ink,.62*lineAA(wing-6.3,.45,aa)*ss(10.,17.,x)*ss(1588.,1582.,y));
  float nostril=1575.+.32*(x-10.)-.037*sq(x-10.);
  c=mix(c,ink,.67*lineAA(y-nostril,1.,aa)*ss(4.3,9.,x)*ss(14.4,10.4,x));
  c*=1.-.34*spot(a,vec2(4.,1575.),vec2(15.,7.));

  float width=${f(mouth)}+1.2*expression+1.1*smile;
  float b=x/width;
  float lift=s<0. ? 1.9+expression*2.8 : expression*1.6;
  lift+=2.9*smile-.55*setBrow;
  float seam=1549.4+(1.4+lift)*b*b+.52*ss(.09,.49,b)-1.05*ss(.29,.79,b);
  float part=ss(.75,.03,b)*(.85-.85*expression)*(1.-.48*recognition.y-.14*setBrow);
  float high=seam+(.76+.22*ss(.0,.27,b))*7.8*ss(1.08,.23,b);
  float low=seam-(8.9+part)*(1.-b*b);
  vec3 upperLip=mix(c,${rgb(hex(lips[0]))},.4)+lamp*vec3(.07,.03,.02);
  vec3 lowerLip=mix(c,${rgb(hex(lips[1]))}*mix(vec3(1.),vec3(.66,.68,1.),night),.36)+lamp*vec3(.10,.06,.02);
  c=mix(c,upperLip,ss(high+aa,high-aa,y)*ss(seam-aa,seam+aa,y)*ss(1.04,.97,b));
  c=mix(c,lowerLip,ss(low-aa-.8,low+aa+.4,y)*ss(seam+aa,seam-aa,y)*ss(1.04,.96,b));
  c=mix(c,ink,.90*lineAA(y-seam,.42+.40*b+part,aa)*ss(1.09,.92,b));
  c=mix(c,ink,.46*flick(a,vec2(width-2.,1550.3+lift),vec2(width+2.,1548.8+lift),.82,aa));
  c+=sunFleck*.25*flick(p,vec2(1.,1545.),vec2(10.5,1545.3),.65,aa);
  return c;
}
`
}
