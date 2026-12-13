import * as T from 'three'
import {Forms,random,weathered,picture} from './forms.js'
import {court} from './plan.js'

function linework(){
  const rnd=random(1216)
  return picture(800,1360,(c,w,h)=>{
    c.fillStyle='#665f50';c.fillRect(0,0,w,h)
    c.translate(400,680);c.scale(40,40)
    c.fillStyle='#36514e';c.fillRect(-9.82,-16.82,19.64,33.64)
    c.fillStyle='#536661';c.fillRect(-7.63,-14.32,15.26,28.64)
    c.lineWidth=.092;c.strokeStyle='#c7bb98'
    c.strokeRect(-7.63,-14.32,15.26,28.64)
    c.beginPath();c.moveTo(-7.63,0);c.lineTo(7.63,0);c.stroke()
    c.beginPath();c.arc(0,0,1.85,0,6.284);c.stroke()
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign)
      c.fillStyle='#916248'
      c.fillRect(-2.45,-14.19,4.9,5.73)
      c.strokeRect(-2.45,-14.32,4.9,5.86)
      c.beginPath();c.arc(0,-8.46,1.84,-.005,3.146);c.stroke()
      c.save();c.setLineDash([.35,.44])
      c.beginPath();c.arc(0,-8.46,1.84,3.14,6.284);c.stroke();c.restore()
      c.beginPath();c.moveTo(-6.66,-14.32);c.lineTo(-6.66,-11.32)
      c.bezierCurveTo(-4.94,-4.76,5.13,-4.82,6.66,-11.32);c.lineTo(6.66,-14.32);c.stroke()
      c.fillStyle='#c5b78f';c.font='bold 0.84px Arial';c.textAlign='center'
      c.fillText('B R O O K L Y N',0,-15.64)
      c.restore()
    }
    const line=(x,z,angle,depth,n)=>{
      c.beginPath();c.moveTo(x,z)
      const twigs=[]
      for(let i=0;i<n;i++){
        angle+=rnd()*1.59-.795
        const k=.05+rnd()*.19
        x+=k*Math.cos(angle);z+=k*Math.sin(angle)
        c.lineTo(x,z)
        if(rnd()<.051&&depth>0)twigs.push([x,z,angle-1.3,depth-1,Math.ceil(n*.53)])
      }
      c.strokeStyle='#302f25';c.lineWidth=.021+depth*.017;c.stroke()
      for(const p of twigs)line(...p)
    }
    for(let i=0;i<24;i++)line(rnd()*19-9.5,rnd()*31-15.5,rnd()*6.28,2,43)
    c.globalAlpha=.24
    for(let i=0;i<17000;i++){
      const k=.042+rnd()**4*.38
      c.fillStyle=i%4?'#302d25':'#b0af93'
      c.fillRect(rnd()*20-10,rnd()*34-17,k,k*.56)
    }
  })
}
function playingField(u){
  const m=new T.MeshLambertMaterial({map:linework(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.fragmentShader='uniform sampler2D gust;uniform float rain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=(vMapUv-.5)*vec2(20.,34.);
      vec3 silt=texture2D(gust,p*.152).rgb;
      vec3 moss=texture2D(gust,p*.046).rgb;
      vec3 grit=texture2D(gust,p*.976).rgb;
      vec2 edge=min(vMapUv,1.-vMapUv)*vec2(20.,34.);
      float erosion=1.-smoothstep(.1,2.37,min(edge.x,edge.y));
      float age=silt.g*.81+moss.r*.38+grit.b*.36;
      vec3 worn=mix(vec3(.066,.056,.037),vec3(.028,.058,.013),smoothstep(.68,1.18,age+.66*erosion));
      diffuseColor.rgb=mix(diffuseColor.rgb,worn,smoothstep(.78,1.13,age+.71*erosion));
      diffuseColor.rgb*=(.42+.66*grit.b+.18*moss.g)*(1.-.28*rain);
    `)
  }
  return m
}
function backboard(){
  return picture(384,256,c=>{
    c.fillStyle='#b0b3a5';c.fillRect(0,0,384,256)
    c.lineWidth=12;c.strokeStyle='#572d21';c.strokeRect(10,10,364,236);c.strokeRect(130,113,124,98)
    const rng=random(324)
    for(let i=0;i<3110;i++){
      c.fillStyle=rng()<.5?'rgba(32,36,24,.22)':'rgba(140,66,24,.22)'
      c.fillRect(rng()*383,rng()*256,.4+rng()*2.31,1+rng()*10.1)
    }
  })
}
export function addPark(scene,u,ivy){
  const {x,z}=court
  const mesh=new T.Mesh(new T.PlaneGeometry(20,34),playingField(u))
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.027,z);mesh.receiveShadow=true
  mesh.name='Riverside playground';scene.add(mesh)
  const hard=new Forms(),face=new Forms(),meshWire=new Forms()
  const metal=0x51544b,rust=0x855739,steel=0x323933,red=0xbd4924
  const rng=random(1238)
  for(const s of [-1,1]){
    const yaw=s<0?0:Math.PI
    const center=z+s*13.41
    const relative=(shape,doIt)=>shape.frame(x,0,center,yaw,doIt)
    relative(hard,()=>{
      hard.cyl(0x737068,0,.2,-1.92,.31,.4,.28,9)
      hard.cyl(metal,0,1.92,-1.92,.112,3.71,.106,9)
      hard.bar(steel,[0,3.69,-1.92],[0,3.6,0],.19)
      for(const side of [-1,1])hard.rod(metal,[0,2.45,-1.92],[side*.61,3.21,0],.046)
      hard.box(rust,0,3.55,0,1.91,1.21,.12)
      hard.box(steel,0,3.07,.15,.32,.149,.28)
      hard.ring(red,0,3.077,.431,.234,.023,[Math.PI/2,0,0],21)
      const at=(i,t)=>{
        const a=(i+t)*Math.PI/6
        const radius=.235-.061*t
        return [Math.sin(a)*radius,3.06-.46*t,.431+Math.cos(a)*radius]
      }
      for(let i=0;i<12;i++){
        if(i>6&&s>0)continue
        const drop=rng()>.78?.36:1.0
        hard.rod(0x918e70,at(i,0),at(i,drop),.006,.005,4)
        hard.rod(0xa09676,at(i,0),at(i-1,drop),.006,.005,4)
      }
    })
    relative(face,()=>face.panel(0xffffff,0,3.55,.063,1.88,1.18))
    ivy.frame(x,0,center,yaw,()=>{
      ivy.trail([[0,.2,-1.91],[.13,1.86,-1.94],[.01,3.66,-2],[.08,3.78,-.78],[-.09,3.71,-.11]],.18,.014)
      if(s<0){
        ivy.bush(.59,4.17,0,.79,74)
        ivy.trail([[.55,4.23,0],[.92,4.05,.11],[.76,3.49,.16],[.89,2.76,.14]],.125)
      }
    })
    // Broken fence at the side entrances, a bowed top rail at one end.
    const postX=x+s*9.7
    for(let i=0;i<=12;i++){
      if(i===5||i===6)continue
      const dz=z+(i-6)*2.76
      const lean=(i===8||i===4)?s*.72:(rng()-.5)*.09
      hard.rod(metal,[postX,0,dz],[postX+lean,3.48,dz],.063,.055,6)
      if(i===4||i===12)continue
      const lean2=i===7||i===3?s*.72:0
      const a=[postX+lean,3.26,dz],b=[postX+lean2,3.26,dz+2.76]
      hard.rod(steel,a,b,.04)
      if(rng()>.21)meshWire.quad(0x706553,[postX,.19,dz],[postX,.19,dz+2.76],b,a,[0,0,1,1])
      if(i%3===1)ivy.trail([a,[postX+lean,2.7,dz+.3],[postX+.19,1.42,dz+.25]],.18)
    }
  }
  const link=picture(384,384,c=>{
    c.strokeStyle='#e5e4d7';c.lineWidth=1.74
    for(let s of [-1,1])for(let i=-16;i<=32;i++){
      c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+s*384,384);c.stroke()
    }
  })
  meshWire.mesh(scene,new T.MeshLambertMaterial({map:link,side:T.DoubleSide,vertexColors:true,alphaTest:.32}),false,true)
  face.mesh(scene,new T.MeshLambertMaterial({map:backboard()}),false,true)
  hard.frame(x-4.02,.116,z+.97,[.38,.52,-.31],()=>{
    hard.ball(0x985020,0,0,0,.131,.116,.125,0,14)
    for(const orient of [0,[1.57,0,0],[0,1.57,0]])hard.ring(steel,0,0,0,.124,.0035,orient,24)
  })
  hard.mesh(scene,weathered(u.gust.value,.27,.86,.96),true,true).name='Backstops'
}
