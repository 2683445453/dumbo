import * as T from 'three'
import {Forms,random,weathered,picture,field} from './forms.js'
import {meadow} from './botany-field.js'

// Loose fragments gather where roots have prised individual setts from the
// road. The alpha plane of the ecology map is a ground-contact mask.
function sunken(eco){
  const {data,width,height}=eco.image
  return (x,z,rx,rz,weight)=>{
    const i=(x+32)*8-.5,j=(z+120)*8-.5
    const hx=rx*8,hz=rz*8
    for(let b=Math.max(0,Math.floor(j-hz));b<=Math.min(height-1,j+hz);b++){
      for(let a=Math.max(0,Math.floor(i-hx));a<=Math.min(width-1,i+hx);a++){
        const k=(a+b*width)*4+3
        const r=((a-i)/hx)**2+((b-j)/hz)**2
        if(r<1)data[k]=Math.round(data[k]*(1-weight*(1-r)**2))
      }
    }
  }
}

function piece(rng){
  // Eight sided pieces, bevelled and broken at different corners.
  const lo=[],hi=[],rim=[]
  const pts=[[-.5,-.24],[-.39,-.5],[.32,-.5],[.5,-.38],[.5,.31],[.33,.5],[-.32,.5],[-.5,.34]]
  for(const [x,z] of pts){
    const k=.79+rng()*.26
    lo.push([x*k,-.5,z*k])
    hi.push([x*k,.23+rng()*.14,z*k])
    rim.push([x*k*.86,.39+rng()*.12,z*k*.84])
  }
  const pos=[]
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    for(const [a,b] of [[lo,hi],[hi,rim]])pos.push(...a[i],...b[i],...b[j],...b[j],...a[j],...a[i])
    pos.push(...rim[i],0,.49,0,...rim[j])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  return g
}

function papers(){
  const rng=random(721)
  return picture(512,512,(c,w,h)=>{
    c.fillStyle='#c3b793';c.fillRect(0,0,w,h)
    c.fillStyle='#32342d'
    c.font='bold 54px Georgia';c.fillText('The Brooklyn Daily',18,58,475)
    c.fillRect(18,70,475,5)
    c.font='bold 22px Georgia';c.fillText('EAST RIVER FERRY  /  FINAL SAILING',22,104,456)
    c.fillRect(18,119,475,2)
    c.fillStyle='#666655';c.fillRect(18,130,303,144)
    c.fillStyle='#93917b';c.fillRect(18,130,303,68)
    c.fillStyle='#464b40'
    for(let i=0;i<38;i++){
      const z=rng()**2*40+13
      c.fillRect(18+rng()*288,201-z,7+rng()*9,z)
    }
    c.fillRect(25,153,267,7)
    c.fillRect(207,136,14,91)
    c.fillRect(241,136,12,80)
    for(let i=0;i<104;i++)c.fillRect(18+rng()*271,207+rng()*65,3+rng()*26,.5+rng()*2)
    c.fillStyle='#32342d'
    for(let x=18;x<460;x+=157){
      for(let y=x<330?292:135;y<497;y+=8){
        for(let i=0;i<8;i++)c.fillRect(x+i*18,y,5+rng()*12,2.5+rng()*2)
      }
    }
    c.globalAlpha=.25
    for(let i=0;i<80;i++){
      const x=rng()*w,y=rng()*h,r=rng()**2*80+2
      const g=c.createRadialGradient(x,y,.01,x,y,r)
      g.addColorStop(0,'#4f381c');g.addColorStop(1,'rgba(83,51,20,0)')
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
    }
  })
}

function foliage(){
  const rng=random(7278)
  return picture(512,256,c=>{
    for(let i=0;i<2;i++){
      c.save();c.translate(128+i*256,127)
      const fill=c.createLinearGradient(-106,0,114,0)
      fill.addColorStop(0,'#85825a');fill.addColorStop(.5,'#fcf2c9');fill.addColorStop(1,'#c7ac75')
      c.fillStyle=fill
      c.beginPath();c.moveTo(0,82)
      for(const side of [-1,1]){
        c.save();c.scale(side,1)
        const pts=i===0?[[32,58],[40,70],[35,49],[101,34],[91,21],[113,-10],[84,-9],[76,-25],[45,-4],[66,-75],[48,-70],[32,-52],[0,-111]]:[[35,69],[68,42],[74,9],[62,-32],[45,-60],[0,-112]]
        if(side<0)for(const [x,y] of pts)c.lineTo(x,y)
        else for(const [x,y] of pts.reverse())c.lineTo(x,y)
        c.restore()
      }
      c.closePath();c.fill()
      c.strokeStyle='#907246';c.lineJoin='round'
      c.lineWidth=5;c.beginPath();c.moveTo(8,121);c.quadraticCurveTo(-12,56,1,-102);c.stroke()
      c.lineWidth=2
      for(const side of [-1,1])for(let k=0;k<6;k++){
        c.beginPath()
        c.moveTo(-2,64-k*23);c.lineTo(side*(k<4?58:28),16-k*22)
        c.stroke()
      }
      c.globalAlpha=.21;c.fillStyle='#604821'
      for(let k=0;k<64;k++){
        c.beginPath();c.arc(rng()*84-42,rng()*92-51,1+rng()*7,0,6.284);c.fill()
      }
      c.restore()
    }
  })
}

export function scatterRoad(scene,u,eco){
  const rng=random(23972),pit=sunken(eco)
  const stones=new Forms(),leaves=new Forms(),print=new Forms()
  const jitter=radius=>(rng()*2-1)*radius
  const pick=list=>list[Math.floor(rng()*list.length)]
  const pieces=Array.from({length:6},()=>piece(rng))
  const chips=[0x625d52,0x807d72,0x52473d,0x817765,0x979285,0x595955]
  const clinker=[0x745242,0x93533b,0x723921,0x814b2b,0x8b5c42]
  const palette=[0x967038,0x965e22,0xb17b24,0xb08d35,0xd19a3d,0x998631,0x79652e,0x847836,0x7f863d]
  const chaff=new T.IcosahedronGeometry(.54)
  const leaf=(x,z)=>{
    const s=.069+rng()*.119
    leaves.panel(pick(palette),x,.009+rng()*.006,z,s,s*(1+rng()*.2),[-1.54+jitter(.056),rng()*6.28,0],[rng()>.46?.5:0,0,.5,1])
    pit(x,z,.157,.178,.29)
  }
  const fragment=(x,z,s,c)=>{
    const roll=jitter(.34)
    stones.add(s>.091?pick(pieces):chaff,c,x,.057*s,z,s,s*(.36+rng()*.34),s*(.42+rng()*.35),
      [jitter(.34),rng()*6.28,roll],null,.65)
    pit(x,z,s*.96+.11,s*.84+.11,.65)
  }
  const groups=[
    [-2.84,3.69,1],[2.86,3.01,1],[3.65,7.28,0],[-2.41,9.78,0],
    [-3.94,13.32,1],[1.79,15.72,1],[1.29,-7.8,0],[-4.11,-6.92,1],
    [4.32,-14.05,0],[-3.41,-27.13,1],[-4.86,-48.07,1],[1.75,-41.72,0],
    [4.92,-32.06,1],[2.9,-72.5,0],[-2.15,-65.28,1],[-3.78,28.85,0],
    [11.83,-12.51,1],[-9.69,-9.14,0],[5.14,-106.38,0],[-1.37,-96.33,0]
  ]
  for(const [x,z,brick] of groups){
    pit(x,z,1.18,1.27,.62)
    for(let k=0;k<6;k++){
      const px=x+jitter(.56),pz=z+jitter(.52)
      fragment(px,pz,.113+rng()*.235,pick(brick&&rng()<.55?clinker:chips))
    }
    for(let k=0;k<28;k++){
      const radius=.24+1.54*rng()**2
      fragment(x+jitter(radius),z+jitter(radius),.019+rng()*.069,pick(chips))
    }
    for(let k=0;k<15;k++)leaf(x+jitter(1.34),z+jitter(1.43))
  }
  for(let i=0;i<104;i++){
    const z=43-rng()*153
    const x=(rng()<.51?-1:1)*(1.53+rng()*4.18)
    if(meadow(x,z)>.66)continue
    for(let k=0;k<14;k++){
      const px=x+jitter(1.07),pz=z+jitter(1.63)
      if(rng()>.37)leaf(px,pz)
      else fragment(px,pz,.021+rng()*.057,pick(chips))
    }
    const bend=jitter(.45)
    for(let j=-4;j<=6;j++){
      const px=x+j*.074+bend*j*.068,pz=z+field(x+j*.15,z)*.38
      pit(px,pz,.23,.188,.19)
    }
  }
  // A little waterlogged newsprint, folded at the spine, left along the route.
  for(const [x,z,angle] of [[2.79,5.8,.62],[-3.49,7.2,-.75],[-1.57,17.93,1.84],[5.21,-9.16,-.52],
    [-4.02,-16.62,-1.2],[2.53,-33,.24],[-16,-51,.48],[-2.76,-69.02,1.86],[1.21,-102,-2.1]]){
    print.frame(x,0,z,angle,()=>{
      const k=.007+rng()*.016
      const at=(a,b)=>[a*.39-.195,.007+k*Math.abs(2*a-1)+b*k*.64,.25-.5*b+.023*a]
      print.quad(0xa59175,at(0,0),at(.51,0),at(.51,1),at(0,1),[0,0,.51,1])
      print.quad(0xaf9e86,at(.51,0),at(1,0),at(1,1),at(.51,1),[.51,0,.49,1])
    })
    pit(x,z,.4,.43,.72)
    for(let i=0;i<5;i++)leaf(x+jitter(.43),z+jitter(.36))
  }
  const lambert=map=>new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.38})
  stones.mesh(scene,weathered(u.gust.value,0,.91,.89),true,true).name='Displaced setts and brick fragments'
  leaves.mesh(scene,lambert(foliage()),false,true).name='Plane tree litter'
  print.mesh(scene,lambert(papers()),false,true).name='The last edition'
  eco.needsUpdate=true
}
