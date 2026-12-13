import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export {random,field,clamp,smooth} from './botany-field.js'

export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function picture(w,h,draw,raw=false){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  const ctx=cv.getContext('2d')
  draw(ctx,w,h,cv)
  const tex=new T.CanvasTexture(cv)
  if(!raw)tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}
export function tile(url,raw=false,aniso=6){
  const t=new T.TextureLoader().load(url)
  if(!raw)t.colorSpace=T.SRGBColorSpace
  t.anisotropy=aniso;t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
const cube=new T.BoxGeometry(), up=v(0,1,0),cache=new Map()
function reuse(name,make){
  if(!cache.has(name))cache.set(name,make())
  return cache.get(name)
}
const xyz=v(),normal=v(),m3=new T.Matrix3(),cf=new T.Color()
const euler=new T.Euler(),q=new T.Quaternion(),mx=new T.Matrix4(),a=v(),b=v(),axis=v(),mid=v(),sc=v()
function quat(rot){
  return rot?.isQuaternion ? rot : Array.isArray(rot)?
    q.setFromEuler(euler.set(rot[0]||0,rot[1]||0,rot[2]||0,'YXZ')):
    q.setFromAxisAngle(up,rot||0)
}
// Offline-style static mesh builder. Positions and colors are baked once, with
// one draw per material. Coordinates inside a frame are local to that frame.
export class Forms {
  constructor(){
    this.p=[];this.n=[];this.c=[];this.u=[];this.i=[]
    this.frameMatrix=new T.Matrix4()
  }
  frame(x,y,z,rot,make,scale=1){
    const old=this.frameMatrix
    this.frameMatrix=old.clone().multiply(mx.compose(a.set(x,y,z),quat(rot),sc.setScalar(scale)))
    make(this)
    this.frameMatrix=old
  }
  add(geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rot=0,uv,shade=0){
    const index=this.p.length/3
    const m=mx.compose(mid.set(x,y,z),quat(rot),sc.set(sx,sy,sz)).premultiply(this.frameMatrix)
    m3.getNormalMatrix(m)
    cf.set(color)
    const {position:P,normal:N,uv:U}=geo.attributes
    for(let i=0;i<P.count;i++){
      xyz.fromBufferAttribute(P,i).applyMatrix4(m)
      this.p.push(xyz.x,xyz.y,xyz.z)
      normal.fromBufferAttribute(N,i).applyNormalMatrix(m3)
      this.n.push(normal.x,normal.y,normal.z)
      const l=1-shade*Math.max(0,.5-P.getY(i))
      this.c.push(cf.r*l,cf.g*l,cf.b*l)
      if(uv)this.u.push(uv[0]+uv[2]*U.getX(i),uv[1]+uv[3]*U.getY(i))
      else if(U)this.u.push(U.getX(i),U.getY(i))
      else this.u.push(0,0)
    }
    if(geo.index)for(const i of geo.index.array)this.i.push(index+i)
    else for(let i=0;i<P.count;i++)this.i.push(index+i)
  }
  box(c,x,y,z,w,h,d,rot=0,shade=.09){
    this.add(cube,c,x,y,z,w,h,d,rot,null,shade)
  }
  round(c,x,y,z,w,h,d,r,rot=0,segments=1){
    const geom=reuse([w,h,d,r,segments].join(','),()=>new RoundedBoxGeometry(w,h,d,segments,r))
    this.add(geom,c,x,y,z,1,1,1,rot)
  }
  ball(c,x,y,z,w,h=w,d=w,rot=0,n=8){
    this.add(reuse('b'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.65))),c,x,y,z,w,h,d,rot)
  }
  cyl(c,x,y,z,r,h,rt=r,n=10,rot=0){
    const k=rt/r
    this.add(reuse('c'+n+','+k,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z,r,h,r,rot)
  }
  rod(c,p0,p1,r,rt=r,n=7){
    a.fromArray(p0);b.fromArray(p1);axis.subVectors(b,a);const h=axis.length()
    if(h<.00001)return
    mid.lerpVectors(a,b,.5)
    this.cyl(c,mid.x,mid.y,mid.z,r,h,rt,n,q.setFromUnitVectors(up,axis.normalize()))
  }
  chain(c,points,r,n=6){
    for(let i=1;i<points.length;i++)this.rod(c,points[i-1],points[i],r,r,n)
  }
  bar(c,p0,p1,w,d=w){
    a.fromArray(p0);b.fromArray(p1);axis.subVectors(b,a);const h=axis.length()
    mid.lerpVectors(a,b,.5)
    this.box(c,mid.x,mid.y,mid.z,w,h,d,q.setFromUnitVectors(up,axis.normalize()))
  }
  ring(c,x,y,z,r,t,rot=0,n=18,k=5){
    this.add(reuse('t'+[n,t/r,k].join(','),()=>new T.TorusGeometry(1,t/r,k,n)),c,x,y,z,r,r,r,rot)
  }
  // A flat panel, starting at its lower left, counter-clockwise.
  quad(c,p0,p1,p2,p3,uv=[0,0,1,1],back=false){
    const i=this.p.length/3
    a.fromArray(p0);b.fromArray(p1).sub(a)
    axis.fromArray(p2).sub(a)
    normal.crossVectors(b,axis).normalize().transformDirection(this.frameMatrix)
    cf.set(c)
    for(const p of [p0,p1,p2,p3]){
      xyz.fromArray(p).applyMatrix4(this.frameMatrix)
      this.p.push(xyz.x,xyz.y,xyz.z);this.c.push(cf.r,cf.g,cf.b)
      this.n.push(normal.x,normal.y,normal.z)
    }
    const [x,y,w,h]=uv
    this.u.push(x,y,x+w,y,x+w,y+h,x,y+h)
    this.i.push(i,i+1,i+2,i,i+2,i+3)
    if(back)this.i.push(i,i+2,i+1,i,i+3,i+2)
  }
  panel(c,x,y,z,w,h,rot=0,uv=null){
    this.add(reuse('p',()=>new T.PlaneGeometry()),c,x,y,z,w,h,1,rot,uv)
  }
  mesh(parent,material,cast=true,receive=true){
    const g=new T.BufferGeometry()
    for(const [name,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    g.setIndex(this.i)
    const m=new T.Mesh(g,material)
    m.castShadow=cast;m.receiveShadow=receive
    parent.add(m)
    this.p=[];this.n=[];this.c=[];this.u=[];this.i=[]
    return m
  }
}

// Shared flaking, dust and accumulated run-off across distant and close props.
export function weathered(noise,metal=.1,rough=.75,wear=.72){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:rough})
  m.onBeforeCompile=s=>{
    s.uniforms.patina={value:noise}
    s.uniforms.wearAmount={value:wear}
    s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 wP;\nuniform sampler2D patina;\nuniform float wearAmount;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 P=vec2(wP.x+wP.z*.53, wP.y-wP.z*.68+wP.x*.18);
      vec3 soil=texture2D(patina,P*.34).rgb;
      vec3 stain=texture2D(patina,P*vec2(.18,.076)).rgb;
      float rust=smoothstep(.605,.83,soil.r*.49+stain.b*.45+soil.g*.14);
      float grime=(stain.g-.5)*.57+(soil.b-.5)*.48;
      diffuseColor.rgb*=1.+wearAmount*grime;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.146,.052,.025)*(.46+soil.g),rust*wearAmount);
    `)
  }
  return m
}

export function noiseMap(seed,random,size=512){
  const rng=random(seed)
  const pixels=new Uint8Array(size*size*4)
  const vals=new Float32Array(size*size)
  for(let channel=0;channel<4;channel++){
    vals.fill(0)
    for(let n=4;n<=size;n*=2){
      const grid=Float32Array.from({length:n*n},()=>rng()-.5)
      const amp=(4/n)**[.47,.32,.52,.16][channel]
      for(let y=0;y<size;y++){
        const Y=y/size*n, row=Math.floor(Y)*n,next=(row+n)%(n*n)
        let f=Y-Math.floor(Y);f=f*f*(3-2*f)
        for(let x=0;x<size;x++){
          const X=x/size*n,i=Math.floor(X),j=(i+1)%n
          let k=X-i;k=k*k*(3-2*k)
          vals[y*size+x]+=amp*((grid[row+i]*(1-k)+grid[row+j]*k)*(1-f)+(grid[next+i]*(1-k)+grid[next+j]*k)*f)
        }
      }
    }
    for(let i=0;i<vals.length;i++)
      pixels[i*4+channel]=Math.max(0,Math.min(255,128+vals[i]*[176,140,178,111][channel]))
  }
  const tex=new T.DataTexture(pixels,size,size,T.RGBAFormat)
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
  return tex
}
