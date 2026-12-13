import * as THREE from 'three'
import {Forms,picture,random,weathered} from './forms.js'

const tide=-2.6
const tau=Math.PI*2
const sides=[-1,1]
const iron=0x485c56, black=0x303b38, worn=0x7e573a
const {abs,sin,cos,pow,PI}=Math
const rails=[[-35,-28.2,.26],[-26.4,-19.6,-.41],[-17.8,-12.1,.15],[-9.92,-4.72,.83],
  [4.62,10.38,-.12],[12.64,19.54,.93],[23.16,29,-.52],[30.46,36,.37]]

function timber() {
  const r=random(7359)
  return picture(768,128,g=>{
    g.fillStyle='#dad4c8'
    g.fillRect(0,0,768,128)
    for(let i=0;i<512;i++){
      const x=r()*900-175,y=r()*128
      const n=32+420*r()
      g.strokeStyle=i%4?'#57432729':'#faf5e04a'
      g.lineWidth=.32+pow(r(),2)*2.3
      g.beginPath()
      g.moveTo(x,y)
      g.bezierCurveTo(x+n*.3,y+16*(r()-.5),x+n*.5,y+8*(r()-.5),x+n,y+5*(r()-.5))
      g.stroke()
    }
    for(let k=0;k<9;k++) {
      const x=r()*768, y=r()*128
      for(let j=0;j<6;j++) {
        g.strokeStyle='#533a224c'
        g.beginPath()
        g.ellipse(x,y,6+j*5,2+j*1.25,r()*.2-.1,0,tau)
        g.stroke()
      }
    }
    for(let i=0;i<920;i++) {
      g.fillStyle=i%2?'#24181143':'#f4efda74'
      g.fillRect(r()*768,r()*128,r()*8,.65+r())
    }
  })
}

// Each board is baked as six UV rectangles. Use a different cut of the
// same timber on every face to keep the knots staggered along the pier.
function cutBoards(wood) {
  const next=random(895)
  for(let i=0;i<wood.u.length;i+=8) {
    const w=.57+.42*next(),h=.66+.33*next()
    const a=next()*(1-w),b=next()*(1-h)
    const flip=next()>.5
    for(let j=i;j<i+8;j+=2) {
      wood.u[j]=a+w*(flip?1-wood.u[j]:wood.u[j])
      wood.u[j+1]=b+h*wood.u[j+1]
    }
  }
}

// The same river level darkens cobbles, worn wharf buffers and the launch.
// The mooring line tapers back to zero movement at its pin on the piling.
function patina(u,kind,map) {
  const motion=kind==='boat',rock=kind==='rock'
  const m=new THREE.MeshLambertMaterial({vertexColors:true,map:map||null,side:motion?THREE.DoubleSide:THREE.FrontSide})
  m.customProgramCacheKey=()=> 'wharf-'+kind
  m.onBeforeCompile=s=>{
    s.uniforms.silt=u.gust
    s.uniforms.elapsed=u.seconds
    s.vertexShader='varying vec3 shoreP;uniform float elapsed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shoreP=position;
      ${motion?`
        vec3 launch=position-vec3(-8.55,-2.6,-124.7);
        float play=smoothstep(.12,1.58,distance(position,vec3(-5.18,-1.41,-122.6)));
        float roll=.023*sin(elapsed*1.24),pitch=.012*sin(elapsed*1.61+.8);
        float height=.036*sin(elapsed*1.52+.47)+.012*sin(elapsed*2.23);
        transformed+=play*vec3(-pitch*launch.y,height+pitch*launch.x+roll*launch.z,-roll*launch.y);
      `:''}
    `)
    s.fragmentShader='varying vec3 shoreP;uniform sampler2D silt;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=shoreP.xy+shoreP.z*vec2(.56,.7);
        vec3 spores=texture2D(silt,st*.22).rgb;
        vec3 grain=texture2D(silt,st*1.28).rgb;
        float line=shoreP.y+2.6+(spores.g-.5)*.21+(grain.r-.5)*.091;
        float wet=1.-smoothstep(0.,.48,line);
        float dirt=spores.r*.54+grain.g*.25+spores.g*.27;
        diffuseColor.rgb*=(.46+grain.b*.57+spores.g*.47)*(1.-wet*.48);
        float algae=smoothstep(${rock?'.48,.68':'.58,.73'},dirt)*(.53+.47*wet);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.097,.018)*(.31+grain.r*1.33),algae);
      `)
    if(kind==='pile') s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv=vMapUv.yx;')
  }
  return m
}

// Small, overlapping sprays on four atlas tiles. Flowering rushes catch
// the skylight above the coarse salt grass, with liverwort on the wall.
function reeds(u) {
  const r=random(1179)
  const map=picture(1024,1024,g=>{
    function line(x,y,X,Y,c,w) {
      g.beginPath();g.strokeStyle=c;g.lineWidth=w
      g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    }
    function petal(x,y,a,d,w,col){
      g.beginPath();g.fillStyle=col
      g.ellipse(x,y,d,w,a,0,tau);g.fill()
    }
    for(let k=0;k<4;k++) {
      g.save()
      g.translate((k%2)*512,(k>>1)*512)
      if(k===2) {
        for(let n=0;n<33;n++){
          let x=42+r()*424,y=22
          const steps=4+Math.floor((1-abs(x-256)/364)*r()*31)
          for(let j=0;j<steps;j++) {
            const X=x+16*(r()-.5),Y=y+7+r()*6
            line(x,y,X,Y,'#575a27',3)
            for(let q=0;q<6;q++) {
              const c=['#3c561f','#4e6c27','#698334','#7b9840','#839546'][Math.floor(r()*5)]
              const scale=(.58+1.09*r())*(1-.6*j/steps)
              petal(x+21*(r()-.5),y+25*(r()-.5),r()*PI,11*scale,6*scale,c)
            }
            x=X;y=Y
          }
        }
        g.restore()
        continue
      }
      for(let i=0;i<132;i++) {
        const x=201+r()*110,y=498
        const s=r()>.5?1:-1,d=(s>0?482-x:x-31)*r()
        const h=(k?288:441)*(.39+.66*r())*(1-.41*d/256)
        const X=x+s*d,Y=y-h
        const w=(k?4:6)*(1+r()),a=18+r()*41
        const tone=['#475923','#68802f','#829442','#94a33f','#b6bc6c'][Math.floor(r()*5)]
        const color=g.createLinearGradient(x,y,X,Y)
        color.addColorStop(0,'#29341e');color.addColorStop(.67,tone);color.addColorStop(1,'#b3be69')
        g.fillStyle=color
        g.beginPath();g.moveTo(x-w,y)
        g.quadraticCurveTo(x-w,y-.83*h-a,X,Y)
        g.quadraticCurveTo(x+w,y-.82*h-a,x+w,y)
        g.closePath();g.fill()
        g.strokeStyle='#f3eba734';g.lineWidth=.8;g.stroke()
      }
      for(let i=0;i<67;i++) {
        const x=233+r()*49,y=498,X=r()*453+29,Y=424-46*r()
        const s=Math.sign(X-x)
        g.fillStyle=['#28351c','#364221','#465c27','#566e2f'][i%4]
        g.beginPath();g.moveTo(x-s*8,y)
        g.quadraticCurveTo(x+(X-x)*.32,Y-85,X,Y+47)
        g.quadraticCurveTo(x+(X-x)*.31,Y-49,x+s*7,y)
        g.closePath();g.fill()
      }
      if(k===1||k===3) for(let j=0;j<13;j++) {
        const x=182+r()*152,X=65+r()*382,Y=106+r()*179
        line(x,499,X,Y,'#85933b',3.25)
        if(k===1) {
          const q=Math.atan2(X-x,499-Y)
          petal(X+sin(q)*27,Y-cos(q)*27,q-PI/2,35,7,j%3?'#a37642':'#bc9959')
          line(X,Y,X+sin(q)*72,Y-cos(q)*72,'#937749',1.35)
        } else {
          for(let n=0;n<6;n++) {
            const a=tau*n/6
            petal(X+cos(a)*9,Y+sin(a)*9,a,9.8,5.2,j%4?'#f4eac3':'#f6cf55')
          }
          petal(X,Y,0,5,5,'#c98b2c')
        }
      }
      g.restore()
    }
  })
  const mat=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,vertexColors:true,alphaTest:.36,emissive:0x080b04})
  mat.onBeforeCompile=s=>{
    s.uniforms.flow=u.seconds
    s.vertexShader='uniform float flow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float tip=fract(uv.y*2.);
      if(uv.y<.5&&uv.x<.5)tip=1.-tip;
      float phase=flow*1.57+dot(position.xz,vec2(.88,.41));
      transformed.x+=tip*tip*(.041*sin(phase)+.013*sin(phase*2.44));
    `)
  }
  return mat
}

function woven() {
  const r=random(613)
  const plaid=picture(192,768,g=>{
    g.fillStyle='#a23724';g.fillRect(0,0,192,768)
    for(let j=0;j<4;j++) {
      const y=192*j
      g.fillStyle='#42282188';g.fillRect(0,y+44,192,56)
      g.fillStyle='#eac47c8c';g.fillRect(0,y+58,192,5)
      g.fillStyle='#ecb48390';g.fillRect(0,y+69,192,2)
      g.fillStyle='#e4b87757';g.fillRect(0,y+145,192,21)
      g.fillStyle='#2e2d30a1';g.fillRect(0,y+151,192,4)
    }
    g.fillStyle='#321c217a';g.fillRect(132,0,27,768)
    g.fillStyle='#f1d39b8f';g.fillRect(138,0,4,768)
    g.fillStyle='#edb88466';g.fillRect(15,0,10,768)
    g.fillRect(30,0,3,768)
    for(let j=0;j<768;j+=2) {
      g.fillStyle=r()>.44?'#180e143b':'#fff6c11e'
      g.fillRect(0,j,192,1)
    }
    for(let j=0;j<192;j+=2) {
      g.fillStyle=r()>.37?'#180e143a':'#fff6c127'
      g.fillRect(j,0,1,768)
    }
  })
  plaid.wrapT=THREE.RepeatWrapping
  return new THREE.MeshLambertMaterial({map:plaid,side:THREE.DoubleSide,vertexColors:true})
}

function landing({metal:g,wood,plants,text,cloth,shade,r,plant}) {
  const seatColors=[0x83634a,0x8f694d,0xa78059,0x88644a,0x66553d]
  const pick=a=>a[Math.floor(r()*a.length)]
  function bench(x,z,yaw,broken,keepsake) {
    const batches=[g,wood,plants,text,cloth,shade]
    const pose=(i,draw)=>i===batches.length?draw():batches[i].frame(x,0,z,yaw,()=>pose(i+1,draw))
    pose(0,()=>{
      for(let j=0;j<5;j++) {
        const Z=j*.107-.21
        if(j===1 && broken) {
          wood.box(0x68513c,-.73,.45,Z,.66,.056,.099,[0,.018,.018])
          wood.box(0x76573c,.82,.42,Z,.46,.055,.099,[.07,-.03,.15])
          continue
        }
        wood.box(pick(seatColors),0,.453,Z,2.22,.053,.098,[.12*Z,0,.002*(r()-.5)])
        for(const k of sides) g.cyl(0x69503a,k*.884,.484,Z,.014,.011,.012,5)
      }
      for(let j=0;j<4;j++) {
        if(broken && j===2)continue
        const y=.577+j*.112
        wood.box(pick(seatColors),0,y,.258+(y-.56)*.178,2.22,.102,.048,[.177,0,broken&&j===3?.081:0])
        const face=.229+(y-.56)*.178
        for(const k of sides) g.rod(worn,[k*.884,y,face],[k*.884,y,face+.116],.016,.016,7)
      }
      for(const k of sides) {
        const X=k*.884
        g.box(iron,X,.395,0,.083,.077,.58)
        g.bar(black,[X,.375,.273],[X,.974,.383],.064,.054)
        g.chain(iron,[[X,.398,-.239],[X,.579,-.254],[X,.672,-.194],[X,.697,-.129],[X,.706,.29]],.031,7)
        g.rod(black,[X,.407,.216],[X,.701,-.08],.024,.024,5)
        for(const h of sides) {
          shade.panel(0xffffff,X,.009,h*.234,.56,.48,[-PI*.5,0,0])
          g.box(black,X,.026,h*.234,.21,.052,.171)
          g.rod(iron,[X,.038,h*.234],[X,.395,h*.171],.052,.037,7)
          for(const v of sides) g.cyl(worn,X+.073*v,.057,h*.234,.02,.018,.02,5)
        }
        plant(X,.001,-.269,.45,.39,3)
        plant(X-.16,.001,.32,.54,.52,0)
      }
      shade.panel(0xffffff,0,.008,0,3.06,1.31,[-PI*.5,0,0])
      g.rod(black,[-.916,.29,.142],[.916,.29,.142],.022,.022,6)
      if(keepsake) {
        g.box(0x745531,0,.801,.267,.398,.083,.018,[.177,0,0])
        text.panel(0xffffff,0,.802,.254,.38,.076,[-.177,PI,0])
        // A faded scarf left on the back of the river-facing seat.
        const path=[[.58,.487,.024],[.563,.516,.204],[.56,.776,.235],[.55,.962,.284],[.546,.975,.295],[.54,.975,.369],[.534,.963,.384],[.51,.646,.413],[.47,.414,.438],[.435,.298,.464]]
        let v=0
        const edge=([x,y,z],k)=>[x-.098+.0196*k,y,z+sin(k*1.33)*.007]
        for(let j=1;j<path.length;j++) {
          const a=path[j-1],b=path[j],len=Math.hypot(a[1]-b[1],a[2]-b[2])
          for(let k=0;k<10;k++) {
            cloth.quad(0xffffff,edge(a,k),edge(a,k+1),edge(b,k+1),edge(b,k),[k*.1,v,.1,len*1.28])
          }
          v+=len*1.28
        }
        for(let i=0;i<12;i++) g.rod(i%4?0x8a3825:0xb88b61,[.346+.016*i,.303,.464],[.341+.016*i,.241+r()*.032,.473],.005,.003,4)
      }
    })
  }
  bench(-6.71,-115.72,.16,false,true)
  bench(8.34,-115.38,-.14,false,false)
  bench(14.75,-113.89,-.61,true,false)
  function rail(a,b,lean) {
    const n=Math.ceil((b-a)/1.87),step=(b-a)/n
    const base=-118.48
    const pt=(x,h)=>{
      const t=lean===0?0:lean>0?Math.max(0,1-(b-x)/step):Math.max(0,1-(x-a)/step)
      const f=abs(lean)*t
      return [x,h*(1-f*.33),base-h*f*.74]
    }
    for(let j=0;j<=n;j++) {
      const x=a+step*j
      g.box(black,x,.067,base,.185,.132,.188)
      g.rod(j%3?iron:worn,pt(x,.088),pt(x,1.078),.047,.042,7)
      g.rod(iron,pt(x,.12),pt(x,.196),.064,.057,7)
      g.rod(iron,pt(x,1.055),pt(x,1.127),.063,.063,8)
      if(j===n)continue
      for(const h of [.205,.931,1.054])g.rod(h===.931?black:iron,pt(x,h),pt(x+step,h),h===1.054?.039:.022,h===1.054?.039:.022,7)
      for(let k=1;k<10;k++) {
        const u=x+step*k/10
        if(r()>.11)g.rod(k%3?iron:black,pt(u,.207),pt(u+r()*.036,.931),.015,.015,4)
      }
    }
  }
  for(const [a,b,d] of rails)rail(a,b,d)
  // A single, sun-bleached life ring on the rail, with a loop of old rope.
  g.frame(5.72,.741,-118.316,[.1,0,-.182],()=>{
    g.ring(0xb7522e,0,0,0,.273,.067,[0,0,0],32,8)
    g.ring(0xa78d63,0,0,.011,.375,.011,[0,0,0],28,4)
    const tape=new THREE.TorusGeometry(.273,.07,7,4,.32)
    for(let j=0;j<4;j++){
      const a=j*PI/2
      g.add(tape,0xd8cfb2,0,0,0,1,1,1,[0,0,a-.16])
      g.rod(0xcfbd91,[.29*cos(a),.29*sin(a),0],[.375*cos(a),.375*sin(a),0],.018,.016,5)
    }
    g.box(iron,0,.164,-.095,.07,.54,.11)
    g.box(black,0,.167,-.031,.176,.071,.19)
  })
  for(const x of [-11.05,11.37]) {
    for(const k of sides) {
      const X=x+k*.267
      g.chain(iron,[[X,.013,-118.56],[X,.512,-118.59],[X,.644,-118.75],[X,.62,-119.14],
        [X,.416,-119.29],[X,-2.87,-119.29]],.033,8)
      for(const h of [-.47,-1.93])g.bar(black,[X,h,-119.03],[X,h,-119.29],.08)
    }
    for(let j=0;j<9;j++) if(j!==5) g.rod(j%3?iron:worn,[x-.267,-.15-j*.312,-119.3],[x+.267,-.15-j*.312,-119.3],.026,.026,7)
  }
  for(const x of [-29.2,-18.56,-10.36,-3.81,3.78,12.17,21.07,29.78]) {
    const z=-118.26+(r()-.5)*.206
    shade.panel(0xffffff,x,.01,z,1.13,1.08,[-PI*.5,0,0])
    const c=r()<.5?0x99612f:0x524c38
    g.cyl(black,x,.046,z,.297,.102,.284,13)
    g.cyl(c,x,.14,z,.208,.107,.149,11)
    g.cyl(iron,x,.271,z,.149,.228,.123,11)
    g.cyl(c,x,.408,z,.146,.095,.238,12)
    g.cyl(0x98693f,x,.474,z,.241,.058,.205,13)
    for(let j=0;j<6;j++)g.cyl(worn,x+.245*cos(j*tau/6),.108,z+.245*sin(j*tau/6),.027,.035,.022,5)
    if(x===-3.81||x===12.17) {
      for(let i=0;i<3;i++)g.ring(0x9f885f,x,.17+.037*i,z,.185-.012*i,.019,[PI*.49,0,.083],14,5)
      g.chain(0x736343,[[x,.22,z+.17],[x+.26,.06,z+.22],[x+.58,.04,z+.39],[x+.82,.023,z+.32],[x+1.02,.02,z+.45]],.017,5)
    }
  }
}

function waterfront({wood,metal,piles,stone,shade,r,plant}) {
  const offset=random(126)
  const rockPalette=[0x756e5b,0x6e6961,0x5d594e,0x554f40,0x4c5241,0x67665a]
  const pick=a=>a[Math.floor(r()*a.length)]
  const rock=new THREE.IcosahedronGeometry(1,0)
  const pos=rock.attributes.position
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const d=1+.16*sin(x*5.4+y+z*7.6)
    pos.setXYZ(i,x*d+.12*z,y*d-.13*x,z*d)
  }
  rock.computeVertexNormals()
  function fragment(x,y,z,radius) {
    stone.add(rock,pick(rockPalette),x,y,z,radius,radius*(.42+.41*r()),radius*(.58+.38*r()),[r()*.4,r()*tau,r()*.42],null,.52)
  }
  function tuft(x,y,z,size,kind) {
    const a=tau*r()
    plant(x,y,z,size*.88,size,kind,a,.31*(r()-.5))
    plant(x,y,z,size*.91,size*.84,kind,a+1.63,.34*(r()-.5))
    if(y<=-.015)return
    shade.panel(0xffffff,x,.008,z,size*.97,size*.91,[-PI*.5,a,0])
    const u=a+offset()*PI
    plant(x+size*.077*cos(u),y,z+size*.077*sin(u),size*.96,size*.48,0,u,.32+offset()*.28,offset)
  }
  // Broken coping stones, timber buffers and the intertidal strip below.
  // Keep the centre landing open for the view through the lower arch.
  for(let x=-88;x<88;) {
    const w=1.42+r()*.76
    stone.box(pick(rockPalette),x+w/2,-.069,-118.936,w-.022,.245+r()*.052,.388,[.021*r(),.014*(r()-.5),.024*(r()-.5)],.33)
    if(abs(x)<41) {
      if(r()>.22) {
        const h=.36+r()*1.76
        plant(x,-.913*h+.03,-119.21,1+r()*1.2,h,2,r()*.24-.12,.031)
      }
      for(let i=0;i<7;i++) {
        const X=x+w*r()
        fragment(X,.012,-118.654+r()*.47,.034+r()*.105)
        if(i%2===0)tuft(X,.016,-118.69+r()*.36,(abs(x)<3?.23:.72)*(.48+r()),r()>.88?3:0)
      }
    }
    x+=w
  }
  for(let x=-53;x<57;x+=4.54+r()*.87) {
    if(abs(abs(x)-11.2)<.74)continue
    piles.box(0x78644a,x,-1.42,-119.202,.346,2.63,.248,[.016,0,.036*r()-.018],.63)
    for(const y of [-.44,-1.71]) {
      metal.box(black,x,y,-119.23,.381,.139,.289)
      for(const k of sides)metal.rod(worn,[x+.102*k,y,-119.34],[x+.102*k,y,-119.405],.034,.034,6)
    }
    if(r()>.39) metal.ring(worn,x,-.55,-119.401,.122,.025,[0,0,0],14,5)
  }
  for(let i=0;i<244;i++) {
    const x=r()*79-39.5
    const extent=.41+.52*(1+sin(x*.58+1.14))+.17*r()
    const z=-119.05-extent*(.21+1.19*r())
    const size=.253+.471*r()
    fragment(x,tide-.069+(r()-.52)*.34,z,size)
    if(r()<.67)tuft(x+.18*(r()-.5),tide-.079,z-.15,.43+.92*r(),r()>.45?1:0)
  }
  for(let j=0;j<172;j++) {
    const x=(r()>.5?-1:1)*(3.18+28*r())
    const z=-118.46+r()*.86
    const h=.41+r()*.66
    tuft(x,.012,z,h,r()<.33?3:0)
    if(r()>.48) {
      const a=r()*.14
      // End the ivy before each broken section of railing.
      const onRail=rails.some(([l,h,d])=>x>l+(d<0?1.96:.7)&&x<h-(d>0?1.96:.7))
      if(onRail)plant(x,1.026-h,-118.431,1.51,h,2,a)
      else plant(x,.008,z,.62*h,.51*h,3,a+.54,.23)
    }
  }
  for(const [X,Z] of [[-7.95,-115.44],[-5.56,-115.71],[9.37,-115.65],[7.42,-115.52],[4.29,-118.1],[-4.21,-118.04]]) {
    for(let j=0;j<13;j++) {
      const x=X+r()*.86-.43,z=Z+r()*.89-.45
      fragment(x,.002,z,.042+r()*.071)
      tuft(x,.002,z,.28+.54*r(),j%4===0?3:0)
    }
  }
  function piling(x,z,y,d,tilt=0,band=false) {
    const h=y+3.1
    piles.frame(x,y,z,[tilt,0,.48*tilt],()=>{
      piles.cyl(0x786349,0,-h/2,0,d*1.13,h,d,10)
      piles.cyl(0x947755,0,.012,0,d,.03,d*.92,10)
      for(let i=0;i<5;i++) {
        const a=tau*r(),D=(.47+r()*.41)*d
        const len=.051+.11*r()
        piles.box(0x947354,cos(a)*D,len*.29,sin(a)*D,.094,len,.057,[.24*r(),a,.27*r()])
      }
    })
    if(band) {
      metal.cyl(worn,x,y-.296,z,d+.027,.123,d+.021,10,[tilt,0,.48*tilt])
      metal.rod(black,[x,y-.32,z+d-.08],[x,y-.32,z+d+.066],.031,.031,5)
    }
    if(r()>.2) {
      const a=tau*r()
      tuft(x+.15*d,y+.021,z,d*1.69,0)
      plant(x+sin(a)*d,y-.79,z+cos(a)*d,d*2,.87,2,a)
    }
  }
  piling(-5.18,-122.6,-1.11,.211,0,true)
  for(const k of sides)for(let row=0;row<4;row++) {
    const x=k*(12.28+row*4.27)
    for(let j=0;j<5;j++) {
      const z=-120.38-j*3.15
      const bearer=row===2&&j<3
      if(r()>.847 && row>1&&!bearer)continue
      const dock=k===-1&&row<2&&j<3
      const y=dock?-.54-r()*.26:-2.31+1.82*r()
      piling(x,z,bearer?Math.max(-1.21-.21*j,y):y,.182+.136*r(),
        dock?.024:(bearer?.11:.36)*(r()-.5),dock||r()>.65)
    }
  }
  // Remnants of a pier behind the moored boat. The failed deck slopes
  // towards the river and breaks up before the final row of posts.
  for(const x of [-12.28,-16.55]) {
    wood.bar(0x735b43,[x,-.925,-119.04],[x,-1.664,-127.19],.294,.267)
    wood.bar(0x534535,[x,-1.36,-120.17],[x,-2.52,-123.76],.218,.178)
  }
  wood.bar(0x4d3e2f,[-14.47,-.925,-119.04],[-14.47,-1.651,-127.03],.258,.268)
  for(let j=0;j<3;j++) {
    const z=-120.38-j*3.15,y=-1.31-.286*j
    wood.bar(0x6e5037,[-16.71,y,z],[-12.11,y,z],.278,.245)
  }
  for(let j=0;j<29;j++) {
    if(j===4||j===11||j===18||j===23||r()<.18)continue
    const z=-119.364-.24*j,y=-.78-.022*j
    const gap=j>12?r()*2.22:0
    const sign=j%2?-1:1
    const c=r()>.57?0x796548:0x988066,a=.021*(r()-.5)
    const slope=j>12?r()*.052*sign:.009*r()
    const center=-14.42+gap*.5*sign
    const h=y-slope*sign*(2.1-gap*.5)
    wood.box(c,center,h,z,4.73-gap,.114,.215,[-.093,a,slope])
    for(const x of [-12.28,-14.47,-16.55]) {
      if(abs(x-center)>(4.61-gap)*.5)continue
      const d=x-center
      metal.cyl(black,x,h+.056+slope*d,z-a*d,.022,.012,.019,6)
    }
    if(j%3===0) {
      const X=center+(r()-.5)*(4.12-gap)
      tuft(X,h+slope*(X-center)+.041,z,.39+r()*.46,0)
    }
  }
  for(const k of sides) {
    const x=k*20.82
    wood.bar(0x6e5a49,[x,-1.527,-120.18],[x,-1.928,-126.81],.211,.238)
    wood.bar(0x71604a,[x,-2.24,-126.71],[x+3.11*k,-2.83,-129.46],.174,.17)
  }
}

// Build the skiff as a sequence of narrowing transverse frames. Each row
// of the profile is one lapstrake, with a separate lining and bent ribs.
function launch(hull) {
  const r=random(4880)
  const frames=[[-2.14,.58],[-1.86,.67],[-1.31,.768],[-.73,.831],[-.09,.853],
    [.45,.836],[.95,.773],[1.41,.646],[1.87,.473],[2.19,.236],[2.46,.023]]
  const x=-8.55,z=-124.7,yaw=1.28
  const white=0xfff9dc,blue=0x358a9d,dark=0x344947,cedar=0xc69262,rope=0xe4cca0
  const height=z=>.395+.088*pow(z/2.42,2)+.134*pow(Math.max(0,z/2.42),2)
  const outer=[0x724531,0x863724,0xbd512d,0xbc5332,white,0xe2dfc2,white,blue]
  const inner=[0x806042,0x9a7150,0xad8f64]
  function section([z,w],s) {
    const h=height(z)
    return [[0,-.23],[.47,-.174],[.691,-.072],[.86,.067],[.89,.109],
      [.931,h-.207],[.968,h-.122],[.99,h-.06],[1,h]].map(([p,y])=>[w*s*p,y,z])
  }
  function lining(q,s) {
    return q.slice(4).map(([x,y,z])=>[s*Math.max(0,s*x-.044),y,z])
  }
  hull.frame(x,tide,z,yaw,()=>{
    for(const s of sides) {
      const stations=frames.map(f=>section(f,s))
      for(let j=1;j<stations.length;j++) {
        const a=stations[j-1],b=stations[j]
        const u=lining(a,s),v=lining(b,s)
        for(let k=0;k<outer.length;k++) {
          hull.quad(outer[k],a[k],b[k],b[k+1],a[k+1])
          if(k>3)hull.bar(k===7?dark:0x976448,a[k],b[k],.012)
        }
        for(let k=0;k<u.length-1;k++) hull.quad(inner[k%3],u[k],v[k],v[k+1],u[k+1])
        for(let k=1;k<u.length;k++)hull.bar(0x93643c,u[k-1],u[k],.047,.056)
        hull.quad(0x8d714c,[0,.109,a[0][2]],[0,.109,b[0][2]],v[0],u[0])
        hull.bar(blue,u[4],v[4],.068,.079)
        hull.bar(0xc2ad7d,a[8],b[8],.029,.028)
        if(j===1) {
          for(let k=0;k<outer.length;k++) {
            const [xx,yy,zz]=a[k],next=a[k+1]
            hull.quad(outer[k],a[k],next,[0,next[1],zz],[0,yy,zz])
          }
          hull.bar(blue,a[8],[0,height(-2.14),-2.14],.074,.079)
        }
      }
      hull.cyl(dark,.832*s,.452,-.247,.023,.137,.022,7)
      hull.ring(0xbd9654,.832*s,.544,-.247,.042,.012,0,12,5)
      hull.bar(0x795735,[.61*s,.12,-1.36],[.61*s,.372,-1.36],.051)
      hull.box(0xb59264,.604*s,.329,-1.337,.07,.083,.41)
    }
    // The after transom and stem close the gunwales.
    hull.box(0xa48d68,0,.295,-2.114,1.006,.341,.042)
    hull.bar(0xaa7750,[0,-.188,2.455],[0,.655,2.455],.053,.061)
    hull.ring(worn,0,.538,2.491,.066,.018,[0,PI/2,0],13,5)
    for(let j=-4;j<=4;j++) {
      const len=4.16-abs(j)*.204
      hull.box(j%2?0xb89771:0x967354,j*.127,.116,-2.06+len*.5,.117,.031,len)
    }
    for(const [zz,w] of [[-1.34,1.37],[.068,1.55],[1.34,1.16]]) {
      for(const k of sides) {
        hull.box(k===-1?0xc29d78:0xb7895b,0,.313,zz+k*.088,w,.041,.169)
        for(const s of sides) hull.cyl(dark,s*(w*.5-.086),.336,zz+k*.088,.014,.009,.014,5)
        hull.bar(0x9b7350,[k*w*.35,.137,zz],[k*w*.411,.317,zz],.055)
      }
    }
    // One oar remains, wedged diagonally against the rowing bench.
    hull.frame(.138,.365,-.345,[.001,-.241,0],()=>{
      hull.rod(cedar,[0,0,-1.27],[0,0,1.161],.029,.024,9)
      hull.rod(0x7c552e,[0,0,.92],[0,0,1.177],.032,.031,8)
      hull.rod(0x9a5e35,[0,0,-.29],[0,0,.029],.034,.034,8)
      for(const k of sides)hull.quad(0xd2a564,[0,0,-.685],[k*.108,0,-.814],[k*.113,0,-1.376],[0,0,-1.387])
      hull.box(0x97432b,0,0,-1.31,.222,.019,.055)
    })
    // A rusted pail holds rainwater in the bow.
    hull.cyl(0xbb6942,-.394,.258,.754,.123,.24,.149,14)
    hull.cyl(0x283f3d,-.394,.379,.754,.138,.005,.138,14)
    hull.ring(0xe1c489,-.394,.382,.754,.147,.011,[PI/2,0,0],14,5)
    hull.ring(dark,-.394,.336,.754,.153,.008,[-1.26,0,0],16,4)
    for(let i=0;i<6;i++)hull.ring(rope,-.316,.149+i*.021,-.635,.155+i*.004,.012,[PI*.5,r(),.028],19,5)
    for(let i=0;i<95;i++) {
      const x=(r()-.5)*.87,z=(r()-.5)*2.64
      for(const s of sides) hull.quad(i%4?0x848b3c:0xb4ad57,[x,.134,z],[x+.023*s,.145,z+.027],
        [x+.019*s,.14,z+.048],[x,.146,z+.069])
    }
  })
  // A single slack painter tied around the pile, independent of the tide.
  const a=[x+2.527*sin(yaw),tide+.537,z+2.527*cos(yaw)]
  const p=[-5.18,-1.41,-122.6]
  const line=[]
  for(let j=0;j<=18;j++) {
    const t=j/18
    line.push([a[0]*(1-t)+(p[0]-.225)*t,a[1]*(1-t)+p[1]*t-.49*4*t*(1-t),a[2]*(1-t)+p[2]*t])
  }
  hull.chain(rope,line,.021,6)
  for(const k of [-1,0,1])hull.ring(rope,p[0],p[1]+k*.044,p[2],.243,.021,[PI/2,0,.002],19,5)
}

export function addWharf(scene,u) {
  const group=new THREE.Group()
  group.name='East River landing'
  scene.add(group)
  const metal=new Forms(),wood=new Forms(),text=new Forms(),plants=new Forms()
  const stone=new Forms(),piles=new Forms(),hull=new Forms(),cloth=new Forms(),shade=new Forms()
  const r=random(811027)
  const grain=timber()
  function plant(x,y,z,w,h,k,yaw=r()*PI,tilt=0,rng=r){
    const uv=[.5*(k%2)+.003,.5-.5*(k>>1)+.003,.494,.494]
    const tint=new THREE.Color().setScalar(.59+rng()*.54)
    plants.panel(tint,x,y+h*(k===2?.468:.397),z,w,h,[tilt,yaw,(rng()-.5)*.18],uv)
  }
  function mesh(batch,material,name) {
    if(!batch.i.length)return
    batch.mesh(group,material).name=name
  }
  const ctx={metal,wood,plants,text,r,plant,stone,piles,cloth,shade}
  landing(ctx)
  waterfront(ctx)
  launch(hull)
  cutBoards(wood)
  mesh(metal,weathered(u.gust.value,.22,.76,.87),'Cast iron')
  mesh(wood,patina(u,'board',grain),'Promenade slats')
  mesh(stone,patina(u,'rock'),'Riprap and coping')
  mesh(piles,patina(u,'pile',grain),'Fender piles')
  mesh(plants,reeds(u),'Salt grass')
  mesh(cloth,woven(),'Plaid scarf')
  mesh(hull,patina(u,'boat',grain),'The old skiff')
  const softness=picture(64,64,g=>{
    const color=g.createRadialGradient(32,32,0,32,32,32)
    color.addColorStop(0,'#000a');color.addColorStop(.54,'#0005');color.addColorStop(1,'#0000')
    g.fillStyle=color;g.fillRect(0,0,64,64)
  })
  const shadow=new THREE.MeshBasicMaterial({map:softness,transparent:true,depthWrite:false})
  shade.mesh(group,shadow,false,false).name='Contact shadows'
  const plaque=picture(512,96,g=>{
    g.fillStyle='#c2a670';g.fillRect(0,0,512,96)
    g.lineWidth=3;g.strokeStyle='#725635';g.strokeRect(6,6,500,84)
    g.fillStyle='#302818';g.font='bold 51px Georgia';g.textAlign='center'
    g.fillText('SAVE ME A SEAT',256,66,448)
  })
  mesh(text,new THREE.MeshLambertMaterial({map:plaque,vertexColors:true}),'Brass plaque')
  return group
}
