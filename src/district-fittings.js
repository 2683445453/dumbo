import {tint, ALL, UP, DOWN, FRONT, LEFT, RIGHT} from './district-shapes.js'
import {posterUV} from './district-paint.js'
import {tankLocations} from './plan.js'

const iron=0x303634, rust=0x654b3d, pipe=0x45433a, dark=0x272b29
const strap=0x494842, galvanized=0x928b77

export function airUnit(f,x,y) {
  const body=tint(0xc5baa3,f.random(.72,1.04))
  f.box(x,y,.109,.659,.425,.654,body)
  f.panel(f.work,x-.271,x+.272,y-.174,y+.158,.439,0x353933)
  for(let i=0;i<6;i++) f.box(x,y-.137+i*.051,.45,.539,.023,.03,tint(body,.68),FRONT|UP)
  f.box(x+.311,y-.092,.418,.034,.097,.046,0x785537,FRONT)
  f.beam([x-.272,y-.191,.386],[x-.263,y-.544,.017],.024,strap)
}

// Each escape consists of a narrow walkway, two end landings and a stairwell.
// The diagonal between floors remains open, so the steps read from below.
function escape(f,x,b,flip,pitch) {
  const w=4.68, d=1.466, left=x-w/2, right=x+w/2
  const near=.18, start=x-flip*1.62, end=x+flip*1.62
  const railing=0x363933
  function ladder(u,y0,y1,depth,step) {
    for(const s of [-1,1]) f.beam([u+s*.258,y0,depth],[u+s*.258,y1,depth],.042,iron)
    for(let v=y0+.092;v<y1-.033;v+=step) f.beam([u-.26,v,depth],[u+.26,v,depth],.029,railing)
  }
  for(let floor=1;floor<b.floors;floor++) {
    const y=4.96+(floor-1)*3.65
    const paint=tint(iron,f.random(.77,1.27))
    f.box(x,y-.063,d,w+.079,.135,.107,paint,ALL)
    f.box(x,y-.073,.731,w+.075,.143,.081,iron,ALL)
    f.box(x,y-.045,near,w+.043,.106,.123,paint,ALL)
    const grate=0x484942
    for(let k=0;k<17;k++) {
      const u=left+w*(k+.5)/17
      f.box(u,y-.02,.455,.143,.044,.537,grate,UP|DOWN)
    }
    for(const side of [-1,1]) {
      const u=x+side*w/2
      f.box(u-side*.341,y-.025,1.126,.692,.067,.713,paint,UP|DOWN)
      f.box(u,y-.044,.802,.089,.133,1.39,paint,ALL)
      const first=-f.width*.5+.58
      const anchor=first+Math.round((u-first)/pitch)*pitch
      const a=anchor*.55+u*.45
      f.box(anchor,y-1.038,.115,.176,.335,.164,paint)
      f.beam([u,y-.057,d-.11],[anchor,y-1.045,.142],.067,paint)
      f.beam([u,y-.065,.713],[a,y-.603,.688],.038,paint)
      for(const h of [.224,1.018]) f.beam([u,y+h,near],[u,y+h,d],.036,railing)
      for(let j=0;j<5;j++) {
        const z=near+j*.257
        f.beam([u,y,z],[u,y+1.026,z],.025,railing)
      }
    }
    for(const h of [.209,1.026]) {
      f.box(x,y+h,d,w+.082,h>.5?.059:.042,.056,railing,ALL)
    }
    for(let k=0;k<=24;k++) {
      const u=left+w*k/24
      f.beam([u,y,d],[u,y+1.047,d],k%6===0?.042:.022,k%7===1?rust:railing)
    }
    if(floor===b.floors-1) {
      // Return hoops over the parapet at the top.
      const u=x-.926*flip, z=.512, high=b.h+1.18
      ladder(u,y,high,z,.292)
      for (const s of [-1,1]) {
        const v=u+s*.258
        f.beam([v,high,z],[v,high+.18,z-.184],.044,iron)
        f.beam([v,high+.18,z-.184],[v,high+.18,-.358],.044,iron)
        f.beam([v,high+.18,-.358],[v,b.h,-.515],.044,iron)
      }
    } else {
      for(const z of [.784,1.363]) {
        f.beam([start,y-.078,z],[end,y+3.603,z],.091,paint,4,.46)
        f.beam([start,y+.978,z],[end,y+4.629,z],.035,paint)
        for (let j=0;j<=4;j++) {
          const u=start+(end-start)*j/4, h=y+3.65*j/4
          f.beam([u,h,z],[u,h+.991,z],.026,railing)
        }
      }
      const steps=16
      for(let j=1;j<steps;j++) {
        const u=start+(end-start)*j/steps, h=y+3.65*j/steps
        f.box(u,h-.031,1.07,.234,.049,.611,j%4===1?0x50453c:paint,UP|DOWN|LEFT|RIGHT)
      }
    }
  }
  const low=b.style===0?2.21:2.44
  ladder(start-flip*.32,low,5.92,d+.157,.279)
  for(const h of [4.91,5.928]) for(const s of [-1,1]) {
    f.beam([start-flip*.32+s*.257,h,d-.035],[start-flip*.32+s*.257,h,d+.171],.036,strap)
  }
}

export function fireStairs(f,b,which,pitch) {
  const at=(x,z)=>(x-f.x)*f.nz-(z-f.z)*f.nx
  if(which===0) {
    const target=[-1,9,-35,-25,undefined,-70,56,undefined][b.style]
    if(target!==undefined) escape(f,at(0,target),b,b.side,pitch)
  } else if (which===1) {
    if(b.style===3) escape(f,at(16,0),b,1,pitch)
    if(b.style===4) escape(f,at(-19,0),b,-1,pitch)
  } else if(which===2 && b.style===7) escape(f,at(21,0),b,-1,pitch)
}

function drain(f,u,top,wide) {
  const r=wide?.087:.058, pipeColor=wide?pipe:rust, z=wide?.304:.261
  const route=[
    [u,.259,.568],[u,.429,z],[u,4.148,z],[u,4.355,.419],
    [u,4.896,.419],[u,5.185,z],[u,top-.511,z],[u,top-.183,.429],[u,top+.364,.429],[u,top+.41,.053]
  ]
  for(let j=1;j<route.length;j++) {
    f.beam(route[j-1],route[j],r,pipeColor,7)
  }
  for(let y=.589;y<top-.636;y+=3.65) {
    const d=y>4.02 && y<5.08?.419:z
    f.beam([u,y-.067,d],[u,y+.067,d],r+.021,strap,7)
    f.box(u,y,.112,.096,.115,.35,iron,ALL)
  }
  if(wide) {
    const h=.486
    f.box(u,top-.057,.351,.279,h,.261,tint(rust,.83),ALL)
    f.box(u,top+.153,.351,.351,.066,.313,strap,ALL)
    f.beam([u,.253,.571],[u,.274,.551],r*.86,dark,7)
  }
}

function connection(f,u) {
  // Old service panel and galvanised risers.
  const housing=tint(0x918672,f.random(.59,1.1))
  f.box(u,1.467,.218,.441,.647,.31,housing)
  f.box(u,1.444,.379,.374,.537,.044,tint(housing,.77))
  f.box(u-.121,1.463,.41,.042,.069,.051,iron)
  f.box(u,1.792,.228,.479,.036,.358,pipe,ALL)
  for(let i=0;i<3;i++){
    const x=u+(i-1)*.106
    f.beam([x,.164,.264],[x,1.18,.264],.036,strap,5)
    f.beam([x,1.766,.253],[x,3.062+i*.072,.253],.024,iron)
    f.beam([x,3.062+i*.072,.253],[x-.245,3.306+i*.072,.253],.024,iron)
    f.beam([x-.245,3.306+i*.072,.253],[x-.344,3.449+i*.072,.009],.024,iron)
  }
}

function fabric(f,center,total,color,torn) {
  const n=21, w=total/n, h=3.41, lip=1.416
  const canvas=tint(color,.81), ivory=tint(0xbbaa85,.843)
  const edge=tint(canvas,.56)
  for(const sign of [-1,1]) {
    const u=center+sign*(total*.5-.087)
    f.beam([u,h-.916,.109],[u,h-.517,lip],.036,strap)
    f.beam([u,h+.045,.135],[u,h-.52,lip],.038,iron)
    f.beam([u,h-.549,.534],[u,h-.549,lip],.027,iron)
  }
  f.beam([center-total*.5,h-.539,lip],[center+total*.5,h-.539,lip],.042,strap)
  for(let i=0;i<n;i++) {
    const x0=center-total*.5+i*w, x1=x0+w
    const c=tint(i===2 || i===18 || i===4 || i===16?ivory:canvas,f.random(.81,1.12))
    const ruined=torn && (i===13 || i===12 || i===14)
    const sag=ruined?f.random(.15,.398):0
    const drop=ruined?f.random(.225,.486):.202+f.random(-.014,.014)
    const front=lip-(ruined?.24:0)
    const A=f.p(x0,h,.057), B=f.p(x1,h,.057)
    const C=f.p(x1,h-.48-sag,front), D=f.p(x0,h-.48-sag,front)
    f.work.quad(D,C,B,A,c)
    f.work.quad(A,B,C,D,tint(c,.45))
    const E=f.p(x0,h-.48-sag-drop,front+.021)
    const F=f.p(x1,h-.48-sag-drop,front+.021)
    f.work.quad(E,F,C,D,tint(c,.813))
    f.work.quad(D,C,F,E,edge)
  }
}

// Old enamel warehouse lights on curved iron stems, all extinguished.
function hood(f,x,y,reach,paint) {
  const rim=0x464744
  f.box(x,y-.04,.18,.141,.265,.24,rim)
  const path=[[.24,-.04],[.438,.135],[reach-.17,.158],[reach,.042],[reach,-.095]]
  for(let i=1;i<path.length;i++) {
    const [a,h]=path[i-1], [b,k]=path[i]
    f.beam([x,y+h,a],[x,y+k,b],.027,strap)
  }
  f.beam([x,y-.16,reach],[x,y-.085,reach],.068,paint,8)
  const bowl=(angle,rise,r)=>f.p(x+Math.sin(angle)*r,y+rise,reach+Math.cos(angle)*r)
  for(let j=0;j<9;j++) {
    const a=j*Math.PI*2/9, b=(j+1)*Math.PI*2/9
    const A=bowl(a,-.271,.239), B=bowl(b,-.271,.239)
    const C=bowl(b,-.148,.073), D=bowl(a,-.148,.073)
    f.work.quad(A,B,C,D,paint)
    f.work.quad(D,C,B,A,0xc2b59b)
    f.work.quad(A,B,bowl(b,-.25,.244),bowl(a,-.25,.244),rim)
  }
  f.box(x,y-.226,reach,.083,.131,.082,0xaa9e81,ALL)
}

function pasteUp(f,x,y,d,number,width,roll) {
  const p=(u,v)=>f.p(x+width*(u-v*roll),y+width*(v+u*roll),d)
  f.paint.quad(p(-.5,-.64),p(.5,-.64),p(.5,.64),p(-.5,.64),0xebdcbb,posterUV(number))
}

export function fitStreet(f,b,which,detail,style) {
  const side=b.style%2 ? 1:-1
  if(detail) {
    drain(f,f.width*.5-.338,b.h,true)
    if(which!==1 || b.style!==2) drain(f,-f.width*.5+.364,b.h,false)
    connection(f,side*(f.width*.5-.576-style.pitch))
    if(which!==2) {
      const bays=Math.round((f.width-1.16)/style.pitch)
      const j=side===1?2:2*Math.floor((bays-1.5)/2)
      const u=-f.width*.5+.58+j*style.pitch
      pasteUp(f,u-.009,1.694,.18,(b.style+which*3)%8,.268,.055)
      if((b.style+which)%3!==0) {
        pasteUp(f,u+.067,1.409,.187,(b.style+5)%8,.183,-.161)
        pasteUp(f,u-.031,2.254,.18,(b.style+6)%8,.216,-.079)
      }
    }
  } else if (which===2) drain(f,-f.width*.5+.36,b.h,false)
  if(which===0) {
    if (b.style===1 || b.style===2 || b.style===5 || b.style===7) {
      const c=-side*(f.width*.5-.58-style.pitch)
      fabric(f,c,style.pitch*2-.308,b.style===2?0x783e39:0x3c6256,b.style===1||b.style===5)
    }
    connection(f,-side*(f.width*.5-.583-style.pitch*3))
    const sign=-side*(f.width*.5-.58-style.pitch)
    for (const s of [-1,1]) hood(f,sign+s*style.pitch*.56,4.47,.815,0x35544c)
  } else if(which===1 && detail) {
    hood(f,side*(f.width*.5-.58-style.pitch*2.5),3.99,.667,0x685244)
  }
  if(which===1 && b.style===3) {
    const u=-f.width*.5+.58+2*style.pitch
    fabric(f,u,style.pitch*2-.264,0x455c52,false)
  }
}

// Brooklyn's rooftop reservoirs, hooped in iron around the cedar staves.
function waterTower(f,b) {
  const [a,c]=tankLocations[b.style]
  const x=a-f.x, z=c-f.z
  const frame=0x4e4741
  const base=b.h, floor=base+3.02, lip=floor+4.89
  const seam=0x514a42, roof=0x6d6960
  for(const sign of [-1,1]) {
    for (const other of [-1,1]) {
      const u=x+1.386*sign,v=z+1.386*other
      f.box(u,base+.164,v,.582,.335,.558,0x8c8070,ALL)
      f.box(u,base+.348,v,.416,.074,.419,iron,ALL)
      f.box(u,base+1.56,v,.229,2.42,.194,frame,ALL)
      f.beam([u,base+.407,v],[u,floor-.314,z-1.386*other],.074,frame,4,.72)
      f.beam([u,base+.436,v],[x-sign*1.386,floor-.314,v],.072,rust,4,.72)
    }
    f.box(x+1.386*sign,floor-.305,z,.211,.251,4.082,frame,ALL)
    f.box(x,floor-.125,z+1.386*sign,4.123,.222,.211,seam,ALL)
  }
  f.box(x,floor-.12,z,4.33,.131,4.29,0x756756,ALL)
  f.beam([x+.32,base,z+.2],[x+.32,floor,z+.2],.243,0x735039,10)
  f.beam([x+.32,base+.564,z+.2],[x+1.93,base+.564,z+.2],.174,0x745546,8)
  f.beam([x+1.93,base,z+.2],[x+1.93,base+.596,z+.2],.18,0x745546,8)
  const arc=(angle,y,r)=>[x+r*Math.sin(angle),y,z+r*Math.cos(angle)]
  function ring(y0,y1,r0,r1,col,N,variation=false) {
    for(let i=0;i<N;i++) {
      const l=i*2*Math.PI/N, r=(i+1)*2*Math.PI/N
      const A=f.p(...arc(l,y0,r0)),B=f.p(...arc(r,y0,r0))
      const C=f.p(...arc(r,y1,r1)),D=f.p(...arc(l,y1,r1))
      const base=variation?tint(col,f.random(.58,1.31)):col
      const shell=variation?f.wood:f.work
      const uv=variation?[0,2,1,2,1,3,0,3]:undefined
      shell.quad(A,B,C,D,variation?tint(base,.49):base,uv,base)
    }
  }
  ring(floor-.045,floor-.045,.006,2.15,0x453931,28)
  ring(floor-.046,lip,2.16,2.16,0x9c7050,68,true)
  for(const y of [0,.19,.482,.859,1.405,2.195,3.149,4.061,4.714]) {
    ring(floor+y,floor+y+.053,2.191,2.191,0x363835,40)
    f.box(x+.325,floor+y+.031,z+2.157,.161,.074,.082,0x4c4a3e,ALL)
  }
  ring(lip-.046,lip+.09,2.326,2.326,seam,30)
  ring(lip-.046,lip-.046,2.14,2.326,0x373c38,30)
  ring(lip+.088,lip+1.187,2.326,.129,roof,30)
  for(let i=0;i<15;i++) {
    const angle=Math.PI*2*i/15
    f.beam(arc(angle,lip+.103,2.323),arc(angle,lip+1.203,.108),.025,0x51493d)
  }
  ring(lip+1.142,lip+1.378,.175,.161,strap,12)
  ring(lip+1.378,lip+1.466,.215,.003,galvanized,12)
  for(const sign of [-1,1]) {
    const u=x+sign*.271
    f.beam([u,base+.634,z+2.469],[u,lip+.646,z+2.469],.046,iron)
    f.beam([u,lip+.646,z+2.469],[u,lip+.722,z+2.321],.046,iron)
    f.beam([u,lip+.722,z+2.321],[u,lip+.722,z+1.694],.043,iron)
    f.beam([u,lip+.722,z+1.694],[u,lip+.386,z+1.694],.043,iron)
    for(let y=2.94;y<7.9;y+=1.55) f.beam([u,base+y,z+2.139],[u,base+y,z+2.462],.036,iron)
  }
  for(let y=.824;y<8.413;y+=.306) f.beam([x-.27,base+y,z+2.469],[x+.27,base+y,z+2.469],.031,iron)
}

function hoistHouse(f,b,x,z) {
  const brick=tint(0xe6cab9,.86)
  const y=b.h
  f.block(f.brick,x,y+1.573,z,4.36,3.142,5.372,brick,ALL)
  f.box(x,y+3.201,z,4.675,.194,5.64,0x7b7669,ALL)
  f.box(x,y+3.339,z,4.57,.111,5.53,0x544f43,ALL)
  f.box(x+.481,y+1.209,z+2.705,1.347,2.398,.118,iron)
  f.box(x+.481,y+1.19,z+2.771,1.221,2.315,.061,0x68756b)
  f.box(x+.945,y+1.144,z+2.83,.173,.04,.085,0x705d45)
  f.box(x+.481,y+.114,z+2.927,1.532,.215,.631,0x858075,ALL)
  f.box(x+.481,y+2.502,z+2.941,1.735,.087,.619,0x73715d,ALL)
  f.panel(f.work,x-1.748,x-.871,y+1.338,y+1.979,z+2.703,0x232729)
  for(let k=0;k<5;k++) f.box(x-1.311,y+1.391+.12*k,z+2.719,.902,.065,.094,galvanized)
  f.block(f.brick,x+.816,y+3.798,z-1.641,.956,1.405,.883,brick,ALL)
  f.box(x+.816,y+4.546,z-1.641,1.063,.095,.999,0x99907d,ALL)
  for(let d of [-1,1]) {
    const u=x+.816+d*.244
    f.beam([u,y+4.572,z-1.641],[u,y+5.076,z-1.641],.179,0x82604b,8)
    f.beam([u,y+4.973,z-1.641],[u,y+5.064,z-1.641],.203,0x98684e,8)
    f.box(u,y+5.075,z-1.641,.261,.011,.261,0x342a28,UP)
  }
}

function fans(f,b,x,z) {
  const h=b.h
  const body=tint(0x9b9b86,f.random(.8,1.2))
  f.box(x,h+.184,z,2.277,.384,4.65,0x514c46,ALL)
  f.box(x,h+.833,z,2.054,1.12,4.52,body,ALL)
  f.box(x,h+1.43,z,2.18,.124,4.639,0x706f65,ALL)
  for(let sign of [-1,1]) {
    const v=z+sign*1.101
    const y=h+1.498
    f.box(x,y,v,1.77,.023,1.76,0x4c4b45,ALL)
    f.beam([x,y,v],[x,y+.076,v],.791,0x343a36,14)
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8, c=(i+1)*Math.PI/8
      const p=(theta,r)=>f.p(x+r*Math.sin(theta),y+.078,v+r*Math.cos(theta))
      f.work.quad(p(a,.782),p(c,.782),p(c,.01),p(a,.01),0x252724)
      f.work.quad(p(a,.79),p(c,.79),p(c,.729),p(a,.729),0x6e7063)
    }
    for(let j=-5;j<=5;j++) {
      const length=2*Math.sqrt(.79*.79-(j*.121)**2)
      f.box(x+j*.121,y+.095,v,.032,.028,length,galvanized,UP|LEFT|RIGHT)
    }
    f.box(x,h+.871,z+sign*2.285,1.72,.724,.082,0x393934,ALL)
    for(let j=0;j<6;j++) f.box(x,h+.565+j*.119,z+sign*2.328,1.747,.066,.054,tint(body,.74),ALL)
  }
  for(let j=0;j<4;j++) {
    const u=x+.672-j*.335
    f.beam([u,h+.38,z-2.296],[u,h+.097,z-2.781],.071,pipe)
    f.beam([u,h+.097,z-2.781],[u,h+.097,z-3.329],.071,pipe)
    f.box(u,h+.089,z-3.254,.23,.181,.28,strap,ALL)
  }
}

function skylight(f,x,z,h) {
  f.box(x,h+.282,z,2.617,.551,5.68,0x574d3f,ALL)
  const eave=h+.559, peak=h+1.262
  for(let sign of [-1,1]) {
    const u=x+sign*1.32
    const lost=f.random()<.417?Math.floor(f.random(0,6)):-1
    for(let i=0;i<6;i++) {
      const start=z-2.82+i*.94, end=start+.94
      const a=sign>0?end:start, b=sign>0?start:end
      const A=f.p(x,peak,a), B=f.p(u,eave,a)
      const C=f.p(u,eave,b), D=f.p(x,peak,b)
      if (i===lost) {
        f.work.quad(A,B,C,D,0x202626)
        f.work.quad(A,f.p(u,eave+.365,a),f.p(u,eave+.365,b),D,0x617171)
        f.beam([u,eave+.365,a],[u,eave+.365,b],.042,iron)
      } else f.work.quad(A,B,C,D,tint(0x536263,f.random(.27,.91)))
      f.beam([x,peak+.032,start],[u,eave+.034,start],.045,strap)
    }
    f.beam([x,peak+.032,z+2.82],[u,eave+.034,z+2.82],.045,strap)
    f.beam([u,eave,z-2.82],[u,eave,z+2.82],.054,strap)
    const v=z+sign*2.824
    f.work.quad(f.p(x-sign*1.326,eave-.018,v),f.p(x+sign*1.326,eave-.018,v),
      f.p(x+sign*.003,peak,v),f.p(x-sign*.003,peak,v),0x655d4f)
  }
  f.beam([x,peak,z-2.844],[x,peak,z+2.844],.074,pipe)
}

function antenna(f,x,z,h,tilt) {
  const steel=0x69685c, y=h+3.384
  const u=x+tilt
  f.box(x,h+.085,z,.592,.172,.51,0x44463c,ALL)
  f.beam([x,h,z],[u,y,z],.057,steel,6)
  for (const s of [-1,1]) {
    f.beam([x+s*.603,h,z+.42],[x+tilt*.246,h+.824,z],.032,pipe)
    f.beam([u,y-.071,z],[u+s*.652,y+.423,z-.29],.018,0x867663)
  }
  f.beam([u-1.11,y,z],[u+1.11,y,z],.035,strap)
  for(let i=0;i<8;i++) {
    const p=u-1.071+i*.302,r=.752-i*.067
    f.beam([p,y+.026,z-r],[p,y+.026,z+r],.019,galvanized)
  }
  f.beam([u,y-.692,z],[u+.249,y-.44,z-.427],.022,iron)
  f.beam([u+.249,y-.44,z-.427],[u+.419,y,z-.563],.021,iron)
}

export function addRoof(f,b,membrane) {
  const {side,h,style}=b
  if(tankLocations[style]) waterTower(f,b)
  const z=style%3===1?2.9:-1.35
  hoistHouse(f,b,side*6.842,z)
  const condenser=style===2?5.15:6.66
  fans(f,b,side*condenser,8.98)
  // Draw the membrane in local metres. Its material knows where standing
  // seams and equipment collect rain, fine gravel and wind-borne spores.
  const w=12.455,t=(b.near-b.far-.087)*.5
  membrane.quad(f.p(-w,h,t),f.p(w,h,t),f.p(w,h,-t),f.p(-w,h,-t),
    [t,condenser,z+2],[-w,t,w,t,w,-t,-w,-t])
  skylight(f,-side*.41,3.826,h)
  skylight(f,-side*.41,-5.354,h)
  if(!tankLocations[style]) {
    fans(f,b,-side*6.889,-5.244)
    skylight(f,-side*6.965,4.751,h)
  }
  if(style!==0 && style!==5) antenna(f,side*5.447,z-.638,h+3.386,f.random(-.63,.448))
  // Raised seams of the tar membrane and a conduit leading to the lift shed.
  for(let i=-9;i<=9;i+=3) {
    const len=f.random(.54,.964)*(b.near-b.far-.53)
    f.box(i*1.205,h+.008,f.random(-.41,.41)*(2*t-len),.034,.019,len,0x4a4840,UP|LEFT|RIGHT)
  }
  for(let i=0;i<3;i++) {
    const u=side*(8.21+i*.224), v=8.571+i*.29
    f.beam([u,h+.092,z+2.4],[u,h+.092,v],.068,0x7a7363,5)
    f.beam([u,h+.092,v],[side*(condenser+1.026),h+.092,v],.068,0x7a7363,5)
  }
  for(let i=0;i<3;i++) {
    const u=side*7.82+i*.697, v=-9.12
    const cap=h+f.random(1.92,3.664)
    f.box(u,h+.084,v,.522,.177,.525,strap)
    f.beam([u,h,v],[u,cap,v],.162,0x878174,10)
    f.beam([u,cap-.163,v],[u,cap,v],.238,0x645f56,10)
    f.box(u,cap+.047,v,.494,.093,.489,galvanized,ALL)
  }
}
