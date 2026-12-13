import * as T from 'three'
import {Forms,picture,random,weathered,v} from './forms.js'
import {lamps} from './plan.js'

const steel=0x50544b,rust=0x714936,alloy=0x828373,wire=0x282e2b,black=0x1d231f,ochre=0xd89221
const faces=[
  ['Washington','St'],['Water','St'],['Front','St'],['Plymouth','St'],['Adams','St'],['York','St']
]
const label=(index)=>{
  const y=index<6?index*192:1152+(index-6)*240
  return [.003,1-(y+(index<6?190:237))/2048,.493,(index<6?188:234)/2048]
}
function print(){
  const rnd=random(314115)
  return picture(2048,2048,(g,w,h)=>{
    function plate(x,y,w,h,bg,ink,r=12){
      g.fillStyle=bg;g.fillRect(x,y,w,h)
      g.strokeStyle=ink;g.lineWidth=8
      g.beginPath();g.roundRect(x+9,y+9,w-18,h-18,r);g.stroke()
    }
    const cream='#e8e5d2',green='#1c654e',black='#1d2422'
    g.textBaseline='middle'
    faces.forEach(([name,suffix],i)=>{
      const y=192*i
      plate(0,y,1024,192,green,cream)
      g.fillStyle=cream
      g.textAlign='left'
      g.font='bold 160px Arial';g.fillText(name,41,y+106,806)
      g.font='bold 99px Arial';g.fillText(suffix,879,y+76,121)
    })
    for(let j=0;j<2;j++){
      const y=1152+240*j
      plate(0,y,1024,240,black,cream)
      g.fillStyle=cream
      g.beginPath()
      for(const [x,h] of [[52,44],[781,44],[781,22],[981,120],[781,218],[781,196],[52,196]])
        g.lineTo(j?1024-x:x,y+h)
      g.fill()
      g.fillStyle=black;g.textAlign='center';g.font='900 143px Arial'
      g.fillText('ONE WAY',j?605:415,y+133,663)
    }
    plate(0,1632,1024,240,'#932d22',cream)
    g.fillStyle=cream;g.font='bold 136px Arial';g.fillText('NO STANDING',512,1756,926)
    g.save()
    g.translate(1536,512)
    g.fillStyle='#b4321d';g.strokeStyle=cream;g.lineWidth=33
    g.beginPath()
    for(let j=0;j<8;j++){
      const a=(j+.5)*Math.PI/4
      g.lineTo(514*Math.sin(a),514*Math.cos(a))
    }
    g.closePath();g.fill();g.stroke()
    g.font='bold 355px Arial';g.fillStyle=cream;g.fillText('STOP',0,25,854)
    g.restore()
    plate(1024,1024,744,998,'#e1dcc6',black,24)
    g.fillStyle=black;g.font='bold 130px Arial';g.fillText('CITY',1396,1126)
    g.font='bold 111px Arial';g.fillText('SPEED LIMIT',1396,1263,649)
    g.font='bold 457px Arial';g.fillText('25',1396,1548)
    g.font='bold 89px Arial';g.fillText('UNLESS OTHERWISE',1396,1836,620);g.fillText('POSTED',1396,1932)
    g.globalCompositeOperation='source-atop'
    for(let j=0;j<36000;j++){
      const x=rnd()*w,y=rnd()*h
      g.fillStyle=rnd()>.34?'#45321e58':'#d4c9a330'
      g.fillRect(x,y,rnd()**5*17+1,rnd()**4*21+1)
    }
  })
}

function rope(g,s,e,sag,r,n=17,c=wire,side=0){
  const pts=[]
  for(let j=0;j<=n;j++){
    const t=j/n,f=4*t*(1-t)
    pts.push([s[0]*(1-t)+e[0]*t+side*f,s[1]*(1-t)+e[1]*t-sag*f,s[2]*(1-t)+e[2]*t])
  }
  g.chain(c,pts,r,4)
}
function fixtures(g,signs,ivy){
  function board(x,y,z,w,h,ang,index,tilt=0){
    const rot=[-.013,ang,tilt]
    g.box(alloy,x,y,z,w+.017,h+.016,.047,rot)
    signs.panel(0xffffff,x+Math.sin(ang)*.027,y,z+Math.cos(ang)*.027,w,h,rot,label(index))
  }
  function lights(x,y,z,ang){
    g.frame(x,y,z,[0,ang,.058],()=>{
      g.round(ochre,0,0,0,.46,1.23,.395,.076)
      g.round(0x4c4834,0,0,.189,.444,1.181,.057,.025)
      for(let i=0;i<3;i++){
        const b=.379-i*.379
        g.cyl(black,0,b,.238,.166,.139,.176,14,[Math.PI/2,0,0])
        g.ball([0x793020,0x89622a,0x234b40][i],0,b,.319,.145,.145,.042,0,12)
        for(let j=0;j<9;j++){
          const a=(j-4)*.35
          g.box(0x484237,.181*Math.sin(a),b+.181*Math.cos(a),.356,.078,.015,.276,[.014,0,-a])
        }
      }
      g.cyl(iron,0,.73,0,.05,.23)
    })
  }
  const iron=0x3a403b
  for(const [i,[x,z]] of lamps.entries()){
    const dir=-Math.sign(x),hero=i===0,lean=hero?.061:((i*27)%8-3)*.012
    const broken=i===3
    const H=broken?5.4:8.43
    g.frame(x,.12,z,[0,0,lean],()=>signs.frame(x,.12,z,[0,0,lean],()=>{
      g.cyl(steel,0,.13,0,.271,.3,.246,8)
      g.cyl(iron,0,.56,0,.219,.83,.163,10)
      g.cyl(alloy,0,.995,0,.199,.065,.189,10)
      g.cyl(steel,0,H*.5,0,.127,H,.071,12)
      for(const y of [1.26,2.03,3.14,3.77,4.13,5.91,H-.46])
        g.cyl(alloy,0,y,0,.133-.0044*y,.061,.133-.0044*y)
      for(let j=0;j<6;j++){
        const a=j*1.047
        g.cyl(rust,.22*Math.cos(a),.291,.22*Math.sin(a),.032,.068,.032,6)
      }
      if(!broken){
        const arc=[[0,H-.09,0],[.5*dir,H+.6,0],[1.23*dir,H+1.061,0],[2.28*dir,H+1.261,0],[3.05*dir,H+1.246,0]]
        g.chain(alloy,arc,.066,8)
        g.rod(steel,[0,H-1.09,0],[1.73*dir,H+1.16,0],.044)
        g.ball(steel,3.293*dir,H+1.237,0,.556,.153,.265)
        g.ball(0xdad0ab,3.406*dir,H+1.176,0,.389,.155,.233)
        g.rod(steel,[3.2*dir,H+1.30,0],[3.2*dir,H+1.43,0],.064)
        rope(g,[0,H-.9,.075],[2.2*dir,H+1.24,.04],.42,.016,9)
      }
      if(hero||i===2||i===5){
        const mast=3.94*dir
        g.rod(steel,[0,5.56,0],[mast,5.56,0],.093,.064)
        g.rod(iron,[0,6.93,0],[mast,5.56,0],.041)
        g.cyl(iron,0,5.59,0,.156,.29)
        for(let j=0;j<3;j++)g.rod(alloy,[(j+.5)*dir,5.56,0],[(j+1.07)*dir,6.93-1.37*(j+1.07)/3.94,0],.021)
        rope(g,[0,5.98,.09],[mast,5.61,.04],.46,.023)
        lights(mast,4.74,0,i===5?3.09:-.113)
        if(hero){
          board(-.28,4.179,.189,1.916,.373,-.267,0,-.046)
          board(-.164,3.741,-.068,1.463,.36,.732,1,.041)
          board(-.081,3.21,.206,1.252,.312,-.246,6,.027)
          g.box(ochre,-.21,2.54,.053,.532,.559,.312,[0,-.285,0])
          g.box(black,-.259,2.54,.224,.471,.479,.051,[0,-.285,0])
          g.box(iron,-.29,2.837,.231,.598,.042,.319,[0,-.285,0])
          rope(g,[0,5.8,-.08],[dir*2.69,5.59,0],.635,.019)
          rope(g,[dir*2.62,5.57,.02],[dir*2.73,4.41,-.16],.322,.016,8,wire,.134)
        }else board(.01,3.446,.159,1.531,.31,-.3,i===2?2:5)
      }else if(i===1){
        const a=.31
        const shape=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,Math.PI/8,'ZXY'))
        g.frame(.057,2.468,.147,[0,a,-.032],()=>g.cyl(alloy,0,0,0,.537,.051,.537,8,shape))
        signs.panel(0xffffff,.068,2.468,.178,1.025,1.025,[.0,a,-.032],[.501,.501,.498,.498])
        board(.071,3.291,.164,1.361,.322,.164,7)
        board(-.018,3.763,.131,1.499,.331,-1.11,1)
      }else if(i===4||i===6){
        g.box(0xc3bfb0,0,2.67,.137,.772,1.04,.049)
        signs.panel(0xffffff,0,2.67,.17,.772,1.04,0,[.5,.011,.363,.487])
      }else{
        board(.07,2.57,.12,1.156,.287,.22,8,-.15)
        g.chain(wire,[[0,H,0],[.19,H+.19,.225],[.33,H-.14,.42],[.42,H-.74,.68],[.26,H-.89,.85]],.028)
      }
    }))
    const path=[]
    for(let j=0;j<18;j++){
      const a=.93*j,t=j/17*(hero?3.13:2.4)
      path.push([x+Math.sin(a)*.197-lean*t,t+.164,z+Math.cos(a)*.196])
    }
    ivy.trail(path,.113)
    if(hero){
      ivy.trail([[x-.24,3.31,z+.21],[x-.41,3.54,z+.128],[x-.36,4.271,z+.33],[x-.64,4.533,z+.209],[x-.99,4.41,z+.18],[x-1.29,4.38,z+.075],[x-1.46,3.88,z+.024]],.09)
      ivy.trail([[x-.39,5.734,z],[x-1.34,5.736,z],[x-1.657,5.423,z],[x-1.84,4.979,z]],.106)
    }
  }
  // Successive swags follow the side of the street. A severed lead ends
  // above the intersection instead of cutting across the bridge silhouette.
  for(let i=0;i<3;i++){
    const t=i*.155,h=7.814+t
    rope(g,[10.18,h+1.,18],[7.077,h,-4.55],.91+i*.17,.022,16,wire,-.39)
    rope(g,[7.077,h,-4.55],[10.172,h+.84,-19.17],.945+i*.206,.022,16,wire,-.78)
    rope(g,[-10.16,h-.51,14],[-7.36,h,-19.7],1.557+t,.021,19,wire,.76)
    rope(g,[-7.36,h,-19.7],[-10.195,h+.8,-37.7],1.58+t,.018)
    rope(g,[7.19,h,-43.9],[7.95,h+1.1,-59.96],1.21+t,.017)
  }
  rope(g,[10.1,11.17,-19.5],[7.041,7.99,-4.55],2.277,.027)
  rope(g,[-10.22,16.78,3.25],[7.08,8.278,-4.55],1.94,.023)
  rope(g,[-10.22,16.9,3.24],[7.08,8.22,-4.55],2.45,.014)
}
function hydrant(g,x,z,turn){
  const red=0xa8331e
  g.frame(x,.16,z,[0,turn,.065],()=>{
    g.cyl(black,0,.058,0,.225,.081,.223)
    g.cyl(red,0,.446,0,.156,.757,.153)
    g.cyl(red,0,.775,0,.201,.084,.206)
    g.cyl(steel,0,.84,0,.201,.046,.201)
    g.ball(red,0,.859,0,.189,.154,.189)
    g.cyl(alloy,0,1.021,0,.063,.089,.063,6)
    for(let j=0;j<10;j++)g.cyl(alloy,.174*Math.sin(j*.628),.88,.174*Math.cos(j*.628),.02,.036,.02,5)
    for(const s of [-1,1]){
      g.cyl(red,s*.168,.623,0,.099,.225,.099,10,[0,0,Math.PI/2])
      g.cyl(ironColor,s*.27,.624,0,.122,.036,.122,10,[0,0,Math.PI/2])
      g.cyl(alloy,s*.304,.624,0,.049,.06,.049,6,[0,0,Math.PI/2])
    }
    g.cyl(red,0,.466,.153,.126,.169,.126,12,[Math.PI/2,0,0])
    g.cyl(ironColor,0,.466,.253,.141,.06,.141,12,[Math.PI/2,0,0])
    g.cyl(alloy,0,.466,.292,.059,.057,.059,6,[Math.PI/2,0,0])
    rope(g,[0,.45,.279],[.311,.64,0],.233,.011,9)
  })
}
const ironColor=0x494237
function bicycle(g,x,z,turn){
  g.frame(x,.167,z,[0,turn,-.16],()=>{
    for(const s of [-1,1]){
      const d=.57*s
      g.ring(0x1c201d,0,.36,d,.342,.024,[0,Math.PI/2,0],26)
      g.ring(alloy,0,.36,d,.317,.008,[0,Math.PI/2,0],23)
      for(let j=0;j<18;j++)g.rod(steel,[0,.36,d],[0,.36+.316*Math.sin(j*.349),d+.316*Math.cos(j*.349)],.003,.003,3)
      g.rod(ironColor,[-.07,.36,d],[.07,.36,d],.043)
      g.chain(0x596862,[[s*.046,.36,-.57],[s*.019,.312,-.03],[s*.025,.867,-.18],[s*.046,.36,-.57]],.014)
      g.rod(rust,[s*.056,.36,.57],[s*.029,.84,.35],.022)
    }
    g.chain(0x668080,[[0,.317,-.034],[0,.7,.4],[0,.84,.35],[0,.899,-.18],[0,.316,-.03]],.022)
    g.ball(black,0,.918,-.185,.083,.041,.147)
    g.rod(steel,[0,.82,.355],[0,1.054,.30],.021)
    g.chain(alloy,[[-.3,.994,.169],[-.265,1.08,.323],[.264,1.08,.323],[.301,.994,.169]],.02)
    g.ring(rust,.041,.321,-.032,.121,.015,[0,Math.PI/2,0])
    g.rod(steel,[.105,.18,-.079],[-.105,.46,.035],.015)
    g.box(ironColor,.14,.18,-.079,.128,.031,.059)
  })
}

export function street(scene,u,ivy){
  const g=new Forms(),signs=new Forms()
  fixtures(g,signs,ivy)
  hydrant(g,7.591,-1.548,-.62)
  hydrant(g,-7.741,-21.165,.84)
  hydrant(g,7.613,-35.367,-.907)
  bicycle(g,7.113,-4.44,.179)
  bicycle(g,-9.431,-23.32,-.1)
  g.mesh(scene,weathered(u.gust.value,.29,.68,.884))
  signs.mesh(scene,new T.MeshLambertMaterial({vertexColors:true,map:print(),alphaTest:.42}),false)
}
