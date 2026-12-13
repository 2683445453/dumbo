import { random } from './botany-field.js'
import { v, tau } from './botany-batch.js'
import { LEAF } from './botany-atlas.js'
import {court} from './plan.js'

const {sin,cos,min,max,abs} = Math
const golden=2.3999632
const species=[LEAF.LIME,LEAF.PLANE,LEAF.LOCUST,LEAF.WILLOW,LEAF.THICKET,LEAF.BRIAR]

// Spray fans are splayed in space from a common growing point. Outside tips
// tend toward pale chartreuse, the undersides toward cool forest green.
export function shrub(batch,rng,p,h,r,n=13,speciesId=5,warm=-.2,light=1) {
  const phase=rng()*tau
  for(let i=0;i<n;i++) {
    const a=i*golden+phase
    const k=Math.sqrt((i+rng())/n)
    const out=.26*k*r
    const q=p.clone().add(v(out*cos(a),0,out*sin(a)))
    const stem=v(.68*k*r*cos(a),h*(1.18-.58*k*k)*(.72+.49*rng()),.68*k*r*sin(a))
    const b=a+.96*sin(a*3+phase)
    const span=v(-sin(b),.94*(rng()-.5),cos(b)).normalize().multiplyScalar(h*(.57+.46*rng()))
    const normal=v(cos(a)*k,.89-k*.39,sin(a)*k).normalize()
    const tile=species[speciesId===5&&rng()<.2?2:speciesId]
    const shade=light*(.62+.52*rng())*(1.08-.3*k)
    batch.put(tile,q,span,stem,normal,shade,.072*h,warm+.54*rng())
  }
}

export function addTrees(world,blocks) {
  const rng=random(7284)
  const r=(a,b)=>a+(b-a)*rng()
  const lace=random(337018)
  const wisps=(a,b)=>a+(b-a)*lace()
  const wood=world.wood
  const twigRng=random(3056)
  const bud=(a,b)=>a+(b-a)*twigRng()
  const foliage=z=>world.layer('Tree crowns '+Math.floor((z+12)/36))
  const brush=z=>world.layer('Brambles '+Math.floor((z+12)/36))
  const branch=(pts,r0,rEnd,ngon,shade=1)=>{
    const radii=pts.map((_,j)=>r0+(rEnd-r0)*j/(pts.length-1))
    wood.add(pts,radii,ngon,shade)
  }
  // Individual palmate leaves only on the low branches crossing the sky.
  function terminal(p,d,layer){
    const mid=p.clone().addScaledVector(d,.54).add(v(bud(-.09,.07),bud(-.11,.06),bud(-.12,.07)))
    const tip=p.clone().add(d)
    branch([p,mid,tip],.013,.004,4,.78)
    const n=Math.ceil(d.length()/.047)
    const twist=bud(0,tau)
    for(let j=0;j<n;j++) {
      const a=twist+j*golden,t=(j+1)/n
      const point=t<.54?p.clone().lerp(mid,t/.54):mid.clone().lerp(tip,(t-.54)/.46)
      const l=bud(.11,.216)*(1.12-.33*t)
      const normal=v(cos(a)*.46,.56+sin(a)*.35,bud(.32,.91)).normalize()
      const dir=v(cos(a),bud(-1.23,.51),sin(a)).addScaledVector(d,.56).normalize().multiplyScalar(l)
      const width=v().crossVectors(dir,normal).normalize().multiplyScalar(l*bud(.68,1.17))
      layer.put(LEAF.PLANE_LEAF,point,width,dir,normal,bud(.54,1.47),.024,bud(-.7,.9))
    }
  }
  function tree(x,y,z,H,R,lean,kind,detail) {
    const leaves=detail===2?world.layer('Bent crown sprays',true,.81,true):foliage(z)
    const fine=detail===2, medium=detail===1
    const hero=z===3.15 && x<0
    const palette=r(-.42,.31)+(kind===0?.2:0)
    const twist=r(0,tau), drift=r(-.09,.08), thick=H*r(.022,.029)
    const trunk=t=>v(x+lean*t+H*(.022*sin(t*9.1)*sin(t*5+twist)+.11*drift*t),
      y+t*H,z+H*(drift*t+.022*sin(8*t)*cos(t*4+twist)))
    const levels=fine?[0,.022,.054,.11,.17,.231,.32,.409,.52,.59,.68,.77,.85,.9]
      :medium?[0,.056,.203,.32,.44,.62,.78,.9]:[0,.24,.49,.71,.9]
    const stems=levels.map(trunk)
    wood.add(stems,levels.map(t=>thick*(1.02-.95*t+.51*max(0,1-t*22))),
      fine?13:medium?8:y>1?6:4,kind===2?1.41:1)
    if(fine){
      // Visible woody roots follow the curb, dive into the soil and re-emerge.
      for(let k=0;k<8;k++) {
        const a=k*golden+twist, reach=H*r(.048,.156)
        const root=[trunk(.052)]
        for(let j=1;j<=6;j++){
          const l=reach*j/6,b=a+.18*sin(j*.9+k)
          const Y=y+thick*(j===1?.64:j===2?.24:j===6?-.62:r(-.23,.07))
          root.push(v(x+cos(b)*l,Y,z+sin(b)*l))
        }
        branch(root,thick*.73,.013,7,.82)
      }
      for(let j=0;j<2;j++) {
        const a=twist+j*3
        const u=trunk(r(.13,.29)), q=u.clone().add(v(cos(a)*thick*1.4,.18,sin(a)*thick*1.4))
        branch([u,q,q.clone().add(v(.03,.073,0)),q.clone().add(v(.03,.08,0))],thick*.43,.003,6)
      }
      for(let j=0;j<3;j++){
        const a=twist+j*2
        for(let k=0;k<8;k++) {
          const t=.02+.033*k, b=a+t*4+sin(28*t)*.33
          const p=trunk(t).add(v(cos(b)*thick*(1.16-t),-.08,sin(b)*thick*(1.16-t)))
          const w=v(-sin(b),r(-.16,.11),cos(b)).multiplyScalar(r(.26,.63))
          leaves.put(rng()>.26?LEAF.IVY:LEAF.GOLD,p,w,v(.116*cos(b),r(.32,.57),.116*sin(b)),v(cos(b),.33,sin(b)),.83,.018)
        }
      }
    }
    // The broadest lobes are built from many smaller ends on the specimen
    // trees. Across the riverwalk the same skeleton uses fewer, denser sprays.
    const size=R*(fine?.283:medium?.33:.51)
    const fan=(origin,out,s,n,shade=1,base=null)=>{
      const phase=r(0,tau), warm=palette+r(-.13,.29)
      const occl=.68+.48*min(1,max(0,(origin.y-y)/H))
      const shoots=[origin]
      if(detail>0){
        for(let j=0;j<2;j++) {
          const u=j?phase:phase+2.45
          const q=origin.clone().addScaledVector(v(cos(u),wisps(-.35,.64),sin(u)),s*wisps(.19,.49))
          shoots.push(q)
          branch([origin,q],s*.016,s*.006,3,.86)
        }
      }
      for(let i=0;i<n;i++) {
        const a=i*golden+phase
        const k=r(-.57,.97)
        const f=Math.sqrt(1-k*k)
        const dir=v(f*cos(a),k,f*sin(a)).addScaledVector(out,.34)
        dir.y+=.16
        dir.normalize()
        const span=v(-sin(a),r(-1.32,1.32),cos(a)).cross(dir).normalize()
        if(i%3===0)span.cross(dir).normalize()
        span.multiplyScalar(r(.74,1.16)*s)
        const N=dir.clone().addScaledVector(out,.54)
        N.y+=.85
        N.normalize()
        const light=occl*shade*r(.63,1.19)*(1.02+dir.y*.27)
        const tile=detail===0&&rng()<.62?(y>1?LEAF.LIME:LEAF.THICKET):species[kind]
        const shoot=base?origin.clone().lerp(base,.2+.2*cos(i*golden)):shoots[i%shoots.length]
        leaves.put(tile,shoot,span,dir.multiplyScalar(s*r(.66,1.11)),N,light,
          r(.048,.11)*min(1.26,s),warm)
      }
      if(detail===0)return
      const drops=lace()<.24
      for(let j=0;j<(drops?6:4);j++) {
        const a=phase+wisps(-1.17,1.17)
        const p=shoots[j%2+1]
        const d=v(cos(a),drops?wisps(-2.8,-.57):wisps(-.68,.71),sin(a)).normalize()
        const width=v(-sin(a),wisps(-.29,.29),cos(a)).multiplyScalar(wisps(.46,.92)*s)
        const normal=d.clone()
        normal.y+=.92
        normal.normalize()
        const tile=drops&&j<2?LEAF.WISP:j%3?LEAF.LOCUST:LEAF.WILLOW
        if(tile===LEAF.WISP)width.multiplyScalar(.61)
        leaves.put(tile,p,width,d.multiplyScalar(s*wisps(.85,drops?1.72:1.38)),normal,
          occl*wisps(.81,1.33),wisps(.062,.119)*s,warm+.11)
      }
    }
    const count=fine?10:medium?8:6
    for(let i=0;i<count;i++){
      const f=i/(count-1), t=.245+f*.55
      const a=golden*i+twist
      const radial=v(cos(a),0,sin(a))
      const side=v(-sin(a),0,cos(a))
      const reach=R*r(.64,1)*(1-.57*f*f)
      const q=trunk(t)
      const end=trunk(t+.101).addScaledVector(radial,reach)
      end.y=y+H*(.525+.32*f+r(-.065,.057))
      if(hero)end.y+=1.52*max(0,1-f*2.08)
      const stem=[q]
      const steps=fine?5:medium?4:2
      const bend=r(-.21,.18)
      for(let j=1;j<=steps;j++){
        const s=j/steps
        const pt=q.clone().lerp(end,s)
        pt.y+=H*(.037*sin(tau*s)+r(-.012,.012))
        pt.addScaledVector(side,(bend*sin(s*Math.PI)+r(-.046,.046))*reach)
        stem.push(pt)
      }
      const radius=thick*(.54-.29*f)
      branch(stem,radius,radius*.14,fine?7:medium?5:3)
      const tips=fine?4:medium?3:1
      for(let j=0;j<tips;j++){
        const l=1-j/tips
        const origin=stem[Math.max(1,Math.round(steps*(.21+.79*l)))]
        const fork=radial.clone().multiplyScalar(j===0?.59:.33).addScaledVector(side,j===0?r(-.4,.4):j%2?.86:-.86)
        fork.y=r(.11,.83)
        const q1=origin.clone().addScaledVector(fork,.32*R)
        const elbow=origin.clone().lerp(q1,.52).addScaledVector(radial,.066*R)
        const dir=fork.clone().normalize()
        if(detail>0)branch([origin,elbow,q1],radius*.37,radius*.057,4,.87)
        else q1.copy(origin)
        fan(q1,dir,size,fine?12:medium?11:15,1,detail===0?stem[steps-1]:null)
        if(fine){
          const q2=elbow.clone().addScaledVector(side,r(-.21,.21)*R)
          q2.y+=R*r(-.13,.24)
          branch([elbow,q2],.023,.006,3)
          fan(q2,dir,size*.8,7,.94)
        }
      }
      if(detail>0)fan(stem[steps-1],radial,size*1.15,6,.72)
    }
    fan(stems.at(-1),v(0,1,0),size*1.23,17)
    // The nearest London plane has a healed, low branch that hangs in frame.
    if(hero) {
      const reach=[trunk(.306),v(-6.28,4.12,3.18),v(-5.62,5.67,3.39),v(-5.16,5.88,3.04),v(-4.08,6.09,2.8),v(-3.43,6.52,2.74)]
      branch(reach,.171,.018,8)
      for(let k=2;k<=5;k++){
        const p=reach[k]
        for(let j=0;j<4;j++) {
          const d=v(r(-.36,.72),r(.08,.79),r(-1.37,1.16)), q=p.clone().add(d)
          branch([p,p.clone().lerp(q,.54).add(v(.02,.18,-.13)),q],.041,.008,4)
          fan(q,d.normalize(),r(.31,.57),11)
          if(j===1)leaves.put(LEAF.THICK,q,v(.32,0,.02),v(.07,-1.16,.14),v(-.12,.69,.83),.91,.079)
          for(let i=0;i<3;i++)terminal(q,v(bud(-.45,.63),bud(-.71,.44),bud(-.57,.61)),leaves)
        }
      }
      const tip=[reach[4],v(-3.78,5.78,2.93),v(-3.15,5.9,3.02),v(-2.82,5.81,3.1),v(-2.37,6.06,2.88)]
      branch(tip,.053,.008,6,.91)
      for(const p of tip.slice(1)){
        for(let j=0;j<5;j++)terminal(p,v(bud(-.13,.56),bud(-.48,.54),bud(-.67,.64)),leaves)
      }
    }
  }

  // Curated gaps correspond to the bridge portal, abandoned cars and poles.
  const street=[
    [-7.73,.16,3.15,10.7,3.38,1.48,1,2],
    [8.37,.16,7.56,6.28,1.82,-.98,2,2],
    [7.27,0,-17.47,11.5,3.23,-.61,0,2],
    [-7.39,.16,-26.85,8.64,2.78,-.43,2,2],
    [8.13,.16,-37.81,7.21,2.08,-.64,3,2],
    [-8.84,.16,-44.66,11.5,3.41,-.93,1,1],
    [11.57,.16,-62.72,9.79,3.82,.76,1,1],
    [-11.75,.16,-67.8,13.3,4.39,-.8,0,1],
    [11.62,.16,-83.15,12.6,3.38,.61,2,1],
    [-12.5,.16,-88.2,8.38,2.64,-.26,3,1],
    [-7.67,.16,21.2,8.89,2.18,1.1,2,1],
    [7.51,.16,28.18,11.12,3.12,-1.14,1,1],
    [-7.49,.16,44.42,11.35,4.12,1.26,0,1],
    [7.86,.16,58.44,8.17,2.54,-.71,1,1],
    [-7.02,.16,66.6,9.49,3.31,1.27,2,1]
  ]
  for(const info of street) {
    tree(...info)
    const [x,y,z]=info
    for(let i=0;i<5;i++) {
      const xx=x+r(-.81,.81), zz=z+r(-1.7,1.7)
      shrub(brush(z),rng,v(xx,abs(xx)<7||zz>-18&&zz< -6?-.02:y-.02,zz),r(.47,1.28),r(.59,1.1),11,i%2?5:3)
    }
  }
  // Roof gardens are the young offspring of the older street trees.
  const roofRng=random(26611)
  for(const {side:s,near,far,inner,h,style} of blocks) {
    const k=style<4?1:0
    const top=world.layer('Roof thickets '+Math.floor(near/48))
    for(let j=0;j<5;j++) {
      const z=r(far+2,near-2), x=s*(inner+r(1.8,8))
      const H=r(2.6,5.4)
      tree(x,h,z,H,H*r(.25,.38),-s*r(.1,1.37),j%3,0)
      world.beds.push([x,z,3.3,4.48,h])
      for(let i=0;i<22;i++) {
        const a=roofRng()*tau,d=roofRng()*1.39
        const p=v(x+.71*d*cos(a),h-.033,z+d*sin(a))
        const size=.34+roofRng()*.57
        if(i%9===0)shrub(top,roofRng,p,size,.52,7,3)
        else top.put(i%4?LEAF.GRASS:LEAF.FERN,p,
          v(cos(a)*size,0,sin(a)*size),v(.16*sin(a),size*.79,.17*cos(a)),
          v(.1,.8,.4),.93,size*.16,.2)
        if(i%4===0)world.beds.push([p.x,p.z,1.64,1.27,h])
      }
    }
    for(let j=0;j<64;j++) {
      const f=rng()
      const z=f<.6?r(far,near):f<.8?near-r(.1,1.5):far+r(.1,1.5)
      const x=s*(inner+(f<.6?r(.02,2):r(.2,22)))
      shrub(top,rng,v(x,h,z),r(.67,2.24),r(.59,1.75),k?11:8,j%2?4:2)
    }
  }
  // Young woodland has taken the warehouse yards and the river embankment.
  for(const s of [-1,1]){
    for(let i=0;i<33;i++) {
      const x=s*r(12.7,83), z=r(-115.4,-96.1)
      const H=r(3.9,11.6)
      tree(x,0,z,H,H*r(.27,.46),r(-1.5,1.5),i%4,abs(x)<19?1:0)
      for(let j=0;j<8;j++){
        shrub(brush(z),rng,v(x+r(-3,3),-.03,z+r(-3,3)),r(1.1,3.9),r(1,2.9),9,4)
      }
    }
    for(const z of [-52.5,-12,35.5,81])for(let j=0;j<6;j++) {
      const x=s*(19+7.9*j+r(-3,3)), zz=z+r(-4.5,4.5)
      const H=r(5.9,12.4)
      tree(x,0,zz,H,H*r(.28,.44),s*.74,j%4,0)
      for(let i=0;i<9;i++){
        shrub(brush(z),rng,v(x+r(-3,3),-.03,zz+r(-1.7,1.7)),r(.76,2.92),r(1,2.5),9,i%2?5:4)
      }
    }
  }
  const yards=world.layer('Volunteer forest by the bridge',true,.5)
  for(let i=0;i<49;i++){
    const x=r(42,84),z=r(-103,-25)
    if(abs(x-court.x)<11.2&&abs(z-court.z)<18.61)continue
    const H=r(5,14)
    tree(x,0,z,H,H*r(.28,.44),r(-1,1),i%4,0)
  }
  for(let i=0;i<980;i++){
    const x=r(39.5,88),z=r(-108.2,-24.51)
    if(abs(x-court.x)<10&&abs(z-court.z)<17.26)continue
    shrub(yards,rng,v(x,-.03,z),r(.51,2.72),r(.9,3.44),9,i%2?4:5)
  }
}
