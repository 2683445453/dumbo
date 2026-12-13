/** Pack the project's CC0 scan channels in a compact format for inline use.
 * Takes the original Poly Haven 1k JPG exports from a single input folder.
 */
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright-core')
const dir = process.argv[2]||'review/scans'
const files = [
  ['setts','cobblestone_floor_08',.93],
  ['concrete','damaged_concrete_floor_02',.9],
  ['weeds','leafy_grass',.86],
  ['dust','worn_asphalt',.88]
]
;(async()=>{
  const b=await chromium.launch({channel:'msedge'})
  const page=await b.newPage({offline:true})
  try {
    for(const [alias,name,q] of files){
      const maps=['','-nor_gl','-Displacement','-AO']
        .map(s=>path.join(dir,name+s+'.jpg'))
        .filter(f=>fs.existsSync(f))
        .map(f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64'))
      const out=await page.evaluate(async({maps,q})=>{
        const c=document.createElement('canvas')
        c.width=c.height=1024
        const ctx=c.getContext('2d',{willReadFrequently:true})
        const layers=[]
        for(const src of maps){
          const img=new Image();img.src=src;await img.decode()
          ctx.drawImage(img,0,0)
          layers.push(ctx.getImageData(0,0,c.width,c.height))
        }
        const [color,norm,disp,occlusion]=layers
        for(let i=0;i<color.data.length;i+=4){
          if(occlusion){
            const s=.43+.57*occlusion.data[i]/255
            for(let k=0;k<3;k++)color.data[i+k]*=s
          }
          if(norm)norm.data[i+2]=disp?disp.data[i]:128
        }
        return [color,norm].filter(Boolean).map((l,i)=>{
          ctx.putImageData(l,0,0)
          return c.toDataURL('image/webp',i?.965:q).split(',')[1]
        })
      },{maps,q})
      out.forEach((data,i)=>{
        const file='art/'+alias+(i?'-relief':'')+'.webp'
        fs.writeFileSync(file,Buffer.from(data,'base64'))
        console.log(file,fs.statSync(file).size)
      })
    }
  } finally {await b.close()}
})()
