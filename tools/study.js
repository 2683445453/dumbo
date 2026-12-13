import {execFileSync} from 'node:child_process'
import {sample,chapters} from '../src/paths.js'
const [size='800x450',name='shots',steps='0,.5,1',weather=0]=process.argv.slice(2)
const [w,h]=size.split('x')
const frames=chapters.flatMap((chapter,i)=>steps.split(',').map(k=>[
  ...sample(i,Number(k),w/h).map(n=>n.toFixed(4)),weather,Number(k)*chapter.duration+i*17+4].join(',')))
execFileSync(process.execPath,['tools/inspect.cjs',size,name,...frames],{stdio:'inherit'})
