import * as T from 'three'
import {Forms,random,weathered,picture} from './forms.js'
import {regions} from './botany-atlas.js'

// A stopped clock above a former printing house. The view back across
// the district reads the hands against the pale unlit milk glass.
function dial(){
  return picture(512,512,(c,w,h)=>{
    const r=random(8413)
    c.translate(256,256)
    const disc=(radius,fill)=>{
      c.fillStyle=fill;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill()
    }
    disc(253,'#333736');disc(233,'#ae9765')
    disc(225,'#3e453a');disc(218,'#eae1c2')
    disc(170,'#473d2a');disc(165,'#d7ceaf')
    disc(145,'#ac997a');disc(141,'#f4eacd')
    for(let i=0;i<60;i++){
      c.save();c.rotate(Math.PI*i/30)
      const major=i%5===0
      c.fillStyle=major?'#222a2c':'#635841'
      c.fillRect(major?-9:-3,-216,major?18:6,major?42:13)
      if(major)c.fillRect(-1.9,-161,3.8,136)
      c.restore()
    }
    for(let i=0;i<160;i++){
      c.fillStyle='rgba(48,45,29,.07)'
      c.beginPath();c.arc(r()*440-220,r()*440-220,1+r()*18,0,6.283);c.fill()
    }
    for(const [a,len] of [[.99,128],[-1.04,194]]){
      c.save();c.rotate(a);c.fillStyle='#1a201f'
      c.beginPath();c.moveTo(-7,53);c.lineTo(-12,5);c.lineTo(-7,-len*.7)
      c.lineTo(-15,-len*.76);c.lineTo(0,-len);c.lineTo(15,-len*.76)
      c.lineTo(7,-len*.7);c.lineTo(12,5);c.lineTo(7,53);c.closePath();c.fill();c.restore()
    }
    disc(21,'#25221a');disc(11,'#baa580')
  })
}
function belfry(hard,faces,x,y,z){
  const stone=0xa49a83,coping=0x716b58,bronze=0x45574f
  hard.frame(x,y,z,0,()=>{
    hard.box(stone,0,4.03,0,14.93,8.24,14.93)
    for(const s of [-1,1])for(const t of [-1,1]){
      hard.box(coping,s*7.05,4.42,t*7.05,1.58,8.9,1.58)
      hard.box(stone,s*7.05,8.91,t*7.05,1.97,.72,1.97)
      hard.cyl(bronze,s*7.05,9.41,t*7.05,.78,.71,.18,5)
    }
    hard.box(coping,0,8.04,0,16.1,.41,16.1)
    hard.box(stone,0,8.37,0,16.6,.29,16.6)
    hard.box(bronze,0,8.62,0,16.97,.25,16.97)
    for(let i=0;i<4;i++){
      hard.frame(0,0,0,i*Math.PI*.5,()=>{
        hard.ring(coping,0,4.1,7.52,3.97,.24,0,32,5)
        for(const s of [-1,1]){
          hard.box(coping,s*5.55,4.23,7.55,.91,6.99,.69)
          hard.box(0x393b32,s*5.55,4.1,7.96,.54,4.44,.18)
        }
      })
      faces.frame(x,y,z,i*Math.PI*.5,()=>faces.panel(0xffffff,0,4.1,7.62,8.23,8.23))
    }
    hard.cyl(bronze,0,9.73,0,10.3,2.12,7.1,4,.7854)
    hard.cyl(0x393d31,0,11,0,6.91,.57,6.91,4,.7854)
    hard.box(0x66604a,0,11.67,0,3.72,1.38,3.72)
    hard.cyl(bronze,0,13.48,0,2.98,2.55,.46,4,.7854)
    hard.cyl(0x443524,0,16.74,0,.126,4.93,.08,6)
    hard.ball(coping,0,15.16,0,.38)
  })
}
export function cornices(scene,atlas,u){
  const rng=random(260301),hard=new Forms(),green=new Forms(),faces=new Forms()
  const jitter=a=>(rng()*2-1)*a
  const color=()=>[0xb8c775,0xc5ce88,0xa5be7f,0x9dc096,0xceda9d,0xb9cd7d,0xdee1af][rng()*7|0]
  const metal=0x514e42
  // Vines take hold in split seams. Their heaviest foliage sits on the
  // coping while smaller, isolated runners hang several floors below it.
  function garden(len,depth,rise){
    const cx=jitter(len*.35),reach=Math.min(22,rise*.91)
    const width=Math.min(len*.42,4+rng()*7)
    const drop=reach*(.26+rng()*.67)
    const top=depth*.5
    for(let i=0;i<13;i++){
      const j=jitter(.5),x=cx+width*j
      const h=1.5+rng()*3.2
      const angle=jitter(1.2)
      green.panel(color(),x,h*.38,top+1+jitter(.89),h*1.4,h,[jitter(.55),angle,jitter(.85)],regions[rng()<.43?19:16])
      if(i%2)continue
      const dy=Math.max(h*.79,(1-Math.abs(j))*drop*(.58+rng()))
      const yaw=jitter(.54)
      const count=Math.ceil(dy/3.55)
      let prev=x
      for(let k=0;k<count;k++){
        const t=k/count
        const height=dy/count
        const dx=prev+jitter(.48)
        const w=(.57+width*.23)*(1.29-.81*t)
        const iz=top+.53+jitter(.16)
        const iy=1.-height*(k+.45)
        green.panel(color(),dx,iy,iz,w*1.72,height*1.73,[jitter(.17),yaw+jitter(.34),Math.PI+jitter(.27)],regions[rng()<.45?16:4])
        if(k===count-1||rng()>.6)green.panel(color(),dx,iy-height*.89,iz+.35,1+w*.63,height*1.64,
          [jitter(.11),yaw+jitter(.56),Math.PI+jitter(.17)],regions[rng()<.41?10:8])
        prev=dx
      }
    }
  }
  function grow(x,y,z,w,d,rise,top,clock){
    if(clock&&top)belfry(hard,faces,x,y,z)
    const closest=Math.abs(x)<107&&z<108
    const intensity=(closest?.79:.39)*(top?1:.74)
    for(let k=0;k<4;k++){
      const width=k%2?d:w,depth=k%2?w:d
      if(rng()<intensity)green.frame(x,y,z,k*Math.PI/2,()=>garden(width,depth,rise))
      if(!closest)continue
      hard.frame(x,y,z,k*Math.PI/2,()=>{
        const sp=depth*.5
        hard.box(0x736553,0,-.42,sp+.12,width+.27,.24,.53)
        hard.box(0x938675,0,.48,sp+.25,width+.97,.18,.36)
        if(top){
          // The interrupted steel guard rails leave glimpses of the deck.
          for(let k=1;k<=9;k++){
            const px=(.5-k/10)*width
            if(rng()<.22)continue
            hard.box(metal,px,1.04,sp,.077,1.21,.083)
            hard.box(metal,px,1.69,sp,width*.1,.063,.061)
          }
        }
        if(rng()<.64){
          const x0=width*jitter(.36),drift=jitter(.27)
          hard.bar(0x49483d,[x0,.6,sp+.58],[x0+drift,-rise+.47,sp+.53],.21)
          for(let j=1;j<rise;j+=3.45)hard.box(metal,x0+j*drift/rise,-j,sp+.49,.4,.13,.53)
        }
        if(rise>13&&rng()>.43){
          const x0=width*jitter(.27)
          const len=3+rng()*4
          for(let j=5.7;j<rise-1;j+=3.45){
            if(rng()<.18)continue
            hard.box(0x595449,x0,-j,sp+.88,len,.19,1.81)
            hard.box(metal,x0,1.03-j,sp+1.73,len,.1,.07)
            for(let i=0;i<8;i++)hard.box(metal,x0+(i/7-.5)*len,.5-j,sp+1.73,.065,1,.06)
          }
        }
      })
    }
    if(!top||clock)return
    hard.frame(x,y,z,0,()=>{
      for(let i=0;i<6;i++){
        const px=jitter(w*.42),pz=jitter(d*.42)
        const h=.71+rng()*1.59
        hard.box(0x49473a,px,h*.5,pz,1.32,h,1.6)
        hard.box(0x8b8878,px,h,pz,1.54,.17,1.79)
        hard.cyl(0x26291f,px,h+.13,pz,.52,.11,.46,7)
      }
      if(closest&&rng()>.44){
        const pipe=0x595046
        const px=jitter(w*.23)
        hard.box(pipe,px,4.6,0,.13,9.2,.13)
        for(let k=0;k<4;k++)hard.box(pipe,px,7+k*.61,0,3.2-k*.48,.08,.08)
        hard.bar(pipe,[px-3,.32,0],[px,6.7,0],.095)
      }
    })
  }
  function build(){
    const material=new T.MeshLambertMaterial({map:atlas,vertexColors:true,alphaTest:.26,side:T.DoubleSide})
    green.mesh(scene,material,true,true).name='Rooftop gardens'
    faces.mesh(scene,new T.MeshLambertMaterial({map:dial(),alphaTest:.4}),true,true).name='Stopped clock'
    hard.mesh(scene,weathered(u.gust.value,.21,.75,.55),true,true).name='Roof parapets and printing house'
  }
  return {grow,build}
}
