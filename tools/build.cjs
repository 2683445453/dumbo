const fs=require('node:fs')
const esbuild=require('esbuild')
const stage=process.argv.includes('--stage')
const review=stage||process.argv.includes('--review')
if(review)fs.mkdirSync('review',{recursive:true})
const result=esbuild.buildSync({
  entryPoints:[stage?'tools/stage.js':'src/app.js'],bundle:true,platform:'browser',target:'es2021',
  minify:true,legalComments:'none',write:false,define:{__REVIEW__:String(review)},
  loader:{'.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}
})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
const scans=fs.readFileSync('art/credits.txt','utf8')
const js='/*! Three.js\n'+license+'\n'+scans+'\n*/\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const file=stage?'review/stage.html':review?'review/inspect.html':'index.html'
const template=stage?'<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script>/*APP*/</script>':
  fs.readFileSync('src/frame.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8'))
const html=template.replace('/*APP*/',()=>js).replace(/\r\n/g,'\n')
fs.writeFileSync(file,html)
console.log(file,(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
