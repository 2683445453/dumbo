import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { bridgePaint, exposed } from './bridge-paint.js'
import { abandonedTransit } from './bridge-transit.js'

const V = THREE.Vector3
const up = new V(0,1,0)
const sides = [-1,1]
const posts = [-14.7,-5.55,5.55,14.7]
const pier = 0x336987, steel = 0x5491b1, light = 0x89b8d0, edge = 0xb8d8e8
const iron = 0x244157, patina = 0x3c6a77, deep = 0x314652, rust = 0x91583b
const pale = 0xe8e8d9, shadow = 0xbec3bd, bright = 0xffffff

// A fluted metal globe caps each of the four independent saddle housings.
function finial() {
  const g = new THREE.SphereGeometry(1,48,10), pos = g.attributes.position
  const tint=[]
  for(let i=0; i<pos.count; i++) {
    const x=pos.getX(i), z=pos.getZ(i)
    const groove=Math.cos(16*Math.atan2(x,z))
    const k=.93+.07*groove
    const c=.84+groove*.56
    tint.push(c,c,c)
    pos.setX(i,x*k)
    pos.setZ(i,z*k)
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3))
  g.computeVertexNormals()
  return g
}

// Buckets are flushed by area and by material. A single instance matrix covers
// everything from a diagonal brace to a strand of the suspension system.
function rig(group,noise,clock) {
  const p = bridgePaint()
  const metal = exposed(new THREE.MeshLambertMaterial(),noise,'iron')
  const box = new THREE.BoxGeometry()
  const card = new THREE.PlaneGeometry()
  const crown = new THREE.PlaneGeometry(1,1,2,1)
  crown.attributes.position.setZ(1,.17)
  crown.attributes.position.setZ(4,.13)
  crown.computeVertexNormals()
  const gradient=[1.13,1.09,1, .98,1,.93, .45,.53,.53, .63,.66,.62]
  card.setAttribute('color',new THREE.Float32BufferAttribute(gradient,3))
  crown.setAttribute('color',new THREE.Float32BufferAttribute([1,1,1,...gradient,.49,.61,.57],3))
  function leaf(map,ivy) {
    const material=new THREE.MeshLambertMaterial({
      map,side:THREE.DoubleSide,alphaTest:.31,emissive:0x081006,vertexColors:true
    })
    if(clock) {
      material.customProgramCacheKey=()=>ivy?'bridge-vine':'bridge-crown'
      material.onBeforeCompile=shader=>{
        shader.uniforms.bridgeTime=clock
        shader.vertexShader='uniform float bridgeTime;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>',`
            #include <begin_vertex>
            vec3 home=instanceMatrix[3].xyz;
            float phase=bridgeTime*1.57+dot(home,vec3(.12,.16,.23));
            float breeze=sin(phase)+.32*sin(phase*2.77+home.y);
            float width=length(instanceMatrix[0].xyz);
            ${ivy?`
              float weight=pow(1.-uv.y,2.)*min(4.7,length(instanceMatrix[1].xyz));
              transformed.z+=weight*.042*breeze;
              transformed.x+=weight*.027*breeze/max(width,.6);
            `:`
              transformed.z+=.024*breeze*(uv.y-.26);
            `}
          `)
      }
    }
    return material
  }
  const types = {
    bar:[box,metal],
    body:[new RoundedBoxGeometry(1,1,1,1,.056),metal],
    cable:[new THREE.CylinderGeometry(1,1,1,7,1,true),metal],
    wire:[new THREE.CylinderGeometry(1,1,1,4,1,true),metal],
    drum:[new THREE.CylinderGeometry(1,1,1,12),metal],
    orb:[finial(),new THREE.MeshPhongMaterial({vertexColors:true,specular:0x425860,shininess:16})],
    brace:[box,exposed(new THREE.MeshLambertMaterial({map:p.brace??null}),noise,'iron')],
    plate:[box,exposed(new THREE.MeshPhongMaterial({map:p.steel??null,shininess:18,specular:0x15242c}),noise,'iron')],
    stone:[box,exposed(new THREE.MeshLambertMaterial({map:p.stone??null}),noise,'iron')],
    road:[box,exposed(new THREE.MeshLambertMaterial({map:p.asphalt??null}),noise,'road')],
    route:[card,new THREE.MeshLambertMaterial({map:p.route??null})],
    sign:[card,new THREE.MeshLambertMaterial({map:p.sign??null})],
    school:[card,new THREE.MeshLambertMaterial({map:p.school??null})],
    pane:[box,new THREE.MeshPhongMaterial({map:p.pane??null,shininess:14,specular:0x374953})],
    ivy:[card,leaf(p.ivy??null,true)],
    canopy:[crown,leaf(p.canopy??null,false)]
  }
  let seed = 1509
  const r = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const batches = new Map()
  const point = new V(), scale = new V(), direction = new V()
  const turn = new THREE.Quaternion(), noTurn = new THREE.Quaternion(), angle = new THREE.Euler()
  const mat = new THREE.Matrix4(), tint = new THREE.Color()
  let local
  function frame(x,y,z,yaw,draw) {
    const old=local
    local=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
    if(old) local.premultiply(old)
    draw()
    local=old
  }
  function add(key,x,y,z,w,h,d,col,rot=noTurn) {
    let item = batches.get(key)
    if(!item) batches.set(key,item={data:[],colors:[]})
    mat.compose(point.set(x,y,z),rot,scale.set(w,h,d))
    if(local) mat.premultiply(local)
    mat.toArray(item.data,item.data.length)
    tint.setHex(col)
    item.colors.push(tint.r,tint.g,tint.b)
  }
  const cube = (x,y,z,w,h,d,col,key='bar') => add(key,x,y,z,w,h,d,col)
  function span(a,b,w,d,col,key='bar') {
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length = direction.length()
    if(length < .0001) return
    turn.setFromUnitVectors(up,direction.multiplyScalar(1/length))
    add(key,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,length+.004,d,col,turn)
  }
  const wire = (a,b,r,col,key='wire') => span(a,b,r,r,col,key)
  const sign=(key,x,y,z,w,h,yaw=0)=>add(key,x,y,z,w,h,1,bright,turn.setFromAxisAngle(up,yaw))
  function leaves(x,y,z,w,h,yaw,col,ivy=false,pitch=0,roll=0) {
    turn.setFromEuler(angle.set(pitch,yaw,roll,'YXZ'))
    add(ivy?'ivy':'canopy',x,y,z,w,h,ivy?1:w,col,turn)
  }
  function flush(label,cast=true) {
    for(const [key,{data,colors}] of batches) {
      const mesh = new THREE.InstancedMesh(...types[key],data.length/16)
      mesh.instanceMatrix.array.set(data)
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(colors),3)
      mesh.name = label+' / '+key
      mesh.castShadow = cast && key!=='wire'
      mesh.receiveShadow = true
      group.add(mesh)
    }
    batches.clear()
  }
  return {r,cube,span,wire,leaves,sign,frame,flush}
}

function portal(m,z,top,detail) {
  const {cube,span} = m
  const rise=6.65, run=4.93, rad=(run*run+rise*rise)/(2*run)
  const end=Math.atan2(rise,rad-run)
  const steps=detail?14:8
  for(const sign of sides) {
    const P=(i,d,s)=>[sign*(run-rad+(rad+d)*Math.cos(i*end/steps)),top-rise+(rad+d)*Math.sin(i*end/steps),z+s]
    for(const s of detail?[-1.31,1.31]:[0]) {
      for(let i=0; i<steps; i++) {
        span(P(i,0,s),P(i+1,0,s),.78,.36,detail?pale:steel,detail?'plate':'bar')
        if(!detail) continue
        for(const e of [-.37,.37]) span(P(i,e,s),P(i+1,e,s),.104,.55,e<0?pier:light)
        if(i%3===0) span(P(i,-.38,s),P(i,.38,s),.11,.52,patina)
      }
      span([sign*4.97,top+.07,z+s],P(Math.round(steps*.53),.08,s),.35,.35,steel)
    }
    if(detail) for(let i=0; i<steps; i++) {
      span(P(i,0,1.33),P(i,0,-1.33),.13,.12,patina)
      span(P(i,0,i%2?1.3:-1.3),P(i+1,0,i%2?-1.3:1.3),.12,.15,iron)
    }
  }
  cube(0,top+.19,z,.88,.6,3.1,pier)
}

function capital(m,x,z,detail) {
  const {cube,span,wire}=m
  const c=(y,w,h,d,col,key)=>cube(x,y,z,w,h,d,col,key)
  c(73.88,2.45,.69,4.7,pier)
  c(74.6,2.16,1.26,3.44,detail?bright:steel,detail?'plate':'bar')
  c(75.82,2.01,1.43,2.61,steel)
  c(76.53,2.18,.25,2.81,light)
  c(76.82,1.39,.34,1.84,pier)
  if(detail) {
    for(const s of sides) {
      const a=z+s*1.47
      wire([x,75.48,z],[x,75.48,a],.82,pier,'drum')
      wire([x,75.48,a],[x,75.48,a+s*.11],.70,light,'drum')
      wire([x,75.48,a+s*.1],[x,75.48,a+s*.33],.53,iron,'drum')
      for(const k of sides) {
        span([x+k*.94,74,z+s*2.36],[x+k*.94,75.72,a-s*.21],.22,.18,steel)
        cube(x+k*.86,76.63,z+s*1.21,.28,.24,.24,light)
      }
    }
    c(77.2,.72,.56,.72,light,'drum')
    c(77.37,.88,.21,.88,iron,'drum')
    c(77.52,.93,.14,.93,light,'drum')
    c(78.34,1.07,1.14,1.07,steel,'orb')
    c(79.48,.24,.19,.24,pier,'drum')
    } else c(78.22,1.07,1.2,1.07,steel,'orb')
}

function tower(m,z,detail) {
  const {cube,span,wire,r}=m
  // The dressed granite plinth sits on a wider, dark tidal course.
  for(let i=0; i<4; i++) cube(9.5*(i-1.5),-.31,z,9.5,5.3,9.3,i%2?bright:pale,'stone')
  cube(0,-2.08,z,39,1.71,10.06,0x434739)
  cube(0,-1.23,z,38.3,.16,9.7,0x6b694f)
  cube(0,2.35,z,38.4,.52,9.63,0x918a7c)
  cube(0,2.65,z,38.76,.17,9.95,0xb7ad95)
  for(const x of posts) {
    const c=(y,w,h,d,col,key)=>cube(x,y,z,w,h,d,col,key)
    c(3.23,5.06,1,6.4,shadow,'stone')
    c(3.87,4.73,.32,5.92,0xb0aa95)
    c(4.18,3.81,.34,4.98,iron)
    c(4.47,3.15,.32,4.54,pier)
    if(detail) {
      for(let i=0; i<14; i++) {
        const y=4.5+(i+.5)*4.9
        const k=i<3?0xb8b4a6:i<6?0xc5cbd2:i<11?0xd5e6ec:0xf3f6ff
        for(const s of sides) cube(x,y,z+s*1.2,1.67,4.9,1.18,k,'plate')
        cube(x,y-2.45,z,1.78,.16,3.7,i<4?patina:pier)
        if(i===4 || i===5) continue
        // An open central web separates the two parallel sheets of each leg.
        for(const e of sides) for(let j=0; j<4; j++) {
          const a=y-2.45+j*1.225, u=x+e*.77
          span([u,a,z-.72],[u,a+1.24,z+.72],.1,.15,j%2?steel:pier)
          span([u,a,z+.72],[u,a+1.24,z-.72],.1,.15,j%3?steel:patina)
        }
      }
      for(const k of sides) for(const s of sides) {
        cube(x+k*.83,38.76,z+s*1.8,.12,68.52,.19,pier)
        cube(x+k*.81,38.76,z+s*.66,.12,68.52,.19,iron)
        cube(x+k*.85,38.76,z+s*1.84,.11,68.52,.061,light)
        const b=x+k*.95
        for(let i=0; i<5; i++) {
          const a=68+i
          const u=(a-68)**2*.046+1.75, v=(a-67)**2*.046+1.75
          span([b,a,z+s*u],[b,a+1,z+s*v],.19,.2,light)
          span([b,a,z+s*.62],[b,a+1,z+s*v],.13,.14,steel)
          span([b,a,z+s*u],[b,a+1,z+s*.62],.13,.14,steel)
        }
      }
      for(let j=0; j<12; j++) {
        const y=5+r()*58
        const e=r()>.5?-1:1
        cube(x+(r()-.5)*1.4,y,z+e*1.806,.03+r()*.09,.25+r()*1.5,.02,r()>.6?rust:patina)
      }
    } else c(38.76,1.82,68.52,3.51,pier)
    for(const y of [4.77,24.84,35.56,68.11,73.24]) {
      c(y,2.1,.31,4,pier)
      if(detail) c(y+.22,2.19,.11,4.12,light)
    }
    capital(m,x,z,detail)
  }

  // Three lower panels, five upper panels. The upper gap remains open
  // between roadway and arch, so a second skyline can read through it.
  for(const sign of sides) for(const [base,count,step] of [[4.65,3,6.67],[35.75,5,6.46]]) {
    const x=sign*10.125, sideWalls=detail?[-1.31,1.31]:[0]
    for(let i=0; i<count; i++) {
      const y=base+i*step
      for(const s of sideWalls) {
        const Z=z+s
        for(const e of sides) {
          const a=[x+4.05*e,y,Z], b=[x-4.05*e,y+step,Z]
          span(a,b,.49,.5,detail?pale:steel,detail?'plate':'bar')
          if(detail) {
            const dz=s>0 ? .26:-.26
            span([a[0],y,Z+dz],[b[0],y+step,Z+dz],.18,.045,i%2===0?light:steel)
          }
        }
        cube(x,y,Z,8.6,.52,.61,pier)
        if(detail) {
          cube(x,y+.21,Z,8.6,.123,.72,steel)
          cube(x,y+step*.5,Z,.92,.85,.64,shadow,'plate')
          for(const h of sides) cube(x+h*3.62,y+.05,Z,.71,.85,.68,shadow,'plate')
        }
      }
      if(detail) for(let k=0; k<6; k++) {
        const u=x-3.9+1.3*k
        span([u,y,z-1.3],[u+1.3,y,z+1.3],.127,.14,iron)
      }
    }
  }
  for(const top of [24.3,67.71]) portal(m,z,top,detail)
  for(const y of [24.68,35.61,68.09,70.92,73]) {
    for(const s of sides) cube(0,y,z+s*1.4,30.36,.5,.45,pier)
    if(detail) cube(0,y+.25,z,30.93,.12,3.63,light)
  }
  for(const s of detail?sides:[1]) {
    const a=z+s*1.43
    for(let i=0; i<9; i++) {
      const x=-14.7+29.4*i/9, u=x+29.4/9
      span([x,68.09,a],[u,70.9,a],.26,.34,light)
      span([u,68.09,a],[x,70.9,a],.26,.34,light)
      cube(x,69.5,a,.22,2.95,.24,steel)
      if(detail) {
        cube((x+u)*.5,69.5,a,.13,2.8,.16,pier)
        cube((x+u)*.5,69.5,a,3.25,.13,.16,pier)
        span([x,71,a],[x,73,z+s*3.09],.2,.26,steel)
        span([x,72.8,a],[x,72.8,z+s*3.09],.32,.24,light)
      }
    }
    if(detail) for(let k=0; k<55; k++) cube(k*.597-16.12,73.15,z+s*3.14,.23,.35,.24,steel)
  }
  cube(0,72.03,z,29.1,2.1,2.21,iron)
  cube(0,73.36,z,33.91,.58,6.52,steel)
  cube(0,73.7,z,34.14,.18,6.83,edge)
  if(detail) for(const y of [35.55,73.8]) {
    const d=y<50?2.65:3.34
    cube(0,y,z,33.3,.22,d*2,patina)
    for(const s of sides) {
      for(let i=-9; i<=9; i++) cube(i*1.8,y+.53,z+s*d,.073,1.1,.073,patina)
      for(const h of [.57,1.07]) wire([-16.2,y+h,z+s*d],[16.2,y+h,z+s*d],.046,edge)
    }
  }
}

function cables(m,minRadius) {
  const {wire,cube,r}=m
  // Parabolic centre span, shallower haunches on either side. Heights are
  // measured at the wire centre so each cable runs into its own saddle.
  function y(z) {
    const t=Math.abs(z+180)
    if(t<=180) return 34.9+40.58*(t/180)**2
    const s=t-180
    return 75.48-.3125*s+.0004375*s*s
  }
  for(const x of posts) for(let z=-540; z<180; z+=6) {
    const near=z>=-96 && z<144, step=near?6:12
    if(!near && z%12!==0) continue
    const a=y(z), b=y(z+step)
    wire([x,a,z],[x,b,z+step],.305,light,'cable')
    if(near) {
      wire([x,a+1.3,z],[x,b+1.3,z+step],.039,pier)
      wire([x,a+.74,z],[x,b+.74,z+step],.026,light)
      wire([x,a,z],[x,a+1.42,z],.047,pier)
    }
    if(z===0 || z===-360 || a<33.68) continue
    const slope=(y(z+.32)-a)
    wire([x,a-slope,z-.32],[x,a+slope,z+.32],.381,steel,'cable')
    const ly=32.53, dropped=near && r()<.044
    if(near) {
      cube(x,a-.31,z,.59,.21,.69,iron)
      cube(x,ly+.29,z,.48,.84,.76,pier)
      for(const k of sides) {
        const h=ly+2.4+r()*.28
        wire([x,a,z+.19*k],[x,k<0 && dropped?h:ly,z+.19*k],Math.max(.046,minRadius),pier)
        if(k<0 && dropped) wire([x,h,z-.19],[x+.61,h-1.58,z-.68],.044,rust)
      }
      const c=ly+1.04+Math.min(2,(a-ly)*.12)
      if(c+1<a) {
        cube(x,c,z,.29,.43,.62,steel)
        wire([x,c+.17,z],[x,ly,z],.131,patina)
      }
    } else wire([x,a,z],[x,ly,z],Math.max(.091,minRadius),pier)
  }
}

// Riveted lookout galleries and curved enclosures around the outside saddles.
function galleries(m,z,detail) {
  const {cube,span,wire}=m
  for(const s of sides) {
    const X=x=>s*x
    for(const k of sides) {
      span([X(14.7),22.4,z+k*1.36],[X(19.2),27.1,z+k*1.36],.53,.68,steel)
      span([X(14.7),22.1,z+k*1.61],[X(14.7),26.84,z+k*5.92],.54,.64,pier)
      if(detail) {
        for(let j=0; j<3; j++) {
          cube(X(16+j*.75),26-j*.26,z+k*1.37,.19,2-j*.53,.44,pier)
          cube(X(14.7),26-j*.26,z+k*(3+j*.75),.44,2-j*.53,.19,pier)
        }
      }
    }
    cube(X(16.7),27.51,z,4.3,1.3,8.3,steel)
    if(!detail) continue
    const points=[[17.1,-7],[19.3,-4.95],[19.3,4.95],[17.1,7]]
    for(let i=0; i<3; i++) {
      const [a,u]=points[i], [b,v]=points[i+1]
      const P=(t,h)=>[X(a+(b-a)*t),h,z+u+(v-u)*t]
      for(const [y,w,h,c] of [[26.86,.31,.39,iron],[27.34,.24,.72,pier],[27.77,.32,.18,light],[28.86,.087,.11,steel]]) {
        const p=P(0,y),q=P(1,y)
        span(p,q,w,h,c)
      }
      const n=i===1?14:4
      for(let j=0; j<n; j++) {
        const u=j/n,v=(j+1)/n
        span(P(u,27.79),P(v,28.82),.08,.08,light)
        span(P(u,28.82),P(v,27.79),.08,.08,steel)
        if(j%2===0) span(P(u,26.68),P(u,28.92),.135,.135,pier)
      }
    }
    for(let j=0; j<18; j++) {
      const P=(t,x,d)=>[X(x),30.51+Math.sin(t*Math.PI/18)*d,z+Math.cos(t*Math.PI/18)*d]
      span(P(j,16.36,2.54),P(j+1,16.36,2.54),2.8,.16,pale,'plate')
      span(P(j,17.85,2.54),P(j+1,17.85,2.54),.32,.46,steel)
      span(P(j,18.02,2.54),P(j+1,18.02,2.54),.14,.18,light)
    }
    for(const k of sides) {
      cube(X(17.86),29.41,z+k*2.52,.51,2.36,.56,pier)
      cube(X(17.86),30.59,z+k*2.52,.72,.17,.84,light)
      cube(X(18.3),28,z+k*3.43,1.87,.33,2.31,patina)
      for(let j=0; j<10; j++) {
        const x=X(18.98),y=27.41-j*.22,Z=z+k*(5.36+j*.27)
        cube(x,y,Z,1.2,.114,.34,j%3===0?patina:pier)
        if(j%3===0) cube(x+s*.54,y+.45,Z,.06,.95,.06,pier)
      }
      wire([X(19.52),28.34,z+k*5.36],[X(19.52),26.39,z+k*7.79],.061,iron)
      cube(X(18.28),25.18,z+k*8.32,2.65,.26,1.4,pier)
      span([X(17),27.13,z+k*8.32],[X(19.5),25.12,z+k*8.32],.15,.24,iron)
    }
  }
}

function deck(m,start,end,detail) {
  const {cube,span,wire,r}=m
  const z=(start+end)/2, len=end-start
  cube(0,27.69,z,34.5,1.04,len,deep)
  cube(0,28.24,z,11.21,.23,len,0x5c605a)
  for(const s of sides) {
    const rail=(x,y,w,h,c)=>cube(x*s,y,z,w,h,len,c)
    rail(16.96,27.55,.63,1.9,pier)
    rail(17.32,27.44,.13,.96,steel)
    rail(17.34,28.04,.2,.12,edge)
    rail(17.3,26.61,.35,.22,light)
    rail(14.7,26.8,.54,.92,iron)
    rail(5.55,26.8,.51,.92,iron)
    rail(10.15,32.19,10.3,.53,iron)
    rail(15.88,32.46,1.64,.66,pier)
    rail(16.72,32.65,.13,.16,edge)
    for(const x of [5.55,14.7]) rail(x,32.87,.45,.67,patina)
    if(detail) {
      for(const x of [7.5,9.1,11.15,12.75]) rail(x,28.32,.132,.23,iron)
      for(const x of [2.56,8.5,11.8]) {
        rail(x,26.89,.25,.72,0x334246)
        rail(x,26.52,.62,.13,patina)
      }
      for(const x of [6.77,7.22,7.61]) wire([s*x,26.23,start],[s*x,26.23,end],x===6.77?.16:.12,x===7.22?0x745644:patina,'cable')
      for(const y of [28.65,29.01,29.38,33.05,33.45,33.85]) {
        const x=(y>32?16.54:17.24)*s
        wire([x,y,start],[x,y,end],.051,y>32?patina:light)
      }
      for(let i=start; i<end; i+=12) cube(s*10.17,32.5,i+6,8.72,.17,12,pale,'road')
    } else rail(10.17,32.5,8.72,.17,0x5b5f56)
  }
  const step=detail?6:12
  for(let t=start; t<end; t+=step) {
    cube(0,26.74,t,34.13,.79,.44,iron)
    if(detail) cube(0,26.32,t,34.3,.16,.62,patina)
    if(detail && t%12===0) cube(0,28.36,t+6,10.7,.075,12,0xc3c8c8,'road')
    for(const s of sides) {
      const X=16.28*s
      span([X,28.16,t],[X,32.34,t+step*.5],.54,.51,detail?bright:pale,detail?'brace':'bar')
      span([X,28.16,t+step],[X,32.34,t+step*.5],.54,.51,detail?pale:0xc6c8bc,detail?'brace':'bar')
      cube(X,30.12,t,.34,4.2,.27,steel)
      cube(s*5.55,30.12,t,.41,4.2,.44,pier)
      if(!detail) continue
      // Horizontal plate webs use the same painted sheet as the uprights.
      span([17.37*s,27.46,t],[17.37*s,27.46,t+6],.11,.99,r()>.37?bright:pale,'plate')
      span([16.78*s,32.38,t],[16.78*s,32.38,t+6],.14,.54,shadow,'plate')
      span([14.7*s,26.27,t],[14.7*s,26.27,t+6],1.13,.19,shadow,'plate')
      cube(s*7.16,26.067,t,2.21,.114,.12,iron)
      for(const x of [6.08,8.24]) cube(s*x,26.23,t,.1,.36,.16,patina)
      cube(s*17.5,27.56,t,.26,2.18,.19,patina)
      cube(s*16.56,30.24,t+step*.5,.18,4.16,.25,light)
      cube(s*16.45,31.85,t+step*.5,.68,.71,1.21,edge)
      cube(s*16.45,28.65,t,.74,.77,1.12,shadow,'plate')
      for(let j=0; j<3; j++) {
        const a=t+j*step/3
        cube(s*17.24,28.68,a,.083,1.5,.094,pier)
        cube(s*16.54,33.3,a,.084,1.27,.093,steel)
      }
      for(const x of [5.55,14.7]) {
        span([s*x,28.19,t],[s*x,32.27,t+step],.31,.38,patina)
        span([s*x,28.19,t+step],[s*x,32.27,t],.31,.38,iron)
      }
      span([s*5.55,26.6,t],[s*14.7,26.6,t+step],.28,.27,iron)
      if(t%24===0) {
        // The occasional surviving cantilever lamp, tipped out of plumb.
        const b=14.05+r()*.67,a=37.9+r()*.46
        wire([s*14.41,32.74,t],[s*b,a,t+.35],.098,patina)
        wire([s*b,a,t+.35],[s*(b-2.47),a+.91,t+.35],.09,patina)
        cube((b-2.48)*s,a+.85,t+.35,.89,.26,.54,iron)
        cube((b-2.48)*s,a+.67,t+.35,.8,.11,.47,edge)
      }
    }
  }
}

function anchorage(m,z,s) {
  const {cube,span}=m
  for(let k=-2; k<=2; k++) {
    const x=k*7.78
    for(let i=0; i<5; i++) cube(x,2.55+i*5.26,z,7.78,5.26,22.6,i%2?pale:shadow,'stone')
    for(const d of sides) cube(x,12.8,z+d*11.4,1.42,25.6,1.24,0x868278)
  }
  cube(0,26.07,z,40.6,.71,25,0x6d7067)
  for(const x of posts) {
    cube(x,30.43,z,4.4,8.83,21.6,pale,'stone')
    cube(x,35,z,5.06,.58,22.3,0x858272)
  }
  for(let i=1; i<4; i++) {
    const a=z+s*60*i
    for(const d of sides) {
      cube(d*11.56,13,a,2.41,26,2.6,pier)
      for(let j=0; j<2; j++) span([d*11.55,j*12,a],[-d*11.55,j*12+12,a],.73,.82,patina)
    }
    cube(0,25.44,a,33.92,1.74,2.71,iron)
  }
}

// Carry the viaduct down to the Brooklyn street grid. The adjacent lanes
// converge with the outside decks over the last four spans.
function approach(m) {
  const {cube,span}=m
  const grade=z=>26.7-Math.min(1,(z-432)/333)*25.4
  for(let z=432;z<755;z+=48){
    const y=grade(z),h=grade(z+48)
    span([0,y,z],[0,h,z+48],34.2,1.5,iron)
    cube(0,y-1.36,z,33.7,1.78,2.87,iron)
    for(const s of sides){
      const x=s*10.17
      const top=Math.min(5.5,(766-z)*.039)
      const next=Math.min(5.5,(718-z)*.039)
      span([x,y+top,z],[x,h+next,z+48],10.4,1.29,patina)
      for(let i=0;i<8;i++){
        const b=z+6*i,mid=grade(b)
        const peak=mid+Math.min(5.5,(766-b)*.039)
        span([16.25*s,mid,b],[16.25*s,peak,b+3],.47,.44,light)
        span([16.25*s,peak,b+3],[16.25*s,grade(b+6),b+6],.47,.44,light)
      }
      if(y>2.41)cube(s*11.53,y*.48,z,2.34,y,2.98,pier)
    }
  }
}

// Plants only take hold where soil can accumulate. Connect the larger groups
// by real hanging stems, leaving clear gaps between the girders.
function reclamation(m) {
  const {r,wire,leaves}=m
  const green=[0xe0efcc,0xd1deb5,0xdce6ad,0xf3f5df,bright,0xb1c194]
  const tint=()=>green[Math.floor(r()*green.length)]
  const jitter=n=>(r()-.5)*n
  function clump(x,y,z,d,colour=tint()) {
    const yaw=r()*3.14
    leaves(x,y,z,d,d*(.61+r()*.46),yaw,colour,false,jitter(1),jitter(.7))
    leaves(x,y-d*.047,z,d*.98,d*.85,yaw+1.49,colour,false,jitter(1.2),jitter(.56))
    if(d>1.15) leaves(x,y+d*.04,z,d,d*.89,yaw+.52,tint(),false,1.25,jitter(.66))
  }
  function tree(x,y,z,h) {
    const drift=jitter(.28), a=6.28*r()
    const P=t=>[x+h*drift*t*t,y+h*t,z+h*Math.sin(t*4+a)*t*.11]
    const bark=0x514834
    for(let j=0; j<4; j++) wire(P(j*.21),P((j+1)*.21),h*(.019-.0031*j),bark)
    for(let j=0; j<7; j++) {
      const u=.19+j*.082, [X,Y,Z]=P(u), t=j*2.41+a
      const v=h*(.2+r()*.15)*(1.4-u)
      const B=[X+v*Math.cos(t),Y+h*(.15+r()*.13),Z+v*Math.sin(t)]
      const A=[X+v*.62*Math.cos(t),Y+h*.076,Z+v*.62*Math.sin(t)]
      wire([X,Y,Z],A,.009*h,bark)
      wire(A,B,.006*h,bark)
      clump(...B,h*(.32+r()*.28))
      clump(B[0]+jitter(.37*h),B[1]+jitter(.28*h),B[2]+jitter(.23*h),.29*h)
    }
    clump(...P(.87),.36*h)
  }
  function curtain(x,y,z,w,len,yaw) {
    const dx=Math.cos(yaw),dz=-Math.sin(yaw)
    const n=Math.ceil(w/.83)
    for(let j=0; j<n; j++) {
      const u=j/n+.5/n, v=(u-.5)*w
      const h=(.24+.76*r())*len*(1.26-Math.abs(u-.5))
      const a=x+dx*v+dz*jitter(.48), b=z+dz*v-dx*jitter(.48)
      const width=Math.min(.5+h*.7,Math.max(1,w*.77))*(.55+r()*.7)
      leaves(a,y-h*.47+r()*.3,b,width,h,yaw+jitter(.85),tint(),true,jitter(.13),jitter(.13))
      clump(a,y+jitter(.57),b,Math.min(w,1.06+r()*1.49))
      if(h>4.55 && j%3!==0) {
        const step=Math.ceil(h*.91)
        let p=[a,y,b]
        for(let i=1; i<=step; i++) {
          const f=i/step, q=[p[0]+jitter(.48),y-(h+.34)*f,p[2]+jitter(.42)]
          wire(p,q,.031-.023*f,0x60523d)
          const spread=(.66+r()*.86)*(1-.73*f)
          leaves(p[0],p[1]-.73,p[2],spread,1.7+r()*.48,yaw+jitter(1.73),tint(),true,jitter(.17),jitter(.34))
          if(r()<.26 && f<.68) clump(...q,spread*.9)
          p=q
        }
      }
    }
  }
  function swag(a,b,drop,n,leafy) {
    let p=a
    for(let i=1; i<=n; i++) {
      const t=i/n,e=t*(1-t)
      const q=[a[0]*(1-t)+b[0]*t+e*jitter(.38),a[1]*(1-t)+b[1]*t-4*drop*e,a[2]*(1-t)+b[2]*t+e*jitter(.53)]
      wire(p,q,.046,leafy?0x5a5335:patina)
      if(leafy && r()>.23) {
        clump(...q,.47+r()*.71)
        if(r()>.58) leaves(q[0],q[1]-1,q[2],1.4,2.7+r(),r()*3,tint(),true)
      }
      p=q
    }
  }
  // The windward corner of the tower collects more seeds than the far side.
  for(const [x,y,z,w,h] of [
    [-13.55,73.93,3.38,6.4,11],[-9.92,73.95,3.2,5,4.6],[6.3,73.83,3.37,6.7,6.3],
    [13.4,73.9,3.33,4.7,3.4],[-5.88,68.2,1.99,3.7,9.4],[10.92,61.62,1.76,5.1,8.5],
    [-9.4,48.9,1.81,5.88,6.6],[13.32,42.22,1.81,4.71,9.4],[-12.8,35.84,2.68,7.75,11.2],
    [3.36,35.91,2.67,8,4.46],[12.42,35.86,2.71,6,4.6],[-10.92,24.8,1.86,8,9.5],
    [4.74,24.8,1.9,5.8,4.65],[12.66,18.02,1.93,5.8,8.84],[-7.84,11.31,1.93,5.2,4.4]
  ]) curtain(x,y,z,w,h,0)
  for(const [y,w,h] of [[74,5,9.1],[61.62,2.8,4.8],[49,3.3,7],[35.8,5,9.6],[24.8,4.8,6.4]]) {
    curtain(y===74?-16.91:-15.71,y,0,w,h,-1.57)
  }
  for(const [x,y,z,h] of [[-10.76,73.84,.6,3.74],[7.1,73.82,-.23,2.6],[-11.8,35.72,2.04,4.6],
    [-7.12,2.76,3.9,5.1],[13.65,2.74,-3.86,6.7],[-18.79,2.74,-2.56,4.3]]) tree(x,y,z,h)
  for(let i=0; i<64; i++) {
    const side=i%2?1:-1
    clump(side*(4.7+r()*14.18),3.12+r()*.47,jitter(8.6),1.1+r()*2.13)
  }
  curtain(-12.3,2.83,4.88,11,3.28,0)
  curtain(13.28,2.82,4.88,8.8,2.76,0)
  curtain(-19.38,2.89,-1.18,7.1,2.84,-1.57)
  swag([-13.4,73.8,3.4],[-5.65,68.2,2],3.51,12,true)
  swag([-14.7,61.6,1.8],[-10,49,1.8],1.76,14,true)
  swag([5.55,61.7,1.81],[14.7,55.2,1.9],2.88,14,true)
  swag([-5.9,35.8,2.67],[14.7,35.8,2.67],4.64,21,false)
  for(const [s,t,w,h] of [
    [-1,-75,14,5],[-1,-57,8,9],[-1,-28,17,8.5],[-1,-15,7.91,5.15],[-1,0,9.8,12.7],
    [-1,14,12.62,6.51],[-1,33,17.64,13.95],[-1,51,7.76,5.66],[-1,70,14.52,8.42],
    [-1,88,12.76,12.7],[-1,98,7.6,4.5],[-1,129,17,9],[-1,155,15,6],
    [1,-64,17,6.3],[1,-42,11,6],[1,-14,11.6,9],[1,8,18.3,7.34],[1,40,13,6.7],[1,78,18.6,7.53],
    [1,111,17,12],[1,134,8,5.28]
  ]) {
    const x=t===0?19.36:17.54, a=s*1.57
    curtain(x*s,28.4,t,w,h,a)
    curtain(16.76*s,32.98,t+jitter(w*.71),w*(.44+r()*.65),4+r()*4.21,a)
    if(h>7) tree((12.12+r()*1.49)*s,32.56,t+jitter(w*.51),3.17+r()*4.2)
    for(let j=0; j<w*1.7; j++) clump((13.49+jitter(3.81))*s,32.79,t+jitter(w),.81+r()*2.34)
    if(h>7.8 && t!==0) swag([x*s,27.94,t-w*.41],[x*s,26.71,t+w*.88],h*.63,17,r()>.28)
  }
  for(let j=0; j<104; j++) {
    const z=-87+r()*252, s=r()>.5?1:-1
    const x=r()>.38?s*(6.12+r()*2.3):s*(3.4+r()*1.7)
    const y=Math.abs(x)>5.55?32.67:28.44
    for(let i=0; i<4; i++) clump(x+jitter(1.56),y+r()*.32,z+jitter(4.47),.67+r()*1.56)
    if(j%9===0) tree(x,y-.16,z,3+r()*4)
  }
}

export function addBridge(scene,noise,clock,samples=4) {
  const group = new THREE.Group()
  group.name = 'Manhattan Bridge'
  group.rotation.y = Math.atan2(.61,.792)
  group.position.z = -151
  const m = rig(group,noise,clock)
  tower(m,0,true)
  galleries(m,0,true)
  m.flush('Brooklyn tower')
  tower(m,-360,false)
  galleries(m,-360,false)
  m.flush('Manhattan tower',false)
  cables(m,samples===0?.116:0)
  m.flush('Suspension')
  deck(m,-96,168,true)
  m.flush('East River deck')
  deck(m,-792,-96,false)
  anchorage(m,-540,-1)
  m.flush('Manhattan approach',false)
  deck(m,168,432,false)
  anchorage(m,180,1)
  approach(m)
  m.flush('Brooklyn approach')
  reclamation(m)
  m.flush('Wild growth')
  abandonedTransit(m)
  m.flush('Last crossing')
  scene.add(group)
  return group
}
