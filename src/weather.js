import * as T from 'three'
import {random} from './forms.js'

// Two periodic volumes centered on the eye. Particles wrap only outside
// their fade range so the pattern stays in world space during a walk.
export function weatherEffects(scene,u,quality){
  const rand=random(77875)
  function floats(count,stride){
    return new T.BufferAttribute(Float32Array.from({length:count*stride},()=>rand()),stride)
  }
  const geo=new T.BufferGeometry()
  const count=quality?1640:720
  geo.setAttribute('position',floats(count,3))
  geo.setAttribute('seed',floats(count,3))
  const pixels={value:1}
  const dust=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{...u,pixels},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float pixels,seconds;
      uniform vec3 sol;
      attribute vec3 seed;
      varying float light;
      void main(){
        float phase=seconds*(.4+seed.y*.28)+position.y*95.;
        vec3 extent=vec3(33.,19.,33.);
        vec3 p=position*extent;
        p+=vec3(seconds*.234+1.04*sin(phase),-.149*seconds+.6*cos(phase*1.61),cos(phase*.743)*1.1);
        p=mod(p-cameraPosition+extent*.5,extent)-extent*.5;
        float d=length(p);
        float rim=.33+.67*pow(max(0.,dot(normalize(p),sol)),2.);
        light=rim*max(0.,1.-d/17.)*smoothstep(.62,3.,d);
        light*=smoothstep(.1,.61,p.y+cameraPosition.y)*(.47+.42*sin(phase*2.)+.26*seed.x);
        float size=(.013+.034*seed.x*seed.x+.079*pow(seed.z,51.));
        gl_PointSize=clamp(pixels*size/max(d,.1),1.,27.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        gl_FragColor=vec4(1.,.926,.61,light*(.28*exp(-19.*r)+1.5*exp(-59.*r)));
      }`
  }))
  dust.frustumCulled=false;dust.renderOrder=7;dust.name='Cottonwood seed'
  scene.add(dust)
  const drops=quality?12400:5100
  const rainGeo=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(1,1)
  rainGeo.setIndex(plane.index);rainGeo.setAttribute('position',plane.attributes.position)
  rainGeo.setAttribute('drop',new T.InstancedBufferAttribute(floats(drops,4).array,4))
  rainGeo.instanceCount=drops
  const rain=new T.Mesh(rainGeo,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform float seconds;
      attribute vec4 drop;
      varying float alpha;
      varying vec2 st;
      void main(){
        vec3 extent=vec3(30.,23.,31.);
        vec3 p=drop.xyz*extent;
        float drift=.66+drop.w*.43;
        vec3 velocity=vec3(.97,-9.6*drift,-.53);
        p+=seconds*velocity;
        p=mod(p-cameraPosition+extent*.5,extent)-extent*.5;
        float dist=length(p);
        vec3 q=p+cameraPosition;
        // Shelter below the bridge, but keep the showers visible beyond it.
        float u=dot(q.xz-vec2(0.,-151.),vec2(.792,-.61));
        float cover=step(abs(u),16.8)*(1.-step(26.,q.y));
        alpha=(1.-cover)*smoothstep(.77,4.,dist)*(1.-smoothstep(9.,17.,dist))*(.116+.26*drop.w);
        st=position.xy;
        q+=velocity*position.y*.024*drift;
        vec4 eye=viewMatrix*vec4(q,1.);
        eye.x+=position.x*(.009+.0011*dist);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 st;
      void main(){
        vec2 f=1.-smoothstep(vec2(.02),vec2(.5),abs(st));
        gl_FragColor=vec4(.58,.728,.758,alpha*f.x*f.y);
      }`
  }))
  rain.renderOrder=6;rain.frustumCulled=false;rain.name='Rain'
  scene.add(rain)
  return (camera,h)=>{
    rain.visible=u.rain.value>.5
    dust.visible=!rain.visible
    pixels.value=camera.projectionMatrix.elements[5]*h*.48
  }
}
