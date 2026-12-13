// The gallery is a contact sheet of the very same WebGL views used in the tour.
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
;(async()=>{
  const {sample,chapters}=await import('../src/paths.js')
  const browser=await chromium.launch({channel:'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1056,height:594},offline:true})
    p.on('pageerror',e=>console.error(e))
    await p.goto(pathToFileURL('review/stage.html').href)
    await p.waitForFunction(()=>typeof window.frame==='function')
    const poses=chapters.map((_,i)=>[...sample(i,.5,16/9),0,4])
    const {atlas,preview}=await p.evaluate(poses=>{
      const cv=document.createElement('canvas'),w=420,h=237
      const cols=poses.length/2
      cv.width=w*cols;cv.height=h*2
      const g=cv.getContext('2d')
      g.imageSmoothingQuality='high'
      for(let i=0;i<poses.length;i++){
        window.frame(poses[i])
        // frame() just resolved the canvas. Read it within the same RAF task.
        g.drawImage(document.querySelector('canvas'),i%cols*w,Math.floor(i/cols)*h,w,h)
      }
      world.resize(1600,900)
      window.frame(poses[0])
      return {
        atlas:cv.toDataURL('image/webp',.88).split(',')[1],
        preview:document.querySelector('canvas').toDataURL('image/webp',.84).split(',')[1]
      }
    },poses)
    fs.writeFileSync('art/chapters.webp',Buffer.from(atlas,'base64'))
    fs.writeFileSync('art/preview.webp',Buffer.from(preview,'base64'))
    console.log('art/chapters.webp',fs.statSync('art/chapters.webp').size)
  }finally{await browser.close()}
})()
