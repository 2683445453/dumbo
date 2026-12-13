import * as THREE from 'three'
import {createPanorama, weatherMask, paintAtlas} from './district-paint.js'
// Poly Haven, Brick Wall 006, Jan Burghardt, CC0. Local WebP conversions.
// https://polyhaven.com/a/brick_wall_006
import face from '../art/district-masonry.webp'
import relief from '../art/district-mortar.webp'

const varyings=/* glsl */`
  varying vec3 oldPosition, oldNormal;
  varying vec2 bayUv;
`

const weather=/* glsl */`
  uniform sampler2D soot;
  vec2 runOff(vec3 p) {
    return mix(vec2(p.x-p.z,p.y),p.xz,abs(oldNormal.y));
  }
  vec3 stain(vec3 albedo) {
    vec2 at=runOff(oldPosition);
    vec4 local=texture2D(soot,at*vec2(.095,.087));
    vec4 grit=texture2D(soot,at*.41);
    float marks=texture2D(soot,at*.034).r;
    float eroded=smoothstep(.5,.76,local.r*.47 + grit.a*.35 + marks*.18);
    float wet=smoothstep(.45,.67,local.g*.47 + local.r*.25 + marks*.28);
    float rust=smoothstep(.63,.85,local.r*.53 + grit.g*.47);
    float lower=1.-smoothstep(.24,1.34+1.28*marks,oldPosition.y+local.r-.5);
    float course=mod(5.29-oldPosition.y,3.65);
    float trail=(1.-smoothstep(.03,.84*local.g+.17,course))*step(4.55,oldPosition.y);
    float sootWash=smoothstep(.46,.74,.46*local.g+.32*grit.r+.22*local.r);
    float light=1. + (marks-.5)*.68 + (grit.b-.5)*.26 - (.49-.32*abs(oldNormal.y))*wet - .36*lower;
    light-=trail*(.098+sootWash*.34)*(1.-abs(oldNormal.y));
    albedo*=max(.27,light);
    albedo=mix(albedo,vec3(.19,.135,.082),rust*.35);
    albedo=mix(albedo,vec3(.071,.064,.029),lower*wet*.46);
    return albedo + eroded * vec3(.043,.044,.037);
  }
`

// This code runs in a Lambert shader so the bars, shutters, and sill grime
// receive the same real shadows as the stonework. The glass adds radiance
// from its own view-dependent reflection and parallax-shifted dark interior.
const oldGlass=/* glsl */`
  uniform sampler2D opposite;
  float windowHash(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float strip(float z,float d,float aa) {
    return 1.-smoothstep(d-aa,d+aa,abs(z));
  }
  vec3 glazing(vec3 irradiance) {
    vec2 size=vColor.rg;
    // Hash only a discrete pane id. Perspective interpolation of an unrounded
    // per-bay seed would otherwise make broken panes sparkle during motion.
    float house=floor(fract(vColor.b)*2048.)*(1./2048.);
    vec2 at=runOff(oldPosition);
    vec4 grit=texture2D(soot,at*.39);
    vec4 leak=texture2D(soot,at*.15);
    vec2 p=bayUv*size;
    vec2 edge=min(p,size-p);
    float gap=min(edge.x,edge.y);
    float aa=min(.095,max(.0001,fwidth(gap)*.54));
    float surround=1.-smoothstep(.045-aa,.08+aa,gap);
    float late=smoothstep(.03,.26,gap);
    float dirt=smoothstep(.5,.77,grit.r*.45+leak.g*.55);
    float speckle=.94+(grit.b-.5)*.21;
    vec3 frame=mix(vec3(.017,.021,.019),vec3(.115,.074,.043),
        smoothstep(.48,.72,grit.a*.5+leak.r*.5));
    frame*=speckle*irradiance;
    if(vColor.b>=3.) {
      // Corrugated shutters. Smooth slopes become a flat tone when distant.
      float row=p.y*14.8;
      float lod=1.-smoothstep(.1,.7,fwidth(row));
      vec3 base=mix(vec3(.118,.146,.14),vec3(.23,.204,.16),house);
      float ribs=sin(row*6.283)*.24 + cos(row*12.566+.8)*.12;
      vec3 panels=base*(.87+lod*ribs-.43*dirt)*irradiance*speckle;
      panels=mix(panels,vec3(.132,.047,.021)*irradiance,
          smoothstep(.50,.76,grit.a*.4+leak.g*.4+leak.r*.2));
      return mix(panels,frame,surround)*(.68+.32*late);
    }
    bool shop=vColor.b>=2.;
    vec2 divisions=shop?vec2(2.):2.*max(vec2(1.),floor(size/vec2(1.04,.96)+.5));
    vec2 lay=bayUv*divisions;
    vec2 scale=size/divisions;
    vec2 cell=fract(lay);
    vec2 ids=floor(lay)+house*49.;
    vec2 st=min(cell,1.-cell)*scale;
    vec2 pix=min(vec2(.18),fwidth(lay)*scale*.55);
    float mullion=shop?.034:.016;
    float bars=max(strip(st.x,mullion,pix.x),strip(st.y,mullion,pix.y));
    float sill=strip(p.y-size.y*.5,.032,pix.y);
    if(!shop) bars=max(bars,sill);
    float seed=windowHash(ids);
    float spot=windowHash(ids+47.);
    vec3 eye=normalize(cameraPosition-oldPosition);
    vec3 tangent=vec3(oldNormal.z,0.,-oldNormal.x);
    float ndv=clamp(dot(eye,oldNormal),.01,1.);
    float fresnel=.064+pow(1.-ndv,3.)*.19;
    vec3 ray=reflect(-eye,oldNormal);
    ray+=vec3((seed-.5)*.048,(spot-.5)*.063,0.) + (grit.rgb-.5)*.008;
    vec3 reflectedRay=normalize(ray+vec3(0.,(oldPosition.y-8.)*.021,0.));
    vec2 envUv=vec2(atan(reflectedRay.z,reflectedRay.x)*.15915494+.5,reflectedRay.y*.5+.5);
    vec3 panorama=texture2D(opposite, envUv,1.).rgb;
    // Project a broken skyline 21 metres across the street, so reflected
    // windows change with the eye's position and continue over several panes.
    vec3 hit=oldPosition+ray*(21./max(ndv,.18));
    vec2 facing=vec2(dot(hit,tangent),hit.y);
    vec2 bay=vec2(facing.x*.31,(facing.y-4.9)/3.65);
    vec2 opening=abs(fract(bay)-.5);
    float silhouette=smoothstep(19.,24.,facing.y+sin(facing.x*.3)*2.);
    float glass=1.-smoothstep(.262,.343,max(opening.x,opening.y));
    float falloff=1.-smoothstep(.23,.81,length(fwidth(bay)));
    vec3 loft=mix(vec3(.242,.164,.119),vec3(.073,.103,.139),glass);
    loft+=vec3(.078)*smoothstep(.774,.904,fract(bay.y));
    float interruption=smoothstep(6.,7.,facing.y)*(1.-silhouette);
    panorama=mix(panorama,loft,interruption*falloff*.57);
    vec3 reflected=panorama*vec3(.84,.998,1.1) * (fresnel+.067*seed);
    vec2 room=bayUv-vec2(dot(eye,tangent),eye.y)*.47/(max(.14,ndv)*size);
    float bounce=smoothstep(.25,.88,room.y+.17*room.x);
    vec3 interior=mix(vec3(.002,.005,.007),vec3(.025,.031,.028),bounce);
    float beam=strip(room.y-.831,.064,.008);
    float jamb=1.-smoothstep(.385,.437,abs(room.x-.5));
    interior*=.79+.32*jamb-.46*beam;
    if(house>.69 && !shop) {
      // Blinds seen through a pane lie well behind its framing.
      float wrap=room.y-.03*room.x;
      float blinds=sin(wrap*206.)*(1.-smoothstep(.01,.04,fwidth(wrap)));
      float lim=step((house-.69)*2.4+.12,wrap);
      interior+=lim*(.082+.029*blinds)*vec3(1.,.88,.69)*(.2+irradiance);
    }
    interior*=.22+.88*house+.17*seed;
    reflected*=(.48+.92*house)*(.82+.56*late);
    reflected*=vec3(.64,.69,.72)+.64*sqrt(max(irradiance,vec3(.0)));
    #if NUM_DIR_LIGHTS > 0
      vec3 sunRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
      float glint=pow(max(dot(sunRay,normalize(ray)),0.),359.);
      reflected+=irradiance*directionalLights[0].color*(glint*.61);
    #endif
    vec3 pane=reflected+interior;
    float rim=1.-smoothstep(.00,.074,min(st.x,st.y));
    pane*=(1.-.26*rim)*(.77+.37*bayUv.y);
    pane=mix(pane,vec3(.041,.06,.058)*(.4+irradiance),dirt*.56);
    if(seed<.086) {
      // A missing pane leaves a few diagonal, jagged shards in the putty.
      vec2 q=spot>.5?cell:cell.yx;
      if(fract(spot*7.)>.5) q.x=1.-q.x;
      float serrated=abs(fract(q.x*(1.13+spot*1.72)+spot*4.)*2.-1.);
      serrated+=.31*abs(fract(q.x*(6.+spot)+spot)*2.-1.);
      float cut=q.y-(.18+spot*.36)*q.x-(.11+spot*.29)*serrated+grit.a*.065;
      float level=(spot-.52)*.61-.20;
      float blur=clamp(max(pix.x,pix.y)*2.,.002,.09);
      float broken=smoothstep(level-blur,level+blur,cut);
      pane=mix(pane,interior*.51,broken);
      pane+=vec3(.14,.16,.17)*strip(cut-level,.007,blur)*(1.-smoothstep(.02,.09,blur));
    }
    pane*=speckle;
    pane=mix(pane,frame,bars);
    return mix(pane,frame,surround)*(.55+.45*late);
  }
`

const roofWeather=/* glsl */`
  float machinery(vec2 p, vec2 extent) {
    return length(max(abs(p)-extent,vec2(.0)));
  }
  float sheetHash(vec2 p) {
    vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  vec3 covering(out float standingWater) {
    vec2 p=vec2(bayUv.x*sign(oldPosition.x),bayUv.y);
    vec2 site=oldPosition.xz;
    vec4 broad=texture2D(soot,site*.036);
    vec4 chips=texture2D(soot,site*.147);
    vec4 grit=texture2D(soot,site*.474);
    vec4 fine=texture2D(soot,site*1.138);
    float depth=vColor.r, fan=vColor.g, shed=vColor.b-2.;
    float edge=min(12.23-abs(p.x),depth-.19-abs(p.y));
    edge=min(edge,machinery(p-vec2(6.842,shed),vec2(2.18,2.68)));
    edge=min(edge,machinery(p-vec2(fan,8.98),vec2(1.14,2.32)));
    edge=min(edge,machinery(p-vec2(-.41,3.826),vec2(1.30,2.84)));
    edge=min(edge,machinery(p-vec2(-.41,-5.354),vec2(1.30,2.84)));
    float border=1.-smoothstep(.0,2.67,edge);
    float facing=1.-smoothstep(-10.5,-3.7,p.x);
    // Offset the lap joins of adjacent strips of old roofing felt.
    float stripX=p.x/1.205;
    float offset=sheetHash(vec2(floor(stripX),7.14));
    vec2 tile=vec2(stripX,p.y*.204+offset);
    float repair=sheetHash(floor(tile));
    vec2 join=min(fract(tile),1.-fract(tile))*vec2(1.205,4.902);
    float seam=min(join.x,join.y);
    float roughSeam=1.-smoothstep(.014,.044+fwidth(p.x),seam);
    float scales=broad.r*.44+chips.a*.245+grit.r*.2+fine.a*.115;
    float pale=smoothstep(.51,.672,grit.r*.46+chips.r*.32+fine.a*.22);
    float crack=1.-smoothstep(.0,.026,abs(chips.r+grit.r*.083-.52));
    vec3 tar=mix(vec3(.064,.063,.056),vec3(.149,.132,.102),repair);
    tar*=.67+.51*broad.r+.54*(grit.a-.5)+.36*(fine.b-.5);
    tar+=vec3(.058,.052,.048)*pale;
    tar*=1.-.28*roughSeam-.34*crack*chips.a;
    float seed=broad.r*.29+chips.r*.31+grit.a*.21+fine.r*.19;
    float moss=smoothstep(.514,.638,seed+.105*border+.086*facing+.035*roughSeam);
    vec3 lichen=mix(vec3(.038,.048,.022),vec3(.157,.179,.056),grit.r);
    lichen*=.72+.49*fine.a;
    tar=mix(tar,lichen,moss);
    standingWater=(1.-smoothstep(.345,.41,scales+.028*repair))*(1.-moss);
    tar*=1.-.38*standingWater;
    tar*=.41+.59*smoothstep(.0,.84,edge);
    return tar;
  }
`

function adapt(material, purpose, mask, panorama, source) {
  material.customProgramCacheKey=()=> 'dumbo-district-'+purpose
  material.shadowSide=THREE.DoubleSide
  material.onBeforeCompile=shader=>{
    shader.uniforms.soot={value:mask}
    shader.uniforms.opposite={value:panorama}
    shader.uniforms.firedBrick={value:source}
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      oldPosition=position;
      oldNormal=normal;
      bayUv=uv;
    `)
    let fs=varyings+'uniform sampler2D firedBrick;\n'+shader.fragmentShader.replace(
      '#include <common>', '#include <common>\n'+weather)
    if (purpose==='glass') {
      fs=fs.replace('void main() {',oldGlass+'\nvoid main() {')
        .replace('#include <color_fragment>','')
        .replace('#include <opaque_fragment>',`
          outgoingLight=glazing(outgoingLight);
          #include <opaque_fragment>
        `)
    } else if (purpose==='roof') {
      fs=fs.replace('void main() {',roofWeather+'\nvoid main() {')
        .replace('#include <color_fragment>',`
          float damp;
          diffuseColor.rgb=covering(damp);
        `)
        .replace('#include <opaque_fragment>',`
          vec3 eye=normalize(cameraPosition-oldPosition);
          float fresnel=.042+.28*pow(1.-clamp(eye.y,.0,1.),4.);
          vec3 haze=vec3(.47,.64,.69)*fresnel;
          #if NUM_DIR_LIGHTS > 0
            vec3 ray=reflect(-eye,vec3(0.,1.,0.));
            vec3 sunRay=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
            haze+=directionalLights[0].color*.22*pow(max(dot(ray,sunRay),0.),84.);
          #endif
          outgoingLight+=damp*haze;
          #include <opaque_fragment>
        `)
    } else if(purpose==='wood') {
      fs=fs.replace('#include <color_fragment>',`
        #include <color_fragment>
        float reservoir=step(1.5,bayUv.y);
        vec2 board=bayUv-vec2(0.,2.*reservoir);
        vec2 axis=board+vec2(vColor.r*.742,vColor.g*.518);
        vec4 stainMap=texture2D(soot,runOff(oldPosition)*.525);
        vec2 bend=axis+vec2(stainMap.r*.026,.0);
        float grain=texture2D(soot,bend*vec2(.414,.385)).g;
        float fine=texture2D(soot,bend*vec2(.792,.096)).a;
        float fissure=smoothstep(.645,.786,grain*.73+fine*.27);
        float footprint=fwidth(board.x)*.51+.044;
        float joint=(1.-smoothstep(.0,footprint,min(board.x,1.-board.x)))*(.044/footprint);
        float ends=1.-smoothstep(.0,.129,min(board.y,1.-board.y));
        vec3 timber=diffuseColor.rgb;
        timber*=.82+grain*.28+(fine-.5)*.62;
        timber*=1.-.44*fissure-.48*joint-.18*ends;
        float seepage=texture2D(soot,runOff(oldPosition)*vec2(.225,.105)).g;
        float damp=smoothstep(.50,.73,stainMap.r*.53+seepage*.47);
        timber*=1.-reservoir*(.077+.39*damp);
        timber+=vec3(.066,.068,.062)*reservoir*smoothstep(.57,.8,stainMap.a*.5+seepage*.5);
        diffuseColor.rgb=mix(timber,vec3(.294,.259,.187),
          smoothstep(.52,.846,fine*.5+stainMap.r*.5)*.42);
      `)
    } else if(purpose==='print') {
      fs=fs.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 erosion=texture2D(soot, runOff(oldPosition)*.42);
        vec4 worn=texture2D(soot,runOff(oldPosition)*.106);
        float strength=erosion.a*.49+worn.r*.31+worn.g*.2;
        if (bayUv.x<.5) {
          vec3 underlying=texture2D(firedBrick,vec2(oldPosition.x/3.64,oldPosition.y/3.02)).rgb;
          diffuseColor.rgb*=.53+underlying*vec3(.98,1.35,1.27);
          diffuseColor.a*=smoothstep(.334,.591,strength)*.9;
        } else {
          diffuseColor.a*=smoothstep(.189,.407,strength);
        }
      `)
    } else {
      fs=fs.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb=stain(diffuseColor.rgb);
      `)
    }
    shader.fragmentShader=fs
  }
  return material
}

export function districtMaterials() {
  const loader=new THREE.TextureLoader()
  function load(url) {
    const t=loader.load(url)
    t.wrapS=t.wrapT=THREE.RepeatWrapping
    t.anisotropy=6
    return t
  }
  const masonry=load(face)
  masonry.colorSpace=THREE.SRGBColorSpace
  const weatherMap=weatherMask(), panorama=createPanorama()
  const lambert=(kind,params={})=>adapt(new THREE.MeshLambertMaterial({
    vertexColors:true,...params
  }),kind,weatherMap,panorama,masonry)
  return {
    wall:lambert('brick',{map:masonry,normalMap:load(relief),normalScale:new THREE.Vector2(.68,.68)}),
    metal:lambert('metal'),
    timber:lambert('wood'),
    tar:lambert('roof'),
    panes:lambert('glass'),
    print:lambert('print',{map:paintAtlas(),transparent:true,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  }
}
