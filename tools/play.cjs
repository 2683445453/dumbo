const {chromium}=require('playwright-core')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

const launch=()=>chromium.launch({
  channel:process.env.BROWSER||'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
})
async function open(browser,options={}){
  const {phone=false,online=false,review=false,reduced=false}=options
  fs.mkdirSync('review/alone',{recursive:true})
  const standalone='review/alone/无人之夏 DUMBO.html'
  if(!online&&!review)fs.copyFileSync('index.html',standalone)
  const url=online||pathToFileURL(review?'review/inspect.html':standalone).href
  const page=await browser.newPage({
    viewport:options.viewport||(phone?{width:390,height:844}:{width:1440,height:810}),
    isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1,
    offline:!online,acceptDownloads:true,reducedMotion:reduced?'reduce':'no-preference'
  })
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',m=>{
    if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))
      errors.push(m.text().slice(0,1200))
  })
  page.on('request',req=>{
    if(/^(file|https?):/i.test(req.url()))requests.push(req.url())
  })
  page.on('crash',()=>errors.push('Page crashed'))
  // Count actual WebGL presentations. This deliberately ignores timers,
  // CSS transitions, and draws to intermediate buffers.
  await page.addInitScript(()=>{
    window.times=[]
    window.soundLevel=()=>0
    const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,bind=proto.bindFramebuffer
    let main=true
    proto.bindFramebuffer=function(...args){
      if(args[0]!==this.READ_FRAMEBUFFER)main=!args[1]
      return bind.apply(this,args)
    }
    proto.drawElements=function(...args){
      if(main)window.times.push(performance.now())
      return draw.apply(this,args)
    }
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(...args){
      if(args[0]===this.context.destination){
        const analyser=this.context.createAnalyser()
        connect.call(this,analyser)
        const a=new Float32Array(analyser.fftSize)
        window.soundLevel=()=>{
          analyser.getFloatTimeDomainData(a)
          return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)
        }
      }
      return connect.apply(this,args)
    }
  })
  const start=Date.now()
  const response=await page.goto(url,{timeout:90000})
  if(online)assert.equal(response.status(),200)
  try{
    await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:45000})
  }catch(e){
    throw Error([await page.locator('#status').textContent(),...errors,e.message].join('\n'))
  }
  console.log(online?'Hosted':'Local',phone?'portrait':'desktop','ready in',Date.now()-start,'ms')
  const check=async()=>{
    const error=await page.evaluate(()=>{
      const gl=document.querySelector('#world').getContext('webgl2')
      return gl.isContextLost()?'WebGL context lost':gl.getError()
    })
    assert.equal(error,0)
    assert.deepEqual(errors,[])
    assert.deepEqual(requests,[url],'The scene must have no external dependencies')
  }
  const snap=name=>page.screenshot({path:'review/'+name+'.jpg',quality:94})
  const stats=()=>page.evaluate(()=>{
    const d=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    const r=document.querySelector('#world')
    return {pixels:[r.width,r.height],frames:times.length,
      fps:Math.round(1000*d.length/(times.at(-1)-times[0]))||0,
      p95ms:Math.round(d[Math.floor(d.length*.95)])||0}
  })
  const reset=()=>page.evaluate(()=>{window.times=[]})
  const press=key=>page.keyboard.press(key)
  const click=selector=>page.locator(selector)[phone?'tap':'click']({timeout:6500})
  await check()
  return {page,errors,check,snap,press,click,stats,reset}
}
module.exports={launch,open}
