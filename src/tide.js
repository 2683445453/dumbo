import * as T from 'three'
import {v} from './forms.js'

// The East River and flooded paving share a planar capture. A given view can
// only see one of them up close. The shore hides their difference from afar.
export function mirrorWater(renderer,hdr){
  const surface=new T.Group(),camera=new T.PerspectiveCamera()
  const tex=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
  const worldToPool=new T.Matrix4()
  const pool={poolTex:{value:tex.texture},poolProjection:{value:worldToPool}}
  const up=v(0,1,0),toward=v(),old=v(1e4,1e4,1e4),oldDir=new T.Quaternion()
  const clip=new T.Plane(),plane=new T.Vector4(),corner=new T.Vector4()
  let prev=-1e6,needs=true,priorFov=0
  function resize(width,height,quality){
    const ratio=Math.min(quality?.60:.4,(quality?1450:720)/Math.max(width,height))
    tex.setSize(Math.max(2,Math.round(width*ratio)),Math.max(2,Math.round(height*ratio)))
    needs=true
  }
  function render(scene,eye,t){
    const y=eye.position.z< -96?-2.6:0
    eye.getWorldDirection(toward)
    const angle=Math.asin(toward.y)
    const limit=eye.fov*Math.PI/360
    if(angle>limit+.04)return
    const moved=old.distanceToSquared(eye.position)>.00005||eye.quaternion.angleTo(oldDir)>.0008||priorFov!==eye.fov
    if(!needs&&!moved&&Math.abs(prev-t)<.09)return
    needs=false;prev=t;priorFov=eye.fov
    old.copy(eye.position);oldDir.copy(eye.quaternion)
    camera.position.copy(old)
    camera.position.y=y*2-old.y
    camera.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(up)
    camera.lookAt(toward.reflect(up).add(camera.position))
    camera.near=eye.near;camera.far=eye.far
    camera.updateMatrixWorld()
    const projection=camera.projectionMatrix.copy(eye.projectionMatrix)
    worldToPool.multiplyMatrices(projection,camera.matrixWorldInverse)
    // Oblique near plane prevents the undersides of piers from obscuring the sky.
    clip.set(up,-y+.043).applyMatrix4(camera.matrixWorldInverse)
    plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
    const e=projection.elements
    corner.set(Math.sign(plane.x)/e[0],Math.sign(plane.y)/e[5],-1,(1+e[10])/e[14])
    const dot=plane.dot(corner)
    if(dot>.0001){
      plane.multiplyScalar(2/dot)
      e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w
    }
    camera.projectionMatrixInverse.copy(projection).invert()
    surface.visible=false
    // Only the part below the horizon can be reflected.
    const cutoff=.57-.5*Math.tan(angle)/Math.tan(limit)
    tex.scissor.set(0,0,tex.width,Math.max(1,Math.min(tex.height,Math.ceil(cutoff*tex.height))))
    tex.scissorTest=true
    renderer.setRenderTarget(tex);renderer.render(scene,camera)
    surface.visible=true
  }
  return {pool,surface,render,resize,refresh(){needs=true}}
}
export const waterGLSL=/*glsl*/`
  uniform sampler2D poolTex;
  uniform mat4 poolProjection;
  uniform float seconds, rain;
  uniform vec3 sol, sunColor;
  uniform sampler2D gust;
  vec3 reflectionAt(vec3 p,vec2 ripple){
    vec4 q=poolProjection*vec4(p,1.);
    vec2 st=.5+.5*q.xy/q.w;
    return texture2D(poolTex,clamp(st+ripple,.002,.998)).rgb;
  }
  vec3 dripHash(vec2 p){
    vec3 x=fract(p.xyx*vec3(.1031,.1030,.0973));
    x+=dot(x,x.yxz+33.33);
    return fract((x.xxy+x.yzz)*x.zyx);
  }
  vec2 raindrops(vec2 p,float t){
    vec3 h=dripHash(floor(p));
    float a=fract(h.z+t*.97);
    vec2 d=fract(p)-.20-.60*h.xy;
    float r=length(d);
    float ring=r-.23*a;
    return d/(.001+r)*exp(-abs(ring)*45.)*sin(ring*132.)*(1.-a)*(1.-smoothstep(.18,.26,r));
  }
  vec2 rings(vec2 p){
    return raindrops(p*1.75,seconds)+raindrops(p.yx*2.14+4.2,seconds*.864).yx;
  }
`

export function river(mirror,u,wide){
  const m=new T.ShaderMaterial({
    uniforms:{...mirror.pool,...u,...T.UniformsLib.fog,atlas:{value:null},wideSun:{value:wide.shadow.matrix}},
    fog:true,
    vertexShader:`
      varying vec3 pos;
      #include <fog_pars_vertex>
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <packing>
      uniform sampler2D atlas;
      uniform mat4 wideSun;
      #include <fog_pars_fragment>
      varying vec3 pos;
      ${waterGLSL}
      float shadeAt(vec3 s,vec2 slope){
        vec2 size=vec2(textureSize(atlas,0));
        vec2 p=s.xy*size-.5+slope*4.8;
        vec2 t=fract(p);
        vec2 q=floor(p)+.5;
        float sum=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 delta=vec2(float(i),float(j));
          vec2 area=mix(vec2(1.),mix(1.-t,t,step(vec2(0.),delta)),abs(delta));
          float hit=unpackRGBAToDepth(textureLod(atlas,(q+delta)/size,0.));
          sum+=area.x*area.y*step(hit,s.z-.00012);
        }
        return .25*sum;
      }
      void main(){
        vec3 V=normalize(cameraPosition-pos);
        float dist=length(cameraPosition-pos);
        vec2 p=pos.xz;
        vec2 w0=texture2D(gust,p*vec2(.024,.065)+vec2(-.011,.016)*seconds).rg-.5;
        vec2 w1=texture2D(gust,p*vec2(.069,.145)+vec2(.002,-.042)*seconds-.032*w0).ba-.5;
        vec2 w2=texture2D(gust,p.yx*vec2(.43,.17)+vec2(.054,.006)*seconds).ag-.5;
        vec2 d=w0*.07+w1*.083+w2*.094;
        if(rain>.1&&dist<45.)d+=rings(p)*.05;
        vec3 n=normalize(vec3(d.x,1.,d.y));
        vec3 R=reflect(-V,n);
        vec3 image=reflectionAt(pos,d*vec2(.24,.64)*min(1.,84./dist));
        vec3 bed=mix(vec3(.014,.054,.046),vec3(.031,.132,.115),smoothstep(0.,12.,-pos.z-119.+w0.x));
        float fres=pow(max(0.,1.-max(0.,dot(V,n))),3.);
        vec3 col=mix(bed,image*vec3(.77,.91,.95),.23+fres*.68);
        float spec=pow(max(dot(R,sol),0.),1320.);
        vec3 s=(wideSun*vec4(pos,1.)).xyz;
        float shade=shadeAt(s,d);
        shade*=1.-smoothstep(.45,.499,max(abs(s.x-.5),abs(s.y-.5)));
        col+=sunColor*spec*3.2*(1.-shade);
        col*=1.-shade*(.33-.22*rain);
        float foam=1.-smoothstep(.08,1.65,abs(pos.z+119.)+w0.x*2.);
        col+=foam*smoothstep(.1,.38,w2.x+w1.x)*.44;
        gl_FragColor=vec4(col,1.);
        #include <fog_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(3900,418),m)
  mesh.onBeforeRender=()=>{m.uniforms.atlas.value=wide.shadow.map?.texture}
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,-2.6,-322)
  mirror.surface.add(mesh)
}
