const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const [size='1600x900',prefix='take',...frames]=process.argv.slice(2)
const [width,height]=size.split('x').map(Number)
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width,height},offline:true})
  p.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,4100))})
  p.on('pageerror',err=>console.log(err.stack))
  const start=Date.now()
  await p.goto(pathToFileURL('review/stage.html').href+(process.env.LOW?'?low':''))
  await p.waitForFunction(()=>typeof window.frame==='function',null,{timeout:14000})
  console.log('build ms',Date.now()-start)
  if(process.env.MASSES)console.log(await p.evaluate(()=>world.obstructions.map(a=>a.map(Math.round).join(' '))))
  if(!frames.length)frames.push('')
  for(let j=0;j<frames.length;j++){
    const stamp=Date.now()
    const {data,...stats}=await p.evaluate(arg=>window.frame(arg),frames[j]?frames[j].split(',').map(Number):[])
    console.log(prefix+j,stats,'ms',Date.now()-stamp)
    fs.writeFileSync('review/'+prefix+j+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  }
  if(process.env.PERF){
    console.log(await p.evaluate(async()=>{
      let times=[]
      for(let i=0;i<160;i++){
        await new Promise(requestAnimationFrame);times.push(performance.now())
        world.camera.position.z-=.007;world.render(10+i/60)
      }
      const d=times.slice(9).map((t,i)=>t-times[i+8]).sort((a,b)=>a-b)
      return {fps:151000/(times[159]-times[8]),median:d[75],p95:d[143],info:world.r.info.render}
    }))
  }
 }finally{await b.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
