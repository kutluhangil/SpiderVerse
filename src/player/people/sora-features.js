// Sora's face: crisp winged cat-eye liner, violet-silver sparkling irises,
// fine arched brows, soft peach cheek tint, and a subtle confident smile.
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
  float expression=.65*look.w+.12*sin(time*.87)-.48*ss(1.56,3.1,motion.w);
  float ease=recognition.x*(s<0.?1.:.70);
  float smile=recognition.y*(s<0.?1.:.54);
  float setBrow=recognition.z;
  vec2 a=vec2(x,y);
  float aa=clamp(.45*max(fwidth(p.x),fwidth(p.y)),.075,5.);
  float light=sat(lamp*1.15+.12*sky+(1.-paint)*.7);
  vec3 ink=vec3(.062,.028,.092);
  vec3 blush=vec3(.135,.018,.032);
  vec3 sunFleck=vec3(1.,.75,.55)*(.48+.52*light)*(1.-.55*night);
  vec3 coldFleck=vec3(.56,.50,.88)*(.45+.39*sky)*(1.-.22*night);
  c*=1.-.24*ss(1642.,1688.,y);
  c+=.78*blush*spot(a,vec2(39.,1589.),vec2(30.,16.));
  c+=.24*smile*blush*spot(a,vec2(34.,1595.),vec2(19.,10.));
  c+=.35*blush*spot(a,vec2(9.,1582.),vec2(16.,10.));
  c+=.22*coldFleck*spot(a,vec2(40.,1599.),vec2(19.,7.));
  c+=.24*coldFleck*spot(a,vec2(6.,1528.),vec2(18.,7.));
  c*=1.-.19*spot(a,vec2(26.,1619.),vec2(26.,17.));
  c*=1.-.22*spot(a,vec2(5.,1536.),vec2(19.,5.5));

  // Fine high-arched cyber-street brows & crisp winged eyes.
  if(y>1591.&&y<1659.){
    float blink=look.z;
    float q=sat((x-11.4)/37.5);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.2:5.6)+s*1.3-1.2*blink+2.2*ease-1.45*setBrow;
    float by=y-1634.5-tilt*(1.-.66*q);
    float eyebrow=1.5-.8*q+3.4*arch+2.8*ss(.32,.72,q)-5.6*ss(.68,1.10,q)-24.*max(0.,(x-49.)/40.);
    eyebrow-=.7*ease*arch;
    float weight=(2.35-.85*q)*ss(-.015,.08,(x-9.5)/40.)*ss(54.,36.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(9.5-aa,9.5+aa,x)*ss(54.+aa,53.,x);
    c=mix(c,ink,brow*(.95-.10*light));

    float baseline=1610.8+5.1*q+s*.25;
    float aperture=1.-blink;
    float lid=baseline+arch*(8.8+.75*q+1.7*look.y+s*.2+.78*expression)+.58*sin(q*3.141593)*cos(6.28318*q);
    float lower=baseline-arch*(4.8+2.9*q-.52*look.y-.65*expression);
    lid-=arch*(.5*ease+.34*setBrow);
    lower+=arch*(.85*ease+.65*smile)*(.68+.62*q);
    float shut=baseline-arch*3.6;
    float top=mix(shut,lid,aperture), bottom=mix(shut,lower,aperture);
    float start=ss(11.1-aa,11.1+aa,x), end=ss(49.2+aa,49.2-aa,x);
    float opening=start*end*ss(bottom-aa,bottom+aa,y)*ss(top+aa,top-aa,y)*ss(.0,.19,aperture);
    float fold=top+2.1+arch*(3.5+2.6*blink);
    c=mix(c,ink,.42*lineAA(y-fold,.55,aa)*ss(.06,.24,q)*ss(1.,.62,q));

    // Luminous violet-indigo irises.
    float irisX=s*29.1+look.x*7.15;
    vec2 r=p-vec2(irisX,1614.2+4.7*look.y+s*.18);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.24,.18,.26),vec3(.64,.60,.68),pearly)+vec3(.22,.22,.24)*light;
    vec3 iris=mix(vec3(.12,.06,.22),vec3(.52,.36,.84),ss(-1.,-7.,r.y));
    iris+=vec3(.18,.14,.28)*ss(.0,1.,light);
    float ring=.5+.5*sin(atan(r.x,r.y)*31.+dist*.5);
    iris+=vec3(.14,.10,.22)*ring*ss(4.5,7.2,dist)*ss(0.,-6.,r.y);
    iris=mix(iris,ink,lineAA(dist-9.15,1.08,aa));
    float pupil=5.75+1.15*night;
    iris=mix(iris,ink,ss(pupil+aa,pupil-aa,dist));
    vec3 eyeball=mix(white,iris,ss(9.85+aa,9.85-aa,dist));
    eyeball*=mix(vec3(1.),vec3(.62,.64,.94),night*paint);
    float glint=lineAA(length((r-vec2(3.4,3.2))*vec2(.84,1.3)),1.32,aa);
    glint=max(glint,lineAA(length(r-vec2(6.2,2.1)),.62,aa));
    eyeball+=mix(vec3(1.,.92,.85),vec3(.70,.78,1.),night)*glint*(.78+.38*light+.18*ease);
    c=mix(c,eyeball,opening);
    // Bold sharp cat-eye wing!
    c=mix(c,ink,.75*lineAA(y-bottom,.28+.38*q,aa)*start*end*aperture);
    c=mix(c,ink,lineAA(y-top,.95+1.75*q,aa)*start*end);
    c=mix(c,ink,.92*flick(a,vec2(45.5,1616.2+s*.28),vec2(55.5,1621.8+s*.28),2.05,aa)*ss(43.,47.,x));
    c+=coldFleck*.52*lineAA(y-bottom+1.3,.70,aa)*ss(.05,.31,q)*ss(.68,.4,q);
  }

  // Delicate nose contour.
  float ridge=5.5+3.4*sq((y-1595.)*.05)+1.4*ss(1608.,1624.,y);
  c=mix(c,ink,.42*lineAA(x-ridge,.34,aa)*ss(1589.,1603.,y)*ss(1624.,1615.,y));
  c+=coldFleck*.30*spot(p,vec2(-2.8,1595.),vec2(4.6,23.));
  c+=sunFleck*.30*spot(p,vec2(1.5,1585.),vec2(6.2,4.2));
  float wing=length((a-vec2(10.4,1580.))*vec2(1.,.82));
  c=mix(c,ink,.52*lineAA(wing-5.8,.40,aa)*ss(9.,16.,x)*ss(1588.,1582.,y));
  float nostril=1575.5+.30*(x-9.4)-.038*sq(x-9.4);
  c=mix(c,ink,.58*lineAA(y-nostril,.92,aa)*ss(4.0,8.5,x)*ss(13.5,9.6,x));
  c*=1.-.28*spot(a,vec2(3.5,1575.5),vec2(13.,6.2));

  // Soft rose-coral lips with crisp bow.
  float width=22.8+1.2*expression+1.2*smile;
  float b=x/width;
  float lift=s<0. ? 1.85+expression*2.9 : expression*1.8;
  lift+=3.2*smile-.48*setBrow;
  float seam=1550.0+(1.5+lift)*b*b+.62*ss(.08,.48,b)-1.15*ss(.28,.78,b);
  float part=ss(.76,.03,b)*(.85-.85*expression)*(1.-.46*recognition.y-.14*setBrow);
  float high=seam+(.82+.24*ss(.0,.26,b))*8.2*ss(1.08,.22,b);
  float low=seam-(9.0+part)*(1.-b*b);
  vec3 roseTop=mix(c,vec3(.56,.14,.26),.45)+lamp*vec3(.12,.04,.05);
  vec3 roseBot=mix(c,vec3(.78,.28,.38)*mix(vec3(1.),vec3(.72,.70,1.),night),.45)+lamp*vec3(.14,.08,.06);
  c=mix(c,roseTop,ss(high+aa,high-aa,y)*ss(seam-aa,seam+aa,y)*ss(1.04,.97,b));
  c=mix(c,roseBot,ss(low-aa-.8,low+aa+.4,y)*ss(seam+aa,seam-aa,y)*ss(1.04,.96,b));
  c=mix(c,ink,.86*lineAA(y-seam,.40+.38*b+part,aa)*ss(1.09,.92,b));
  c=mix(c,ink,.44*flick(a,vec2(width-1.8,1550.8+lift),vec2(width+2.2,1549.5+lift),.76,aa));
  c+=sunFleck*.34*flick(p,vec2(1.,1545.4),vec2(9.5,1545.8),.68,aa);
  return c;
}
`
