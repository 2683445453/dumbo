// A façade is authored in metres, with +u to the right and +d out into the street.
// Meshes contain a block's worth of geometry, so all tiny ironwork shares a draw.
import * as THREE from 'three'

const tones = new Map()
export function tint(value, gain = 1) {
  if (Array.isArray(value)) return gain === 1 ? value : value.map(v => v * gain)
  if (!tones.has(value)) tones.set(value, new THREE.Color(value).toArray())
  return tint(tones.get(value), gain)
}

export function sequence(start) {
  return (a = 0, b = 1) => {
    start = (Math.imul(1664525, start) + 1013904223) >>> 0
    return a + (b - a) * (start / 4294967296)
  }
}

const full = [0,0, 1,0, 1,1, 0,1]
export class Surface {
  constructor(kind) {
    this.kind = kind
    this.points = []
    this.normals = []
    this.tex = []
    this.colors = []
    this.indices = []
  }
  quad(a,b,c,d,color,uv,topColor) {
    const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2]
    const px = d[0]-a[0], py = d[1]-a[1], pz = d[2]-a[2]
    const nx = dy*pz-dz*py, ny = dz*px-dx*pz, nz = dx*py-dy*px
    const k = 127 / (Math.hypot(nx,ny,nz) || 1)
    const x = Math.round(nx*k), y = Math.round(ny*k), z = Math.round(nz*k)
    const i = this.points.length / 3
    this.indices.push(i,i+1,i+2, i,i+2,i+3)
    this.normals.push(x,y,z, x,y,z, x,y,z, x,y,z)
    this.points.push(...a,...b,...c,...d)
    const col = tint(color), upper = topColor ? tint(topColor) : col
    this.colors.push(...col,...col,...upper,...upper)
    if (this.kind==='work') return
    if (!uv && this.kind==='brick') {
      // Continuous bed joints across the bays and reveals. The photogrammetry
      // tile represents 37 courses, stretched slightly for local common brick.
      for (const p of [a,b,c,d]) {
        this.tex.push((Math.abs(nx)>Math.abs(nz) ? -p[2]*Math.sign(nx) : p[0]*(Math.sign(nz) || 1))/3.64,
          (Math.abs(y) > 90 ? p[2] : p[1])/3.02)
      }
    } else this.tex.push(...(uv || full))
  }
  finish(group, material, label, cast=true) {
    if (!this.indices.length) return
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3))
    geo.setAttribute('normal', new THREE.Int8BufferAttribute(this.normals, 3, true))
    // The large trim batch needs no UV stream. Use half precision for pigment
    // while retaining full precision for the per-window dimension and seed.
    if (this.kind==='glass') geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    else {
      const pigment=new THREE.Float16BufferAttribute(this.colors.length,3)
      for(let i=0;i<this.colors.length;i++) pigment.array[i]=THREE.DataUtils.toHalfFloat(this.colors[i])
      geo.setAttribute('color',pigment)
    }
    if (this.tex.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.tex,2))
    geo.setIndex(this.indices)
    geo.computeBoundingSphere()
    const mesh = new THREE.Mesh(geo,material)
    mesh.name = label
    mesh.castShadow = cast
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    group.add(mesh)
  }
}

export function mason() {
  const brick = new Surface('brick'), work = new Surface('work')
  const glass = new Surface('glass'), paint = new Surface('paint'), wood = new Surface('wood')
  return {
    brick, work, glass, paint, wood,
    install(root, materials, title) {
      const group = new THREE.Group()
      group.name = title
      root.add(group)
      brick.finish(group,materials.wall,'Flemish bond')
      work.finish(group,materials.metal,'Stone and iron')
      wood.finish(group,materials.timber,'Cedar and reclaimed boards')
      glass.finish(group,materials.panes,'Old sash windows',false)
      paint.finish(group,materials.print,'Enamel & lettering',false)
    }
  }
}

// Masks let cornices and attached objects forgo faces buried in masonry.
export const FRONT=1, LEFT=2, RIGHT=4, UP=8, DOWN=16, BACK=32, ALL=63
export class Elevation {
  constructor(batches, x, z, nx, nz, width, seed) {
    Object.assign(this, batches, {x,z,nx,nz,width})
    this.random = sequence(seed)
  }
  p(u,y,d) {
    return [this.x+u*this.nz+d*this.nx, y, this.z-u*this.nx+d*this.nz]
  }
  panel(surface,x0,x1,y0,y1,depth,color,uv,top) {
    surface.quad(this.p(x0,y0,depth),this.p(x1,y0,depth),this.p(x1,y1,depth),this.p(x0,y1,depth),color,uv,top)
  }
  block(surface,x,y,d,w,h,t,color,mask=31) {
    const l=x-w/2, r=x+w/2, b=y-h/2, a=y+h/2, f=d+t/2, q=d-t/2
    const A=this.p(l,b,f), B=this.p(r,b,f), C=this.p(r,a,f), D=this.p(l,a,f)
    const E=this.p(l,b,q), F=this.p(r,b,q), G=this.p(r,a,q), H=this.p(l,a,q)
    if (mask&FRONT) surface.quad(A,B,C,D,color)
    if (mask&LEFT) surface.quad(E,A,D,H,color)
    if (mask&RIGHT) surface.quad(B,F,G,C,color)
    if (mask&UP) surface.quad(D,C,G,H,tint(color,1.05))
    if (mask&DOWN) surface.quad(E,F,B,A,tint(color,.72))
    if (mask&BACK) surface.quad(F,E,H,G,color)
  }
  box(...args) { this.block(this.work,...args) }
  // Oriented beams are used for stringers, railings, angle irons, and pipes.
  beam(start,end,r,color,facets=4,thin=1,caps=false,surface=this.work) {
    const A=new THREE.Vector3(...this.p(...start)), B=new THREE.Vector3(...this.p(...end))
    const v=B.clone().sub(A).normalize()
    const lateral = Math.abs(v.y)>.98 ?
      new THREE.Vector3(this.nz,0,-this.nx) :
      new THREE.Vector3(-v.z,0,v.x).normalize()
    const other=v.clone().cross(lateral)
    const phase=facets===4 ? Math.PI/4 : 0
    const point=i=>{
      const a=i*Math.PI*2/facets+phase
      return lateral.clone().multiplyScalar(r*Math.cos(a)).addScaledVector(other,r*thin*Math.sin(a))
    }
    const edge=offset=>[offset.clone().add(A).toArray(),offset.clone().add(B).toArray()]
    const startEdge=edge(point(0))
    let prev=startEdge, two
    for(let i=1;i<=facets;i++) {
      const next=i===facets ? startEdge : edge(point(i))
      surface.quad(prev[0],next[0],next[1],prev[1],color)
      if (caps && i===2) two=next
      if (caps && i===3) {
        const one=edge(point(1))
        surface.quad(startEdge[1],one[1],two[1],next[1],color)
        surface.quad(next[0],two[0],one[0],startEdge[0],color)
      }
      prev=next
    }
  }
}
