// The island's walls without windows: lot-line walls, sheds, the backs of
// towers. Wider than a room or two, each is drawn as something built: a
// line at every storey, joints or piers between bays, windows bricked up
// long ago, the runs of old rain and, on some masonry, what is left of a
// painted advertisement (shapes only, no letters and no maker's mark).
//
//   fittings.z  the gain (render/look.js, blanks)
export const blankFinish = /* glsl */`
if(vHouse.x<-.5&&vHouse.z>7.&&vHouse.w>5.&&fittings.z>.001){
  vec2 at=vec2(1.-vCard.x,vCard.y)*vHouse.zw,size=vHouse.zw;
  float seed=fract(vHouse.y*.3719);
  float px=max(.001,max(fwidth(at.x),fwidth(at.y)));
  float fine=1.-smoothstep(.5,1.6,px);
  bool brickwork=k==1;
  float bays=max(1.,floor(size.x/(brickwork?4.1:5.6)+.5)),wide=size.x/bays;
  float floors=max(1.,floor(size.y/3.7+.5)),tall=size.y/floors;
  vec2 cell=vec2(floor(at.x/wide),floor(at.y/tall)),in_=at-(cell+.5)*vec2(wide,tall);
  float draw=fract(sin(dot(cell,vec2(12.9898,78.233))+seed*91.7)*43758.5453);
  vec3 old=lit;
  // The old advertisement, over the middle storeys, faded unevenly.
  if(brickwork&&seed>.52&&size.x>9.&&size.y>15.){
    vec2 a=(at-size*vec2(.5,.62))/vec2(size.x*.40,min(size.y*.24,size.x*.62));
    float sheet=step(max(abs(a.x),abs(a.y)),1.);
    float worn=smoothstep(.30,.62,b.g+.35*(s.r-.5)+.1*w.g);
    vec3 one=mix(vec3(.62,.30,.20),vec3(.20,.38,.46),step(.76,seed)),two=vec3(.78,.68,.50);
    float art=seed<.68?step(abs(a.x*.8+a.y*.6),.34):seed<.84?step(length(a*vec2(1.,.8)-vec2(.2,.05)),.52):step(.5,fract(a.y*2.5+.25));
    vec3 ad=mix(one,two,art);
    ad=mix(ad,two,step(.88,max(abs(a.x),abs(a.y))));
    lit=mix(lit,lit*ad*2.1,sheet*worn*.62);
  }
  // Windows bricked up, each a hand deep in its wall.
  vec2 e=vec2(min(1.1,wide*.26),1.05),d=e-abs(in_);
  float hole=smoothstep(-.5*px,.5*px,min(d.x,d.y))*step(draw,brickwork?.42:.22)*step(1.,cell.y);
  float sill=smoothstep(-.5*px,.5*px,min(e.x+.16-abs(in_.x),.09-abs(in_.y+e.y+.06)))*step(draw,brickwork?.42:.22)*step(1.,cell.y);
  float brow=step(e.y-.34,in_.y);
  lit=mix(lit,lit*mix(vec3(.74,.70,.80),vec3(.46,.42,.58),brow),hole*min(1.,1.8/px));
  lit=mix(lit,lit*1.32,sill*fine);
  // Storey lines: a pale course over a dark one.
  float toFloor=abs(in_.y)-tall*.5,up=in_.y+tall*.5;
  lit*=1.+.24*(1.-smoothstep(.16,.16+px,up))*min(1.,.5/px);
  lit*=1.-.34*(1.-smoothstep(.10,.10+px,-toFloor))*step(0.,in_.y)*min(1.,.5/px);
  // Piers of brick, joints of concrete.
  float joint=wide*.5-abs(in_.x);
  if(brickwork)lit*=1.+.13*(1.-smoothstep(.38,.38+px,joint))*min(1.,1./px);
  else lit*=1.-.36*(1.-smoothstep(.05,.05+px,joint))*min(1.,.35/px);
  // Each panel its own pour, darker toward the foot of the wall.
  lit*=.93+.14*fract(draw*7.31);
  lit*=.80+.20*smoothstep(0.,9.,at.y);
  lit=mix(old,lit,fittings.z);
}
`

// The far shape of a landmark is a plain prism in the trim's paint. Where
// it is glass and stands far enough off that this is what is drawn, its
// storeys and panes are laid on from the wall's own place, and its rooms
// burn after dark as every other tower's do.
export const PANE_DECL = 'uniform vec4 fittings;\n'
export const paneFinish = /* glsl */`
if(k==8&&abs(N.y)<.35&&dist>150.&&fittings.z>.001){
  vec2 along=normalize(vec2(N.z,-N.x)+.0001);
  vec2 grid=vec2(dot(p.xz,along)/3.1,(p.y+19.2)/4.3),px=fwidth(grid);
  float show=fittings.z*smoothstep(150.,230.,dist),wide=max(px.x,px.y);
  float seed=floor(dot(N.xz,vec2(3.1,7.7))*4.);
  vec2 cell=floor(grid),in_=fract(grid);
  float tone_=lampHash(cell,seed)-.5,band=lampHash(vec2(floor(cell.y/6.),3.),seed)-.5;
  float near_=1.-smoothstep(.45,1.3,wide);
  float floor_=1.-smoothstep(.20,.20+px.y,in_.y),mullion=1.-smoothstep(.10,.10+px.x,in_.x);
  lit*=1.+show*(.5*tone_*near_+.26*band);
  lit*=1.-show*(.42*floor_*(1.-smoothstep(.4,1.1,px.y))+.18*mullion*(1.-smoothstep(.3,.8,px.x)));
  lit*=1.-show*.10;
  if(mist.y>.01){
    vec4 room=litRooms(grid,px,seed,.6);
    vec3 burn=room.rgb*room.a*mist.y*lamps[0].x*show*(1.-.6*floor_);
    lit+=burn*.8;
    burningThrough+=burn*.5;
  }
}
`
