import * as THREE from 'three'
import { random, field } from './botany-field.js'

// The sheet is laid out in three rows of square branch studies and one of
// half-width hanging tendrils and flower stems. All grow from bottom centre.
export const LEAF = {
  LIME:0, PLANE:1, LOCUST:2, BRIAR:3,
  IVY:4, GOLD:5, FERN:6, GRASS:7,
  THICK:8, WISP:9, CREEPER:10, OATS:11,
  BUTTERCUP:12, YARROW:13, FIREWEED:14, NETTLE:15,
  MAT:16, PLANE_LEAF:17, WILLOW:18, THICKET:19
}

const tiles = Array.from({length:20},(_,i) => {
  const x = i<8 ? i%4*512 : i<16 ? (i-8)*256 : (i-16)*512
  const y = i<8 ? (i>>2)*512 : i<16 ? 1024 : 1536
  return [x,y,i>=8 && i<16 ? 256 : 512,512]
})
export const regions = tiles.map(([x,y,w,h]) => [x/2048,1-(y+h)/2048,w/2048,h/2048])
const {sin,cos,PI,abs,min,max,floor} = Math

function canvas(w,h) {
  const page = document.createElement('canvas')
  page.width=w
  page.height=h
  return page
}

// Each leaf is folded around an asymmetric midrib. Varying the fold, length
// and projection keeps the pale lower surfaces distinct from the dark tops.
const serrated = [[0,0],[.19,.05],[.30,.19],[.34,.30],[.29,.29],[.37,.44],[.32,.47],[.33,.62],[.27,.61],[.24,.78],[.18,.76],[.12,.86],[0,1]]
const lobed = [[0,0],[.23,-.09],[.38,-.06],[.36,.01],[.44,.03],[.42,.15],[.56,.25],[.61,.5],[.52,.46],[.50,.53],[.34,.49],[.27,.57],[.19,.75],[.12,.82],[0,1]]
const willow = [[0,0],[.06,.08],[.12,.3],[.12,.57],[.07,.81],[0,1]]
const oval = [[0,0],[.22,.07],[.32,.21],[.34,.46],[.29,.67],[.19,.84],[.09,.91],[0,1]]
const chalk = (n,k) => Math.max(0,Math.min(255,n*k+.5))|0
const rgb = (c,k=1) => 'rgb('+chalk(c[0],k)+','+chalk(c[1],k)+','+chalk(c[2],k)+')'
const blend = (a,b,f) => a.map((n,k) => n+(b[k]-n)*f)

export function leafAtlas(quality) {
  const size=quality?2048:1024
  const page = canvas(size,size), ctx = page.getContext('2d')
  ctx.scale(size/2048,size/2048)
  const roll = random(4112)
  const r = (a,b) => a+(b-a)*roll()
  function stroke(x,y,X,Y,w,ink) {
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(X,Y)
    ctx.lineWidth=w
    ctx.strokeStyle=ink
    ctx.stroke()
  }
  function disc(x,y,w,h,ink,a=0) {
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,a,0,PI*2)
    ctx.fillStyle=ink
    ctx.fill()
  }
  function leaf(x,y,a,l,w,shape,c,hue=1,veins=false) {
    const X=cos(a)*l,Y=sin(a)*l
    const bend=r(-.16,.16), fold=r(.73,1.21)
    const light=hue*r(.86,1.15), side=roll()>.5?1:-1
    const p = (d,t) => ctx.lineTo(x+t*X-d*Y,y+t*Y+d*X)
    for(let s=-1;s<=1;s+=2) {
      ctx.beginPath()
      ctx.moveTo(x,y)
      for (const [wx,wy] of shape) {
        const d=wx*w*(s===1?fold:1)*s+bend*wy*(1-wy)*3.5
        p(d,wy)
      }
      ctx.quadraticCurveTo(x+.49*X-1.65*bend*Y,y+.49*Y+1.65*bend*X,x,y)
      ctx.closePath()
      const grad=ctx.createLinearGradient(x,y,x+X,y+Y)
      const k=light*(s===side?1:.79)
      grad.addColorStop(0,rgb(c,k*.74))
      grad.addColorStop(.5,rgb(c,k))
      grad.addColorStop(1,rgb(c,k*1.13))
      ctx.fillStyle=grad
      ctx.fill()
    }
    if(l>19) {
      ctx.lineWidth=veins?max(.8,.021*l):.77
      ctx.strokeStyle='rgba(248,243,160,.28)'
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.quadraticCurveTo(x+.49*X-1.65*bend*Y,y+.49*Y+1.65*bend*X,x+X,y+Y)
      ctx.stroke()
      if(veins) {
        ctx.lineWidth=.75
        ctx.strokeStyle='rgba(240,244,152,.24)'
        ctx.beginPath()
        for(let s=-1;s<=1;s+=2) for(let j=0;j<3;j++) {
          const t0=j*.2+.035, t1=t0+.25
          const d=bend*t0*(1-t0)*3.3
          const e=bend*t1*(1-t1)*3.3+w*s*(shape===lobed && j===0?.42:.19)
          ctx.moveTo(x+t0*X-d*Y,y+t0*Y+d*X)
          p(e,t1)
        }
        ctx.stroke()
      }
    }
  }
  // Tip-to-tip branchlets. The terminal pair on each arm sits just beyond
  // the wood, leaving holes in the silhouette for sun flecks.
  function spray(idx) {
    const dense=idx===19, long=idx===18, small=idx===2
    const shape=long?willow:idx===1?lobed:small?oval:serrated
    const pal=idx===0 ? [[66,101,45],[164,185,77]]
      :idx===1 ? [[50,88,44],[148,174,59]]
      :small ? [[63,103,57],[148,184,78]]
      :idx===3 ? [[43,83,58],[117,158,71]]
      :long ? [[51,90,43],[158,186,87]]
      :[[47,74,52],[140,166,64]]
    const wood=idx===3?'#6d6040':'#5c4a31'
    const twigs=[]
    const arm=(x,y,X,Y,h,k)=>{
      const dx=X-x,dy=Y-y, ang=Math.atan2(dy,dx)
      const extent=Math.hypot(dx,dy)
      const len=(small||dense?32:long?65:42)*k
      const n=Math.ceil(extent/(small?13:dense?12:18))
      stroke(x,y,X,Y,h,wood)
      const tone=r(.03,.74)
      for(let i=0;i<=n;i++) {
        let t=min(1,(i+r(-.22,.22))/n)
        const s=i%2===0?1:-1
        const a=ang+r(.57,1.42)*s
        const l=len*r(.62,1.11)
        const x0=x+dx*t,y0=y+dy*t
        const u=x0+l*.11*cos(a),v=y0+l*.11*sin(a)
        stroke(x0,y0,u,v,1.7,'#6c7438')
        const colour=blend(...pal,min(1, tone+r(-.16,.36)+(.5-v/512)*.58))
        twigs.push([u,v,a,l,r(.57,1.18),shape,colour,.9+t*.17])
      }
      twigs.push([X,Y,ang,len*.88,.88,shape,pal[1],r(.74,1.08)])
    }
    let x=256,y=510
    const steps=dense?14:small?12:10
    for(let i=0;i<steps;i++){
      const t=(i+1)/steps, X=257+sin(t*6.8+idx)*17+t*(idx%2?18:-21)
      const Y=505-419*t
      stroke(x,y,X,Y,9-6*t,wood)
      stroke(x+1.8,y,X+1.8,Y,1.35,'#97804e')
      if(i>0 || dense){
        const s=i%2?1:-1
        const l=(1-.62*t*t)*r(131,210)
        const endX=min(435,max(77,X+l*s))
        const endY=max(71,Y-r(26,116))
        if(i>1 || dense) {
          for(let k=0;k<(dense?3:2);k++) {
            const j=r(.15,.74)
            const u=X+(endX-X)*j,v=Y+(endY-Y)*j
            const bias=k%2?-1:1
            const ex=min(441,max(71,u+s*r(18,110)))
            const ey=min(421,max(68,v+(endY-Y)*.1+bias*r(37,91)))
            arm(u,v,ex,ey,2,.86)
          }
        }
        arm(X,Y,endX,endY,3.2-.8*t,1)
      }
      x=X;y=Y
    }
    for(const args of twigs) leaf(...args)
  }
  function vine(idx) {
    const pendant=idx>=8 && idx<=10, mat=idx===16, light=idx===5
    const count=mat?168:idx===4?63:idx===5?41:idx===8?28:idx===9?13:18
    const mid=pendant?128:256
    const pal=light ? [[65,100,45],[165,186,72]]
      :idx===10 ? [[70,88,44],[150,155,65]]
      :idx===9 ? [[50,88,36],[123,149,62]]
      :[[34,68,44],[111,151,68]]
    const leaves=[]
    const branches=mat?9:pendant?1:5
    for(let j=0;j<branches;j++){
      let x=mid,y=511
      const lean=branches>1?j/(branches-1)-.5:.05
      const n=Math.ceil(count/branches)
      for(let i=0;i<n;i++) {
        const t=(i+1)/n
        const X=mid+lean*(mat?409:300)*Math.pow(t,.58)+sin(14*t+j*2)*r(6,21)
        const Y=503-(435-abs(lean)*(mat?60:245))*t
        stroke(x,y,X,Y,(1-t)*5+1.6,'#5c552d')
        const s=i%2?1:-1
        const l=(mat?56:pendant?51:68)*(1.19-.57*t)*r(.76,1.21)
        const a=-PI*.5+s*r(.38,1.77)
        const u=(x+X)*.5+cos(a)*l*r(.21,.85)
        const v=(y+Y)*.5+sin(a)*l*.55
        stroke((x+X)*.5,(y+Y)*.5,u,v,2,'#827236')
        const k=r(.02,.66)+t*.31
        leaves.push([u,v,a+r(-.5,.5),l,r(.56,1.14),idx===10?oval:lobed,blend(...pal,k),1,true])
        x=X;y=Y
      }
    }
    for(const args of leaves)leaf(...args)
  }
  function fern() {
    const fronds=[]
    for(let j=0;j<8;j++) {
      const dir=j/7*2-1
      let x=255,y=511
      const h=(420-abs(dir)*229)*r(.78,1.02)
      const out=dir*188
      for(let i=0;i<22;i++){
        const t=(i+1)/22, X=255+out*t, Y=511-h*(t+abs(dir)*.46*sin(t*PI))
        const a=Math.atan2(Y-y,X-x)
        stroke(x,y,X,Y,5-t*3.5,'#8b9a47')
        if(i>1) {
          const l=51*Math.pow(1-t,.53)+5
          for(let s of [-1,1])fronds.push([X,Y,a+s*r(.61,1.23),l,r(.81,1.27),willow,
            blend([39,86,47],[146,192,77],.22+.6*t+r(-.15,.18))])
        }
        x=X;y=Y
      }
    }
    for(const f of fronds)leaf(...f)
  }
  function grasses(oats) {
    const mid=oats?128:256, n=oats?24:77
    for(let j=0;j<n;j++) {
      const dry=roll()<.18
      const base=dry?[103,78,40]:[32,57,34]
      const tip=dry?[221,191,108]:blend([104,151,47],[205,214,105],roll())
      const x=mid+r(-.392,.392)*mid
      const f=r(-1,1)
      const reach=(1-(abs(x-mid)/mid)*.57)*f*mid*.97
      const Y=oats?r(225,399):r(24,275)+abs(f)*86
      const X=max(18,min(mid*2-18,x+reach))
      const k=r(.14,.63)
      const w=r(2.7,8.5)
      const H=512-Y
      const u=x+reach*k, v=Y+H*r(-.11,.38)
      const grad=ctx.createLinearGradient(x,512,X,Y)
      grad.addColorStop(0,rgb(base))
      grad.addColorStop(.64,rgb(tip,r(.49,.87)))
      grad.addColorStop(1,rgb(tip))
      ctx.beginPath()
      ctx.moveTo(x-w,512)
      ctx.quadraticCurveTo(u-.79*w,v,X,Y)
      ctx.quadraticCurveTo(u+.77*w,v,x+w,512)
      ctx.closePath()
      ctx.fillStyle=grad
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x,512)
      ctx.quadraticCurveTo(u,v,X,Y)
      ctx.strokeStyle='rgba(244,236,150,.23)'
      ctx.lineWidth=1.4
      ctx.stroke()
    }
    if(!oats)return
    for(let j=0;j<5;j++) {
      const x=128+r(-55,55), X=r(25,230), Y=r(27,208)
      const pinch=r(0,15)
      const point=t=>[x+(X-x)*t*t+pinch*Math.sin(t*PI),512+(Y-512)*t]
      let [u,v]=point(0)
      for(let i=1;i<=29;i++){
        const t=i/29,[U,V]=point(t)
        stroke(u,v,U,V,3.8-t*1.6,'#b0a05d')
        if(i>20) {
          for(let s of [-1,1]) {
            const a=Math.atan2(V-v,U-u)+s*(1-t)*r(1.9,4.2)
            const l=(1-t)*72+13
            stroke(u,v,u+cos(a)*l*1.65,v+sin(a)*l*1.65,1.5,'#ebd99c')
            disc(u+cos(a)*l*.6,v+sin(a)*l*.6,l*.42,3.5,rgb([232,213,142],r(.74,1.13)),a)
          }
        }
        u=U;v=V
      }
    }
  }
  function flowers(idx) {
    const violet=idx===14, herb=idx===15
    const n=herb?4:violet?2:3
    for(let j=0;j<n;j++) {
      const x=128+r(-41,41), X=57+142*(j/(n-1))+r(-11,11), Y=j? r(83,222):58
      const off=r(-26,26)
      let u=x,v=512
      for(let i=1;i<=18;i++) {
        const t=i/18
        const U=x+(X-x)*t+sin(t*PI)*off,V=512+(Y-512)*t
        stroke(u,v,U,V,6-3*t,'#83934a')
        if(!violet||i<=10) {
          const s=i%2?1:-1
          const a=-PI*.5+s*r(.49,1.56)
          const ll=(herb?78:55)*r(.48,1.15)*(1.15-t*.52)
          const c=blend([43,82,37],[134,184,69],t*.59+roll()*.42)
          leaf(u,v,a,ll,r(.62,1),herb?serrated:willow,c,1,herb)
        } else {
          for(let s of [-1,1]) {
            const a=-PI*.5+r(.61,1.45)*s
            const l=(1.2-t)*49
            const c=blend([117,92,181],[242,164,222],t*.61+r(-.26,.2))
            disc(U+cos(a)*l*.51,V+sin(a)*l*.49,l*.57,l*.31,rgb(c),a)
            disc(U+cos(a)*l*.84,V+sin(a)*l*.8,l*.2,l*.12,'#f7d5d2',a)
          }
        }
        u=U;v=V
      }
      if(idx===12){
        const h=r(.5,1)
        for(let i=0;i<11;i++){
          const a=PI*2/11*i
          disc(u+cos(a)*11,v+sin(a)*11*h,r(8,13),4.7,rgb([253,197,48],r(.89,1.21)),Math.atan2(sin(a)*h,cos(a)))
        }
        disc(u,v,7,7*h,'#9c5321')
        disc(u-1.5,v-2.5,5,4*h,'#df8c14')
      } else if(idx===13){
        for(let i=0;i<11;i++) {
          const a=PI*2/11*i, cx=u+cos(a)*r(12,39),cy=v+sin(a)*r(5,19)
          stroke(u,v+21,cx,cy,2.8,'#a9aa5f')
          for(let k=0;k<8;k++) {
            const b=k*2.4
            disc(cx+cos(b)*r(3,11),cy+sin(b)*r(2,7),r(3,5.5),r(3,5.4),rgb([251,248,219],r(.8,1.13)))
          }
        }
      }
    }
  }
  for(let i=0;i<tiles.length;i++) {
    const [x,y,w,h]=tiles[i]
    ctx.save()
    ctx.translate(x+4,y+4)
    ctx.scale((w-8)/w,(h-8)/h)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    if(i<=3 || i>=18) spray(i)
    else if(i===6) fern()
    else if(i===7 || i===11) grasses(i===11)
    else if(i>=12 && i<=15) flowers(i)
    else if(i===17){
      stroke(256,511,256,416,7,'#a5a159')
      leaf(256,420,-PI*.5,405,.79,lobed,[147,183,68],1,true)
    }
    else vine(i)
    ctx.restore()
  }
  const atlas=new THREE.CanvasTexture(page)
  atlas.colorSpace=THREE.SRGBColorSpace
  atlas.anisotropy=quality?2:1
  return atlas
}

// Mottled, splitting bark with pale blue-grey lichen. The noise is periodic at
// the seam so a branch can taper through several repeats without a hard join.
export function barkAtlas() {
  const page=canvas(512,512), ctx=page.getContext('2d')
  const im=ctx.createImageData(512,512), rng=random(2090)
  for(let j=0;j<512;j++)for(let i=0;i<512;i++) {
    const x=i*.25,y=j*.25
    const u=x+2.9*field(x,y*.2)+.89*field(x*4,y*.91)
    const wood=field(u*2,y*.34)+.61*field(u*4,y*.85)+.27*field(x*9,y*3)
    const crust=field(x*.28,y*.21)+.47*field(x*.93,y*1.1)+.29*field(x*3.4,y*2.1)
    const q=rng()-.5, b=1+.16*wood+.16*crust+.26*q
    const lichen=crust+q*.48>.83
    const k=(j*512+i)*4
    im.data[k]=b*(lichen?143:110)
    im.data[k+1]=b*(lichen?147:94)
    im.data[k+2]=b*(lichen?130:77)
    im.data[k+3]=255
  }
  ctx.putImageData(im,0,0)
  const bark=new THREE.CanvasTexture(page)
  bark.colorSpace=THREE.SRGBColorSpace
  bark.wrapS=bark.wrapT=THREE.RepeatWrapping
  bark.anisotropy=4
  return bark
}
