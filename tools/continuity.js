import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {chapters,sample} from '../src/paths.js'
import {bounds} from '../src/navigate.js'

const limit=bounds()
for(const aspect of [.4,.462,.55,.67,.75,.88,1,1.2,1.33,1.52,16/9,2.16,2.4,3.55]){
  for(let index=0;index<chapters.length;index++){
    let last,look,worst=0,jump=0
    for(let i=0;i<=200;i++){
      const points=sample(index,i/200,aspect)
      const eye=new Vector3().fromArray(points)
      const direction=new Vector3().fromArray(points,3).sub(eye).normalize()
      const test=eye.clone()
      limit(test)
      if(i>0){
        const scale=200/chapters[index].duration
        assert(eye.distanceTo(last)*scale<2.95,'Abrupt camera shift')
        assert(direction.angleTo(look)*scale<.224,'Abrupt pan')
      }
      if(eye.distanceTo(test)>worst){jump=i;worst=eye.distanceTo(test)}
      last=eye;look=direction
      assert(points[6]>=38&&points[6]<=87)
    }
    if(worst>.001){
      console.log({aspect,index,jump,worst})
      process.exitCode=1
    }
  }
}
if(!process.exitCode)console.log('All tracking paths clear across 14 aspect ratios.')
