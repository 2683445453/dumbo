import {districtMaterials} from './district-materials.js'
import {mason,Elevation,Surface,tint,FRONT,LEFT,RIGHT,UP,DOWN,BACK,ALL} from './district-shapes.js'
import {labelUV,shopMark} from './district-paint.js'
import {addRoof,fitStreet,fireStairs,airUnit} from './district-fittings.js'

const brownstone=0x916951, iron=0x303a39, steel=0x454742
// Each row describes a former tenant's bay width, glazing, arches, masonry and coping.
const fronts=[
  [3.26,.70,.36,0xffddd3,0x9c8871,0x415452],
  [2.93,.64,.28,0xebc5b1,0x867462,0x283d3b],
  [3.05,.66,.42,0xefdbcb,0xbaa184,0x713931],
  [3.54,.76,.09,0xdcb194,0xbba585,0x3b4b46],
  [3.72,.78,.10,0xffe1ca,0xa19881,0x4b5d54],
  [2.88,.63,.33,0xdab5aa,0x978270,0x7f6240],
  [3.28,.69,.32,0xfbe7d1,0x957861,0x436056],
  [3.62,.73,.05,0xd3a99c,0x997d63,0x633e36]
]

function paneSeed(f) {
  return (Math.floor(f.random()*2048)+.5)/2048
}

function inset(f,l,r,b,t,d,shade) {
  const p=(x,y,z)=>f.p(x,y,z), inset=tint(shade,.58)
  f.brick.quad(p(l,b,0),p(l,b,d),p(l,t,d),p(l,t,0),inset)
  f.brick.quad(p(r,b,d),p(r,b,0),p(r,t,0),p(r,t,d),inset)
}

function sash(f,x,w,base,style,detail) {
  const {pitch,ratio,shade,stone,rise,tall}=style
  const brick=f.brick, masonry=tint(shade,f.random(.91,1.05))
  const b=base+.51, y=base+3.11+(tall?.08:0)
  const arch=rise>.14 ? rise : 0, spring=y-arch
  const width=pitch*ratio, a=x-width/2, z=x+width/2
  const lo=x-w/2, hi=x+w/2, ceil=base+3.65
  const gap=-.211
  const p=(u,v,d)=>f.p(u,v,d)
  // The returns and arch soffit close a real recess, including at grazing angles.
  f.panel(brick,lo,a,base,ceil,0,masonry)
  f.panel(brick,z,hi,base,ceil,0,masonry)
  f.panel(brick,a,z,base,b,0,masonry,undefined,tint(masonry,.59))
  inset(f,a,z,b,spring,gap,shade)
  const band=arch?tint(shade,1.16):tint(stone,.94)
  const sections=arch?(detail?8:4):1
  const lintelDepth=arch?.058:.115
  const header=detail?(arch?.264:.216):.15
  const point=i=>{
    const k=i/sections
    return [a+width*k,spring+4*k*(1-k)*arch]
  }
  for(let i=0;i<sections;i++) {
    const [left,h0]=point(i), [right,h1]=point(i+1)
    const A=p(left,h0,0),B=p(right,h1,0)
    brick.quad(A,B,p(right,ceil,0),p(left,ceil,0),masonry)
    const T=p(left,h0,lintelDepth),R=p(right,h1,lintelDepth)
    const E=p(left,h0+header,lintelDepth),F=p(right,h1+header,lintelDepth)
    const reveal=arch ? brick : f.work
    const u0=(left-a)/3.02, u1=(right-a)/3.02
    if (detail || !arch) {
      reveal.quad(T,R,F,E,band,[0,u0,0,u1,.069,u1,.069,u0])
      reveal.quad(E,F,p(right,h1+header,0),p(left,h0+header,0),band)
    }
    reveal.quad(detail || !arch ? R:B, detail || !arch ? T:A,
      p(left,h0,gap),p(right,h1,gap),tint(band,.50))
    if (detail && arch) {
      f.work.quad(p(left,h0-.057,gap+.006),p(right,h1-.057,gap+.006),
        p(right,h1,gap+.006),p(left,h0,gap+.006),iron)
    }
  }
  if (detail || !arch) {
    // Jamb extensions close the ends of the soldier-course band.
    const s=arch?.088:.132
    f.block(arch?brick:f.work,a-s/2,spring+header/2,lintelDepth*.5,
      s,header,lintelDepth,band,FRONT|UP|DOWN|LEFT)
    f.block(arch?brick:f.work,z+s/2,spring+header/2,lintelDepth*.5,
      s,header,lintelDepth,band,FRONT|UP|DOWN|RIGHT)
  }
  f.panel(f.glass,a,z,b,y,gap,[width,y-b,1+paneSeed(f)])
  f.box(x,b-.069,-.013,width+.248,.154,.468,stone)
  if(!detail) return
  if (arch && tall) f.box(x,y+.112,.07,.196,.316,.146,stone)
  if (width>1.82) {
    f.box(x,b+(y-b)*.5,gap+.02,.062,y-b,.055,iron,FRONT|LEFT|RIGHT)
  }
  f.box(x,(y+b)*.5,gap+.022,width,.067,.063,iron,FRONT|UP|DOWN)
  if (f.random()<.079) {
    airUnit(f,x+width*.194,b+.269)
  } else if(f.random()<.064) {
    // Planks over the broken opening, cut to slightly unequal lengths.
    for(let j=0;j<(f.random()<.55?2:3);j++) {
      const h=b+.41+j*.36
      f.beam([a-.07,h,.048],[z+.06,h+f.random(-.22,.47),.048],.057,
        tint(0x886e54,f.random(.61,1.15)),4,3.27,true,f.wood)
    }
  }
}

function shop(f,style,index,count,detail,hasEntrance,service) {
  const {pitch,stone,shade,doors}=style
  const c=pitch*(index-(count-1)*.5)
  const w=pitch*(service?.83:.77), b=.14, top=3.50
  const l=c-w/2, r=c+w/2
  const darker=tint(shade,.78), gap=service?-.139:-.262
  f.panel(f.brick,c-pitch/2,l,-.2,4.8,0,darker)
  f.panel(f.brick,r,c+pitch/2,-.2,4.8,0,darker)
  f.panel(f.brick,l,r,top,4.8,0,darker)
  f.panel(f.work,l,r,-.2,b,0,brownstone)
  inset(f,l,r,b,top,gap,shade)
  f.box(c,top+.070,-.047,w+.239,.161,.496,stone)
  f.box(c,b+.015,-.035,w+.19,.135,.51,tint(stone,.72))
  if (!service && !hasEntrance) {
    f.box(c,b+.296,-.055,w,.542,.453,doors)
    f.box(c,b+.575,.04,w+.088,.075,.326,stone)
  }
  const bottom=(!service && !hasEntrance)?b+.594:b
  f.panel(f.glass,l,r,bottom,top,gap,[w,top-bottom,(service?3:2)+paneSeed(f)])
  if (!detail) return
  const surround=service?tint(steel,.84):doors
  for(const x of [l+.034,r-.034]) f.box(x,(b+top)/2,gap+.064,.10,top-b,.166,surround,7)
  if(!service) {
    f.box(c,2.72,gap+.061,w,.129,.143,surround)
    f.box(c,1.48,gap+.083,.122,2.60,.163,surround)
    if(hasEntrance) {
      f.box(c,.368,gap+.025,w,.366,.146,surround)
      f.box(c,1.24,gap+.074,w,.081,.155,surround)
      for(let s of [-1,1]) {
        f.box(c+s*.121,1.32,gap+.189,.042,.379,.041,0x847960,ALL)
        for(const t of [-1,1]) f.box(c+s*.121,1.32+t*.177,gap+.139,.05,.035,.099,0x71644e,ALL)
      }
    } else if (f.random()<.48) {
      const n=f.random()<.55?5:3
      for(let j=0;j<n;j++) {
        const y=.98+.313*j
        f.beam([l-.104,y,.099],[r+.099,y+f.random(-.195,.475),.099],.061,
          tint(0x96816b,f.random(.61,1.23)),4,3.12,true,f.wood)
      }
      if(f.random()<.68) f.beam([l,.86,.181],[r,2.81,.181],.053,0x705845,4,2.59,true,f.wood)
    }
  } else {
    f.box(c,3.356,.038,w+.226,.285,.367,0x51534b)
    f.box(c,.235,gap+.058,w,.113,.129,steel)
    f.box(c,.377,gap+.086,.41,.039,.089,iron)
    if (f.random()<.45) {
      f.box(c,1.631,gap+.035,w*.64,.25,.041,0xc9bd9e)
      f.panel(f.paint,c-w*.285,c+w*.285,1.549,1.718,gap+.059,0x7d251c,labelUV(f.random()<.6?8:9))
    }
  }
}

function cornices(f,style,h,close) {
  const {stone,shade}=style, full=f.width
  const belt=(y,height,d,color,brick=false)=>{
    f.block(brick?f.brick:f.work,0,y,d/2-.005,full+(f.nz===0?-.014:d*2-.019),height,d,color)
  }
  belt(4.487,.217,.245,tint(stone,.76))
  belt(4.71,.183,.316,stone)
  if (close) {
    belt(4.984,.107,.12,tint(stone,.94))
    belt(h-3.66,.116,.183,tint(shade,1.04),true)
    belt(h-3.474,.088,.113,tint(shade,.72),true)
    belt(h-.361,.094,.181,stone)
    belt(h-.222,.115,.131,tint(stone,.75))
    const N=Math.floor(full/.508)
    for(let i=0;i<N;i++) {
      const x=full*((i+.5)/N-.5)
      f.box(x,h-.071,.108,.248,.204,.265,tint(stone,.835),FRONT|DOWN|LEFT|RIGHT)
    }
  }
  belt(h+.112,.162,.336,tint(stone,.96))
  // The masonry parapet also faces in toward the accessible roof.
  f.block(f.brick,0,h+.259,-.073,full-.01,.659,.318,tint(shade,.83),FRONT|LEFT|RIGHT|BACK)
  f.box(0,h+.594,-.035,full+(f.nz===0?-.021:.426),.122,.576,stone,ALL)
}

function front(batches,b,which) {
  const {near,far,side,inner,style:id,h,floors}=b
  const x=side*(inner+12.5), z=(near+far)/2, long=near-far
  const [cx,cz,nx,nz,span]=[
    [inner*side,z,-side,0,long], [x,near,0,1,25], [x,far,0,-1,25], [(inner+25)*side,z,side,0,long]
  ][which]
  const f=new Elevation(batches,cx,cz,nx,nz,span,117+id*719+which*352)
  const [spacing,ratio,rise,shade,stone,doors]=fronts[id%fronts.length]
  const count=Math.round((span-1.16)/spacing), pitch=(span-1.16)/count
  const tall=id===0 || id===2 || id===5
  const style={pitch,ratio,shade,stone,rise,tall,doors}
  const detail=which===0 || (which===1 && id<6) || (which===2 && id<4)
  const ad=which===1 && id===2
  const edge=span/2-.29
  for(let sign of [-1,1]) {
    f.panel(f.brick,sign*edge-.29,sign*edge+.29,-.19,h,0,shade)
    f.block(f.brick,sign*(span/2-.365),h/2,.057,.637,h+.04,.135,tint(shade,.98))
    f.box(sign*(span/2-.365),.53,.105,.668,.821,.198,tint(stone,.86))
    if(detail) {
      f.box(sign*(span/2-.365),1.003,.136,.701,.125,.23,stone)
      f.box(sign*(span/2-.365),4.248,.14,.724,.246,.233,stone)
    }
  }
  for(let j=0;j<count;j++) {
    const x=pitch*(j-(count-1)/2)
    const entry=j===Math.floor(count*.41) || j===count-2
    const service=!entry && (f.random()<.42 || (which===3 && j%3===0))
    shop(f,style,j,count,detail,entry,service)
    for(let k=0;k<floors-1;k++) {
      const base=4.8+k*3.65
      if(ad && j>=count-3 && k<3) {
        f.panel(f.brick,x-pitch/2,x+pitch/2,base,base+3.65,0,shade)
      } else {
        sash(f,x,pitch,base,style,detail)
      }
    }
    if(j>0 && (j%2===0 || id===3 || id===4)) {
      const u=x-pitch*.5, hi=ad && j>count-3 ? 15.75:4.785
      f.block(f.brick,u,(hi+h)/2,.048,.345,h-hi,.136,tint(shade,.97))
      f.box(u,2.355,.067,.365,4.251,.214,tint(stone,.79),7)
      if(detail) {
        f.box(u,.585,.108,.517,.874,.241,stone)
        f.box(u,4.281,.097,.472,.233,.29,tint(stone,.83))
        f.box(u,4.158,.089,.398,.077,.226,tint(stone,.87))
        f.box(u,h-.446,.093,.492,.249,.228,stone)
      }
    }
  }
  if (ad) {
    const width=2.155*pitch, c=(count-2.382)*pitch*.5
    f.panel(f.paint,c-width/2,c+width/2,5.993,14.997,.027,0xf8e3c2,labelUV(-1))
  }
  if(which===0 || (which===1 && (id===3 || id===5))) {
    const shopCount=2
    const j=which===0 ? (side===-1?count-2:0) : (side===-1?count-3:1)
    const center=(j+shopCount*.5-count*.5)*pitch, w=pitch*shopCount-.097
    f.box(center,3.948,.128,w,.674,.213,tint(doors,.85))
    f.box(center,4.295,.116,w+.158,.073,.33,tint(stone,.83))
    f.box(center,3.597,.103,w+.136,.064,.298,tint(doors,1.13))
    f.panel(f.paint,center-w*.446,center+w*.446,3.659,4.235,.241,shopMark(id),labelUV(id%8))
  }
  cornices(f,style,h,detail)
  fitStreet(f,b,which,detail,style)
  fireStairs(f,b,which,pitch)
}

export function addDistrict(scene,blocks) {
  const materials=districtMaterials()
  const membrane=new Surface('roof')
  for(const b of blocks) {
    const batches=mason()
    for(let j=0;j<4;j++) front(batches,b,j)
    const roof=new Elevation(batches,b.side*(b.inner+12.5),(b.near+b.far)/2,0,1,25,b.style*1277+9345)
    roof.box(0,b.h/2-.087,0,24.435,b.h+.084,b.near-b.far-.565,0x554c42,ALL)
    addRoof(roof,b,membrane)
    batches.install(scene,materials,'Washington St · Block '+(b.style+1))
  }
  membrane.finish(scene,materials.tar,'Tar, lichen and ponded rain',false)
}
