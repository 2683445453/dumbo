import * as T from 'three'
import {Forms,v,random,picture} from './forms.js'

// Small heart-shaped ivy leaves for foreground objects and the disused ferries.
export function creepers(seed){
  const stems=new Forms(),leaf=new Forms(),rng=random(seed)
  const palette=[0x536e26,0x8b9b2c,0x71992e,0x47692c,0x344f22,0x475b26,0x93ad37]
  function blade(p,r,phase=6.28*rng(),fall=rng()-.16,c){
    const d=v(Math.cos(phase),-fall,Math.sin(phase)).normalize()
    const b=v(-d.z,.68*(rng()-.5),d.x).normalize()
    const a=p.clone().addScaledVector(b,-r*.59).addScaledVector(d,-.18*r)
    const o=p.clone().addScaledVector(b,r*.59).addScaledVector(d,-.18*r)
    const t=d.clone().multiplyScalar(r*1.31)
    t.y-=r*.4
    leaf.quad(c||palette[(rng()*palette.length)|0],a.toArray(),o.toArray(),o.clone().add(t).toArray(),a.clone().add(t).toArray())
  }
  function trail(nodes,width=.12,thickness=.006){
    const pts=nodes.map(p=>v(...p)),crv=new T.CatmullRomCurve3(pts),len=crv.getLength()
    const res=Math.ceil(len/(width*1.09))
    const stem=crv.getPoints(res).map(a=>a.toArray())
    stems.chain(0x524829,stem,thickness,4)
    for(let j=0;j<res*3;j++){
      const k=(j+.3)/(res*3)
      const p=crv.getPoint(k)
      const a=3.142*j+rng()*1.54+k*5
      const r=width*(.38+.69*rng())*(1.05-.41*k)
      blade(p,r,a)
      if(rng()<.51)blade(p,r*.8,a+2.)
    }
  }
  function bush(x,y,z,r,n=90){
    const root=v(x,y,z)
    for(let i=0;i<n;i++){
      const size=(.11+.36*rng())*r
      const p=v(rng()-.5,rng()*.5,rng()-.5).multiplyScalar(r)
      blade(p.add(root),size,6.28*rng(),rng()-.74)
    }
  }
  function frame(x,y,z,rot,fn){
    stems.frame(x,y,z,rot,()=>leaf.frame(x,y,z,rot,fn))
  }
  function build(scene){
    const map=picture(192,192,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,165,125)
      g.addColorStop(0,'#feffbe');g.addColorStop(.68,'#c4e59d');g.addColorStop(1,'#708965')
      ctx.beginPath()
      ctx.moveTo(92,169)
      ctx.bezierCurveTo(-15,220,3,86,8,68)
      ctx.quadraticCurveTo(60,60,95,1)
      ctx.quadraticCurveTo(130,58,179,57)
      ctx.bezierCurveTo(177,151,210,205,92,169)
      ctx.fillStyle=g;ctx.fill()
      ctx.strokeStyle='#fcffe491';ctx.lineWidth=2
      ctx.beginPath();ctx.moveTo(94,178);ctx.lineTo(95,22)
      for(let i=45;i<149;i+=27){
        for(const side of [-1,1]){
          ctx.moveTo(94,i+23);ctx.quadraticCurveTo(95+side*32,i,95+side*58,i-1)
        }
      }
      ctx.stroke()
    })
    if(stems.i.length)stems.mesh(scene,new T.MeshLambertMaterial({vertexColors:true}),false)
    if(leaf.i.length)leaf.mesh(scene,new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.39}),true)
  }
  return {trail,blade,bush,frame,build}
}
