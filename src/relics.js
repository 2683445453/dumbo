import * as T from 'three'
import {Forms,picture,random,weathered,v,smooth} from './forms.js'
import {cars} from './plan.js'

function cabDecals(){
  return picture(1024,1024,(g,w,h)=>{
    g.textAlign='center';g.textBaseline='middle'
    g.fillStyle='#171d1c'
    g.font='900 192px Arial';g.fillText('TAXI',254,134,470)
    g.fillStyle='#d3a64d';g.fillRect(513,0,511,255)
    g.fillStyle='#2b3437';g.fillRect(513,0,511,54)
    g.font='bold 39px Arial';g.fillStyle='#d0aa5e';g.fillText('N E W   Y O R K',767,28)
    g.fillStyle='#292d2d';g.font='bold 124px Arial';g.fillText('8F•3527',768,144,474)
    g.font='bold 26px Arial';g.fillText('EMPIRE STATE',768,230)
    g.fillStyle='#1c211e'
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)if((i+j)%2===0)g.fillRect(i*64,256+j*64,64,64)
    g.textAlign='center'
    g.font='900 151px Arial';g.fillText('NYC',230,510,400)
    g.beginPath();g.arc(612,506,108,0,2*Math.PI);g.fill()
    g.globalCompositeOperation='destination-out';g.font='900 185px Arial';g.fillText('T',612,518)
    g.globalCompositeOperation='source-over'
    g.font='bold 48px Arial';g.fillText('METERED   FARE',386,660,690)
    g.strokeStyle='#cddad080';g.lineWidth=1.3
    const rng=random(1992),x=417,y=858
    for(let i=0;i<23;i++){
      const a=i*.27,l=.2+rng()*.91
      let old=null
      g.beginPath();g.moveTo(x,y)
      for(let j=0;j<10;j++){
        const u=x+Math.cos(a)*j*53*l+rng()*11
        const v=y+Math.sin(a)*j*12*l+rng()*14
        g.lineTo(u,v)
        if(old&&rng()<.38){g.lineTo(old[0]+Math.sin(a)*j*14,old[1]+Math.cos(a)*j*4);g.moveTo(u,v)}
        old=[u,v]
      }
      g.stroke()
    }
  })
}

const tyre=0x252421,iron=0x373b35,trim=0x8b9081,black=0x171d1b,shine=0xd4c7ae
const axles=[-1.63,1.63]
// A continuous pressed-steel shell. Cutouts for the axles are part of its
// cross sections, so the fenders have a smooth rolled edge even at street level.
function coach(wide=1){
  const pos=[],uv=[],idx=[],n=88
  for(let i=0;i<=n;i++){
    const z=(i/n-.5)*5.02,az=Math.abs(z)
    const taper=smooth(2.16,2.54,az)
    const crown=.984-.098*taper-.028*smooth(1.,2.54,az)+.023*z
    const half=wide*(1.-.117*taper-.025*smooth(1.68,2.4,az))
    const arch=Math.sqrt(Math.max(0,.408**2-(az-1.63)**2))+.23
    const drop=Math.max(.19,arch),flank=drop+.52*(crown-drop)
    const profile=[[.835,drop+.034],[.905,drop],[.963,drop+.046],[.976,flank],[.98,crown-.162],[.972,crown-.07],
      [.93,crown-.018],[.87,crown+.018],[.72,crown-.006],[.20,crown+.013],[0,crown+.021]]
    profile.push(...profile.slice(0,-1).reverse().map(([x,y])=>[-x,y]))
    const count=profile.length
    for(let j=0;j<count;j++){
      const [x,y]=profile[j]
      pos.push(x*half,y,z);uv.push(x,z)
      const k=i*count+j
      if(i&&j)idx.push(k-count-1,k-count,k,k-count-1,k,k-1)
    }
    if(i===0||i===n){
      for(let j=1;j<count-1;j++){
        const k=i*count
        if(i===n)idx.push(k,k+j,k+j+1)
        else idx.push(k,k+j+1,k+j)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function skin(noise,glass=false){
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:glass?46:22,specular:glass?0x555f53:0x524941})
  m.customProgramCacheKey=()=>glass?'cabGlass':'cabPaint'
  m.onBeforeCompile=s=>{
    s.uniforms.patina={value:noise}
    s.vertexShader='varying vec3 panelPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelPos=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 panelPos;uniform sampler2D patina;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 steelUV=vec2(panelPos.x*.68-panelPos.z*.54,panelPos.y+.28*panelPos.z+.39*panelPos.x);
      vec4 gr=texture2D(patina,steelUV*.104);
      vec4 spots=texture2D(patina,steelUV*.86);
      vec4 drip=texture2D(patina,steelUV*vec2(1.4,.25));
      float dirt=1.-smoothstep(.034,.81,panelPos.y+gr.b*.15-.18);
      float chip=smoothstep(.51,.722,
        gr.r*.32+gr.b*.29+drip.g*.11+spots.a*.28+spots.r*.25+dirt*.29-.13);
      float moss=smoothstep(.605,.866,gr.g*.41+spots.b*.27+gr.a*.39+.106*drip.r);
      diffuseColor.rgb*=.98+(gr.b-.5)*.29+(drip.a-.5)*.22+(spots.a-.5)*.36;
      ${glass?`
        diffuseColor.rgb+=vec3(.056,.060,.049)*smoothstep(.41,.8,gr.a*.64+.21*spots.g+.28*drip.r);
      `:`
        vec3 corrosion=mix(vec3(.218,.069,.021),vec3(.038,.022,.013),spots.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,corrosion,chip);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.072,.085,.016)*(.36+spots.a),moss);
      `}
      diffuseColor.rgb*=1.-.54*dirt;
    `)
    .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-panelPos);
      vec3 N=transpose(mat3(viewMatrix))*normal;
      vec3 R=reflect(-eye,N);
      float edge=pow(1.-max(dot(eye,N),0.),3.);
      vec3 sky=mix(vec3(.034,.053,.04),vec3(.49,.65,.76),smoothstep(.025,.91,R.y+gr.a*.21));
      sky*=.66+.37*texture2D(patina,R.xy*.48+.2*panelPos.xz).b;
      float hide=(.95-.55*chip-.34*moss);
      outgoingLight+=sky*max(0.,hide)*${glass?'(.244+edge*.48)':'(.061+edge*.21)'};
      #include <opaque_fragment>
    `)
  }
  return m
}
function wheel(g,x,z,hero,flat){
  const s=Math.sign(x)
  const rot=[0,Math.PI/2,0],across=[0,0,Math.PI/2]
  const n=hero?22:12
  g.cyl(tyre,x,.298,z,.333,.226,.333,n,across)
  g.cyl(0x524f46,x+s*.114,.298,z,.214,.021,.214,n,across)
  g.ring(0x30322f,x+s*.078,.298,z,.264,.068,rot,n,hero?8:5)
  g.ring(trim,x+s*.129,.298,z,.193,.013,rot,n)
  if(hero){
    if(!flat)g.ball(0xbab39a,x+s*.141,.298,z,.039,.132,.132,0,14)
    for(let k=0;k<10;k++){
      const a=6.283*k/10
      g.ball(black,x+s*.127,.298+.152*Math.sin(a),z+.152*Math.cos(a),.012,.031,.014,[0,0,a],5)
      if(k%2===0)g.cyl(0x968364,x+s*.159,.298+.089*Math.sin(a),z+.089*Math.cos(a),.022,.044,.022,5,across)
    }
  }
}

export function addRelics(scene,u,ivy){
  const metal=new Forms(),paint=new Forms(),windows=new Forms(),decals=new Forms()
  const body=coach(),rng=random(6815)
  for(const [j,car] of cars.entries()){
    const {x,z,yaw,type}=car
    const hero=type==='cab',long=type==='wagon'||type==='van',van=type==='van'
    const color=[0xf2a119,0x4c7771,0x995139,0xc1b594,0x6c8e91,0xaa7b53][j]
    const lean=hero?-.035:(rng()-.5)*.083
    const rotation=[-.013+rng()*.022,yaw,lean]
    const make=fn=>{
      const all=[metal,paint,windows,decals]
      function scope(k){
        if(k===all.length)return ivy.frame(x,0,z,rotation,fn)
        all[k].frame(x,0,z,rotation,()=>scope(k+1))
      }
      scope(0)
    }
    make(()=>{
      const roof=van?2.29:long?1.72:1.542,rear=long?-2.266:-1.115
      const base=van?.94:.956,front=van?.67:.471
      paint.add(body,color)
      metal.box(black,0,.37,0,1.62,.35,4.76)
      metal.box(0x292522,0,.8,-.067,1.75,.299,3.08)
      paint.round(color,0,roof,(front+rear)/2,1.601,.127,front-rear+.17,.062)
      metal.box(iron,0,roof-.043,(front+rear)/2,1.565,.032,front-rear+.15)
      const lowZ=van?1.22:1.16,backZ=long?-2.39:-1.817
      const wind=[[-.884,base,lowZ],[.884,base,lowZ],[.759,roof-.013,front],[-.759,roof-.013,front]]
      windows.quad(0x2e443d,...wind)
      windows.quad(0x263635,[.878,.909,backZ],[-.878,.909,backZ],[-.761,roof-.02,rear],[.761,roof-.02,rear])
      if(hero)decals.quad(0xe0e6cc,...wind.map(([a,b,c])=>[a,b+.002,c+.007]),[0,0,1,.287])
      for(const s of [-1,1]){
        const lo=.9*s,hi=.763*s
        paint.rod(color,[lo,base-.026,lowZ],[hi,roof,front],.056,.051)
        paint.rod(color,[lo,.87,backZ],[hi,roof,rear],long?.096:.139,.092)
        paint.rod(color,[lo,base-.013,-.136],[hi,roof,-.196],.051,.045)
        metal.rod(trim,[lo,base,lowZ],[lo,.919,backZ],.018)
        const side=0x293934
        if(!hero||s<0)windows.quad(side,[lo,base,lowZ],[lo,base,-.136],[hi,roof-.022,-.196],[hi,roof-.022,front])
        windows.quad(side,[lo,base,-.136],[lo,.917,backZ],[hi,roof-.025,rear],[hi,roof-.022,-.196])
        if(long){
          paint.rod(color,[lo,.88,-1.316],[hi,roof,-1.302],.084,.071)
          if(van)paint.quad(color,[lo*1.01,base,-.35],[lo*1.01,.9,backZ],[hi*1.01,roof,rear],[hi*1.01,roof,-.34])
        }
        for(const az of axles){
          wheel(metal,.862*s,az,hero,az>0)
          const path=[]
          for(let l=0;l<=12;l++){
            const a=l/12*Math.PI
            path.push([s*.971,.291+.38*Math.sin(a),az+.416*Math.cos(a)])
          }
          metal.chain(hero?trim:iron,path,.019,5)
        }
        for(const az of [-1.13,-.14,1.087]){
          metal.box(iron,s*.973,.604,az,.022,.56,.014)
        }
        for(const az of [-.966,.032])metal.round(trim,s*.995,.783,az,.057,.04,.168,.016)
        metal.box(trim,s*.982,.722,0,.022,.031,4.26)
        metal.box(iron,s*.972,.315,0,.038,.071,2.408)
        metal.rod(trim,[s*.878,1.01,.91],[s*1.109,1.08,.92],.024)
        metal.ball(iron,s*1.13,1.114,.91,.099,.061,.046)
        if(hero){
          const turn=s*Math.PI/2
          for(let i=-1;i<2;i++)decals.panel(0xede2cd,.986*s,.861,1.226*i,1.226,.112,turn,[.002,.627,.996,.122])
          decals.panel(0xf1e5d5,.989*s,.561,.519,.65,.28,turn,[0,.312,.718,.309])
          metal.round(0x453e32,.455*s,1.067,.152,.643,.422,.22,.098,[-.061,0,0])
          metal.round(0x39332d,.455*s,1.311,.13,.346,.227,.166,.073,[-.111,0,0])
          metal.rod(iron,[s*.27,1.014,1.119],[s*.605,1.13,.983],.011)
          metal.rod(black,[s*.118,1.14,.969],[s*.827,1.11,1.002],.014)
        }
      }
      // Folded chrome, rubbed amber lights, headlamp bezels and a buckled grille.
      for(const s of [-1,1]){
        metal.round(iron,0,.411,2.456*s,1.958,.218,.285,.073,[.0,.009,s*.011])
        metal.round(trim,0,.46,2.518*s,1.98,.106,.193,.042,[0,.013,s*.017])
        for(const d of [-1,1]){
          metal.box(0x4d382c,s*.583,.451,d*2.612,.076,.253,.081,[.1,0,0])
          metal.round(0x67261c,s*.721,.698,-2.512,.34,.164,.029,.014)
          metal.box(0xbb6b35,s*.804,.54,2.515,.214,.071,.045)
        }
      }
      metal.round(0x242924,0,.748,2.514,1.074,.369,.053,.024)
      for(let i=-8;i<=8;i++)metal.box(i%3===0?0x867961:0x736858,i*.061,.728,2.554,.019,.312,.026,[0,0,rng()*.056])
      for(const y of [.573,.795,.918])metal.box(shine,0,y,2.566,1.042,.014,.024)
      for(const s of [-1,1])for(const i of [0,1]){
        const x=s*(.64+i*.209)
        metal.cyl(iron,x,.742,2.481,.118,.102,.108,12,[Math.PI/2,0,0])
        if(hero)metal.ring(trim,x,.741,2.54,.1,.019,0,16)
        windows.ball(hero&&i===1&&s===-1?0x151518:0xb4b499,x,.742,2.532,.093,.091,.031,0,10)
        if(hero)for(let k=-2;k<=2;k++)metal.box(0x928c78,x+k*.027,.74,2.562,.005,.128,.005)
      }
      for(const s of [-1,1]){
        decals.panel(0xc7c0aa,0,.467,s*2.635,.37,.182,[0,s<0?Math.PI:0,.053],[.503,.752,.493,.244])
      }
      if(hero){
        metal.ring(black,.42,1.1,.767,.162,.022,[-.59,.17,0])
        metal.box(black,0,1.62,-.06,.735,.066,.321)
        paint.round(0xffce64,0,1.759,-.063,.69,.235,.296,.046)
        for(const s of [-1,1]){
          decals.panel(0xfffbca,0,1.764,-.061+s*.151,.535,.183,s<0?Math.PI:0,[0,.75,.5,.25])
        }
        metal.rod(iron,[-.789,1.05,1.396],[-.857,1.982,1.25],.008,.003)
        for(const s of [-1,1])metal.rod(0xa67126,[s*.694,1.032,1.19],[s*.725,1.013,2.295],.009)
        ivy.trail([[-.91,.033,1.27],[-1.01,.78,1.39],[-.79,1.057,1.59],[-.354,1.072,1.89],[-.16,1.021,2.271],[-.21,.962,2.517],[-.357,.64,2.616]],.108)
        ivy.trail([[-.76,1.064,1.54],[-.49,1.072,1.232],[-.452,1.295,.85],[-.506,1.598,.497],[-.44,1.638,.16]],.091)
        ivy.trail([[-.686,1.036,1.7],[-.904,1.056,2.04],[-.806,.963,2.37],[-.806,.91,2.59],[-.65,.442,2.688]],.094)
        ivy.bush(-.683,1.04,1.286,.55,114)
        ivy.bush(-.788,1.00,1.953,.44,110)
        ivy.bush(-.534,1.551,.409,.37,51)
        ivy.trail([[.933,.037,-1.49],[1.02,.69,-1.23],[.946,.977,-1.293],[.797,1.502,-1.064],[.727,1.609,-.634],[.527,1.638,-.386]],.136)
        ivy.trail([[.916,.979,-1.289],[1.055,.979,-.784],[1.059,.706,-.698],[1.108,.43,-.49]],.092)
        ivy.bush(.783,.979,-1.002,.482)
        ivy.bush(.689,1.595,-.949,.47)
      }else{
        ivy.bush(-.53,roof,-.82,.9)
        ivy.trail([[-.46,roof,-.63],[-.84,roof,-.56],[-1.04,.969,-.533],[-1.136,.338,-.116]],.159)
      }
    })
  }
  metal.mesh(scene,weathered(u.gust.value,.28,.65,.94))
  paint.mesh(scene,skin(u.gust.value))
  windows.mesh(scene,skin(u.gust.value,true),false)
  decals.mesh(scene,new T.MeshLambertMaterial({map:cabDecals(),transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true}),false)
}
