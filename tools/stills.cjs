const {launch,open}=require('./play.cjs')
const fs=require('node:fs')
const pageSize={width:1280,height:720}

;(async()=>{
  const b=await launch()
  try{
    const {page,check}=await open(b,{viewport:pageSize,review:true})
    const output=await page.evaluate(async()=>{
      const frames=[
        [0,0,9.7,'washington'],[2,0,3.3,'wildflowers'],[4,0,6.3,'rooftops'],
        [6,0,8.7,'ferry'],[7,0,4.9,'span'],[8,0,8.1,'skyline'],[9,0,3.5,'clock'],
        [0,1,14.2,'amber'],[1,1,11.7,'cab'],[5,1,5.1,'playground'],[6,1,1,'river'],
        [8,1,14.4,'orange'],[9,1,7.3,'evening'],[1,2,6.8,'rain'],[3,2,3.6,'ivy'],[0,2,5.7,'storm']
      ]
      const gallery=['wildflowers','playground','rain','skyline']
      const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
      sheet.width=2048;sheet.height=1152
      ctx.imageSmoothingQuality='high'
      const result={},c=world.r.domElement
      let mood=0
      world.resize(2304,1296)
      for(let k=0;k<frames.length;k++){
        const [index,at,t,name]=frames[k]
        if(mood!==at){mood=at;world.weather(mood)}
        stage(index,t)
        result[name]=c.toDataURL('image/jpeg',.93).split(',')[1]
        const i=gallery.indexOf(name)
        if(i>=0)ctx.drawImage(c,i%2*1024,(i>>1)*576,1024,576)
        await new Promise(requestAnimationFrame)
      }
      result.sequence=sheet.toDataURL('image/jpeg',.935).split(',')[1]
      return result
    })
    let i=0
    for(const [name,data] of Object.entries(output)){
      const jpg=Buffer.from(data,'base64')
      fs.writeFileSync('review/still'+i+'.jpg',jpg)
      if(['washington','sequence'].includes(name))fs.writeFileSync('art/'+name+'.jpg',jpg)
      console.log(i++,name,jpg.length)
    }
    await check()
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
