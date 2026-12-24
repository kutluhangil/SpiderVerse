// The accents drawn over the finished picture (render/look.js): the star
// of a catch, the strokes of a rush, the wedges of a hard landing and the
// count of a chain. The strokes of a rush are made of what the city itself
// is printed with (render/sign.frag): marbled paint, a wet brush, the gouge
// of a woodcut, the dots of a risograph. kinetic.w is the gain of that, and
// of the chain; at 0 every city draws the same plain stroke.

// One stroke of a rush: its colour, and in alpha its cover. along runs from
// 0 to 1 down the stroke, across is the distance from its middle and r from
// the point it is thrown from, in heights of the picture; g and c are chance.
vec4 rushLine(float along,float across,float r,float g,float c){
  float ends=smoothstep(0.,.3,along)*(1.-smoothstep(.5,1.,along));
  float width=(.0011+.003*g)*ends,side=abs(across);
  vec3 tint=c<.34?vec3(1.42,1.3,1.08):c<.6?vec3(.3,1.08,1.45):c<.84?vec3(1.45,.28,.6):vec3(.07,.04,.2);
  vec4 plain=vec4(tint,1.-smoothstep(width,width+.0014,side));
#if CITY_SIGN>0
  float own=signature.x*kinetic.w;
  if(own<.01)return plain;
  vec4 made=plain;
#if CITY_SIGN==1
  // Ebru: paint drawn through with a comb, three colours flowing together.
  float sway=across+.0042*sin(along*8.+g*6.2832)*along;
  float broad=.0022+.0058*ends,vein=sin(sway*1500.+along*5.+g*9.);
  vec3 marble=mix(vec3(.12,.52,.78),vec3(1.25,.82,.3),smoothstep(-.25,.35,vein));
  made=vec4(mix(marble,vec3(1.4,1.28,1.1),smoothstep(.72,.9,vein)),1.-smoothstep(broad*.8,broad,abs(sway)));
#elif CITY_SIGN==2
  // Watercolour: a wet brush, pale in the middle, pigment at its edge.
  float broad=.0035+.0075*ends*(.6+.6*g),t=side/broad;
  made=vec4(mix(tint,tint*tint,.4),(1.-smoothstep(.86,1.,t))*(.34+.5*smoothstep(.55,.9,t)));
#elif CITY_SIGN==3
  // Cel: a hard wedge of light with one flat tone beside it.
  float broad=(.0016+.0068*g)*(1.-along),t=across/max(broad,.0001);
  made=vec4(mix(vec3(1.5,1.46,1.4),tint,step(.25,t)),1.-smoothstep(.9,1.05,abs(t)));
#elif CITY_SIGN==4
  // Ink noir: a loaded nib and the white of the paper beside it.
  float broad=(.0016+.0052*g)*ends,paper=1.-smoothstep(broad+.0014,broad+.0022,side);
  float nib=1.-smoothstep(broad-.0004,broad+.0004,side);
  made=vec4(mix(vec3(1.3,1.28,1.2),c>.86?vec3(1.2,.1,.12):vec3(.02,.02,.05),nib),paper);
#elif CITY_SIGN==5
  // Woodcut: one push of the gouge, deep where it went in, with a torn edge.
  float torn=.65+.5*signNoise(vec2(along*13.+g*40.,sign(across)*3.));
  float broad=(.0018+.0062*g)*(1.-along)*smoothstep(0.,.08,along)*torn;
  made=vec4(mix(vec3(.04,.025,.06),vec3(1.32,1.16,.92),1.-smoothstep(broad*.72,broad*.78,side)),1.-smoothstep(broad,broad+.0008,side));
#elif CITY_SIGN==6
  // Art deco: three gold rules, the middle one the longest.
  float rule=abs(side-.0042*step(.0021,side)),far=step(.0021,side);
  made=vec4(mix(vec3(1.45,1.08,.42),vec3(1.5,1.4,1.15),1.-far),(1.-smoothstep(.0008,.0015,rule))*step(side,.0063)*step(along,1.-.35*far)*step(.2*far,along));
#elif CITY_SIGN==7
  // Risograph: a row of dots, growing, its two inks out of register.
  float gap=.0092,row=r/gap,size=.0044*(.35+.65*ends);
  vec2 dot1=vec2((fract(row)-.5)*gap,across),dot2=dot1+vec2(.0014,.0012);
  float pink=1.-smoothstep(size-.0005,size+.0005,length(dot1)),teal=1.-smoothstep(size-.0005,size+.0005,length(dot2));
  made=vec4(mix(mix(vec3(.08,.86,.9),vec3(1.35,.34,.62),pink),vec3(.3,.16,.5),pink*teal),max(pink,teal));
#elif CITY_SIGN==8
  // Delft: cobalt on white glaze, the brush running dry.
  float broad=.0016+.0066*ends*(.5+.6*g),hairs=signNoise(vec2(across*2600.+g*50.,along*3.));
  float dry=step(smoothstep(.25,1.,along)*.95,hairs+.12);
  made=vec4(mix(vec3(1.25,1.28,1.32),vec3(.06,.2,.72),smoothstep(-.35,.1,across/broad+.4*hairs)),(1.-smoothstep(broad*.9,broad,side))*dry);
#endif
  return mix(plain,made,own);
#else
  return plain;
#endif
}
// Drawn accents for the big moments, redrawn twelve times a second.
// Each is a few lines of ink around a point of the picture.
vec3 flourishes(vec3 col,vec2 p,float grain){
  float aspect=stepSize.y/stepSize.x;
  // Neither the runner nor a mark to fly through is ever drawn over.
  float open=(1.-actorMask)*(1.-beamMask);
  if(burst.w>.001){
    // A catch: a jagged star thrown out from the anchor, hollow and thinning.
    vec2 d=(p-burst.xy)*vec2(aspect,1.);
    float r=length(d),a=atan(d.y,d.x)*(13./6.2832);
    float frame=floor(burst.z*4.);
    float ray=floor(a+frame*.37),tip=abs(fract(a+frame*.37)-.5)*2.;
    float jag=hash(vec2(ray,frame+3.));
    float reach=(.035+.085*sqrt(burst.z))*(.6+.55*burst.w);
    float star=reach*(.42+tip*(.5+.9*jag));
    float fade=(1.-burst.z)*(1.-burst.z)*min(1.,burst.w);
    float pen=.0026+.004*(1.-burst.z);
    float line=1.-smoothstep(pen,pen*1.8,abs(r-star));
    float red=1.-smoothstep(pen,pen*1.8,abs(r-star-.0052));
    float blue=1.-smoothstep(pen,pen*1.8,abs(r-star+.0052));
    float flecks=step(.58,jag)*(1.-smoothstep(.1,.22,1.-tip))*step(star*1.25,r)*step(r,star*(1.5+.6*jag));
    col=mix(col,vec3(1.25,.16,.42),.8*red*fade*open);
    col=mix(col,vec3(.1,.86,1.2),.8*blue*fade*open);
    col=mix(col,vec3(1.5,1.42,1.2),max(line,flecks)*fade*open);
  }
  if(dash.w>.001){
    // A rush: short strokes thrown out in threes and fours from the
    // point we are heading for, each bunch one colour of the press.
    // The middle of the view, where the next mark is read, stays clear.
    vec2 d=(p-dash.xy)*vec2(aspect,1.);
    float r=length(d),a=atan(d.y,d.x)*(72./6.2832);
    float frame=floor(time*12.);
    float ray=floor(a),bunch=floor(ray*.25);
    float h=hash(vec2(ray,frame)),g=hash(vec2(ray+31.,frame));
    float from=.44+.32*hash(vec2(bunch+7.,frame))+.05*g;
    float along=(r-from)/(.06+.15*h);
    if(along>0.&&along<1.&&h>.22&&hash(vec2(bunch,frame))>.58){
      float across=(fract(a)-.5)*r*(6.2832/72.);
      vec4 line=rushLine(along,across,r,g,hash(vec2(bunch+19.,frame)));
      float clear=smoothstep(.2,.36,length((p-.5)*vec2(aspect,1.)));
      col=mix(col,line.rgb,.82*line.a*min(1.,dash.w)*open*clear);
    }
  }
  if(panel.w>.001){
    // A hard landing: wedges of light spring from the feet and a flat
    // ring runs out along the ground.
    vec2 d=(p-panel.xy)*vec2(aspect,1.);
    float r=length(d),a=atan(d.y,d.x)*(30./6.2832);
    float frame=floor(panel.z*3.);
    float ray=floor(a+frame*.41),across=abs(fract(a+frame*.41)-.5);
    float h=hash(vec2(ray,frame+11.));
    float fade=(1.-panel.z)*(1.-panel.z)*min(1.,panel.w);
    float inner=.06+.2*panel.z+.07*h;
    float body=smoothstep(inner,inner+.1,r)*(1.-smoothstep(inner+.1,inner+.2+.2*h,r));
    float wedge=step(.55,h)*smoothstep(0.,.08,body)*(1.-smoothstep(.0,.0045*body+.0005,across*r*(6.2832/30.)))*
      step(inner,r)*step(-.02,d.y+.3*abs(d.x));
    float ring=length(d*vec2(1.,2.9));
    float wave=.07+.45*panel.z;
    float shock=(1.-smoothstep(.004,.011,abs(ring-wave)))*step(.35,hash(vec2(floor(a*.5),frame)));
    float plain=step(panel.z,.34)*min(1.,panel.w);
    col=mix(col,mix(vec3(.16,.07,.38),vec3(1.3,.5,.36),smoothstep(.2,.5,gray(col))),.26*plain*open);
    col=mix(col,vec3(1.5,1.36,1.02),max(wedge*.9,shock)*fade*open);
  }
  if(chain.w>.001){
    // A chain of moves goes up a step: as many short strokes round the
    // runner as it now multiplies by, the newest the longest and brightest.
    vec2 d=(p-chain.xy)*vec2(aspect,1.);
    float r=length(d),near=clamp(stand.w*.62,.085,.26);
    // Laid out from left to right over the head.
    float gap=.34,a=atan(d.x,d.y)/gap+.5*extra.y,id=floor(a);
    if(id>=0.&&id<extra.y){
      float last=step(extra.y-1.5,id),born=clamp((chain.z*2.2-id*.05)*4.,0.,1.);
      float from=near*(1.+.16*chain.z),reach=near*(.2+.16*last)*born;
      float along=(r-from)/max(reach,.0001),across=abs(fract(a)-.5)*gap*r;
      float fade=(1.-smoothstep(.55,1.,chain.z))*min(1.,chain.w);
      float width=(.0052+.0032*last)*(1.-.72*clamp(along,0.,1.));
      float inkEdge=step(-.06,along)*step(along,1.06)*(1.-smoothstep(width+.0022,width+.0036,across));
      float body=step(0.,along)*step(along,1.)*(1.-smoothstep(width-.0006,width+.0006,across));
      vec3 tint=mix(mod(id,2.)<.5?vec3(.2,.95,1.2):vec3(1.3,.3,.62),vec3(1.5,1.3,.7),last);
      col=mix(col,vec3(.05,.03,.14),.85*inkEdge*fade*open);
      col=mix(col,tint,body*fade*open);
    }
  }
  return col;
}
