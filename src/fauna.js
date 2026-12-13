import * as T from 'three'
import {Forms,random,v} from './forms.js'

function birds(scene,u){
  const rng=random(8217)
  const g=new Forms(),white=0xf0eee2,grey=0x929ba0
  g.ball(white,0,0,0,.085,.076,.297,0,8)
  g.ball(white,0,.064,.234,.077,.081,.114,0,7)
  g.rod(0xd69836,[0,.067,.29],[0,.051,.436],.033,.004,5)
  g.quad(0xd8d5c5,[-.121,.016,-.41],[.121,.016,-.41],[.065,.014,-.174],[-.065,.014,-.174])
  for(const s of [-1,1]){
    g.quad(white,[.02*s,0,-.12],[.312*s,.082,-.065],[.351*s,.133,.116],[.03*s,0,.1])
    g.quad(grey,[.312*s,.082,-.065],[.51*s,.115,-.079],[.529*s,.122,.051],[.351*s,.133,.116])
    for(let i=0;i<5;i++){
      const k=i/5,k2=(i+1)/5
      const tip=k=>[s*(.601+.174*k),.079-.066*k,-.198+.141*k]
      const root=k=>[s*(.51+.019*k),.115+.007*k,-.079+.13*k]
      g.quad(i<1?grey:0x373f46,root(k),tip(k),tip(k2-.03),root(k2))
    }
  }
  const geo=new T.InstancedBufferGeometry()
  for(const [name,array] of [['position',g.p],['color',g.c]])geo.setAttribute(name,new T.Float32BufferAttribute(array,3))
  geo.setIndex(g.i)
  // The flock follows a continuous elliptical flight path. Inner and outer
  // primaries have separate phases for the power and recovery strokes.
  const vane=[],path=[],speed=[]
  const formations=[
    [0,26,-58,20,5,.156,-1.65,7,.76],
    [-6,42,-113,48,19,.092,-1.14,10,1.09],
    [10,13,-188,91,31,-.074,2.21,14,1.23],
    [-31,64,-126,84,49,.081,.16,9,1.21],
    [5,21,-1,8,29,.116,2.29,4,.48]
  ]
  for(const [cx,cy,cz,rx,rz,rate,a,n,size] of formations){
    for(let i=0;i<n;i++){
      const k=i%2?.55:-.55
      vane.push(cx+(rng()-.5)*2,cy+k*.45*i+rng()*1.72,cz+(rng()-.5)*2,(.78+rng()*.42)*size)
      path.push(rx+k*i*.8,rz+k*i*.42,rate,a+i*(.67+rng())*1.51/rx)
      speed.push(rng()*6.28,.71+rng()*.63)
    }
  }
  for(const [key,data,count] of [['flock',vane,4],['route',path,4],['phase',speed,2]])
    geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),count))
  geo.instanceCount=speed.length/2
  const m=new T.ShaderMaterial({uniforms:{...u,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      uniform vec3 sol,sunColor;
      uniform float seconds;
      attribute vec4 flock,route;
      attribute vec2 phase;
      varying vec3 albedo;
      #include <fog_pars_vertex>
      void main(){
        float t=seconds*route.z+route.w;
        float beat=phase.x+seconds*phase.y*10.2;
        float flap=.08+.91*smoothstep(-.4,.61,sin(phase.x+seconds*.72));
        vec3 C=flock.xyz+vec3(cos(t)*route.x,1.35*sin(2.*t)+.44*sin(phase.x+seconds*.79),sin(t)*route.y);
        vec3 forward=normalize(vec3(-sin(t)*route.x,2.7*cos(2.*t),cos(t)*route.y)*sign(route.z));
        vec3 side=normalize(cross(vec3(0.,1.,0.),forward));
        vec3 up=cross(forward,side);
        float reach=max(0.,abs(position.x)-.055);
        float theta=sin(beat-reach*1.29)*.85*flap;
        float bank=sin(t+phase.x*.21)*.33;
        vec3 arm=side*cos(bank)+up*sin(bank);
        float x=position.x*cos(theta);
        float y=position.y+reach*sin(theta)-.055*flap*sin(beat);
        vec3 W=C+flock.w*(arm*x+(up*cos(bank)-side*sin(bank))*y+forward*position.z);
        float rim=max(0.,dot(normalize(W-cameraPosition),sol));
        albedo=color*(.29+.54*max(0.,dot(arm,sol)*sign(x)*sin(theta))+.16*sunColor);
        albedo*=1.-.77*smoothstep(.64,1.,rim);
        vec4 mvPosition=viewMatrix*vec4(W,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      varying vec3 albedo;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(albedo,1.);
        #include <fog_fragment>
      }`})
  const swarm=new T.Mesh(geo,m)
  swarm.frustumCulled=false;swarm.name='East River gulls'
  scene.add(swarm)
}

function butterflies(scene){
  const g=new Forms(),rng=random(2249)
  const colors=[0xf0ab24,0xec642d,0xfff3b1,0xffecc2]
  const colonies=[[4.28,.79,3.31],[-3.05,.614,1.54],[5.61,1.15,-6.03],[-4.54,.79,-15.31],[4.05,.682,-36.1],[2.51,.825,-57.9],[-5.68,1.13,-92.1],[-2.56,.9,-101.7]]
  const swarm=[]
  for(let i=0;i<colonies.length*4;i++){
    const base=colonies[i%colonies.length],tint=colors[Math.floor(rng()*colors.length)]
    swarm.push([v(...base),rng()*6.28,rng()+.58,.047+rng()*.029,tint])
  }
  // The two wing pairs share a hinged leading edge but differ in outline.
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  for(const s of [-1,1]){
    const p=x=>x*s
    g.quad(0x34211a,[0,0,.1],[p(.46),0,.72],[p(1.),0,.9],[p(.83),0,-.176])
    g.quad(0x34211a,[0,0,.1],[p(.89),0,-.068],[p(.76),0,-.67],[p(.213),0,-.54])
    g.quad(0xffffff,[p(.042),.026,.099],[p(.46),.026,.641],[p(.83),.026,.715],[p(.731),.026,-.15])
    g.quad(0xffffff,[p(.049),.026,.084],[p(.73),.026,-.138],[p(.624),.026,-.57],[p(.241),.026,-.446])
  }
  const a=g.mesh(scene,material,false,false)
  a.removeFromParent()
  const many=new T.InstancedMesh(a.geometry,material,swarm.length)
  many.frustumCulled=false
  scene.add(many)
  const c=new T.Color(),p=v(),rot=new T.Quaternion(),orient=new T.Euler(),scale=v(),matrix=new T.Matrix4()
  swarm.forEach(([,,,r,tint],i)=>many.setColorAt(i,c.set(tint).multiplyScalar(1.13)))
  many.instanceColor.needsUpdate=true
  const phase=new T.InstancedBufferAttribute(new Float32Array(swarm.map(b=>b[1])),1)
  a.geometry.setAttribute('offset',phase)
  const time={value:0}
  material.onBeforeCompile=s=>{
    s.uniforms.tick=time
    s.vertexShader='attribute float offset;uniform float tick;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      float f=.27+sin(tick*(18.+offset)+offset)*1.03;
      vec3 transformed=position;
      transformed.y+=sin(f)*abs(position.x);
      transformed.x*=cos(f);
    `)
  }
  return function update(t,rain){
    many.visible=rain===0
    if(!many.visible)return
    time.value=t
    swarm.forEach(([base,phase,w,r],i)=>{
      const a=t*w+phase
      p.copy(base)
      p.x+=Math.sin(a)*1.35+.25*Math.cos(3*a)
      p.y+=.27*Math.sin(a*2.68)+.119*Math.cos(a*5.73+phase)
      p.z+=Math.cos(a*.84)*1.3+Math.sin(phase)*1.15
      rot.setFromEuler(orient.set(Math.sin(a*2.54)*.39,Math.atan2(Math.cos(a),-Math.sin(a*.84)),Math.cos(a*1.52)*.57,'YXZ'))
      many.setMatrixAt(i,matrix.compose(p,rot,scale.setScalar(r)))
    })
    many.instanceMatrix.needsUpdate=true
  }
}

export function fauna(scene,u){
  birds(scene,u)
  return butterflies(scene)
}
