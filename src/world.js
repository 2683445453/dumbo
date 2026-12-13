import * as T from 'three'
import {blocks} from './plan.js'
import {atmosphere} from './air.js'
import {pavement} from './pavement.js'
import {mirrorWater,river} from './tide.js'
import {addDistrict} from './district.js'
import {addBridge} from './bridge.js'
import {addBotany} from './botany.js'
import {makeLens} from './lens.js'
import {addRelics} from './relics.js'
import {creepers} from './sprigs.js'
import {street} from './street.js'
import {addPark} from './park.js'
import {city} from './skyline.js'
import {addWharf} from './wharf.js'
import {fauna} from './fauna.js'
import {weatherEffects} from './weather.js'

export async function makeWorld(canvas,quality=true,progress=()=>{}){
  const r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false})
  if(!r.capabilities.isWebGL2)throw Error('WebGL 2')
  r.info.autoReset=false
  const gl=r.getContext()
  const hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float')
  const camera=new T.PerspectiveCamera(47,1,.093,1600)
  const scene=new T.Scene()
  const manager=T.DefaultLoadingManager
  const loaded=new Promise((ok,fail)=>{
    manager.onLoad=ok
    manager.onError=()=>fail(Error('纹理解码失败'))
    manager.itemStart('prelude')
  })
  const light=atmosphere(scene,r,quality)
  const mirror=mirrorWater(r,hdr)
  const lens=makeLens(r,light,hdr,quality)
  const {u}=light
  scene.add(mirror.surface)
  river(mirror,u,light.wide)
  await progress(.13)
  pavement(scene,mirror,u)
  const ivy=creepers(7605)
  addRelics(scene,u,ivy)
  street(scene,u,ivy)
  addPark(scene,u,ivy)
  ivy.build(scene)
  await progress(.27)
  addBridge(scene,u.gust.value,u.seconds,lens.samples)
  addWharf(scene,u)
  await progress(.41)
  addDistrict(scene,blocks)
  await progress(.58)
  const botany=addBotany(scene,blocks,quality)
  const obstructions=city(scene,u,botany.atlas)
  const life=fauna(scene,u)
  const weatherFX=weatherEffects(scene,u,quality)
  await progress(.79)
  manager.itemEnd('prelude')
  await loaded
  await progress(.95)
  function resize(w,h){
    camera.aspect=w/h;camera.updateProjectionMatrix()
    r.setSize(w,h,false)
    lens.resize(w,h)
    mirror.resize(w,h,quality)
  }
  function render(t){
    r.info.reset()
    u.seconds.value=t
    botany.update(t)
    life(t,u.rain.value)
    weatherFX(camera,canvas.height)
    camera.updateMatrixWorld()
    mirror.render(scene,camera,t)
    lens.render(scene,camera)
  }
  function weather(i){
    light.set(i)
    mirror.refresh()
  }
  return {scene,camera,r,resize,render,weather,mirror,lens,light,quality,hdr,obstructions}
}
