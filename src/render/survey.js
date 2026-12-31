import * as T from 'three'

// What the last pass knows of the shape of the picture: which way every
// surface faces and how shut in it is, worked out from the depth buffer at
// half size. The first pass writes it, the second smooths the shade within
// each surface. The pen, the shade of the creases and the wet ground read it.
//   rg  the surface's direction in view space, folded onto a square
//   b   how shut in it is, from 0 to 1    a  one over its distance

// Metres to a depth, either way round the buffer runs.
export const depthCode=/* glsl */`
float meters(vec2 p){
  float d=texture2D(depths,p).r;
  #ifdef USE_REVERSED_DEPTH_BUFFER
  return nearZ*farZ/(farZ*d+nearZ*(1.-d));
  #else
  return nearZ*farZ/(farZ*(1.-d)+nearZ*d);
  #endif
}
vec3 fromLens(vec2 p,float z){
  vec2 q=p*2.-1.;
  return vec3(q.x*invProj[0].x+invProj[3].x,q.y*invProj[1].y+invProj[3].y,-1.)*z;
}
`
// Reads the survey back at full size: the nearest of the four samples around
// a pixel that lie on its own surface.
export const surveyCode=/* glsl */`
uniform sampler2D survey;
vec3 facingOf(vec2 f){
  f=f*2.-1.;
  vec3 n=vec3(f,1.-abs(f.x)-abs(f.y));
  float under=max(-n.z,0.);
  n.xy+=vec2(n.x>=0.?-under:under,n.y>=0.?-under:under);
  return normalize(n);
}
vec4 surveyed(vec2 p,float z){
  vec2 size=vec2(textureSize(survey,0)),at=p*size-.5;
  ivec2 i=ivec2(floor(at)),top=ivec2(size)-1;
  vec2 f=at-floor(at);
  vec3 way=vec3(0.,0.,1.);
  float best=-1.,sum=0.,shade=0.;
  for(int k=0;k<4;k++){
    ivec2 o=ivec2(k&1,k>>1);
    vec4 s=texelFetch(survey,clamp(i+o,ivec2(0),top),0);
    float w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)+.01;
    w*=.0005+max(0.,1.-abs(s.a*z-1.)*24.);
    shade+=w*s.b;sum+=w;
    if(w>best){best=w;way=vec3(s.rg,0.);}
  }
  return vec4(facingOf(way.xy),shade/sum);
}
`
const measure=/* glsl */`
uniform sampler2D depths;
uniform mat4 invProj;
uniform vec2 stepSize;
uniform float nearZ,farZ;
uniform int taps;
${depthCode}
vec2 folded(vec3 n){
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  vec2 f=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
  return f*.5+.5;
}
void main(){
  vec2 p=(floor(gl_FragCoord.xy)*2.+.5)*stepSize;
  float z=meters(p);
  gl_FragColor=vec4(.5,.5,0.,1./z);
  if(z>5200.)return;
  vec2 ex=vec2(stepSize.x,0.),ey=vec2(0.,stepSize.y);
  vec3 P=fromLens(p,z);
  // Of the two neighbours on each axis the one on the same surface is the
  // nearer in reciprocal depth, where a plane is a straight line.
  float l=meters(p-ex),r=meters(p+ex),d=meters(p-ey),u=meters(p+ey);
  vec3 across=abs(1./r-1./z)<abs(1./z-1./l)?fromLens(p+ex,r)-P:P-fromLens(p-ex,l);
  vec3 along=abs(1./u-1./z)<abs(1./z-1./d)?fromLens(p+ey,u)-P:P-fromLens(p-ey,d);
  vec3 n=normalize(cross(across,along));
  // Keep normals for the ink pass beyond the occlusion fade.
  if(z>=1400.){gl_FragColor.rg=folded(n);return;}
  // A step round a person, a house round a tower: the crease under a ledge
  // near by, the foot of a building far off.
  float reach=mix(.8,6.,smoothstep(6.,110.,z))+12.*smoothstep(110.,600.,z);
  float wide=clamp(reach/(2.*z*invProj[1].y),4.*stepSize.y,.1);
  vec2 rad=vec2(wide*stepSize.x/stepSize.y,wide);
  // Sixteen turns of the spiral over four by four pixels, which is what the
  // second pass smooths over, so none of them is left to see.
  ivec2 c=ivec2(gl_FragCoord.xy)&3;
  int x=c.x^c.y;
  float turn=float(((x&1)<<3)|((c.y&1)<<2)|(x&2)|(c.y>>1))/16.;
  float shut=0.;
  for(int i=0;i<taps;i++){
    float a=(turn+float(i)*.38197)*6.28319;
    vec2 q=p+vec2(cos(a),sin(a))*rad*((float(i)+.4+.6*turn)/float(taps));
    vec3 v=fromLens(q,meters(q))-P;
    float vv=dot(v,v),near=max(0.,1.-vv/(reach*reach));
    shut+=near*near*max(0.,dot(v,n)*inversesqrt(vv+.0004)-.14);
  }
  shut=min(1.,5.*shut/float(taps))*(1.-smoothstep(500.,1400.,z));
  gl_FragColor=vec4(folded(n),shut,1./z);
}
`
const smoothing=/* glsl */`
uniform sampler2D rough;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy),top=textureSize(rough,0)-1;
  vec4 mid=texelFetch(rough,at,0);
  float sum=0.,shade=0.;
  for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){
    vec4 s=texelFetch(rough,clamp(at+ivec2(x,y),ivec2(0),top),0);
    float w=max(.0001,1.-abs(s.a/mid.a-1.)*14.);
    sum+=w;shade+=w*s.b;
  }
  gl_FragColor=vec4(mid.rg,shade/sum,mid.a);
}
`

// The two passes over a scene buffer. lens holds the depth and the view
// (render/finish.js); taps is how closely the shade is looked for.
export function surveyor(lens,vertexShader){
  const flat={vertexShader,depthTest:false,depthWrite:false}
  const target=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const rough=target(),smooth=target()
  const stepSize={value:new T.Vector2()},taps={value:10}
  const first=new T.ShaderMaterial({...flat,fragmentShader:measure,uniforms:{...lens,stepSize,taps}})
  const second=new T.ShaderMaterial({...flat,fragmentShader:smoothing,uniforms:{rough:{value:rough.texture}}})
  return {
    texture:smooth.texture,materials:[first,second],taps,
    resize(w,h){
      for(const t of [rough,smooth])t.setSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)))
      stepSize.value.set(1/w,1/h)
    },
    draw(renderer,plane,frame){
      for(const [material,into] of [[first,rough],[second,smooth]]){
        plane.material=material
        renderer.setRenderTarget(into)
        renderer.render(plane,frame)
      }
    }
  }
}
