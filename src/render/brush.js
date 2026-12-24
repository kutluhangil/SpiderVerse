import * as T from 'three'

// The city laid down with a brush (the `brush` gain of render/look.js): an
// anisotropic Kuwahara filter with eight sectors and polynomial weights,
// after Kyprianidis, Kang and Doellner. Round every pixel lies an ellipse
// drawn out along the edge that runs through it; of its eight sectors the
// calmest give the colour, so flat areas run together into strokes while
// the edges between them stay hard.
//
// It works on the scene before the ink goes on, at half the picture's size,
// and only on scenery: the player, the rope and every sign to fly through
// take no part, neither painted nor smeared into what is behind them.
const common=/* glsl */`
uniform sampler2D film;
uniform vec2 texel;
varying vec2 point;
// Lamps are far brighter than walls. The strokes are chosen from colours
// held between 0 and 1, so that one lamp does not flood its sector.
vec3 held(vec3 c){c=max(c,vec3(0.));return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 freed(vec3 c){return c/max(.04,1.-max(c.r,max(c.g,c.b)));}
// 1 on scenery, 0 on the runner and on a shaft or a sign.
float scenery(float a){return step(.5,a)*step(a,1.25);}
`
// Which way the drawing runs, at a quarter of the size.
const grain=common+/* glsl */`
float tone(vec2 p,float mid){vec4 c=texture2D(film,p);return mix(mid,dot(held(c.rgb),vec3(.3,.59,.11)),scenery(c.a));}
void main(){
  float m=dot(held(texture2D(film,point).rgb),vec3(.3,.59,.11));
  vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
  float a=tone(point-x-y,m),b=tone(point-y,m),c=tone(point+x-y,m),d=tone(point-x,m),
    e=tone(point+x,m),f=tone(point-x+y,m),g=tone(point+y,m),h=tone(point+x+y,m);
  vec2 slope=vec2(c+2.*e+h-a-2.*d-f,f+2.*g+h-a-2.*b-c)*.25;
  gl_FragColor=vec4(slope.x*slope.x,slope.y*slope.y,slope.x*slope.y,1.);
}
`
const steady=/* glsl */`
uniform sampler2D rough;
uniform vec2 texel;
varying vec2 point;
void main(){
  vec3 sum=vec3(0.);
  float all=0.;
  for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){
    vec2 v=vec2(x,y);
    float w=exp(-dot(v,v)*.16);
    sum+=w*texture2D(rough,point+v*texel).rgb;
    all+=w;
  }
  gl_FragColor=vec4(sum/all,1.);
}
`
const strokes=common+/* glsl */`
uniform sampler2D flow;
uniform float radius;
void main(){
  vec4 here=texture2D(film,point);
  vec3 g=texture2D(flow,point).rgb;
  float root=sqrt(max(0.,(g.x-g.y)*(g.x-g.y)+4.*g.z*g.z));
  float major=.5*(g.x+g.y+root),minor=.5*(g.x+g.y-root);
  vec2 along=vec2(major-g.x,-g.z);
  along=dot(along,along)>1e-12?normalize(along):vec2(0.,1.);
  float pull=major+minor>1e-6?(major-minor)/(major+minor):0.;
  float a=radius*(1.+pull),b=radius/(1.+pull);
  mat2 round=mat2(along.x/a,-along.y/b,along.y/a,along.x/b);
  ivec2 reach=ivec2(ceil(sqrt(a*a*along.x*along.x+b*b*along.y*along.y)),ceil(sqrt(a*a*along.y*along.y+b*b*along.x*along.x)));
  vec4 mean[8];
  vec3 square[8];
  vec3 c=held(here.rgb);
  float own=max(.001,scenery(here.a));
  for(int k=0;k<8;k++){mean[k]=vec4(c,1.)*own*.125;square[k]=c*c*own*.125;}
  const float zeta=.4,eta=.86;
  // Two samples at a time, one on either side, share their weights.
  for(int y=0;y<=reach.y;y++)for(int x=-reach.x;x<=reach.x;x++){
    if(y==0&&x<=0)continue;
    vec2 step1=vec2(x,y),v=round*step1;
    float rr=dot(v,v);
    if(rr>1.)continue;
    vec4 p=texture2D(film,point+step1*texel),q=texture2D(film,point-step1*texel);
    float pw=scenery(p.a),qw=scenery(q.a);
    vec3 pc=held(p.rgb),qc=held(q.rgb);
    v*=2.;
    float w[8];
    vec2 s=zeta-eta*v*v*.5;
    float z=max(0.,v.y+s.x);w[0]=z*z;
    z=max(0.,-v.x+s.y);w[2]=z*z;
    z=max(0.,-v.y+s.x);w[4]=z*z;
    z=max(0.,v.x+s.y);w[6]=z*z;
    v=.70710678*vec2(v.x-v.y,v.x+v.y);
    s=zeta-eta*v*v*.5;
    z=max(0.,v.y+s.x);w[1]=z*z;
    z=max(0.,-v.x+s.y);w[3]=z*z;
    z=max(0.,-v.y+s.x);w[5]=z*z;
    z=max(0.,v.x+s.y);w[7]=z*z;
    float sum=0.;
    for(int k=0;k<8;k++)sum+=w[k];
    float near=exp(-3.*rr)/max(.0001,sum);
    for(int k=0;k<8;k++){
      float f=w[k]*near*pw,o=w[(k+4)&7]*near*qw;
      mean[k]+=vec4(pc*f+qc*o,f+o);
      square[k]+=pc*pc*f+qc*qc*o;
    }
  }
  vec4 paint=vec4(0.);
  for(int k=0;k<8;k++){
    vec3 m=mean[k].rgb/mean[k].a,spread=abs(square[k]/mean[k].a-m*m);
    float t=520.*(spread.r+spread.g+spread.b);
    float w=1./(1.+t*t*t*t);
    paint+=vec4(m*w,w);
  }
  gl_FragColor=vec4(freed(paint.rgb/paint.a),1.);
}
`

// film: the resolved scene (render/finish.js). Its targets take no memory
// until the first draw, and drop() gives it back.
export function brushwork(film,vertexShader){
  const flat={vertexShader,depthTest:false,depthWrite:false}
  const target=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const rough=target(),flow=target(),painted=target()
  const small={value:new T.Vector2()},half={value:new T.Vector2()},radius={value:5}
  const first=new T.ShaderMaterial({...flat,fragmentShader:grain,uniforms:{film:{value:film},texel:small}})
  const second=new T.ShaderMaterial({...flat,fragmentShader:steady,uniforms:{rough:{value:rough.texture},texel:small}})
  const third=new T.ShaderMaterial({...flat,fragmentShader:strokes,uniforms:{film:{value:film},flow:{value:flow.texture},texel:half,radius}})
  return {
    texture:painted.texture,
    resize(w,h){
      const s=n=>[Math.max(1,Math.ceil(w/n)),Math.max(1,Math.ceil(h/n))]
      rough.setSize(...s(4))
      flow.setSize(...s(4))
      painted.setSize(...s(2))
      small.value.set(4/w,4/h)
      half.value.set(2/w,2/h)
      // A stroke is a share of the picture's height on every screen.
      radius.value=T.MathUtils.clamp(h*.0048,2.6,10)
    },
    draw(renderer,plane,frame){
      for(const [material,into] of [[first,rough],[second,flow],[third,painted]]){
        plane.material=material
        renderer.setRenderTarget(into)
        renderer.render(plane,frame)
      }
    },
    drop(){for(const t of [rough,flow,painted])t.dispose()}
  }
}
