import * as T from 'three'
import {blocks,cars,lamps,tankLocations,court} from './plan.js'
import {chapters,sample} from './paths.js'

const V=()=>new T.Vector3(),clamp=T.MathUtils.clamp
const polar=Math.PI*.487
const axes={KeyW:[0,0,-1],KeyS:[0,0,1],KeyA:[-1,0,0],KeyD:[1,0,0],KeyQ:[0,-1,0],KeyE:[0,1,0],
  ArrowUp:[0,0,-1],ArrowDown:[0,0,1]}
const yaw=Math.atan2(.61,.792)
const obstacles=[]
function barrier(x,y,z,w,h,d,ang=0){
  obstacles.push({x,y,z,w:w/2,h:h/2,d:d/2,c:Math.cos(ang),s:Math.sin(ang)})
}
for(const b of blocks){
  const x=b.side*(b.inner+12.5),z=(b.near+b.far)*.5,tank=tankLocations[b.style]
  barrier(x,b.h/2,z,25.45,b.h+1.91,b.near-b.far+.6)
  if(tank)barrier(tank[0],b.h+4.51,tank[1],5.12,9.63,5.12)
  barrier(x+b.side*6.84,b.h+1.69,z+(b.style%3===1?2.9:-1.35),4.66,3.7,5.64)
  barrier(x+b.side*(b.style===2?5.15:6.66),b.h+.79,z+8.98,2.4,1.61,4.84)
  for(const dz of [3.826,-5.354])barrier(x-b.side*.41,b.h+.66,z+dz,2.72,1.36,5.7)
  if(!tank)barrier(x-b.side*6.88,b.h+.75,z-5.24,2.36,1.5,4.71)
}
for(const a of cars)
  barrier(a.x,.72,a.z,2.03,a.type==='van'?3.5:1.8,5.24,a.yaw)
for(const [x,z] of lamps)barrier(x,4.1,z,.49,8.4,.49)
barrier(0,1,-151,40,7.4,15.6,yaw)
barrier(0,27.41,-151,35.3,2.4,500,yaw)
for(const s of [-1,1]){
  const x=10*s*Math.cos(yaw),z=-151-10*s*Math.sin(yaw)
  barrier(x,30.02,z,14.37,5.51,500,yaw)
  barrier(x,37,z,11.84,71.65,5.31,yaw)
}
barrier(0,70.9,-151,33,6.83,5.25,yaw)
barrier(21.15,34.29,-108.46,2.91,3.68,10.41,yaw+.17)
barrier(-8.42,-2.29,-124.65,1.78,.94,4.71,1.28)
for(const sign of [-1,1]){
  barrier(court.x,1.82,court.z+sign*15.33,.36,3.74,.45)
  barrier(court.x,3.52,court.z+sign*13.41,1.95,1.29,.14)
}
export function bounds(masses=[]){
  const all=obstacles.concat(masses.filter(a=>a[2]<-64).map(([x,y,z,w,h,d])=>
    ({x,y,z,w:w/2,h:h/2,d:d/2,c:1,s:0})))
  return p=>{
    for(let i=0;i<3;i++)if(!protect(p,all))break
  }
}
function protect(p,all){
  let corrected=false
  const room=clamp((-p.z-85)/34,0,1)
  const lim=38+room*79
  const east=Math.max(lim,38+44*clamp((-p.z-34)/26,0,1))
  p.x=clamp(p.x,-lim,east)
  p.z=clamp(p.z,-246,63)
  const floor=.54-2.39*T.MathUtils.smoothstep(-p.z,119.35,122.48)
  p.y=clamp(p.y,floor,98)
  for(const b of all){
    const x=p.x-b.x,z=p.z-b.z,dy=p.y-b.y
    const dx=x*b.c-z*b.s,dz=x*b.s+z*b.c
    const a=b.w-Math.abs(dx)+.246,c=b.h-Math.abs(dy)+.23,d=b.d-Math.abs(dz)+.246
    if(a<=0||c<=0||d<=0)continue
    corrected=true
    if(c<a&&c<d)p.y+=dy<0?-c:c
    else if(a<d){
      const k=dx<0?-a:a;p.x+=k*b.c;p.z-=k*b.s
    }else{
      const k=dz<0?-d:d;p.x+=k*b.s;p.z+=k*b.c
    }
  }
  p.y=Math.max(p.y,floor)
  return corrected
}

export function navigate(world,{change,invalidate}){
  const {camera,lens}=world
  const protect=bounds(world.obstructions)
  const canvas=world.r.domElement,keys=new Set(),pointers=new Map()
  const goal=V(),speed=V(),camVelocity=V(),input=V(),push=V(),dest=V()
  const state={index:0,auto:false,free:false,elapsed:0}
  let yaw=0,pitch=0,fov=50,joyX=0,joyY=0,alt=0,zoom=0,wasPinch=false
  let startX=0,startY=0,maxMove=0
  camera.rotation.order='YXZ'
  function clear(){
    keys.clear();pointers.clear();camVelocity.set(0,0,0);push.set(0,0,0)
    joyX=joyY=alt=zoom=0
  }
  function pose(t){
    const a=sample(state.index,t,camera.aspect)
    camera.position.fromArray(a)
    camera.lookAt(dest.fromArray(a,3))
    camera.fov=a[6];camera.updateProjectionMatrix()
  }
  function takeOver(){
    if(state.free)return
    state.free=true;state.auto=false
    yaw=camera.rotation.y;pitch=camera.rotation.x;fov=camera.fov
    change()
  }
  function choose(index,cut=true){
    clear()
    if(cut)lens.transition()
    state.index=(index+chapters.length)%chapters.length
    state.elapsed=0;state.free=false
    pose(state.auto?0:.5)
    change();invalidate()
  }
  function tour(){
    if(state.auto){takeOver();return}
    state.auto=true;choose(state.index)
  }
  function reset(){
    state.auto=false;choose(state.index)
  }
  function dolly(amount){
    takeOver()
    camera.getWorldDirection(speed)
    if(camera.position.y<4&&Math.abs(speed.y)<.48)speed.setY(0).normalize()
    push.addScaledVector(speed,amount).clampLength(0,14)
    invalidate()
  }
  function turn(dx,dy){
    if(!dx&&!dy)return
    takeOver()
    const scale=camera.fov*Math.PI/(180*Math.max(340,canvas.clientHeight))
    yaw+=dx*scale*1.44
    pitch=clamp(pitch+dy*scale*1.44,-polar,polar)
    invalidate()
  }
  function tick(dt,sim){
    if(state.auto){
      state.elapsed+=sim
      const len=chapters[state.index].duration
      if(state.elapsed>=len)choose(state.index+1)
      const a=state.elapsed/chapters[state.index].duration
      pose(.46*a+.54*(.5-.5*Math.cos(Math.PI*a)))
      return sim>0
    }
    if(!state.free)return false
    input.set(joyX,alt,joyY)
    for(const code of keys){
      const k=axes[code]
      if(k){input.x+=k[0];input.y+=k[1];input.z+=k[2]}
    }
    const oldYaw=camera.rotation.y,oldPitch=camera.rotation.x
    const ease=1-Math.exp(-17*dt)
    camera.rotation.y=T.MathUtils.lerp(oldYaw,yaw,ease)
    camera.rotation.x=T.MathUtils.lerp(oldPitch,pitch,ease)
    if(Math.abs(camera.fov-fov)>.001){
      camera.fov=T.MathUtils.lerp(camera.fov,fov,ease)
      camera.updateProjectionMatrix()
    }
    const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')
    const rate=fast?17.68:camera.position.y>8?7.26:3.87
    input.clampLength(0,1)
    const s=Math.sin(camera.rotation.y),c=Math.cos(camera.rotation.y)
    goal.set(input.x*c+input.z*s,input.y,input.z*c-input.x*s).multiplyScalar(rate)
    camVelocity.lerp(goal,1-Math.exp(-10*dt))
    const step=1-Math.exp(-9*dt)
    speed.copy(camVelocity).multiplyScalar(dt).addScaledVector(push,step)
    push.multiplyScalar(1-step)
    const count=Math.max(1,Math.ceil(speed.length()/.35))
    for(let i=0;i<count;i++){
      camera.position.addScaledVector(speed,1/count)
      protect(camera.position)
    }
    return speed.lengthSq()>.000000003||Math.abs(yaw-oldYaw)+Math.abs(pitch-oldPitch)>.00001||Math.abs(camera.fov-fov)>.001
  }
  function key(code,down){
    if(!(code in axes)&&!['ShiftLeft','ShiftRight'].includes(code))return false
    if(down){
      if(axes[code])takeOver()
      keys.add(code)
    }else keys.delete(code)
    invalidate()
    return true
  }
  function span(){
    const [a,b]=[...pointers.values()]
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==2)return
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    if(!pointers.size){
      wasPinch=false;startX=e.clientX;startY=e.clientY;maxMove=0
    }
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size===2){wasPinch=true;zoom=span()}
  })
  canvas.addEventListener('pointermove',e=>{
    const before=pointers.get(e.pointerId)
    if(!before)return
    const dx=e.clientX-before.x,dy=e.clientY-before.y
    before.x=e.clientX;before.y=e.clientY
    maxMove=Math.max(maxMove,Math.hypot(before.x-startX,before.y-startY))
    if(pointers.size===2){
      const size=span()
      dolly((size-zoom)*.024)
      zoom=size
    }else if(!wasPinch&&maxMove>2){
      if(e.buttons===2){
        takeOver()
        push.addScaledVector(speed.set(Math.cos(yaw),0,-Math.sin(yaw)),-dx*.014)
        push.y+=dy*.014
        invalidate()
      }else turn(dx,dy)
    }
  })
  const release=e=>{
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    if(!wasPinch&&maxMove<5&&e.type==='pointerup')canvas.dispatchEvent(new Event('arttap'))
  }
  // A quick drag is entirely a camera gesture. Cancel the browser's fling
  // recognizer so it doesn't swallow the next tap on a real HUD button.
  canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
  for(const name of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(name,release)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey)return
    e.preventDefault()
    const d=clamp(e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?300:1),-240,240)
    if(e.shiftKey||e.altKey){
      takeOver();fov=clamp(fov+d*.067,22,88);invalidate()
    }else dolly(-d*(camera.position.y>9?.027:.012))
  },{passive:false})
  function stick(x,y){
    if(x||y)takeOver()
    joyX=x;joyY=y;invalidate()
  }
  function lift(d){
    if(d)takeOver()
    alt=d;invalidate()
  }
  function resize(){
    if(!state.free){
      const t=state.elapsed/chapters[state.index].duration
      pose(state.auto?.46*t+.54*(.5-.5*Math.cos(Math.PI*t)):.5)
    }
  }
  function zoomBy(amount){
    takeOver();fov=clamp(fov+amount,22,88);invalidate()
  }
  return {state,choose,tour,reset,clear,stick,lift,key,tick,resize,takeOver,zoomBy}
}
