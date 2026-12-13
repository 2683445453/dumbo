import {makeWorld} from './world.js'
import {navigate} from './navigate.js'
import {chapters} from './paths.js'
import {echoes} from './echoes.js'
import atlas from '../art/chapters.webp'
import preview from '../art/preview.webp'

const $=id=>document.getElementById(id)
const canvas=$('world'),hud=$('hud'),loading=$('loading')
const dialogs=[$('views'),$('guide')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const small=matchMedia('(pointer:coarse)').matches&&Math.min(screen.height,screen.width)<1100
const pad=n=>String(n).padStart(2,'0')
const moods=['晴昼','夕照','雨雾'],glyphs=['sun','gold','rain']
const ambient=echoes()
const nextFrame=()=>new Promise(requestAnimationFrame)
let world,nav,when=0,dirty=true,paused=reduced,seconds=0,mood=0,detail=1,clean=false,stopped=false
let toastTimer,introTimer,adaptive=1,pendingSize=0,saving=false,slow=0,frames=0,due=0
const invalidate=()=>{dirty=true}
function icon(id,name,label,hint){
  const b=$(id)
  b.querySelector('use').setAttribute('href','#'+name)
  if(label)b.setAttribute('aria-label',label)
  if(hint)b.dataset.hint=hint
}
function pressed(el,value){el.setAttribute('aria-pressed',String(!!value))}
function tip(message){
  clearTimeout(toastTimer)
  const t=$('toast')
  t.textContent=message;t.classList.add('visible')
  toastTimer=setTimeout(()=>t.classList.remove('visible'),2100)
}
function stopIntro(){
  clearTimeout(introTimer)
  $('intro').classList.remove('visible')
}
function progress(value){
  if(stopped)throw Error('Renderer stopped')
  $('track').firstElementChild.style.transform='scaleX('+value+')'
  $('status').textContent=value<.26?'铺开旧石路':value<.54?'架起曼哈顿大桥':value<.88?'让藤蔓爬上砖墙':'光线穿过树梢'
  return nextFrame()
}
function fatal(error){
  if(stopped)return
  stopped=true
  console.error(error)
  hud.hidden=true
  ambient.mix(false)
  dialogs.forEach(d=>d.close())
  if(!loading.isConnected)document.body.append(loading)
  loading.classList.remove('leave')
  loading.classList.add('offline')
  const img=new Image()
  img.alt='静态预览，阳光穿过大桥，照在被植物包围的布鲁克林街道上。'
  img.src=preview
  loading.prepend(img)
  $('track').hidden=true
  $('status').textContent='静态预览 · 实时场景未启动。请开启硬件加速，或使用支持 WebGL 2 的浏览器。'
  const btn=document.createElement('button')
  btn.textContent='以流畅模式重试'
  btn.onclick=()=>{location.hash='low';location.reload()}
  $('status').append(btn)
}
function dimensions(photo=false){
  const w=innerWidth,h=innerHeight
  const dpr=devicePixelRatio||1
  let budget=detail?3.8e6:1.15e6
  if(small)budget=detail?1.85e6:.94e6
  else if(!detail&&!world.quality)budget=.78e6
  const ratio=detail?Math.max(1.12,Math.min(2.25,dpr)):Math.min(small?1.63:1.23,.86*dpr)
  let scale=Math.min(ratio,Math.sqrt(budget/(w*h)))*adaptive
  if(photo){
    const long=small?2304:world.quality?3200:2304
    const pixels=world.quality?5.85e6:3.22e6
    scale=Math.min(long/Math.max(w,h),Math.sqrt(pixels/(w*h)))
  }
  return [Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale))]
}
function resize(){
  if(!world||!innerWidth||!innerHeight)return
  const [w,h]=dimensions()
  if(w!==canvas.width||h!==canvas.height)world.resize(w,h)
  nav.resize();invalidate()
}
function change(){
  const {index,auto}=nav.state
  const c=chapters[index]
  $('index').textContent=pad(index+1)
  $('name').textContent=c.name;$('english').textContent=c.en
  $('gallery').setAttribute('aria-label','选择视角，当前为'+c.name)
  for(const card of $('cards').children)pressed(card,+card.dataset.view===index)
  pressed($('tour'),auto)
  const label=auto?'结束巡游':'电影巡游'
  icon('tour',auto?'exitIcon':'playIcon',label)
  $('tour').querySelector('span').textContent=label
  invalidate()
}
function updatePause(){
  icon('pause',paused?'playIcon':'pauseIcon',paused?'继续':'暂停',(paused?'继续':'暂停')+' · 空格')
  pressed($('pause'),paused)
  invalidate()
}
function pause(){
  paused=!paused
  updatePause()
}
function tour(){
  if(!nav.state.auto&&paused)pause()
  nav.tour()
}
function menu(show){
  $('moods').hidden=!show
  $('light').setAttribute('aria-expanded',String(show))
}
function hide(){
  menu(false);stopIntro()
  clean=!clean
  document.body.classList.toggle('clean',clean)
  hud.inert=clean
  if(clean){$('toast').classList.remove('visible');canvas.focus({preventScroll:true})}
}
function show(d){
  stopIntro()
  menu(false);nav.clear();d.showModal()
  if(d===$('views'))$('gallery').setAttribute('aria-expanded','true')
}
function light(i){
  menu(false)
  if(mood===i)return
  world.lens.transition()
  mood=i;world.weather(mood)
  icon('light',glyphs[i],'选择天气，当前为'+moods[i])
  $('light').querySelector('span').textContent=moods[i]
  for(const btn of $('moods').children)pressed(btn,+btn.dataset.mood===mood)
  invalidate()
}
async function sound(){
  try{
    const active=await ambient.toggle()
    pressed($('sound'),active)
    icon('sound',active?'vol':'silent',active?'关闭环境声':'开启环境声')
    if(active)ambient.tick(world.camera.position,mood)
  }catch{tip('此浏览器无法播放环境声')}
}
function displayDetail(i){
  detail=i;adaptive=1
  for(const btn of document.querySelectorAll('[data-detail]'))pressed(btn,+btn.dataset.detail===i)
  resize()
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen()
    else tip('此浏览器不支持全屏')
  }catch{tip('此浏览器不支持全屏')}
}
async function photograph(){
  if(saving||stopped)return
  saving=true
  $('photo').disabled=true
  try{
    const [w,h]=dimensions(true)
    const [ow,oh]=[canvas.width,canvas.height]
    let blob
    try{
      world.resize(w,h);world.render(seconds)
      // toBlob grabs the current GL canvas at invocation. Restore immediately
      // so an animated scene is not held at export resolution while encoding.
      blob=new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    }finally{
      world.resize(ow,oh);world.render(seconds)
    }
    const data=await blob
    if(!data)throw Error('PNG')
    const link=document.createElement('a'),url=URL.createObjectURL(data)
    link.href=url
    link.download='DUMBO-'+pad(nav.state.index+1)+'-'+moods[mood]+'-'+Date.now()+'.png'
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    tip('照片已生成　'+w+' × '+h)
  }catch{tip('照片未能生成，请切换到流畅模式后重试')}
  finally{saving=false;$('photo').disabled=false;invalidate()}
}
function touchControls(){
  let drag,rootX,rootY
  const pad=$('pad'),handle=pad.firstElementChild
  pad.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
  function adjust(e){
    if(e.pointerId!==drag)return
    const dist=pad.offsetWidth*.35
    const x=e.clientX-rootX,y=e.clientY-rootY
    const k=1/Math.max(1,Math.hypot(x,y)/dist)
    nav.stick(x*k/dist,y*k/dist)
    handle.style.transform='translate('+x*k+'px,'+y*k+'px)'
  }
  pad.onpointerdown=e=>{
    if(drag!=null)return
    const rect=pad.getBoundingClientRect()
    rootX=rect.x+rect.width*.5;rootY=rect.y+rect.height*.5;drag=e.pointerId
    pad.setPointerCapture(drag);adjust(e)
  }
  pad.onpointermove=adjust
  pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=e=>{
    if(drag!==e.pointerId)return
    nav.stick(0,0);drag=null;handle.style.transform=''
  }
  for(const [id,d] of [['up',1],['down',-1]]){
    const btn=$(id)
    btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);nav.lift(d)}
    btn.onpointercancel=btn.onpointerup=btn.onlostpointercapture=()=>nav.lift(0)
  }
}
function controls(){
  let keyboardFocus=false
  const by=delta=>nav.choose(nav.state.index+delta)
  const actions={
    prev:()=>by(-1),next:()=>by(1),reset:nav.reset,light:()=>menu($('moods').hidden),
    tour,hide,pause,photo:photograph,sound,help:()=>show($('guide')),gallery:()=>show($('views')),full
  }
  for(const [id,fn] of Object.entries(actions))$(id).onclick=fn
  if(!document.fullscreenEnabled)$('full').hidden=true
  document.onfullscreenchange=()=>{
    const active=document.fullscreenElement
    icon('full',active?'collapse':'expand',active?'退出全屏':'全屏',active?'退出全屏 · F':'全屏 · F')
    resize()
  }
  document.body.style.setProperty('--atlas','url("'+atlas+'")')
  const cols=chapters.length/2
  $('cards').style.setProperty('--cols',cols)
  chapters.forEach((ch,i)=>{
    const card=document.createElement('button')
    card.className='card';card.dataset.view=i
    card.style.setProperty('--pos',((i%cols)*100/(cols-1))+'% '+(i>=cols?100:0)+'%')
    card.innerHTML='<i></i><b>'+pad(i+1)+'</b><span>'+ch.name+'</span>'
    card.onclick=()=>{$('views').close();nav.choose(i)}
    $('cards').append(card)
  })
  for(const d of dialogs){
    d.querySelector('.close').onclick=()=>d.close()
    d.onclick=e=>{
      if(e.target!==d)return
      const b=d.getBoundingClientRect()
      if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)d.close()
    }
    d.onclose=()=>{$('gallery').setAttribute('aria-expanded','false');when=performance.now();invalidate()}
  }
  for(const btn of $('moods').children)btn.onclick=()=>light(+btn.dataset.mood)
  for(const btn of document.querySelectorAll('[data-detail]'))btn.onclick=()=>displayDetail(+btn.dataset.detail)
  canvas.addEventListener('arttap',()=>{if(clean)hide()})
  document.addEventListener('pointerdown',e=>{
    keyboardFocus=false
    if(!e.target.closest('.weather'))menu(false)
    stopIntro()
  })
  document.addEventListener('wheel',stopIntro,{passive:true})
  const keys={
    Space:pause,KeyH:hide,KeyP:photograph,KeyF:full,KeyC:tour,KeyR:nav.reset,
    KeyT:()=>light((mood+1)%3),KeyM:sound,KeyG:actions.gallery,Slash:actions.help,
    ArrowLeft:actions.prev,ArrowRight:actions.next,
    Equal:()=>nav.zoomBy(-4),Minus:()=>nav.zoomBy(4)
  }
  window.addEventListener('keydown',e=>{
    if(stopped||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Tab')keyboardFocus=true
    const numeric=/^(?:Digit|Numpad)\d$/.test(e.code)
    const index=numeric?(Number(e.code.slice(-1))+9)%10:-1
    if(dialogs.some(d=>d.open)){
      if($('views').open&&numeric){
        $('views').close();nav.choose(index)
      }
      return
    }
    if(e.code==='Space'&&keyboardFocus&&e.target instanceof HTMLButtonElement)return
    stopIntro()
    if(nav.key(e.code,true)){e.preventDefault();return}
    if(e.repeat)return
    if(e.code==='Escape'){
      if(!$('moods').hidden)menu(false)
      else if(clean)hide()
      else if(nav.state.auto)tour()
      return
    }
    if(numeric){nav.choose(index);return}
    if(keys[e.code]){e.preventDefault();keys[e.code]()}
  })
  window.addEventListener('keyup',e=>nav.key(e.code,false))
  window.addEventListener('blur',nav.clear)
  document.addEventListener('visibilitychange',()=>{
    ambient.mix(!document.hidden&&!stopped)
    nav.clear();when=performance.now();invalidate()
  })
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(pendingSize)
    pendingSize=requestAnimationFrame(resize)
  })
  touchControls()
  updatePause()
}
function loop(now){
  if(stopped)return
  requestAnimationFrame(loop)
  if(!dirty&&now+.7<due)return
  const interval=1000/60
  due=due<now-interval||due>now+.7?now+interval:due+interval
  const dt=Math.min(.08,Math.max(0,(now-when)/1000))
  when=now
  if(!document.hidden&&!dialogs.some(d=>d.open)){
    const sim=paused?0:dt
    seconds+=sim
    const moved=nav.tick(dt,sim)
    if(dirty||!paused||moved||world.lens.dissolving){
      world.render(seconds)
      dirty=false
      ambient.tick(world.camera.position,mood)
      if(!paused&&frames<155){
        frames++
        if(frames>15&&dt>.052)slow++
        if(frames===95&&slow>48){
          adaptive=.72;resize()
        }
      }
    }
  }
}

async function start(){
  const gl=canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:false})
  if(!gl)throw Error('WebGL 2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
  const low=location.hash==='#low'||/SwiftShader|llvmpipe|software/i.test(renderer)||
    small||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096
  detail=low?0:1
  world=await makeWorld(canvas,!low,progress)
  nav=navigate(world,{change,invalidate})
  controls()
  displayDetail(detail)
  nav.choose(0,false)
  world.render(0)
  await progress(1)
  if(__REVIEW__)Object.assign(window,{
    world,nav,changeWeather:light,getState:()=>({seconds,paused,mood,detail,clean,frames}),
    stage:(index,time,auto=false)=>{
      paused=true;nav.state.auto=auto;nav.choose(index,false);nav.state.elapsed=time
      nav.resize();seconds=time;updatePause();world.render(time)
    }
  })
  await nextFrame()
  if(stopped)return
  hud.hidden=false;loading.classList.add('leave')
  setTimeout(()=>{if(!stopped)loading.remove()},650)
  if(!reduced){
    $('intro').classList.add('visible')
    introTimer=setTimeout(stopIntro,6200)
  }
  when=performance.now()
  requestAnimationFrame(loop)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal(Error('WebGL context lost'))})
start().catch(fatal)
