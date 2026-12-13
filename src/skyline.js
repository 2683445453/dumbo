import * as T from 'three'
import {Forms,weathered,picture,random} from './forms.js'
import {cornices} from './cornices.js'

// Several generations of construction, all relit by the same key light.
// A second set of UVs in metres lets the distant windows stay floor-sized
// even when the skyline steps back or the outline of a tower collapses.
function offices(noise){
  const material=new T.MeshLambertMaterial({vertexColors:true})
  material.onBeforeCompile=s=>{
    s.uniforms.strata={value:noise}
    s.vertexShader='varying vec3 cityP,cityN;\n'+s.vertexShader.replace('#include <fog_vertex>',
      '#include <fog_vertex>\n vFogDepth=mix(vFogDepth,length(mvPosition.xyz),.35);').replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncityP=position;cityN=normal;')
    s.fragmentShader=`
      varying vec3 cityP,cityN;
      uniform sampler2D strata;
      float seeded(vec2 c){
        vec3 f=fract(c.xyx*vec3(.1031,.103,.0973));
        f+=dot(f,f.yzx+31.9);
        return fract((f.x+f.y)*f.z);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float side=step(.54,abs(cityN.z));
      float wall=1.-step(.4,abs(cityN.y));
      vec2 p=vec2(mix(cityP.z,cityP.x,side),cityP.y);
      vec2 pane=p/vec2(1.89,3.45);
      vec2 grid=floor(pane);
      vec2 f=fract(pane)-.5;
      vec2 d=abs(f);
      vec2 aa=clamp(fwidth(pane),.013,.49);
      vec3 nc=texture2D(strata,p*vec2(.014,.008)).rgb;
      vec3 r=texture2D(strata,p*vec2(.078,.068)).rgb;
      vec3 dirt=texture2D(strata,p*vec2(.093,.018)).rgb;
      float con=step(diffuseColor.r*1.17,diffuseColor.b);
      vec2 wide=mix(vec2(.34,.317),vec2(.48,.443),con);
      vec2 inside=1.-smoothstep(wide-aa*.6,wide+aa*.6,d);
      float panes=inside.x*inside.y*wall;
      float block=seeded(grid);
      float line=1.-smoothstep(.006,.022+aa.x,d.x);
      float course=1.-smoothstep(.006,.015+aa.y,d.y);
      float sky=smoothstep(.38,.91,nc.b*.59+dirt.r*.14+.51*r.g);
      float cavity=step(.859,block+.09*nc.x);
      float blind=(1.-smoothstep(.0,.112,abs(.5+f.y-block*.34-.571)))*step(block,.615);
      vec3 glass=mix(vec3(.022,.039,.043),vec3(.279,.423,.508),(.16+.74*con)*sky*(.55+.49*block));
      glass*=1.-.52*cavity;
      glass+=vec3(.037,.029,.021)*blind;
      glass*=1.-.49*clamp(line+course,0.,1.);
      float k=smoothstep(.2,8.,p.y)*.52+.48;
      vec3 face=diffuseColor.rgb*(.66+nc.g*.39-.69*max(0.,.21-d.y)*dirt.g+r.b*.17);
      float tint=smoothstep(.033,.044,d.x);
      face*=.89+.11*tint;
      face*=mix(.57,1.,smoothstep(-.324,-.17,f.y));
      face=mix(face,glass,panes);
      float runaway=nc.r*.48+r.r*.23+nc.g*.29+dirt.b*.29;
      vec3 fleck=texture2D(strata,p*vec2(.872,.618)).rgb;
      float ivy=smoothstep(.761,.84,runaway+.099*(fleck.r-.5))*wall;
      face=mix(face,vec3(.031,.071,.017)*(.18+.84*r.g+.64*fleck.b),ivy);
      float soot=.17*pow(dirt.r*nc.r,2.)+.052*fleck.x;
      face*=mix(.95,1.11,wall)-soot;
      diffuseColor.rgb=face*(.57+.75*dirt.r)*mix(1.,k,wall);
    `).replace('#include <opaque_fragment>',`
      vec3 V=normalize(cameraPosition-cityP);
      vec3 R=reflect(-V,cityN);
      float sheen=(.08+.11*con)*smoothstep(-.2,.78,.33+.53*R.y+.113*block);
      outgoingLight+=vec3(.648,.828,.923)*sheen*panes*(1.-ivy)*(.28+.71*sky)*(1.-.87*cavity);
      #include <opaque_fragment>
    `)
  }
  return material
}

function treeAtlas(atlas){
  const rng=random(4099),sheet=atlas.image,n=sheet.width/4
  // Each silhouette is assembled from actual foreground sprays, with the
  // same asymmetric leaflets, twig forks and openings as the nearest elm.
  return picture(1024,1024,c=>{
    for(let t=0;t<4;t++){
      c.save();c.translate(t%2*512,Math.floor(t/2)*512)
      c.beginPath();c.rect(5,5,502,502);c.clip()
      const wide=[1.08,.81,.92,.98][t]
      const off=t%2===0?-13:32
      const trunk=(x,y,X,Y,r)=>{
        c.strokeStyle='#4b3928';c.lineCap='round';c.lineWidth=r
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(X-x)*.65,(y+Y)*.5+19,X,Y);c.stroke()
      }
      trunk(254,512,256+off,193,12)
      const tips=[]
      for(let i=0;i<19;i++){
        const a=rng()*6.283,d=Math.sqrt(rng())
        const x=256+off*.53+Math.cos(a)*d*153*wide
        const y=255+Math.sin(a)*d*113+(i%3-1)*29
        const g=rng()*114+322
        trunk(254+(512-g)*off/310,g,x,y,4+rng()*3)
        tips.push([x,y,Math.atan2(x-256,516-y)])
      }
      tips.sort((a,b)=>b[1]-a[1])
      for(const [x,y,angle] of tips){
        for(let k=0;k<12;k++){
          const r=80+rng()*107,h=r*(1.03+rng()*.42)
          const j=[0,1,2,3,19][(rng()*5)|0]
          c.save();c.translate(x,y);c.rotate(angle+(rng()-.5)*3.9)
          c.drawImage(sheet,(j%4)*n,j===19?n*3:0,n,n,-r*.5,-h*.8,r,h)
          c.restore()
        }
      }
      const g=c.createLinearGradient(0,42,90,415)
      g.addColorStop(0,'rgba(242,255,105,.23)')
      g.addColorStop(.38,'rgba(116,151,76,.04)')
      g.addColorStop(1,'rgba(15,30,18,.63)')
      c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(0,0,512,512)
      c.restore()
    }
  })
}
export function city(scene,u,atlas){
  const obstructions=[]
  const rng=random(262369),facade=offices(u.gust.value)
  const details=weathered(u.gust.value,.1,.85,.88)
  const canopy=new T.MeshLambertMaterial({map:treeAtlas(atlas),vertexColors:true,alphaTest:.27,side:T.DoubleSide})
  canopy.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <fog_vertex>',
      '#include <fog_vertex>\n vFogDepth=mix(vFogDepth,length(mvPosition.xyz),.35);')
  }
  const roofs=cornices(scene,atlas,u)
  const officesMesh=new Forms(),fittings=new Forms(),green=new Forms()
  const wallColors=[0x74756c,0x5f737b,0x405463,0x97846e,0x785744,0xa29b83,0x697975,0x775245,0xac9e83]
  const steel=0x575d55
  const pick=a=>a[Math.floor(rng()*a.length)]
  function flush(near){
    if(officesMesh.i.length)officesMesh.mesh(scene,facade,near,near)
    if(fittings.i.length)fittings.mesh(scene,details,near,near)
    if(green.i.length)green.mesh(scene,canopy,near,near)
  }
  let omit=false
  function tree(x,y,z,h,count=2){
    const idx=Math.floor(rng()*4),r=rng()*1.6,light=.69+rng()*.59
    const c=new T.Color().setRGB(light*.913,light,light*.941)
    for(let i=0;i<count;i++){
      const width=.871+rng()*.3,angle=(rng()-.5)*.137
      if(!omit)green.panel(c,x,y+.491*h,z,h*width,h,[0,r+i*Math.PI/count,angle],[.5*(idx%2),.5*(idx>>1),.5,.5])
    }
  }
  function crown(x,y,z,w,d){
    const n=2+Math.floor(rng()*9)
    for(let k=0;k<n;k++){
      const x0=x+(rng()-.5)*(w-1.8),z0=z+(rng()-.5)*(d-1.8)
      tree(x0,y-.15,z0,2.9+rng()*5.8,3)
    }
  }
  function block(x,z,w,d,h,near=true,clock=false){
    const c=pick(wallColors)
    const tiers=h<36?1:h<74?2:3+Math.floor(rng()*3)
    let y=0
    for(let i=0;i<tiers;i++){
      const dy=i===0?h*(tiers===1?1:.49):(h-y)/(tiers-i)
      if(Math.abs(x)<150&&z<127&&near)obstructions.push([x,y+dy*.5,z,w+1,dy+.8,d+1])
      officesMesh.box(c,x,y+dy/2,z,w,dy,d,0,.41)
      if(near||h>54)fittings.box(steel,x,y+dy,z,w+.72,.75,d+.7)
      if(near&&h>33){
        const glass=rng()>.5,columns=Math.floor(w/5)
        for(let j=0;j<=columns;j++){
          const X=x+(j/columns-.5)*(w-.53)
          fittings.box(glass?0x747873:0x665d55,X,y+dy/2,z,.27,dy,d+.48)
        }
        for(let j=0;j<Math.floor(dy/11);j++){
          fittings.box(0x77766a,x,y+3.45*3*(j+1),z,w+.53,.39,d+.69)
        }
        omit=clock&&i===tiers-1
        if(rng()>.35)crown(x,y+dy,z,w,d)
        omit=false
      }
      if(near&&Math.abs(x)<175&&z<145)roofs.grow(x,y+dy,z,w,d,dy,i===tiers-1,clock)
      y+=dy
      if(tiers>1){
        x+=w*(rng()-.5)*.087;z+=d*(rng()-.5)*.08
        w*=.77+rng()*.2;d*=.74+rng()*.19
      }
    }
    if(near||h>71){
      fittings.box(0x69685e,x,y+1.75,z,.56*w,3.71,d*.55)
      for(let i=0;i<(near?5:1);i++){
        const at=x+(rng()-.5)*w*.64,b=z+(rng()-.5)*d*.62
        if(rng()<.31){
          const rod=.041*h+rng()*5
          fittings.cyl(steel,at,y+3+rod/2,b,.12,rod,.055,5)
        }else fittings.box(0x888778,at,y+3.53,b,1+rng()*4,1.44+rng()*2,1+rng()*3)
      }
    }
    omit=clock
    if(near||rng()>.64)crown(x,y,z,w,d)
    omit=false
  }
  // The familiar setback spire is optically centred in the lower arch.
  function empire(){
    let h=0
    for(const [w,dy] of [[48,24],[37,9],[31,7],[23,43],[20,7],[17,6],[14,6],[10,5]]){
      officesMesh.box(0x827e72,0,h+dy*.5,-873,w,dy,w*.82)
      for(let i=-3;i<=3;i++)fittings.box(0x716b5d,w*.151*i,h+dy*.5,-873,.95,dy,w*.82+.64)
      fittings.box(0x6a6962,0,h+dy,-873,w+.5,.73,w*.82+.7)
      h+=dy
    }
    fittings.cyl(0x745f52,0,111,-873,4.9,8,2.91,8)
    fittings.cyl(0x817e72,0,118,-873,2.48,7,1.61,8)
    fittings.cyl(0x343e43,0,126,-873,.69,12,.38,6)
  }
  officesMesh.frame(0,0,-208,0,()=>fittings.frame(0,0,-208,0,empire,.626),.626)
  // North bank and matching skyline from all views along the river.
  for(let row=0;row<7;row++){
    for(let x=-781;x<794;){
      const w=12+rng()*32,d=17+rng()*21,z=-557-row*49-rng()*12
      x+=w*.5
      const axis=Math.abs(x),gap=Math.abs(.792*x-.61*(z+151))
      if(gap>39&&!(axis<36&&z< -800)){
        let h=13+row*4+rng()**2*(row===0?38:102)
        if(axis<41)h*=.39
        else if(axis<116)h*=.62
        else if(row>1&&rng()>.81)h+=31+rng()*114
        block(x,z,w,d,h,false)
      }
      x+=w*.5+2+rng()*13
    }
    if(row%3===2||row===6)flush(false)
  }
  fittings.box(0x545344,0,-2.91,-1247,3890,5.8,1453)
  for(let x=-738;x<747;x+=3+rng()*5)tree(x,-.12,-525-rng()*8,6+rng()*11,1)
  flush(false)
  // Brooklyn. Leave the deck and both anchorages a clear path.
  fittings.box(0x4a5139,0,-3.331,741,3890,6.52,1720)
  fittings.box(0x53524b,0,-1.713,-118.73,3890,3.36,.65)
  for(let i=0;i<16;i++)for(let sign of [-1,1]){
    const center=sign*(56+i*39)
    for(let j=0;j<13;j++){
      const z=-87+41*j+rng()*4,w=21+rng()*10,d=19+rng()*12
      const x=center+sign*(i?rng()*7:3)
      const gap=Math.abs(.792*x-.61*(z+151))
      let h=14+rng()**2*43+rng()*15
      if(i===0&&sign===-1&&j===1)h=94
      if(i>1&&rng()>.8)h+=rng()*97
      if(gap<50)h=Math.min(h,15.5)
      if(gap<28||Math.hypot(x-110,z+8)<38)continue
      if(i===0&&j<5)h*=.83
      block(x,z,w,d,h,i<5&&j<8,i===0&&sign===1&&j===3)
      if(i<4&&j<7)for(let a=-12;a<=12;a+=4+rng()*3)
        tree(x+a,-.07,z+d*.5+2.3,5+rng()*9)
    }
    if(i===0){
      for(let z=-98;z<107;z+=3+rng()*6){
        tree(sign*(39+rng()*3),-.19,z,7+rng()*10,3)
      }
      for(let z=102;z<442;z+=38){
        block(sign*(11+rng()*6),z,24+rng()*7,26+rng()*6,18+rng()*43,z<235)
      }
    }
    if(i<5||i===15)flush(i<5)
  }
  for(const sign of [-1,1]){
    for(let x=25;x<480;x+=1+rng()*4){
      tree(x*sign,-.15,-110+rng()*8,6+rng()*8,3)
    }
    for(let j=0;j<25;j++)tree(sign*(rng()*31),-.07,84+rng()*10,9+rng()*9)
    flush(true)
  }
  roofs.build()
  // Small factories in the gaps beside the elevated approach. Keep a
  // continuous skyline around the river for oblique, high-angle views.
  for(let i=0;i<14;i++){
    const z=213+i*37
    const off=Math.sin(.657)
    const c=Math.cos(.657)
    for(const s of [-1,1])for(const i of [1,2]){
      const w=13+rng()*12,h=11+rng()**2*44,dx=(26*i+9)*s
      officesMesh.box(pick(wallColors),z*off+c*dx,h*.5,z*c-off*dx-151,w,h,w*1.12,0,.4)
    }
  }
  for(let row=0;row<5;row++)for(let x=-944;x<948;x+=31+rng()*21){
    const z=454+row*61+rng()*24,r=25+rng()*19,h=30+rng()**2*99
    if(Math.abs(.792*x-.61*(z+151))<31)continue
    officesMesh.box(pick(wallColors),x,h*.5,z,r,h,47,0,.46)
    officesMesh.box(pick(wallColors),x,h+3,z,r*.69,9,31)
  }
  flush(false)
  for(const s of [-1,1]){
    for(let i=0;i<16;i++)for(let j=0;j<32;j++){
      if(i<4&&j<23&&j>6)continue
      const x=s*(707+i*50),z=-566+j*48
      if(z> -534&&z< -98)continue
      const w=22+rng()*20,h=12+rng()**2*120
      officesMesh.box(pick(wallColors),x,h*.5,z,w,h,46,0,.46)
      if(h>44)officesMesh.box(pick(wallColors),x,h+7,z,w*.73,17,32)
    }
    flush(false)
  }
  return obstructions
}
