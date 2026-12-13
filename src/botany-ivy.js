import { random, field, clamp, smooth } from './botany-field.js'
import { v, tau } from './botany-batch.js'
import { LEAF } from './botany-atlas.js'
import { shrub } from './botany-trees.js'

const {sin,cos,max,min,abs} = Math
// The centres of older runners, as fractions of each Washington St facade.
// Deliberate gaps leave sections of arcade, signage and escape stair exposed.
const runners=[
  [.07,.44,.91],[.21,.57,.99],[.07,.48,.72],[.022,.37,.89],
  [.16,.49,.83],[.03,.33,.64],[.11,.72],[.33,.84]
]

function face(world,b,wall) {
  const {side:s,inner,near,far,style,h}=b
  const front=wall===0, street=wall===1, rear=wall===3
  const span=front||rear ? near-far : 25
  const nx=front?-s:rear?s:0,nz=street?1:wall===2?-1:0
  const tx=front||rear?0:s,tz=front||rear?-1:0
  const x=s*(inner+(rear?25:0)),z=wall===2?far:near
  const vec=(u,y,d)=>v(tx*u+nx*d,y,tz*u+nz*d)
  const point=(u,y,d)=>v(x+tx*u+nx*d,y,z+tz*u+nz*d)
  const rng=random(1937+style*4802+wall*79)
  const r=(a,c)=>a+rng()*(c-a)
  const high=style<4 && !rear
  const layer=world.layer('Boston ivy '+style,true,style<4?.56:.46)
  const dark=world.layer('Ivy undergrowth '+(style>>1),true,.69)
  const paper=style===2&&street
  const phase=r(0,tau), key=style*13+wall*4
  const bars=front?runners[style]
    :paper?[.04,.51,.89]
    :street&&style===3?[.069,.374,.78]
    :[r(.03,.21),r(.31,.67),r(.8,.98)]
  const stalks=bars.map((f,i)=>({
    at:f*span, width:r(1.92,4.82)*(front?1.15:1),
    wave:r(.53,1.86),freq:r(.21,.49),phase:phase+2.47*i,
    vigour:r(.87,1.25)
  }))
  const trace=(a,y)=>a.at+a.wave*sin(y*a.freq+a.phase)+.51*sin(.77*y-a.phase)
  const density=(u,y)=>{
    const mass=field(u*.153+key,y*.132)
    const detail=field(u*.478+14,y*.331+key-2)
    const fringe=field(u*1.42,y*1.21+key)
    let shape=0
    for(const a of stalks) {
      const w=a.width*(.78+.24*sin(a.phase+.46*y)+.021*y)
      shape=max(shape,a.vigour-abs(u-trace(a,y))/w)
    }
    // Cornices, spalling brick and the cracked parapet support lateral shoots.
    const sill=1-abs(((y+2.52)/3.65%1)-.5)*2
    shape+=.13*smooth(.57,.94,sill)*smooth(4.8,7,y)
    const brim=1.07-(h+.65-y)/max(.9,4.22+4.79*field(.18*u,key))
    shape=max(shape,brim)
    shape+=.43*mass+.29*detail+.16*fringe
    if(rear)shape-=.32
    if(paper)shape-=.96*smooth(.8,2.66,u)*smooth(12,9,u)*smooth(5,6.8,y)*smooth(16.2,14.5,y)
    if(street&&style===3)shape-=.045
    if(y<4.18)shape-=.19
    if(y>2.98 && y<4.7)shape-=.18
    return shape
  }
  function tendril(u,y,d,len,light=1,loose=false) {
    const n=max(1,Math.ceil(len/1.24))
    const phase=r(0,tau), flow=r(-.21,.21)
    const thick=r(.24,.57)*min(1,len)
    let p=point(u,y,d)
    const tone=r(-.43,.34)
    for(let j=0;j<n;j++) {
      const f=(j+1)/n
      const w=thick*(1-.43*f)
      const q=point(u+sin(phase+f*2.7)*f*.17+flow*f,y-f*len,d+.11*sin(3.1*f)+.058*f)
      const tile=j===n-1 && rng()<.68?LEAF.WISP:LEAF.THICK
      const orient=r(-.67,.67)
      const N=vec(orient,.45,1).normalize()
      const spine=q.clone().sub(p).multiplyScalar(1.095)
      layer.put(tile,p,vec(w,r(-.061,.061),orient*w),spine,N,light*r(.83,1.19),loose?.052:.026,tone)
      if(j===0 && (loose||rng()<.31)) {
        layer.put(LEAF.CREEPER,p,vec(-w*.31,.03,w),spine.clone().add(vec(.13,.12,.14)),N,light,.041)
      }
      p=q
    }
  }
  // Older leaves lie almost flat against the masonry. New runners twist out
  // past them, often perpendicular to the wall at an exposed, sunlit edge.
  const step=rear?1.04:!high?.69:front||street?.473:.586
  for(let i=0;i<span;i+=step) for(let j=.12;j<h+.68;j+=step){
    const u=i+r(0,step),y=j+r(-.33,.55)*step
    if(u>span || y>h+.77)continue
    const cover=density(u,y)
    if(cover<.29+r(-.081,.117))continue
    const lush=clamp(cover)
    const lightness=field(.32*u+key,.31*y)
    const warmth=field(.18*u,.21*y+key)
    const D=(.124+.22*lush+lightness*.087)*r(.69,1.29)
    const size=step*r(1.81,2.68)*(.71+.41*lush)
    const norm=vec(r(-.29,.29),r(.18,.79),1).normalize()
    const g=r(-.3,.3)*size
    const shade=.69+.28*lightness+.09*warmth
    dark.put(LEAF.MAT,point(u+g*.5,y-size*.46,D*.71),
      vec(size,r(-.23,.27),r(-.13,.13)),vec(-g,size,r(-.06,.19)),
      norm,shade*1.08,.009,warmth-.3)
    if(rear)continue
    const sprouts=1+(rng()<.59*lush?1:0)
    for(let k=0;k<sprouts;k++){
      const up=rng()<.46?1:-1
      const l=size*r(.51,.96)
      const a=r(-1.36,1.36)
      const b=r(-.63,.63)
      const w=vec(cos(a)*l,r(-.26,.26),sin(a)*l*.92)
      const stem=vec(l*b,up*l,r(.13,.48))
      const p=point(u-.3*b,y-.34*up*l,D+r(-.12,.11))
      const normal=vec(-sin(a),r(.27,1.04),cos(a)+.38).normalize()
      const fresh=lightness+.37*warmth+r(-.72,.68)
      let tile=fresh>.45?LEAF.GOLD:LEAF.IVY
      if(rng()<.12)tile=fresh>.03?LEAF.LOCUST:LEAF.BRIAR
      layer.put(tile,p,w,stem,normal,
        r(.79,1.22)*(.93+lightness*.27),r(.019,.063),warmth+.17)
    }
    if(y>2 && rng()<.36 && density(u,y-.72)<.31)
      tendril(u,y+.22,D+.16,min(y-.37,r(.83,2.72)),1)
  }
  if(rear)return

  // Older stems push their way from the pavement up through the fabric.
  if(high)for(const stem of stalks){
    const pts=[],rs=[]
    const top=r(7,16)
    for(let y=.12;y<top;y+=.54) {
      const u=trace(stem,y)+r(-.18,.18)
      if(u<0||u>span)continue
      const d=.19+.059*sin(y*2.83)+r(0,.056)
      const p=point(u,y,d)
      pts.push(p)
      rs.push(.044-.029*y/top)
      layer.put(LEAF.THICK,p,vec(.38,0,r(-.27,.27)),vec(r(-.23,.23),r(.53,.81),.17),
        vec(r(-.39,.39),.32,1),.83,.014)
    }
    if(pts.length>1)world.wood.add(pts,rs,4,.72)
  }
  for(const a of stalks) {
    const width=min(3.3,a.width)
    for(let j=0;j<(high?13:6);j++) {
      const u=trace(a,h)+r(-width,width)
      if(u<0 || u>span)continue
      const p=point(u,h+.47,.11)
      shrub(layer,rng,p,r(.43,1.13),r(.47,.96),6,j%3?4:2)
      if(rng()<.67)tendril(u,h+.71,r(.37,.52),r(1.38,5.77),1.13)
    }
    for(let j=0;j<(high?11:6);j++) {
      const u=trace(a,0)+r(-width,width)
      if(u<0 || u>span)continue
      const p=point(u,front?.119:-.02,r(.12,.87))
      shrub(dark,rng,p,r(.37,1.64),r(.48,1.27),9,j%2?5:3)
    }
  }

  // Concentrate hanging curtains on the outer rails of a few landings.
  const stairs=[-1,9,-35,-25,undefined,-70,56,undefined]
  const balcony=front?near-stairs[style]:street&&style===3?5.5:street&&style===4?4:wall===2&&style===7?10.5:NaN
  if(!Number.isFinite(balcony))return
  for(let k=1;k<b.floors;k++){
    if(k>1&&rng()<.32)continue
    const y=4.96+(k-1)*3.65
    const center=balcony+r(-1.3,1.3)
    const spread=r(.52,1.81)
    for(let j=0;j<15;j++) {
      const u=center+r(-spread,spread)
      if(abs(u-balcony)>2.32) continue
      const p=point(u,y,r(1.1,1.45))
      shrub(layer,rng,p,r(.34,1.13),r(.31,.78),7,j%3?5:2)
      tendril(u,y+.13,1.54,r(.41,2.64)*(j===4?1.57:1),1.06,true)
    }
  }
}

export function addIvy(world,blocks) {
  for(const b of blocks)for(let side=0;side<4;side++)face(world,b,side)
}
