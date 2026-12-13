const {launch,open}=require('./play.cjs')
const fs=require('node:fs')
const assert=require('node:assert/strict')

async function smoke(browser,phone,online){
  const {page:p,click,press,snap,stats,reset,check}=await open(browser,{phone,online})
  try{
    if(process.env.TRACE){
      p.on('console',msg=>console.log(msg.text().slice(0,260)))
      await p.evaluate(()=>{
        for(const name of ['pointerdown','click','keydown','resize']){
          window.addEventListener(name,e=>console.log(name,e.target.id,e.key||'',e.clientX,e.clientY,
            'paused',document.querySelector('#pause').getAttribute('aria-pressed')))
        }
      })
    }
    const name=(online?'live':'alone')+(phone?'-phone':'')
    const wait=t=>p.waitForTimeout(t)
    const pressed=async(sel,active)=>assert.equal(await p.getAttribute(sel,'aria-pressed'),String(active),sel)
    const index=async i=>assert.equal(Number(await p.textContent('#index')),i)
    const rendered=async (label,t=690)=>{
      await reset()
      await wait(t)
      const v=await stats()
      console.log(label,v)
      assert(v.frames>0,label+' did not draw a frame')
    }
    await snap(name+'-open')
    assert.equal(await p.evaluate(()=>typeof window.getState),'undefined')
    await rendered('moving street',1650)
    await click('#pause');await pressed('#pause',true)
    await wait(830);await reset();await wait(360)
    assert.equal((await stats()).frames,0,'Paused frame must be idle')
    await click('#sound')
    await p.waitForFunction(()=>window.soundLevel()>.0001,null,{timeout:5300})
    await pressed('#sound',true)
    await press('Space');await pressed('#pause',false)
    await rendered('resumed')
    console.log('Audio RMS',await p.evaluate(()=>soundLevel().toFixed(5)))
    await press('m');await pressed('#sound',false)
    await click('#light');await click('[data-mood="1"]')
    await pressed('[data-mood="1"]',true)
    await wait(990);await snap(name+'-gold')
    await press('t');await pressed('[data-mood="2"]',true)
    await wait(940);await snap(name+'-rain')
    await p.waitForFunction(()=>window.soundLevel()<.0001,null,{timeout:3400})
    await press('t')
    await click('#gallery');await wait(265)
    assert.equal(await p.locator('#cards button').count(),10)
    await snap(name+'-gallery')
    await click('[data-view="8"]');await index(9)
    await press('ArrowRight');await index(10)
    await press('ArrowRight');await index(1)
    await press('ArrowLeft');await index(10)
    await press('g');await press('2');await index(2)
    await press('0');await index(10)
    await press('1');await index(1)
    await click('#help');await wait(260)
    const before=(await stats()).pixels
    const first=phone?1:0
    await click('[data-detail="'+first+'"]')
    await pressed('[data-detail="'+first+'"]',true)
    const after=(await stats()).pixels
    assert.notDeepEqual(after,before,'Resolution did not change')
    await click('[data-detail="'+(1-first)+'"]')
    await press('Escape')
    await click('#tour');await pressed('#tour',true)
    await rendered('tour',1160)
    if(phone){
      const session=await p.context().newCDPSession(p)
      const gesture=(type,xy)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:
        xy.map(([x,y],id)=>({id,x,y,radiusX:3,radiusY:3}))})
      const start=xy=>gesture('touchStart',xy)
      const move=xy=>gesture('touchMove',xy)
      const end=()=>gesture('touchEnd',[])
      await start([[149,288]])
      await move([[235,299]]);await end()
      await pressed('#tour',false)
      await wait(360);await click('#pause');await wait(930)
      await pressed('#pause',true)
      const btn=async id=>{
        const {x,y,width,height}=await p.locator(id).boundingBox()
        return [x+width*.5,y+height*.5]
      }
      const [x,y]=await btn('#pad')
      await start([[x,y]])
      await move([[x+21,y-26]])
      await rendered('joystick')
      await end();await wait(360)
      await start([await btn('#up')])
      await rendered('lifting')
      await end();await wait(360)
      await start([[104,244],[285,374]])
      await move([[61,200],[332,435]]);await end()
      await rendered('pinch',425)
      await snap(name+'-walk')
      await p.setViewportSize({width:844,height:390});await wait(400)
      await click('#reset');await wait(850)
      await snap(name+'-landscape')
      await p.setViewportSize({width:390,height:844});await wait(405)
    }else{
      await p.mouse.move(653,364);await p.mouse.down()
      await p.mouse.move(783,414,{steps:10});await p.mouse.up()
      await pressed('#tour',false)
      await click('#pause')
      await wait(850)
      await p.keyboard.down('Shift');await p.keyboard.down('w');await p.keyboard.down('e')
      await rendered('W + E + Shift')
      await p.keyboard.up('Shift');await p.keyboard.up('w');await p.keyboard.up('e')
      await p.mouse.wheel(0,-184);await press('=')
      await rendered('wheel')
      await snap(name+'-walk')
      await press('r');await wait(900)
      if(await p.evaluate(()=>document.fullscreenEnabled)){
        await click('#full');await p.waitForFunction(()=>!!document.fullscreenElement)
        await press('f');await p.waitForFunction(()=>!document.fullscreenElement)
      }
    }
    await pressed('#pause',true)
    await click('#hide');await wait(560)
    assert(await p.evaluate(()=>document.body.classList.contains('clean')))
    await snap(name+'-hidden')
    if(phone)await p.touchscreen.tap(170,300)
    else await p.mouse.click(507,444)
    await wait(495)
    assert.equal(await p.evaluate(()=>document.body.classList.contains('clean')),false)
    const dl=p.waitForEvent('download',{timeout:20000})
    await click('#photo')
    const image=await dl
    assert.match(image.suggestedFilename(),/^DUMBO-01-.*\.png$/)
    const out='review/'+name+'-photo.png'
    await image.saveAs(out)
    const data=fs.readFileSync(out)
    const width=data.readUInt32BE(16),height=data.readUInt32BE(20)
    console.log(name,'PNG',width,height,data.length)
    assert(data.length>200000)
    assert(Math.max(width,height)>=2304)
    assert(Math.abs(width/height-(phone?390/844:1440/810))<.003)
    await press('Space');await rendered('after photo')
    await check()
  }finally{await p.close()}
}
;(async()=>{
  const b=await launch()
  try{
    const args=process.argv.slice(2)
    for(const phone of args.includes('--phone')?[true]:args.includes('--desktop')?[false]:[false,true]){
      await smoke(b,phone,process.env.SITE)
    }
    if(!args.length&&!process.env.SITE){
      const {page,check,press,stats,reset}=await open(b,{reduced:true,viewport:{width:1080,height:800}})
      await reset();await page.waitForTimeout(370)
      assert.equal((await stats()).frames,0,'Reduced-motion preference ignored')
      assert.equal(await page.getAttribute('#pause','aria-pressed'),'true')
      await press('c');await page.waitForTimeout(460)
      assert.ok((await stats()).frames>0)
      await check();await page.close()
    }
    console.log('All offline, audio and interaction checks passed.')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
