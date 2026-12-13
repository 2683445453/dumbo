// Original hand-lettered signs. One small atlas serves all shops and the ghost ad.
import * as THREE from 'three'
import {sequence} from './district-shapes.js'

const W=1536, H=1024
const shops = [
  ['TIDEWAY', 'PRINTING   •   BOOKBINDING', 0xb5a973],
  ['MORROW & SONS', 'HARDWARE   /   MARINE SUPPLIES', 0xd4ccae],
  ['EMPIRE COFFEE', 'SUPPLY   CO.      •      RECEIVING', 0xe1c59d],
  ['RIVER STREET', 'B  O  O  K  S', 0xe5cb92],
  ['GANNET', 'STORAGE   COMPANY', 0xdbd1b2],
  ['THE LOOM', 'S T U D I O S', 0xe1dfc9],
  ['EASTERN  COLD', 'S T O R A G E', 0xd5c6ab],
  ['Nº 57', 'EAST RIVER   /   WAREHOUSE', 0xe8c685]
]
export function shopMark(style) {return shops[style%shops.length][2]}
export function labelUV(row) {
  let x=2, y=0, w=762, h=956
  if (row>=0) {
    x=770; y=row*96+2; w=764; h=92
  }
  return [x/W,1-(y+h)/H,(x+w)/W,1-(y+h)/H,(x+w)/W,1-y/H,x/W,1-y/H]
}

export function posterUV(number) {
  const x=(784+number*94)/W, y=62/H
  return [x,0,x+48/W,0,x+48/W,y,x,y]
}
function canvas(w,h) {
  const a=document.createElement('canvas')
  a.width=w;a.height=h
  return a.getContext('2d')
}
function finish(ctx) {
  const map=new THREE.CanvasTexture(ctx.canvas)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=4
  return map
}
function star(c,x,y,size) {
  c.beginPath()
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5,r=i%2===0?size:size*.425
    c.lineTo(x+r*Math.sin(a),y-r*Math.cos(a))
  }
  c.closePath()
  c.fill()
}
function rule(c,x0,y0,x1,y1,r) {
  c.lineWidth=r;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()
}
function lettering(c,msg,x,y,w,h,face='Arial Black,Arial') {
  c.save()
  c.textAlign='center';c.textBaseline='alphabetic'
  c.font='900 100px '+face
  const m=c.measureText(msg)
  c.translate(x,y);c.scale(w/m.width,h/Math.max(20,m.actualBoundingBoxAscent))
  c.fillText(msg,0,0)
  c.restore()
}
function bean(c,x,y,turn) {
  c.save()
  c.translate(x,y)
  c.rotate(turn)
  c.beginPath();c.ellipse(0,0,42,72,0,0,2*Math.PI);c.fill()
  c.globalCompositeOperation='destination-out'
  c.beginPath();c.moveTo(0,-72);c.bezierCurveTo(-38,-28,35,28,0,72);c.lineWidth=9;c.stroke()
  c.restore()
}
function ad(c) {
  c.fillStyle=c.strokeStyle='#f6f1d6'
  c.lineWidth=7;c.strokeRect(22,24,724,902)
  c.lineWidth=2;c.strokeRect(36,38,696,874)
  for(const s of [-1,1]) {
    rule(c,384+78*s,111,384+290*s,111,6)
    rule(c,384+77*s,124,384+284*s,124,2)
    star(c,384+270*s,710,20)
    rule(c,384+143*s,711,384+237*s,711,5)
    rule(c,384+140*s,699,384+226*s,699,3)
  }
  star(c,384,111,44)
  const word='EMPIRE'
  for(let i=0;i<6;i++) {
    const a=(i-2.5)*.15
    c.save()
    c.translate(384,1030)
    c.rotate(a)
    lettering(c,word[i],0,-675,108,168,'Georgia,serif')
    c.restore()
  }
  rule(c,84,444,684,444,3)
  lettering(c,'COFFEE',384,599,642,129)
  bean(c,333,713,-.53);bean(c,432,707,.65)
  lettering(c,'B R O O K L Y N ,   N . Y .',384,875,572,50,'Georgia,serif')
}
export function paintAtlas() {
  const c=canvas(W,H)
  ad(c)
  c.fillStyle=c.strokeStyle='#fff'
  for(let i=0;i<shops.length;i++) {
    const [name,byline]=shops[i]
    const y=i*96
    const font=i===1 || i===2 || i===5?'Georgia,serif':'Arial Black,Arial'
    lettering(c,name,1152,y+59,Math.min(name.length*69,671),50,font)
    lettering(c,byline,1152,y+88,Math.min(byline.length*17,430),16,'Arial')
    rule(c,814,y+80,909,y+80,2)
    rule(c,1395,y+80,1490,y+80,2)
    if(i%2===0) {
      star(c,815,y+35,11)
      star(c,1489,y+35,11)
    }
  }
  lettering(c,'NO   PARKING     •     LOADING   ZONE',1152,846,675,62,'Arial')
  lettering(c,'F R E I G H T     3',1152,941,620,59,'Arial')
  // Torn notices in the unused strip under the enamel signs. A few of these
  // can only be read by walking right up to the columns at the intersection.
  const notices=[
    ['EAST RIVER','FERRY','LAST BOAT 7PM'],
    ['PUBLIC','NOTICE','KEEP CLEAR'],
    ['RIVER ST.','BOOKS','READING  8PM'],
    ['WAREHOUSE','CLOSED','UNTIL FURTHER NOTICE'],
    ['BROOKLYN','JAZZ','SATURDAY NIGHT'],
    ['DISTRICT','7','AT THE PIER'],
    ['SUMMER','FAIR','SUNDAY  JUNE 12'],
    ['OPEN AIR','CINEMA','AFTER DARK']
  ]
  const r=sequence(8156)
  for(let i=0;i<notices.length;i++) {
    const [top,title,detail]=notices[i]
    c.save()
    c.translate(784+94*i,962)
    c.fillStyle=['#ead2aa','#e8d3be','#d6d2bd','#dfbe8a'][i%4]
    c.beginPath();c.moveTo(1,2);c.lineTo(47,1)
    for(let j=47;j>=1;j-=2) c.lineTo(j,r(54,61))
    c.closePath();c.fill()
    c.fillStyle=c.strokeStyle=i%3===1?'#6f241d':'#293533'
    lettering(c,top,24,11,37,6,'Arial')
    rule(c,4,14,44,14,1)
    lettering(c,title,24,34,37,17,'Georgia,serif')
    lettering(c,detail,24,43,39,5,'Arial')
    for(let j=0;j<3;j++) rule(c,5,46+2*j,r(32,43),46+2*j,.72)
    c.restore()
  }
  return finish(c)
}

// A small periodic environment of distant warehouses and trees for reflection
// in the old panes, displaced per window and sampled along its reflected ray.
export function createPanorama() {
  const c=canvas(1024,512), r=sequence(220041)
  const grad=c.createLinearGradient(0,0,0,512)
  grad.addColorStop(0,'#80b4ca')
  grad.addColorStop(.38,'#f5f4e1')
  grad.addColorStop(.6,'#8a9090')
  grad.addColorStop(1,'#181f21')
  c.fillStyle=grad
  c.fillRect(0,0,1024,512)
  for(let z=0;z<2;z++) {
    let x=0
    while(x<1024) {
      const w=Math.floor(r(62,140)),y=Math.floor(r(112,228)+z*86)
      c.fillStyle=['#878887','#968778','#6f7574','#99a2a2','#56646c'][Math.floor(r(0,5))]
      c.fillRect(x,y,w,512-y)
      c.fillRect(x+8,y-12,w*.3,18)
      for(let j=x+5;j<x+w-7;j+=15) {
        for(let k=y+12;k<442;k+=21) {
          c.fillStyle = r()<.27 ? '#93a2a6' : '#2a3c42'
          c.fillRect(j,k,10,16)
          c.fillStyle='#7f8482';c.fillRect(j,k+4,10,1);c.fillRect(j+4,k,1,16)
        }
      }
      x+=w
    }
  }
  for(let i=0;i<70;i++) {
    const x=r(0,1024),y=r(225,380)
    for(let j=0;j<36;j++) {
      c.fillStyle=['#405945','#7f8952','#6a733e','#374532','#3c6150'][Math.floor(r(0,5))]
      c.beginPath();c.arc(x+r(-61,61),y+r(-45,45),r(5,32),0,Math.PI*2);c.fill()
    }
  }
  const tex=finish(c)
  tex.wrapS=THREE.RepeatWrapping
  return tex
}

// The red channel tracks soot on large areas. Green has long rain streaks,
// blue is fine pitting, and alpha is the accumulated scale for peeling paint.
export function weatherMask() {
  const n=256, data=new Uint8Array(n*n*4), random=sequence(24491)
  const noise = new Float32Array(n*n)
  for(let i=0;i<noise.length;i++) noise[i]=random()
  const get=(x,y,a,b)=>noise[(x%a)+n*(y%b)]
  function field(x,y,a,b) {
    x*=a/n;y*=b/n
    const i=x|0,j=y|0
    const fx=x-i, fy=y-j
    const m=fx*fx*(3-2*fx), t=fy*fy*(3-2*fy)
    return ((1-m)*get(i,j,a,b)+m*get(i+1,j,a,b))*(1-t)+
        ((1-m)*get(i,j+1,a,b)+m*get(i+1,j+1,a,b))*t
  }
  let i=0
  for(let y=0;y<n;y++) {
    for(let x=0;x<n;x++) {
      const grain=noise[y*n+x]
      const soot=field(x,y,8,8)*.51+field(x,y,17,17)*.27+field(x,y,45,45)*.15+grain*.07
      data[i++]=255*soot
      data[i++]=255*(field(x,y,55,4)*.51+field(x,y,125,6)*.28+field(x,y,234,9)*.21)
      data[i++]=255*grain
      data[i++]=255*(field(x,y,22,22)*.31+field(x,y,56,56)*.25+field(x,y,114,114)*.19+grain*.25)
    }
  }
  const mask=new THREE.DataTexture(data,n,n)
  mask.wrapS=mask.wrapT=THREE.RepeatWrapping
  mask.generateMipmaps=true
  mask.minFilter=THREE.LinearMipmapLinearFilter
  mask.magFilter=THREE.LinearFilter
  mask.needsUpdate=true
  return mask
}
