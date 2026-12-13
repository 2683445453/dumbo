import * as THREE from 'three'

// Projection in bridge coordinates keeps rain tracks vertical on the raked
// steelwork and corrosion continuous across adjacent instanced parts.
export function exposed(material,noise,surface) {
  if(!noise) return material
  material.customProgramCacheKey=()=> 'bridge-'+surface
  material.onBeforeCompile = shader => {
    shader.uniforms.bridgeNoise={value:noise}
    shader.vertexShader = 'varying vec3 vSpan; varying vec2 vEdge;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vSpan=(instanceMatrix*vec4(position,1.)).xyz;
        vEdge=uv;
      `)
    shader.fragmentShader = 'varying vec3 vSpan; varying vec2 vEdge; uniform sampler2D bridgeNoise;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec2 panel=vec2(vSpan.x+.72*vSpan.z,vSpan.y);
        vec3 pool=texture2D(bridgeNoise,panel*vec2(.11,.024)).rgb;
        vec3 chip=texture2D(bridgeNoise,(panel+vec2(.0,.4*vSpan.x-.83*vSpan.z))*.291).rgb;
        float sunbleach=.23*(pool.g-.5)+.48*(chip.r-.5);
        float below=1.-smoothstep(23.1,36.2,vSpan.y);
        diffuseColor.rgb*=1.+sunbleach;
        ${surface==='road'?`
          vec2 uvP=vSpan.xz;
          vec3 tuft=texture2D(bridgeNoise,uvP*vec2(.063,.041)).gba;
          float cover=smoothstep(.48,.63,.69*tuft.r+.15*tuft.g+.16*chip.g);
          float moss=cover*max(.13,smoothstep(.09,.9,max(tuft.b,abs(vEdge.x-.5)*2.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.098,.027)*(.42+.91*chip.g),moss);
          diffuseColor.rgb*=.72+.36*(tuft.g+chip.b)*.5;
        `:`
          vec2 bevel=1.-2.*abs(vEdge-.5);
          float edge=1.-smoothstep(.015,.058,min(bevel.x,bevel.y));
          float run=.48*pool.r+.25*pool.b+.27*chip.g;
          float rust=smoothstep(.674,.802,run+.074*edge+.034*below);
          vec3 oxide=vec3(.141,.049,.022)*(.46+chip.b);
          diffuseColor.rgb=mix(diffuseColor.rgb,oxide,rust*.84);
          diffuseColor.rgb*=.93+.16*edge;
          // Occlusion under the deck and along the water-stained tide course.
          float shelter=(1.-smoothstep(25.6,27.6,vSpan.y))*smoothstep(14.,25.,vSpan.y);
          float wet=1.-smoothstep(-1.4,.33,vSpan.y+.98*(pool.g-.5)+.44*(chip.r-.5));
          diffuseColor.rgb*=1.-.41*shelter-.21*wet;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.062,.017)*(.45+chip.g),wet*.92);
        `}
      `)
  }
  return material
}

// Paint, masonry, roadbed and vegetation cutouts for the East River span.
// All dimensions below refer to the painted sheet, not the world.
export function bridgePaint() {
  if (typeof document === 'undefined') return {}
  let seed = 7409
  const R = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  function paper(w,h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')
  }
  function finish(g) {
    const t = new THREE.CanvasTexture(g.canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  function rect(g,col,x,y,w,h) {
    g.fillStyle = col
    g.fillRect(x,y,w,h)
  }
  function oval(g,col,x,y,w,h,rot = 0) {
    g.beginPath()
    g.ellipse(x,y,w,h,rot,0,6.2832)
    g.fillStyle = col
    g.fill()
  }
  function line(g,col,w,x,y,u,v) {
    g.beginPath()
    g.moveTo(x,y)
    g.lineTo(u,v)
    g.lineWidth = w
    g.strokeStyle = col
    g.stroke()
  }
  // Reuse one small sheet of white noise for multiple grain scales.
  const dust = paper(256,256)
  const image = dust.createImageData(256,256)
  for(let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i+1] = image.data[i+2] = 255*R()
    image.data[i+3] = 255
  }
  dust.putImageData(image,0,0)
  function wear(g,power) {
    const {width:w,height:h} = g.canvas
    g.save()
    g.globalCompositeOperation = 'overlay'
    for(const [k,weight] of [[16,.17],[80,.13],[235,.15],[w,.2]]) {
      g.globalAlpha = weight * power
      for(let i = 0; i < k; i += 256)
        for(let j = 0; j < h*k/w; j += 256)
          g.drawImage(dust.canvas,i*w/k,j*w/k,256*w/k,256*w/k)
    }
    g.restore()
  }
  function steel() {
    const g = paper(384,1024)
    rect(g,'#498fb0',0,0,384,1024)
    // Rolled edges, butt seams, thin runs of iron oxide.
    for(let i=0; i<370; i++) {
      const x = R()*384, y = R()*1024
      rect(g,i%3?'#1d342f10':'#c6e9e50e',x,y,1+18*R(),10+R()*450)
    }
    for(const x of [0,325]) {
      rect(g,'#415968',x-3,0,65,1024)
      rect(g,'#6ba0b8',x,0,59,1024)
      rect(g,'#aac6c5',x,0,3,1024)
      rect(g,'#436671',x+55,0,4,1024)
    }
    for(const y of [0,927]) {
      rect(g,'#304857',0,y-4,384,103)
      rect(g,'#5487a8',0,y,384,94)
      rect(g,'#a7c6ce',0,y,384,4)
      rect(g,'#304857',0,y+92,384,3)
    }
    for(let i=0; i<146; i++) {
      const x = i%2 ? R()*384 : (i%4 ? 327 : 60) + (R()-.5)*42
      const y = i%4 ? R()*1024 : R()*130
      const w = R()**5 * 15 + 2
      rect(g,'#702f144c',x,y,w*.61,w*(4+R()*16))
      for(let j=0; j<w*2; j++) {
        const u=x+(R()-.5)*w*2.2, v=y+(R()-.5)*w*3.2
        oval(g,j%2?'#8c4c23b0':'#4c2f20ce',u,v,R()*w*.42,R()*w*.59)
      }
    }
    function rivet(x,y) {
      oval(g,'#314451',x+1,y+3,8,8)
      oval(g,'#76929b',x,y,7,7)
      oval(g,'#c0d2ce',x-2,y-3,4,2,-.5)
      if(R()<.25) rect(g,'#6e321850',x-2,y+7,4,10+R()*42)
    }
    for(let i=0; i<16; i++) for(const x of [18,43,341,366]) rivet(x,128+i*51)
    for(let i=0; i<8; i++) for(const y of [24,68,953,997]) rivet(i*48+24,y)
    wear(g,.9)
    return finish(g)
  }
  function stone() {
    const g = paper(768,512)
    rect(g,'#393831',0,0,768,512)
    for(let j=0; j<6; j++) {
      const y = 512*j/6, h = 512/6
      for(let i=-1; i<4; i++) {
        const x = i*192+(j%2)*96, w = 192
        rect(g,['#8b8574','#a19884','#868271','#807969','#b0a58f'][Math.floor(R()*5)],x+2,y+2,w-4,h-4)
        rect(g,'#38393155',x+2,y+1,w-4,5)
        rect(g,'#fffde94d',x+4,y+7,w-7,3)
        rect(g,'#dcd1b45d',x+2,y+4,4,h-13)
        for(let k=0; k<45; k++) {
          const u=x+R()*w, v=y+R()*h
          const surface = u>x+6 && u<x+w-6 && v>y+6 && v<y+h-6
          oval(g,surface?'#40372430':'#342d21b0',u,v,R()*7,R()*2.5,R()*2)
        }
      }
    }
    for(let i=0; i<160; i++) {
      const x=768*R(), y=R()**3*512
      rect(g,'#252a1a1a',x,y,R()*18,R()*280)
    }
    wear(g,1.35)
    return finish(g)
  }
  function asphalt() {
    const g = paper(384,768)
    rect(g,'#5b605a',0,0,384,768)
    for(let i=0; i<10; i++) rect(g,'#26272230',70+206*(i%2)+R()*14,0,8+R()*33,768)
    for(const x of [21,360]) rect(g,'#dcd6b2ac',x,0,5,768)
    rect(g,'#efe6c389',189,200,6,188)
    for(let i=0; i<26; i++) {
      let x=R()*384,y=R()*768
      for(let j=0; j<20; j++) {
        const u=x+R()*25-14, v=y+R()*10-2
        line(g,'#23262491',1+R()*1.5,x,y,u,v)
        x=u
        y=v
      }
    }
    for(let i=0; i<2600; i++) {
      const x = R()**3*102
      oval(g,i%2?'#7483449a':'#383f1d95',i%3?x:384-x,R()*768,R()*6,R()*6)
    }
    wear(g,1.25)
    return finish(g)
  }
  function leaves(ivy) {
    const g = paper(512,512)
    const pal = ['#203c2c','#355734','#4f783b','#739346','#97b958','#d0cc73']
    const leaf = (x,y,d,a,k) => {
      const c = Math.cos(a), s = Math.sin(a)
      const X=d*c,Y=d*s
      g.beginPath()
      g.moveTo(x-X,y-Y)
      g.quadraticCurveTo(x-.83*Y-.33*X,y+.83*X-.33*Y,x+X,y+Y)
      g.quadraticCurveTo(x+.78*Y-.37*X,y-.78*X-.37*Y,x-X,y-Y)
      g.fillStyle=pal[k]
      g.fill()
      if(d>5) line(g,'#dfed8e4f',.94,x-.87*X,y-.87*Y,x+.76*X,y+.76*Y)
    }
    function bunch(x,y,d,tone,amount) {
      for(let i=0; i<amount; i++) {
        const t=R()*Math.PI*2, r=Math.sqrt(R())*d
        const dx=Math.cos(t)*r, dy=Math.sin(t)*r
        const k=Math.min(5,Math.max(0,Math.floor(tone + R()*2 - dy/d - .4)))
        leaf(x+dx,y+dy,d*(.077+R()*.25),R()*Math.PI,k)
      }
    }
    if(ivy) {
      g.translate(15,35)
      g.scale(.94,.91)
      for(let i=0; i<17; i++) {
        let x=35+R()*442, y=0
        const length=(1-Math.abs(x-256)/430)*490
        const n=5+Math.floor(R()**.55*length/18), twist=R()*6
        for(let j=0; j<n; j++) {
          const u=x+Math.sin(j*.46+twist)*6+(R()-.5)*7, v=y+12+R()*6
          line(g,'#5d502c',2.6*(1-j/n)+1,x,y,u,v)
          x=u; y=v
          if(R()>.11) bunch(x,y,5+R()*17*(1-j/n)+6*(1-j/n),1+R()*2,27)
        }
      }
      for(let i=0; i<18; i++) bunch(38+R()*436,R()*55,26+R()*20,1.6+R()*1.8,110)
    } else {
      // Broken silhouettes of separate branchlets let daylight into each crown.
      for(let i=0; i<13; i++) {
        const t=i*2.4+R()*.4, r=98+R()*109
        const dx=Math.cos(t)*r, dy=Math.sin(t)*r
        const mid=2.1+R()*1.46-dy/184
        line(g,'#413a23',3,256,280,256+dx,260+dy)
        for(let j=0; j<6; j++) {
          const f=.22+j*.152, k=(j%2===0?1:-1)*(.13+R()*.26)
          const x=256+dx*f, y=280+f*(dy-20), u=x-dy*k, v=y+dx*k
          line(g,'#433d23',2,x,y,u,v)
          bunch(u,v,24+R()*19,mid+R()-.5,41)
          leaf(u,v,19,t+k,3)
        }
        bunch(256+dx,260+dy,33,mid,37)
      }
    }
    return finish(g)
  }
  function sign(route) {
    const w=route?384:768,h=256
    const g=paper(w,h)
    const bg=route?'#111818':'#23604d'
    const fg='#eee9cf'
    rect(g,bg,0,0,w,h)
    g.textAlign='center'
    if(route) {
      oval(g,'#bf6233',192,95,84,84)
      g.fillStyle=fg
      g.font='bold 143px Arial'
      g.fillText('D',192,145)
      g.font='bold 43px Arial'
      g.fillText('CONEY ISLAND',192,233)
    } else {
      g.lineWidth=7
      g.strokeStyle=fg
      g.strokeRect(11,11,w-22,h-22)
      g.fillStyle=fg
      g.font='bold 76px Arial'
      g.fillText('MANHATTAN',w*.5,94)
      g.font='bold 62px Arial'
      g.fillText('Canal Street',w*.5,181)
      for(const x of [95,673]) {
        line(g,fg,16,x,213,x,132)
        line(g,fg,15,x,130,x-29,167)
        line(g,fg,15,x,130,x+29,167)
      }
      for(let i=0;i<18;i++) {
        const x=w*R(),y=R()*58
        rect(g,'#672c184c',x,y,R()*21,R()*230)
        for(let j=0;j<11;j++) oval(g,j%2?'#6029138c':'#25311d77',x+R()*16,y*R(),2+R()*6,2+R()*8)
      }
      for(const x of [21,747]) for(const y of [20,235]) oval(g,'#a3a391',x,y,5,5)
    }
    wear(g,.86)
    return finish(g)
  }
  function school() {
    const g=paper(480,100)
    rect(g,'#cb8729',0,0,480,100)
    g.fillStyle='#29271e'
    g.textAlign='center'
    g.font='bold 68px Arial'
    g.fillText('SCHOOL BUS',240,77,446)
    for(let i=0;i<98;i++) rect(g,'#4b33233a',R()*480,R()*100,R()*6,1+R()*50)
    wear(g,1.21)
    return finish(g)
  }
  function pane() {
    const g=paper(256,256)
    const layers=g.createLinearGradient(32,4,140,251)
    layers.addColorStop(0,'#d0e5e9')
    layers.addColorStop(.28,'#91a3a1')
    layers.addColorStop(.44,'#586968')
    layers.addColorStop(.65,'#9bafa7')
    layers.addColorStop(1,'#536356')
    rect(g,layers,0,0,256,256)
    for(let i=0;i<14;i++) line(g,'#deeeee15',6+R()*19,R()*512-256,0,R()*112+247,256)
    for(let i=0;i<133;i++) rect(g,'#33281920',R()*256,R()*86,R()*5,R()*232)
    wear(g,.94)
    return finish(g)
  }
  function brace() {
    const g=paper(144,1024)
    rect(g,'#e6e4d6',0,0,144,1024)
    for(const e of [0,123]) {
      rect(g,'#9b9b8b',e,0,21,1024)
      rect(g,'#d4d3c4',e+2,0,17,1024)
      rect(g,'#eee9d4',e+2,0,4,1024)
      for(let i=0;i<19;i++) {
        const y=18+i*54
        oval(g,'#636358',e+10,y+1,5,5)
        oval(g,'#f7f2dd',e+9,y,4,4)
      }
    }
    for(let i=0;i<146;i++) {
      const x=R()*144,y=R()*1024
      rect(g,i%3?'#292a2320':'#81442538',x,y,1+R()*6,1+R()*34)
    }
    wear(g,.85)
    return finish(g)
  }
  return {
    steel:steel(),stone:stone(),asphalt:asphalt(),ivy:leaves(true),canopy:leaves(false),
    route:sign(true),sign:sign(false),school:school(),pane:pane(),brace:brace()
  }
}
