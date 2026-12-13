const {launch}=require('./play.cjs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
  fs.mkdirSync('review',{recursive:true})
  const b=await launch()
  try{
    for(const mode of ['still','ldr','low']){
      const p=await b.newPage({offline:true,viewport:{width:1114,height:656}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error'&&mode!=='still')errors.push(m.text().slice(0,1200))})
      await p.addInitScript(mode=>{
        if(mode==='still'){
          const old=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...a){
            return type==='webgl2'?null:old.call(this,type,...a)
          }
        }
        if(mode==='ldr'){
          const proto=WebGL2RenderingContext.prototype,ext=proto.getExtension
          proto.getExtension=function(s){
            if(/EXT_color_buffer.*float/i.test(s))return null
            return ext.call(this,s)
          }
          proto.getInternalformatParameter=()=>new Int32Array()
        }
      },mode)
      await p.goto(pathToFileURL('index.html').href+(mode==='low'?'#low':''))
      if(mode==='still'){
        await p.waitForSelector('#loading.offline')
        const w=await p.evaluate(async()=>{const img=document.querySelector('#loading img');await img.decode();return img.naturalWidth})
        assert.equal(w,1600)
        assert(await p.locator('#status button').isVisible())
      }else{
        await p.waitForFunction(()=>!document.querySelector('#loading'),null,{timeout:32000})
        assert.equal(await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError()),0)
        if(mode==='low')assert.equal(await p.getAttribute('[data-detail="0"]','aria-pressed'),'true')
      }
      await p.screenshot({path:'review/check-'+mode+'.jpg',quality:94})
      console.log(mode,errors)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
