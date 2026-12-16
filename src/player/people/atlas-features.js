// Atlas's face: expressive dark-hazel eyes, confident thick brows with a tiny
// scar notch on the left arch, sculpted nose bridge, and a calm half-smile.
export const portrait = /* glsl */`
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
  float expression=.65*look.w+.10*sin(time*.79)-.48*ss(1.56,3.1,motion.w);
  float ease=recognition.x*(s<0.?1.:.65);
  float smile=recognition.y*(s<0.?1.:.52);
  float setBrow=recognition.z;
  vec2 a=vec2(x,y);
  float aa=clamp(.45*max(fwidth(p.x),fwidth(p.y)),.075,5.);
  float light=sat(lamp*1.15+.12*sky+(1.-paint)*.7);
  vec3 ink=vec3(.048,.024,.058);
  vec3 blush=vec3(.085,.012,.006);
  vec3 sunFleck=vec3(1.,.73,.48)*(.48+.52*light)*(1.-.55*night);
  vec3 coldFleck=vec3(.42,.44,.74)*(.43+.39*sky)*(1.-.24*night);
  c*=1.-.26*ss(1644.,1690.,y);
  c+=.42*blush*spot(a,vec2(42.,1587.),vec2(32.,18.));
  c+=.18*smile*blush*spot(a,vec2(35.,1594.),vec2(18.,10.));
  c+=.22*coldFleck*spot(a,vec2(41.,1597.),vec2(19.,7.));
  c*=1.-.21*spot(a,vec2(26.,1618.),vec2(27.,18.));
  c*=1.-.25*spot(a,vec2(6.,1534.),vec2(22.,6.));

  // Strong, slightly angled brows with a signature narrow nick on the right brow.
  if(y>1591.&&y<1660.){
    float blink=look.z;
    float q=sat((x-10.8)/38.5);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.0:5.4)+s*1.2-1.2*blink+2.0*ease-1.7*setBrow;
    float by=y-1632.8-tilt*(1.-.65*q);
    float eyebrow=1.0-1.1*q+1.9*arch+1.8*ss(.28,.72,q)-4.4*ss(.70,1.12,q)-22.*max(0.,(x-50.)/40.);
    eyebrow-=.65*ease*arch;
    float weight=(4.1-1.15*q)*ss(-.018,.085,(x-8.8)/40.)*ss(56.,39.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(8.8-aa,8.8+aa,x)*ss(55.+aa,54.,x);
    float nick=s<0.?lineAA(x-36.5+.35*by,1.15,aa):0.;
    float loose=flick(vec2(x,by),vec2(11.5,1.8),vec2(9.6,5.2),.62,aa);
    c=mix(c,ink,max(brow*(1.-nick),loose)*(.96-.09*light));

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

    // Warm dark-hazel/amber iris.
    float irisX=s*29.1+look.x*7.1;
    vec2 r=p-vec2(irisX,1614.0+4.6*look.y+s*.18);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.20,.12,.16),vec3(.56,.49,.52),pearly)+vec3(.20,.20,.22)*light;
    vec3 iris=mix(vec3(.07,.05,.03),vec3(.38,.27,.09),ss(-1.,-7.,r.y));
    iris+=vec3(.12,.16,.05)*ss(.0,1.,light);
    float fleck=.5+.5*sin(atan(r.x,r.y)*29.+dist*.5);
    iris+=vec3(.11,.10,.03)*fleck*ss(4.5,7.2,dist)*ss(0.,-6.,r.y);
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
    c=mix(c,ink,lineAA(y-top,.82+1.45*q,aa)*start*end);
    c=mix(c,ink,.55*flick(a,vec2(46.,1615.8+s*.28),vec2(50.2,1617.2+s*.28),1.05,aa)*ss(44.,48.,x));
    c+=coldFleck*.45*lineAA(y-bottom+1.3,.70,aa)*ss(.05,.31,q)*ss(.68,.4,q);
  }

  // Sculpted Mediterranean nose.
  float ridge=6.2+3.7*sq((y-1595.)*.05)+1.6*ss(1608.,1624.,y);
  c=mix(c,ink,.52*lineAA(x-ridge,.38,aa)*ss(1588.,1603.,y)*ss(1625.,1616.,y));
  c+=coldFleck*.29*spot(p,vec2(-3.,1595.),vec2(5.,24.));
  c+=sunFleck*.28*spot(p,vec2(1.8,1585.),vec2(6.8,4.4));
  float wing=length((a-vec2(11.6,1579.7))*vec2(1.,.81));
  c=mix(c,ink,.62*lineAA(wing-6.3,.45,aa)*ss(10.,17.,x)*ss(1588.,1582.,y));
  float nostril=1575.+.32*(x-10.)-.037*sq(x-10.);
  c=mix(c,ink,.67*lineAA(y-nostril,1.,aa)*ss(4.3,9.,x)*ss(14.4,10.4,x));
  c*=1.-.34*spot(a,vec2(4.,1575.),vec2(15.,7.));

  // Calm confident mouth framed by beard/moustache shading.
  float width=25.4+1.2*expression+1.1*smile;
  float b=x/width;
  float lift=s<0. ? 1.9+expression*2.8 : expression*1.6;
  lift+=2.9*smile-.55*setBrow;
  float seam=1549.4+(1.4+lift)*b*b+.52*ss(.09,.49,b)-1.05*ss(.29,.79,b);
  float part=ss(.75,.03,b)*(.85-.85*expression)*(1.-.48*recognition.y-.14*setBrow);
  float high=seam+(.76+.22*ss(.0,.27,b))*7.8*ss(1.08,.23,b);
  float low=seam-(8.9+part)*(1.-b*b);
  vec3 upperLip=mix(c,vec3(.24,.09,.09),.36)+lamp*vec3(.07,.03,.02);
  vec3 lowerLip=mix(c,vec3(.48,.22,.20)*mix(vec3(1.),vec3(.66,.68,1.),night),.32)+lamp*vec3(.10,.06,.02);
  c=mix(c,upperLip,ss(high+aa,high-aa,y)*ss(seam-aa,seam+aa,y)*ss(1.04,.97,b));
  c=mix(c,lowerLip,ss(low-aa-.8,low+aa+.4,y)*ss(seam+aa,seam-aa,y)*ss(1.04,.96,b));
  c=mix(c,ink,.90*lineAA(y-seam,.42+.40*b+part,aa)*ss(1.09,.92,b));
  c=mix(c,ink,.46*flick(a,vec2(width-2.,1550.3+lift),vec2(width+2.,1548.8+lift),.82,aa));
  c+=sunFleck*.25*flick(p,vec2(1.,1545.),vec2(10.5,1545.3),.65,aa);
  return c;
}
`
