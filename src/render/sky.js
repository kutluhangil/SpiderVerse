import * as T from 'three'
import {UNDERGLOW,deckShader,horizonShader,SKYGLOW} from './hour.js'
import {lampUniform} from './night.js'
import {cloudSheet,coverCode,skyClouds} from './clouds.js'

export function firmament(ctx,sky){
  const mat=new T.ShaderMaterial({
    name:'Hour of the swifts',
    defines:ctx.low?{ONE_BANK:1}:{},
    uniforms:{...ctx.u,night:ctx.u.dusk,dye:{value:sky},leeward:{value:ctx.art.east??sky},
      sheet:{value:cloudSheet(ctx.renderer,ctx.low)}},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
        #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position.z=0.;
        #endif
      }`,
    fragmentShader:`
      uniform float time,night,paint,day;
      uniform vec4 weather;
      uniform sampler2D dye,leeward;
      uniform vec3 sun;
      varying vec3 direction;
      ${horizonShader}
      ${lampUniform}
      ${coverCode}
      ${skyClouds}
      float skySeed(vec3 p) {
        p=fract(p*vec3(.1142,.1031,.1227));
        p+=dot(p,p.yzx+29.17);
        return fract((p.x+p.y)*p.z);
      }
      vec3 twilight(vec3 d,float h) {
        float glowBand;
        if(h<.074)return vec3(0.);
        vec3 field=d*148.;
        vec3 cell=floor(field);
        float spark=skySeed(cell);
        vec3 b=fract(field)-.5;
        float pin=1.-smoothstep(.032,mix(.122,.20,heaven.x),length(b));
        float light=pin*smoothstep(.9,.996,spark)*smoothstep(.076,.345,h);
        // A few burn brighter, thickest along a pale band across the sky.
        float band=exp(-9.*pow(dot(d,normalize(vec3(.52,.44,-.73))),2.));
        light*=1.+heaven.x*(1.1+2.2*band)*(.4+1.2*fract(spark*913.));
        glowBand=heaven.x*band*(.5+.9*cloudField(d.xz*7.+d.y*3.))*smoothstep(.1,.5,h);
        vec3 lunar=normalize(vec3(.692,.246,.761));
        vec3 dl=d-lunar;
        float dist=length(dl);
        float glow=.165*exp(-dist*10.)+.29*exp(-dist*47.);
        vec3 sphere=dl/.0179;
        sphere-=lunar*sqrt(max(0.,1.-dot(sphere,sphere)));
        float lit=smoothstep(-.09,.12,dot(sphere,sun));
        float bands=sin(1620.*dl.x+3070.*dl.y)*.023+cos(892.*dl.z-1051.*dl.y)*.037;
        float face=(1.-smoothstep(.017,.0187,dist))*(.115+(.89+bands)*lit);
        return vec3(.085,.075,.19)*glowBand+vec3(.449,.638,.96)*(glow+light*.72)+vec3(1.18,1.12,1.04)*face;
      }
      void main(){
        vec3 ray=normalize(direction);
        vec2 east=ray.xz/max(length(ray.xz),.001);
        float arc=atan(east.x,-east.y);
        float height=asin(clamp(ray.y,-1.,1.));
        float glowDir=dot(east,normalize(sun.xz));
        float west=smoothstep(-.29,.66,glowDir);
        float starward=dot(ray,normalize(vec3(sun.x,.156,sun.z)));
        float h=smoothstep(-.12,.94,height);
        // The two paintings meet along a soft crescent that follows the sun.
        // Let the highest cirrus slide just a little faster than the cloud bank.
        float u0=.414+arc*.229+.016*sin(.025*time)*(1.+h);
        float v0=.136+.90*(1.-exp(-3.76*max(-.08,height)))+.017*sin(4.*arc+.022*time);
        vec2 unroll=vec2(u0,clamp(v0,.015,.996));
        float skyway=atan(-east.x,east.y);
        vec2 u2=vec2(.445+.224*skyway+.027*sin(.018*time),clamp(.014+1.32*height,.015,.997));
        vec3 back=texture2D(leeward,u2).rgb;
        float cloud=dot(back,vec3(.31,.56,.13));
        vec3 direct=texture2D(dye,unroll).rgb;
        vec3 celadon=mix(vec3(.96,.674,.68),vec3(.239,.292,.585),smoothstep(-.02,.83,height));
        vec3 cool=mix(celadon,back*vec3(.92,.934,1.03)+vec3(.07,-.021,.028),.78);
        vec3 zenith=vec3(.117,.167,.406);
        direct=mix(direct,zenith,smoothstep(.382,.88,height));
        vec3 air=mix(cool,direct,west);
        air=mix(air,zenith,smoothstep(.817,1.445,height));
        float clouds=(mix(cloud,dot(direct,vec3(.31,.56,.13)),west)-.45)*(1.-smoothstep(.54,1.05,height));
        float nightPhase=max(0.,glowDir);
        vec3 evening=mix(vec3(.214,.314,.572)+vec3(.279,.103,.052)*pow(nightPhase,4.),vec3(.025,.071,.203),smoothstep(-.055,.413,height));
        evening+=vec3(.222,.166,.287)*clouds*(1.-.71*h);
        evening+=vec3(.116,.049,.101)*back.r*back.r*(1.-h)*(1.-west);
        evening+=vec3(.068,.005,.082)*smoothstep(-.8,.87,east.x)*(1.-h);
        evening-=vec3(.064,.043,0.)*smoothstep(.045,.23,height)*(1.-h);
        // The open night sky is a deep blue, not black.
        evening+=heaven.x*vec3(.012,.024,.075)*smoothstep(.05,.6,height);
        if(night>.001)evening+=twilight(ray,height);

        // A narrow peach wash still catches the underside of the cloud bank.
        float horizonLight=smoothstep(-.08,.038,height)*(1.-smoothstep(.066,.558,height));
        float key=smoothstep(.06,.24,height);
        float rose=(1.-.83*west)*horizonLight;
        float warmth=clamp(.51+2.1*(back.r-back.b),.0,1.);
        vec3 blush=(mix(vec3(.135,-.068,-.067),vec3(.183,-.115,-.126),warmth)*rose+
          (.35+.45*west)*vec3(.089,-.043,-.054)*horizonLight);
        air+=.83*blush*(.94-.34*key);
        // By day a clear sky, deep overhead, the painted cloud bank lit
        // white, and a soft glow round the sun. Each painting covers its own
        // half of the sky, so its edge never shows as the edge of a cloud.
        if(day>.001){
          vec3 clear=mix(vec3(.50,.68,.91),vec3(.13,.32,.76),smoothstep(0.,.5,height));
          float puffs=smoothstep(.40,.74,mix(cloud,dot(direct,vec3(.31,.56,.13)),west))*(1.-smoothstep(.42,.95,height));
          clear=mix(clear,vec3(.97,.96,.96),.6*puffs*(1.-heaven.x));
          clear+=vec3(1.,.9,.72)*(.3*exp((starward-1.)*30.)+.2*exp((starward-1.)*6.));
          air=mix(air,clear,day);
        }
        air=mix(air,evening,night);
        float disc=1.-smoothstep(.000115,.000148,1.-starward);
        vec3 sunset=exp((starward-1.)*19.)*vec3(.223,.117,.068)
          +exp((starward-1.)*85.)*vec3(.406,.195,.055)
          +exp((starward-1.)*570.)*vec3(.531,.34,.116);
        air+=(sunset*(1.-.85*day)+disc*vec3(1.88,1.70,1.27))*(1.-night)*(1.-weather.z);
        vec3 real=mix(vec3(.982,.716,.572),vec3(.29,.47,.73),smoothstep(-.04,.65,height));
        real+=vec3(.9,.65,.37)*(pow(max(0.,starward),70.)+disc);
        air=mix(real*(1.-.66*night),air,paint);
        // Overcast: a grey deck, lighter toward the horizon, lit white by lightning.
        float deck=dot(air,vec3(.3,.59,.11));
        vec3 grey=vec3(deck)*${deckShader}*(1.-.3*weather.z)+.04*(1.-smoothstep(0.,.5,height))*(1.-night);
        air=mix(air,grey,.85*weather.z);
        air=skyClouds(air,ray,height,starward);
        // Over the city the lamps light the haze, less the higher it is.
        air+=lamps[1].rgb*mix(vec3(1.),vec3(${UNDERGLOW}),weather.z)*(${SKYGLOW}*lamps[0].w*night*exp(-9.*max(0.,height)));
        // The foot of the sky is the colour the far air ends in; under it,
        // where a world stops short of the horizon, the evening's violet.
        air=mix(air,skyFoot(east)+sunset*(1.-.85*day)*(1.-night)*(1.-weather.z),1.-smoothstep(-.004,mix(.03,.09,max(day,night)),height));
        air=mix(air,vec3(.26,.227,.446)*(1.-.68*night),1.-smoothstep(-.34,-.1,height));
        air=lightning(air,east,height);
        air+=vec3(.55,.6,.82)*weather.w*smoothstep(-.1,.5,height);
        gl_FragColor=vec4(air,1.);
      }`,
    side:T.BackSide,depthWrite:false
  })
  const shell=new T.Mesh(new T.SphereGeometry(10,40,22),mat)
  shell.name='Evening sky'
  shell.frustumCulled=false
  shell.renderOrder=1000
  ctx.scene.add(shell)
}
