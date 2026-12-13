const {chromium}=require('playwright-core')
const fs=require('node:fs')
const [prefix,from,until,columns=2,thumb=632]=process.argv.slice(2)
;(async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    const page=await browser.newPage({offline:true})
    const frames=[]
    for(let i=+from;i<=+until;i++){
      const file='review/'+prefix+i+'.jpg'
      if(fs.existsSync(file))frames.push([i,'data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64')])
    }
    const jpg=await page.evaluate(async({frames,columns,w})=>{
      const images=await Promise.all(frames.map(async([key,url])=>{const img=new Image();img.src=url;await img.decode();return img}))
      const h=Math.round(w*images[0].height/images[0].width)
      const c=document.createElement('canvas')
      c.width=w*columns;c.height=h*Math.ceil(frames.length/columns)
      const g=c.getContext('2d')
      g.imageSmoothingQuality='high'
      images.forEach((img,i)=>{
        const x=(i%columns)*w,y=Math.floor(i/columns)*h
        g.drawImage(img,x,y,w,h)
        g.fillStyle='#050909a8';g.fillRect(x,y,38,23)
        g.font='15px system-ui';g.fillStyle='#fff';g.fillText(frames[i][0],x+8,y+17)
      })
      return c.toDataURL('image/jpeg',.94)
    },{frames,columns:+columns,w:+thumb})
    fs.writeFileSync('review/'+prefix+'Board.jpg',Buffer.from(jpg.split(',')[1],'base64'))
  }finally{await browser.close()}
})()
