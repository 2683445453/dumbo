import * as T from 'three'
import {Forms,field,clamp,smooth,tile,random,weathered} from './forms.js'
import {blocks,cars} from './plan.js'
import {meadow} from './botany-field.js'
import {waterGLSL} from './tide.js'
import {scatterRoad} from './debris.js'
import stones from '../art/setts.webp'
import settsN from '../art/setts-relief.webp'
import weeds from '../art/weeds.webp'
import grit from '../art/dust.webp'
import concrete from '../art/concrete.webp'
import concreteN from '../art/concrete-relief.webp'

// Distinct channels for plant coverage, inundation, contact shadows and fissures.
// Leave the crown of the road mostly walkable, with pools in subsided sections.
export function ecology(){
  const width=512,height=1536,data=new Uint8Array(width*height*4)
  const pool=(x,z,w,h)=>Math.max(0,1-(x/w)**2-(z/h)**2)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i+.5)*.125-32,z=(j+.5)*.125-120,k=(i+width*j)*4
    const grass=meadow(x,z)
    let water=.15+.34*field(x*.32+3,z*.215)+.2*field(.75*x,.73*z)+.12*field(1.51*x,z*1.61)
    water+=.69*pool(x+.17,z-2.3,2.6,6.1)+.42*pool(x-1.1,z+2.1,1.9,4.7)
      +.5*pool(x+1.85,z+11.8,5,2.5)+.74*pool(x+.6,z+24,1.87,6.8)
      +.68*pool(x-1.3,z+50,5.5,3.2)+.58*pool(x-.45,z+69,3.2,5.9)
      +.57*pool(x+1.38,z-23,2.1,4.6)
    let ao=1
    for(const car of cars){
      const dz=z-car.z,dx=x-car.x
      if(Math.abs(dz)>4||Math.abs(dx)>4)continue
      const c=Math.cos(car.yaw),s=Math.sin(car.yaw)
      const u=Math.abs(c*dx-s*dz),v=Math.abs(s*dx+c*dz)
      ao*=.145+.855*smooth(.43,1.68,Math.max(u,v*.437))
    }
    for(const b of blocks){
      const d=Math.max(b.inner-x*b.side,z-b.near,b.far-z)
      ao*=.45+.55*smooth(0,1.27,d)
    }
    data[k]=grass*255;data[k+1]=clamp(water)*255;data[k+2]=ao*255;data[k+3]=255
  }
  const tex=new T.DataTexture(data,width,height,T.RGBAFormat)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
function groundMaterial(maps,u,mirror,isPavement){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=>isPavement?'sidewalk':'road'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,maps,u,mirror.pool)
    s.vertexShader='varying vec3 wPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwPos=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=`
      varying vec3 wPos;
      uniform sampler2D paving,relief,grit,verge,ecology;
      ${waterGLSL}
      float band(float d,float w){
        float aa=clamp(fwidth(d),.002,.11);
        return 1.-smoothstep(w-aa,w+aa,abs(d));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=wPos.xz;
      vec4 E=texture2D(ecology,(p+vec2(32.,120.))/vec2(64.,192.));
      float dist=length(cameraPosition-wPos);
      vec4 a=texture2D(gust,p*.063);
      vec4 b=texture2D(gust,p.yx*.324+.5);
      vec2 st=vec2(p.x,-p.y)*${isPavement?'vec2(.284)':'vec2(.322,.51)'}+.027*(a.rg-.5);
      ${isPavement?'st+=vec2(wPos.y,-wPos.y)*.61;':''}
      vec3 base=texture2D(paving,st).rgb;
      vec3 r=texture2D(relief,st).rgb;
      vec3 dust=texture2D(grit,vec2(-.32*p.y,.38*p.x)).rgb;
      vec3 green=texture2D(verge,vec2(p.x,-p.y)*.46).rgb;
      float plant=smoothstep(.14,.78,E.r+.28*(b.b-.5)+.46*(a.a-.5)+.39*(.5-r.b));
      float scatter=clamp(.36*a.b+.21*a.r+.52*b.g+.22*b.a-.15,0.,1.);
      float damp=E.g+.22*(a.g-.5)+.19*(b.b-.5)+.085*(b.a-.5)+rain*.326-.49*plant;
      float water=smoothstep(.44,.53,damp+.41*(.5-r.b));
      float wet=clamp(.086+rain*.32+smoothstep(.1,.55,damp)*.77,0.,1.);
      vec3 pavement=base;
      ${isPavement?`
        water=0.;wet*=.51;
        pavement*=.7+.39*a.g;
        plant*=smoothstep(.129,.161,wPos.y);
      `:`
        pavement*=.42+.45*a.g;
        float blend=smoothstep(.51,.77,scatter+.29*(.5-r.b));
        blend=max(blend,.7*(1.-E.a));
        pavement=mix(pavement,dust*.85,.12+.86*blend);
        float cross=min(abs(p.y+12.),min(abs(p.y+52.5),abs(p.y-35.5)));
        float fade=smoothstep(.29,.71,.5*b.a+.23*a.r+.49*r.b+.4*dust.r-.2);
        float d=abs(p.x);
        float stripe=band(d-.132,.056)*smoothstep(9.35,9.47,cross)*(1.-smoothstep(63.,63.1,-p.y));
        float walk=band(cross-7.28,1.11)*band(fract(p.x/1.18+.5)-.5,.213)*(1.-smoothstep(6.28,6.32,d));
        walk+=band(cross-8.87,.131)*smoothstep(.05,.11,-p.x)*(1.-smoothstep(6.28,6.32,d));
        pavement=mix(pavement,vec3(.65,.418,.11)*(.56+.65*r.b),stripe*fade*.79);
        pavement=mix(pavement,vec3(.56,.52,.4)*(.52+.54*r.b),walk*fade*.88);
        pavement*=.67+.33*smoothstep(.04,.9,abs(d-7.)+max(0.,6.-cross));
      `}
      pavement=mix(pavement,green*vec3(.81,.91,.73)*(.52+.55*a.b),plant);
      diffuseColor.rgb*=pavement*(.66+.36*scatter)*E.b*(1.-wet*.48)*(.24+.76*E.a);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 slope=(r.rg-.5)*vec2(1.87,-1.88);
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*(1.-plant*.74));
    `).replace('#include <opaque_fragment>',`
      vec3 V=normalize(cameraPosition-wPos);
      vec2 ripple=texture2D(gust,p*.34+vec2(-.023,.006)*seconds+.032*b.rg).rg-.5;
      ripple+=texture2D(gust,p.yx*vec2(.62,.28)+vec2(.0,-.037)*seconds).ba-.5;
      if(rain>.1&&dist<45.)ripple+=rings(p)*3.;
      vec2 wav=clamp(slope,vec2(-.45),vec2(.45))*mix(.48,.005,water)+ripple*mix(.36,.039,water);
      float fres=pow(1.-clamp(V.y,0.,1.),3.);
      vec3 image=reflectionAt(wPos,wav*vec2(.059,.17)*clamp(22./dist,.29,1.));
      vec3 R=reflect(-V,normalize(vec3(wav.x,1.,wav.y)));
      image+=sunColor*pow(max(0.,dot(R,sol)),220.)*.48;
      float gloss=(.002+.09*wet*fres+.45*water*(.23+fres))*(1.-.87*plant);
      outgoingLight=mix(outgoingLight,image*vec3(.88,.94,.97),gloss*E.b*E.a);
      #include <opaque_fragment>
    `)
  }
  return m
}
export function pavement(scene,mirror,u){
  const road=new Forms(),side=new Forms(),curb=new Forms(),rnd=random(391)
  const common={ecology:{value:ecology()},grit:{value:tile(grit)},verge:{value:tile(weeds)}}
  scatterRoad(scene,u,common.ecology.value)
  const roadMaps={...common,paving:{value:tile(stones)},relief:{value:tile(settsN,true)}}
  const slabMaps={...common,paving:{value:tile(concrete)},relief:{value:tile(concreteN,true)}}
  road.panel(0xffffff,0,0,-3,255,232,[-Math.PI*.5,0,0])
  road.mesh(mirror.surface,groundMaterial(roadMaps,u,mirror,false),false)
  for(const {near,far,inner,side:s} of blocks){
    const n=Math.ceil((near-far)/1.74),dz=(near-far)/n
    const width=inner-7-.28,cols=Math.ceil(width/1.82)
    const b=width/cols
    for(let i=0;i<n;i++){
      const z=far+dz*(i+.5)
      const tint=new T.Color().setScalar(.72+rnd()*.32)
      side.box(tint,7.137*s,.074,z,.275,.19,dz-.011,[.015*rnd(),0,.014*rnd()])
      for(let j=0;j<cols;j++){
        const t=new T.Color().setScalar(.76+rnd()*.29)
        side.box(t,s*(7.28+b*(j+.5)),.06+rnd()*.009,z,b-.014,.191,dz-.011,[(rnd()-.5)*.011,0,(rnd()-.5)*.009])
      }
    }
    for(const z of [near-.52,far+.52]){
      curb.box(0x433e31,s*6.773,.005,z,.424,.018,.78)
      for(let j=0;j<9;j++)curb.box(0x211f1b,s*6.77,.018,z+(j-4)*.08,.34,.012,.046)
      for(let j=-1;j<=1;j++)curb.box(0x675946,s*6.77+.128*j,.027,z,.014,.009,.69)
    }
    for(const z of [near-1,far+1]){
      for(let i=0;i<13;i++){
        const x=s*(inner+i*1.94+.97)
        side.box(0xbabdb8,x,.066,z,1.93,.185,1.98)
      }
    }
  }
  side.mesh(mirror.surface,groundMaterial(slabMaps,u,mirror,true),false)
  for(const [x,z] of [[1.84,4.67],[-1.16,-14.7],[3.94,-32.18],[-3.5,-51.9],[.25,-83.8],[2.4,22]]){
    curb.cyl(0x514839,x,.008,z,.416,.022,.41,32)
    curb.ring(0x89725a,x,.024,z,.383,.017,[Math.PI/2,0,0],32)
    curb.ring(0x776955,x,.025,z,.241,.01,[Math.PI/2,0,0],22)
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      const r=Math.hypot(i,j)
      if(r>5.3||r<1.4)continue
      curb.box(0x71614c,x+.065*i,.023,z+.065*j,.032,.015,.022,.67)
    }
  }
  curb.mesh(scene,weathered(u.gust.value,.33,.72),false)
}
