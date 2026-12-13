import * as THREE from 'three'
import { regions, leafAtlas, barkAtlas, LEAF } from './botany-atlas.js'
import { random } from './botany-field.js'

export const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
export const tau=Math.PI*2

const leafVertex = /*glsl*/`
attribute vec4 root;
attribute vec3 span;
attribute vec3 spine;
attribute vec4 sheet;
uniform float leafTime;
`
const unfurl = /*glsl*/`
vec3 transformed=root.xyz + position.x*span + position.y*spine;
if (position.z!=0.) {
  transformed+=normalize(cross(span,spine))*position.z*length(spine);
}
float t=leafTime;
float gust = sin(dot(root.xyz,vec3(.45,.13,.28))-t*1.64);
float pulse = sin(dot(transformed,vec3(1.5,.72,-1.1))-t*2.71);
float flutter = sin(dot(transformed,vec3(4.2,1.51,3.6))-t*4.91);
float weight=position.y*root.w;
transformed.xz+=weight*vec2(.67*gust+.36*pulse+.17*flutter,.28*pulse-.16*gust);
transformed.y+=weight*(.11*flutter+.19*gust*position.x);
`

function makeLeaves(clock,quality) {
  const map=leafAtlas(quality)
  const common={map,side:THREE.DoubleSide,alphaTest:.32}
  const leaf=new THREE.MeshLambertMaterial({...common,vertexColors:true,alphaToCoverage:quality})
  const depth=new THREE.MeshDepthMaterial({...common,depthPacking:THREE.RGBADepthPacking})
  const position=s=>{
    s.uniforms.leafTime=clock
    s.vertexShader=leafVertex+s.vertexShader
      .replace('#include <begin_vertex>',unfurl)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=sheet.xy+uv*sheet.zw;')
  }
  depth.onBeforeCompile=position
  // A crown's normals point outwards from its volume, independent of which
  // side of a branch is visible. A narrow peak of forward scattering lets
  // translucent leaves glow between a low sun and the camera.
  leaf.onBeforeCompile=s=>{
    position(s)
    s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float lowPlant=1.-smoothstep(.24,.43,root.y);
      vColor.rgb*=1.-lowPlant*(1.-position.y)*.63;
      `).replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=normalize(objectNormal+(.31*position.x*span+.22*(position.y-.5)*spine)
                              * inversesqrt(.01+dot(spine,spine)));`)
    const lighting=THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',`
      float back = max(0., -dot(geometryViewDir,directLight.direction));
      float scatter = back*back*back*back;
      float wrapped=.25+.75*dotNL+.11*max(0.,-dot(geometryNormal,directLight.direction));
      vec3 irradiance = directLight.color * (vec3(wrapped)+vec3(1.1,.89,.27)*scatter);
      irradiance*=vec3(1.07,1.04,.9);`
    )
    s.fragmentShader=s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',lighting)
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);')
      .replace('#include <alphatest_fragment>',`
        #ifdef ALPHA_TO_COVERAGE
          if(diffuseColor.a<.225)discard;
        #else
          if(diffuseColor.a<alphaTest)discard;
        #endif
        diffuseColor.rgb/=max(.45,.13+.87*diffuseColor.a);
        diffuseColor.a=smoothstep(.14,.61,diffuseColor.a);`)
  }
  return {leaf,depth}
}

// A petiole and two vectors locate each spray in space. The closest leaves
// also bend across nine vertices, including in the directional shadow pass.
class Sprays {
  constructor(label,cast,density,curved) {
    this.label=label
    this.cast=cast
    this.density=density
    this.curved=curved
    this.pick=random(7117+label.length)
    this.root=[]; this.span=[]; this.spine=[]; this.sheet=[]
    this.normal=[]; this.color=[]
    this.bound=new THREE.Box3()
    this.extent=0
  }
  put(tile,p,w,h,n,light=1,wind=.05,warm=0) {
    // Thin the copies only after placement so both settings share the layout.
    // Preserve the entire chain of connected stems in every hanging runner.
    let scale=1
    if(this.density<1 && tile!==LEAF.PLANE_LEAF && (tile<LEAF.THICK || tile>LEAF.CREEPER)) {
      if(this.pick()>this.density)return
      scale=1+.25*(1-this.density)
    }
    this.root.push(p.x,p.y,p.z,wind)
    this.span.push(w.x*scale,w.y*scale,w.z*scale)
    this.spine.push(h.x,h.y,h.z)
    this.normal.push(n.x,n.y,n.z)
    this.sheet.push(...regions[tile])
    this.color.push(light*(1+warm*.36),light*(1+.08*warm),light*(1-.31*warm))
    this.bound.expandByPoint(p)
    this.extent=Math.max(this.extent,w.lengthSq(),h.lengthSq())
  }
  finish(scene,{leaf,depth}) {
    if(!this.root.length)return
    const geo=new THREE.InstancedBufferGeometry()
    if(this.curved) {
      const positions=[],uv=[],index=[]
      const wave=[-.07,0,-.09,.068,.19,.016,-.045,.105,-.13]
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){
        const k=j*3+i
        positions.push(i*.5-.5,j*.5,wave[k])
        uv.push(i*.5,j*.5)
        if(i*j)index.push(k-4,k-3,k-1,k-3,k,k-1)
      }
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      geo.setIndex(index)
    } else {
      geo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3))
      geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
      geo.setIndex([0,1,2,0,2,3])
    }
    for(const name of ['root','span','spine','sheet','normal','color']) {
      const stride=name==='root'||name==='sheet'?4:3
      geo.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(this[name]),stride))
      this[name]=null
    }
    geo.instanceCount=geo.attributes.root.count
    geo.boundingBox=this.bound.expandByScalar(Math.sqrt(this.extent)*1.32)
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new THREE.Sphere())
    const obj=new THREE.Mesh(geo,leaf)
    obj.name=this.label
    obj.castShadow=this.cast
    obj.receiveShadow=true
    obj.customDepthMaterial=depth
    scene.add(obj)
  }
}

// A parallel-transport tube joins every knot of a branch. No cylinder end
// caps or mitres are left showing where a bough changes direction.
class Boughs {
  constructor(quality) {
    this.quality=quality
    this.p=[];this.n=[];this.c=[];this.uv=[];this.index=[]
  }
  add(points,radii,ngon=6,light=1) {
    if(!this.quality)ngon=Math.max(3,Math.round(.69*ngon))
    const start=this.p.length/3
    const phase=points[0].x*5.12+points[0].z
    const a=v(), b=v(), t=v(), radial=v()
    let arc=0
    for(let i=0;i<points.length;i++) {
      const p=points[i]
      const radius=radii[i]
      t.subVectors(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]).normalize()
      if(i===0)a.set(0,Math.abs(t.y)<.85?1:0,Math.abs(t.y)<.85?0:1)
      else arc+=p.distanceTo(points[i-1])
      b.crossVectors(t,a).normalize()
      a.crossVectors(b,t).normalize()
      for(let k=0;k<=ngon;k++){
        const j=start+i*(ngon+1)+k, ang=k*tau/ngon
        radial.copy(a).multiplyScalar(Math.cos(ang)).addScaledVector(b,Math.sin(ang))
        const f=Math.cos(ang*3+phase+arc*.62)+.58*Math.sin(ang*5-phase-arc*.84)
        const r=radius*(1+f*.065)
        this.p.push(p.x+radial.x*r,p.y+radial.y*r,p.z+radial.z*r)
        this.n.push(radial.x,radial.y,radial.z)
        const shade=light*(1+.16*f)*(.65+.35*Math.min(1,p.y))
        this.c.push(shade,shade*(1+.06*radial.y),shade)
        this.uv.push(k/ngon,phase+arc/Math.max(.9,radii[0]*3.7))
        if(k && i>0)this.index.push(j-ngon-2,j-ngon-1,j-1,j-ngon-1,j,j-1)
      }
    }
  }
  finish(scene) {
    if(!this.index.length)return
    const g=new THREE.BufferGeometry()
    for(const [n,d,s] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3]])g.setAttribute(n,new THREE.Float32BufferAttribute(d,s))
    g.setIndex(this.index)
    this.p=this.n=this.c=this.uv=this.index=null
    const map=barkAtlas()
    const material=this.quality?
      new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.021,roughness:.96,vertexColors:true}):
      new THREE.MeshLambertMaterial({map,vertexColors:true})
    const mesh=new THREE.Mesh(g,material)
    mesh.name='Twisted wood'
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
}

export function nursery(scene,quality) {
  const clock={value:0}, layers=new Map(), wood=new Boughs(quality)
  const materials=makeLeaves(clock,quality)
  return {
    scene,
    beds:[],
    wood,
    layer(name,cast=true,density=.59,curved=false) {
      if(!layers.has(name))layers.set(name,new Sprays(name,cast,quality?1:density,quality&&curved))
      return layers.get(name)
    },
    finish() {
      wood.finish(scene)
      for(const batch of layers.values())batch.finish(scene,materials)
      layers.clear()
      return {atlas:materials.leaf.map,update(t){clock.value=t}}
    }
  }
}
