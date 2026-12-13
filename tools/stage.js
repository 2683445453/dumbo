import {makeWorld} from '../src/world.js'
const canvas=document.querySelector('canvas')
makeWorld(canvas,!location.search.includes('low')).then(world=>{
  const {r,camera}=world
  world.resize(innerWidth,innerHeight)
  window.world=world
  window.frame=([x=0,y=2.15,z=12,tx=0,ty=29,tz=-151,fov=47,mood=0,time=10,dx,dy,dz,power,ambient,scatter])=>{
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
    camera.fov=fov;camera.updateProjectionMatrix()
    world.weather(mood)
    if(dx!==undefined){
      const {light}=world,{key,wide,u}=light
      const sol=u.sol.value.set(dx,dy,dz).normalize()
      key.position.copy(key.target.position).addScaledVector(sol,164)
      wide.position.copy(wide.target.position).addScaledVector(sol,300)
      if(power)key.intensity=power
      if(ambient)world.scene.children.find(m=>m.isHemisphereLight).intensity=ambient
      if(scatter)u.scatter.value=scatter
    }
    world.render(time)
    return {calls:r.info.render.calls,triangles:r.info.render.triangles,hdr:world.hdr,samples:world.lens.samples,data:canvas.toDataURL('image/jpeg',.96)}
  }
})
