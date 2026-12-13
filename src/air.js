import * as T from 'three'
import {v,tile,noiseMap,random} from './forms.js'
import {sun} from './plan.js'
import cloudFile from '../art/cumulus.webp'

// Optical presets also drive material moisture and weather, not just a LUT.
const lights=[
  {dir:sun,sun:0xffe7be,power:4.36,sky:0xc7e8ff,bounce:0xaba187,light:1.37,
   haze:0xabcddc,density:.00144,scatter:.71,rain:0,gold:0,exposure:1.075},
  {dir:[-.177,.414,-.89],sun:0xffb16c,power:4.87,sky:0xd7daff,bounce:0xb1806d,light:1.16,
   haze:0xffba88,density:.00172,scatter:.63,rain:0,gold:1,exposure:1.12},
  {dir:[.26,.59,-.73],sun:0xe0f2f8,power:.61,sky:0xc0daed,bounce:0x8b999e,light:1.91,
   haze:0xaabec4,density:.0042,scatter:.21,rain:1,gold:0,exposure:.97}
]
const skyVert=/*glsl*/`
  varying vec3 direction;
  void main(){
    direction=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    gl_Position=vec4(position.xy,1.,1.);
  }`
const skyFrag=/*glsl*/`
  uniform vec3 sol,sunColor;
  uniform sampler2D clouds,gust;
  uniform float seconds,gold,rain;
  varying vec3 direction;
  void main(){
    vec3 d=normalize(direction);
    float h=max(0.,d.y);
    float facing=max(0.,dot(d,sol));
    float alignment=1.-facing;
    float f=exp(-h*6.);
    vec3 sky=mix(vec3(.059,.352,.68),vec3(.024,.126,.326),smoothstep(.18,1.,h));
    sky=mix(sky,vec3(1.08,1.36,1.43),f);
    vec3 amber=mix(vec3(.089,.15,.31),vec3(2.13,.75,.29),exp(-h*4.44));
    amber+=vec3(.38,.14,.064)*pow(facing,2.);
    sky=mix(sky,amber,gold);
    vec2 p=d.xz/(.091+h);
    p.y+=p.x*.73;
    p.x-=seconds*.0038;
    vec4 m=texture2D(gust,p*vec2(.11,.24));
    vec4 w=texture2D(gust,p*vec2(.27,.65)+.04*m.xy);
    float cirrus=smoothstep(.47,.94,.58*m.r+.42*w.g);
    sky=mix(sky,vec3(1.6,1.64,1.68),cirrus*.18);
    sky+=sunColor*(.17*exp(-9.8*alignment)+.42*exp(-46.*alignment)+.67*exp(-325.*alignment));
    // The atlas encodes direct inscattering, sky bounce, and opacity from
    // a volume bake. It can be relit without moving the sun into a skybox.
    float phi=.5+atan(d.x,-d.z)*.15915494;
    vec2 st=vec2(phi-.042-seconds*.00016,clamp(asin(min(h,.80))*1.18,.003,.999));
    st+=vec2(.00022,.0011)*(w.gb-.5);
    vec3 data=textureLod(clouds,st,.35).rgb;
    vec2 lv=clamp(data.rg/max(.04,data.b),.0,1.);
    float op=(1.-smoothstep(.53,.71,h))*data.b*smoothstep(-.026,.061,d.y);
    vec3 shadow=mix(vec3(.33,.51,.77),vec3(.246,.176,.23),gold)*(.74+1.21*lv.g);
    vec3 edge=mix(vec3(2.24,2.15,1.91),vec3(2.96,1.04,.383),gold);
    vec3 cloud=mix(shadow,edge,pow(lv.x,.76));
    cloud+=pow(facing,16.)*lv.x*sunColor*1.7;
    sky=mix(sky,cloud,op);
    float disc=1.-smoothstep(.000030,.000047,alignment);
    sky+=sunColor*(1.-.88*op)*(disc*26.+2.8*exp(-1800.*alignment));
    vec3 overcast=mix(vec3(.64,.75,.84),vec3(.106,.168,.214),smoothstep(-.04,.65,h));
    overcast*=.55+.69*m.b+.21*w.a+.17*lv.g;
    sky=mix(sky,overcast,rain*.969);
    gl_FragColor=vec4(sky,1.);
  }`
export function atmosphere(scene,renderer,quality){
  const key=new T.DirectionalLight(),wide=new T.DirectionalLight(0xffffff,0),ambient=new T.HemisphereLight()
  key.castShadow=true
  key.target.position.set(0,4,-30)
  const sh=key.shadow
  const size=quality?4096:2048
  sh.mapSize.set(size,size)
  Object.assign(sh.camera,{left:-67,right:67,bottom:-72,top:72,near:.5,far:330})
  sh.normalBias=.034;sh.bias=-.000083
  // Nested orthographic maps. Keep the 3 cm shadows in the street and
  // blend to a wider footprint on the river and across the bridge.
  wide.castShadow=true
  wide.target.position.set(0,10,-78)
  wide.shadow.mapSize.setScalar(quality?3072:1536)
  Object.assign(wide.shadow.camera,{left:-181,right:181,bottom:-193,top:193,near:.5,far:610})
  wide.shadow.normalBias=.108;wide.shadow.bias=-.00016
  const code=T.ShaderChunk.lights_fragment_begin
  const begin=code.indexOf('directionalLight = directionalLights[ i ];')
  const end=code.indexOf('#pragma unroll_loop_end',begin)
  if(begin!==-1)T.ShaderChunk.lights_fragment_begin=code.slice(0,begin)+`
    #if UNROLLED_LOOP_INDEX == 0
      getDirectionalLightInfo(directionalLights[0],directLight);
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2
        if(receiveShadow){
          vec2 range=abs(vDirectionalShadowCoord[0].xy-.5);
          float fade=smoothstep(.456,.495,max(range.x,range.y));
          float a=1.,b=1.;
          DirectionalLightShadow sh;
          if(fade<1.){
            sh=directionalLightShadows[0];
            a=getShadow(directionalShadowMap[0],sh.shadowMapSize,sh.shadowIntensity,sh.shadowBias,sh.shadowRadius,vDirectionalShadowCoord[0]);
          }
          if(fade>0.){
            sh=directionalLightShadows[1];
            b=getShadow(directionalShadowMap[1],sh.shadowMapSize,sh.shadowIntensity,sh.shadowBias,sh.shadowRadius,vDirectionalShadowCoord[1]);
          }
          directLight.color*=mix(a,b,fade);
        }
      #endif
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    #endif
    }
  `+code.slice(end)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  scene.fog=new T.FogExp2(0xffffff,.001)
  // A thin local veil plus dense depth falloff at the far bank.
  T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace(
    /float fogFactor = 1\.0 - exp[^;]+;/,
    'float optical=max(0.,fogDensity*(vFogDepth-7.));float fogFactor=1.-exp(-optical*(.27+optical*.89));')
  const cloud=tile(cloudFile,true,1)
  cloud.wrapT=T.ClampToEdgeWrapping
  const u={
    sol:{value:v()},sunColor:{value:new T.Color()},
    gust:{value:noiseMap(6621,random)},clouds:{value:cloud},
    seconds:{value:0},gold:{value:0},rain:{value:0},exposure:{value:1},scatter:{value:1}
  }
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,vertexShader:skyVert,fragmentShader:skyFrag,depthWrite:false,depthTest:false
  }))
  sky.frustumCulled=false;sky.renderOrder=-999
  scene.add(key,key.target,wide,wide.target,ambient,sky)
  function set(i){
    const s=lights[i]
    u.sol.value.fromArray(s.dir).normalize()
    key.position.copy(key.target.position).addScaledVector(u.sol.value,164)
    wide.position.copy(wide.target.position).addScaledVector(u.sol.value,300)
    key.color.set(s.sun);key.intensity=s.power
    u.sunColor.value.copy(key.color).multiplyScalar(s.power/3.35)
    ambient.color.set(s.sky);ambient.groundColor.set(s.bounce);ambient.intensity=s.light
    scene.fog.color.set(s.haze);scene.fog.density=s.density
    for(const k of ['rain','gold','scatter','exposure'])u[k].value=s[k]
    renderer.shadowMap.needsUpdate=true
  }
  set(0)
  return {key,wide,u,set}
}
