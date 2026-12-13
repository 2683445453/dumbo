const assert=require('node:assert/strict')
const {launch,open}=require('./play.cjs')
;(async()=>{
  const {chapters}=await import('../src/paths.js')
  const browser=await launch()
  try{
    const {page:p,click,press,snap,stats,reset,check}=await open(browser,{
      online:process.env.SITE,phone:process.argv.includes('--phone')
    })
    await click('#tour')
    await press('h')
    let t=Date.now()
    for(let i=0;i<chapters.length;i++){
      const chapter=chapters[i]
      await reset()
      await p.waitForTimeout(chapter.duration*530)
      await snap('trip'+i)
      await p.waitForFunction(idx=>Number(document.querySelector('#index').textContent)===idx,
        (i+1)%chapters.length+1,{timeout:chapter.duration*1500+12000})
      const timing=await stats()
      console.log(i+1,chapter.en,Date.now()-t,'ms',timing)
      t=Date.now()
      assert.ok(timing.frames>chapter.duration)
      assert.equal(await p.getAttribute('#tour','aria-pressed'),'true')
      await check()
    }
    await press('Escape')
    assert.equal(await p.evaluate(()=>document.body.classList.contains('clean')),false)
    await press('Escape')
    assert.equal(await p.getAttribute('#tour','aria-pressed'),'false')
    console.log('All chapters played, looped back and handed over.')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
