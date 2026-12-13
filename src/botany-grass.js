import * as THREE from 'three'
import { random, field, meadow, smooth } from './botany-field.js'
import { v, tau } from './botany-batch.js'
import { LEAF } from './botany-atlas.js'
import { shrub } from './botany-trees.js'
import { cars,court } from './plan.js'

const {abs,max,min,cos,sin} = Math

function sidewalk(x,z) {
  return abs(x)>=7 && ((z>=-94&&z<=-59)||(z>=-46&&z<=-18)||(z>=-6&&z<=30)||(z>=41&&z<=76))
}
function soil(x,z) {
  return sidewalk(x,z)?.139:-.017
}
function clearance(x,z) {
  let amount=1
  for(const car of cars) {
    const u=x-car.x,q=z-car.z
    if(abs(u)>4||abs(q)>4)continue
    const c=cos(car.yaw),s=sin(car.yaw)
    const m=max(abs(u*c-q*s),abs(u*s+q*c)*.427)
    amount=min(amount,.19+.81*smooth(.88,1.18,m))
  }
  return amount
}

// Thin root beds are too small for screen-space occlusion to catch. Their
// footprint softens the boundary where the living fringe meets the stone.
function rootBeds(scene,prints) {
  if(!prints.length)return
  const page=document.createElement('canvas')
  page.width=page.height=128
  const ctx=page.getContext('2d')
  const im=ctx.createImageData(128,128)
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const x=(i-63.5)/63.5,z=(j-63.5)/63.5,k=(i+128*j)*4
    const mottling=field(3.2*x,3.2*z)+.49*field(10*x,10*z)+.23*field(30*x,30*z)
    const d=Math.sqrt(x*x+z*z)
    const a=smooth(1.,.06,d+.14*d*mottling)
    im.data[k]=im.data[k+1]=im.data[k+2]=255
    im.data[k+3]=245*a*a
  }
  ctx.putImageData(im,0,0)
  const material=new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(page),transparent:true,
    color:0x17220e,opacity:.76,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-.32,polygonOffsetUnits:-.62
  })
  const g=new THREE.PlaneGeometry(1,1)
  g.rotateX(-Math.PI/2)
  const mesh=new THREE.InstancedMesh(g,material,prints.length)
  const matrix=new THREE.Matrix4()
  for(let i=0;i<prints.length;i++){
    const [x,z,w,depth,y=0]=prints[i]
    matrix.makeScale(w,1,depth).setPosition(x,y+.0015,z)
    mesh.setMatrixAt(i,matrix)
  }
  mesh.name='Seed beds'
  scene.add(mesh)
}

export function addGrass(world) {
  const rng=random(418)
  const r=(a,b)=>a+rng()*(b-a)
  const roots=world.beds
  const blades=z=>world.layer('Grass '+Math.floor(z/29))
  const blooms=z=>world.layer('Wildflowers '+Math.floor(z/38),false,.79)
  const fernBed=z=>world.layer('Brake ferns '+Math.floor(z/49))
  function blade(layer,x,z,angle,width,h,d,kind,brightness,warm,wind) {
    const w=v(cos(angle)*width,width*r(-.051,.051),sin(angle)*width)
    const stem=v(-sin(angle)*d+.079*h,h,cos(angle)*d)
    const p=v(x,soil(x,z)-.032*h,z)
    const n=v(r(-.65,.65),.93,r(-.65,.65)).normalize()
    layer.put(kind,p,w,stem,n,brightness,wind,warm)
  }
  // Denser planting within a block of the opening camera. Other blocks have
  // larger individual clumps so the ground still reads in an overhead view.
  for(let z0=-97;z0<79;z0++) {
    const density=z0>=-46&&z0<23 ? 20 : z0>=-72&&z0<37 ? 11 : 6
    const extent=z0>=-94&&z0<=-59 ? 15 : 10.5
    const samples=density*extent*2
    for(let i=0;i<samples;i++){
      const x=r(-extent,extent),z=z0+rng()
      const a=meadow(x,z)
      if(a<.109 || rng()>.89*smooth(.04,.88,a)+.092)continue
      if(abs(x)<2.5&&a<.28+.12*(1-abs(x)/2.5))continue
      const f=field(x*.51,z*.48),patch=field(x*1.38+13,z*.89+14)
      const wax=field(.56*x+31,.38*z-18)
      const scale=(density===20?1:density===11?1.1:1.25)
      const space=clearance(x,z)
      const h=(.079+.361*a+.085*f+.079*patch)*r(.61,1.37)*scale*space
      if(h<.036)continue
      const warmth=.05+.87*wax+.23*f
      const shade=(.86+.23*patch+.18*f)*r(.68,1.22)
      const layer=blades(z)
      const upright=r(0,tau)
      const tall=h>r(.33,.65)
      const broad=patch>.23&&rng()<.27
      const w=(.12+h*1.05)*r(.83,1.37)
      const kind=a<.34&&wax<-.081?LEAF.BRIAR:LEAF.GRASS
      if(abs(x)<6.95&&a<.66)roots.push([x,z,w*1.74,w*1.48])
      blade(layer,x,z,upright,w,h,r(-.26,.34)*h,kind,shade,warmth,h*.158)
      if(rng()<.84)blade(layer,x,z,upright+1.61,broad?.63*w:w,h*r(.64,1.21),r(-.37,.32)*h,
        broad?LEAF.NETTLE:LEAF.GRASS,shade,warmth,h*.136)
      if(tall && rng()<(wax>.18?.37:.11)){
        const a=h*r(1.22,1.78)
        blade(blooms(z),x,z,upright+r(-.3,.3),.49*w,a,r(-.26,.31)*a,LEAF.OATS,.88,warmth,a*.169)
      }
    }
  }
  function rosette(x,z,h) {
    const n=5+Math.floor(3*rng()),a=r(0,tau)
    for(let k=0;k<n;k++) {
      const w=a+tau*k/n
      blade(fernBed(z),x,z,w,r(.64,1.12)*h,r(.34,.94)*h,r(.37,1.01)*h,
        k===0?LEAF.NETTLE:LEAF.FERN,r(.7,1.26),-.32,h*.063)
    }
  }
  function flowers(x,z,kind,height,radius,number) {
    for(let j=0;j<number;j++) {
      const a=r(0,tau),d=radius*Math.sqrt(rng())
      const u=x+d*cos(a),q=z+d*sin(a)
      const h=height*r(.58,1.17)*clearance(u,q)
      const vegetation=meadow(u,q)
      if(h<.29||vegetation<.21)continue
      const w=r(.31,.52)*h
      blade(blooms(q),u,q,r(0,Math.PI),w,h,h*r(-.19,.19),kind,r(.94,1.31),r(-.15,.24),h*.13)
      if(vegetation<.53){
        blade(blades(q),u,q,a,w+.1,h*.37,.081,LEAF.GRASS,.83,.16,h*.055)
        blade(blades(q),u,q,a+1.61,w,h*.39,-.071,LEAF.NETTLE,.92,.21,h*.047)
        if(abs(u)<6.95)roots.push([u,q,w*1.82,w*1.53])
      }
    }
  }
  for(let i=0;i<1230;i++){
    const x=r(-9.96,9.96),z=r(-97,76)
    if(meadow(x,z)<.53||clearance(x,z)<.8)continue
    if(i%3===0){
      const hue=field(x*.29,z*.18)
      const kind=hue<-.03?LEAF.YARROW:hue<.63?LEAF.BUTTERCUP:LEAF.FIREWEED
      flowers(x,z,kind,r(.49,.96),r(.34,1.04),5+Math.floor(rng()*12))
    }else rosette(x,z,r(.29,.92))
  }
  // A few chance blooms on the verge at eye level.
  flowers(4.08,2.93,LEAF.YARROW,.78,.68,13)
  flowers(4.69,1.33,LEAF.BUTTERCUP,.75,1.06,14)
  flowers(4.52,3.87,LEAF.FIREWEED,.9,.39,6)
  flowers(-3.1,3.06,LEAF.BUTTERCUP,.72,.58,11)
  flowers(-3.34,.31,LEAF.YARROW,.65,.81,8)
  flowers(5.61,-2.7,LEAF.YARROW,.7,.64,8)
  for(let i=0;i<18;i++)rosette(r(4.68,5.83),r(.12,3.6),r(.47,.81))
  for(let i=0;i<295;i++) {
    const s=rng()<.5?1:-1, z=r(-96,77)
    const x=s*(z<-58?r(7.12,14.41):r(6.24,10.03))
    if(meadow(x,z)<.56||clearance(x,z)<.79)continue
    const curbside=x>5.9&&x<8.94&&z>-5.1&&z<4.65
    const h=r(.43,1.55)*(.93+.33*field(.42*x,.71*z))*(curbside?.46:1)
    shrub(fernBed(z),rng,v(x,soil(x,z),z),h,h*r(.59,1.07),10,i%3?5:2)
  }
  // Along the seawall the meadow gives way to high riverbank grasses.
  for(let i=0;i<2500;i++){
    const x=r(-29,29),z=r(-117,-96)
    if(abs(x)<4+1.48*field(z,0))continue
    const bench=(abs(x+6.71)<1.4&&abs(z+115.72)<.92)||(abs(x-8.34)<1.4&&abs(z+115.38)<.92)
    const h=bench?r(.09,.22):r(.28,1.29)
    const w=bench?r(.23,.39):r(.61,1.06)
    const a=r(0,tau)
    blade(blades(z),x,z,a,w,h,r(-.4,.4)*h,i%5?LEAF.GRASS:LEAF.OATS,r(.79,1.31),.28,.13*h)
    if(abs(x)<17||i%2===0){
      const p=v(x,-.018,z)
      blades(z).put(LEAF.GRASS,p,v(-sin(a)*w,0,cos(a)*w),
        v(.093*h*cos(a),h*(.61+.19*sin(a)),.19*h*sin(a)),v(.13,1,.21),.87,.083*h,.06)
      roots.push([x,z,w*1.37,w*1.28])
    }
  }
  const scrub=world.layer('Behind the fences',true,.56)
  for(let i=0;i<4700;i++){
    const x=r(42,81),z=r(-104,-49)
    const edge=Math.max(abs(x-court.x)-9.95,abs(z-court.z)-16.87)
    const clump=field(x*.48,z*.44)+.52*field(x*.88,z*.77)
    if(edge< -1.9&&clump<1.04||edge<-.29&&clump<.38)continue
    const k=i%11===0?LEAF.YARROW:i%13===0?LEAF.FERN:i%4?LEAF.GRASS:LEAF.OATS
    const h=r(.23,1.2)*(edge< -1?.5:1)
    blade(scrub,x,z,r(0,tau),r(.43,1.07),h,.32*h,k,r(.69,.96),.26,.137*h)
    if(i%4===0)roots.push([x,z,1.41,1.23,edge<0?.032:0])
  }
  rootBeds(world.scene,roots)
}
