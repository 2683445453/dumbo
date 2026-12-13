import * as T from 'three'

const vertex=/*glsl*/`
  varying vec2 uv0;
  void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const common=/*glsl*/`
  varying vec2 uv0;
  uniform sampler2D frame,depthBuffer;
  uniform vec2 pixel,frustum,clipZ;
  uniform mat4 eyeWorld;
  uniform vec3 sol,sunColor;
  uniform float rain,gold,scatter,exposure;
  float bayer(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  float zAt(vec2 st){
    float z=textureLod(depthBuffer,st,0.).r;
    return clipZ.x/(1.-z*clipZ.y);
  }
  vec3 ray(vec2 st){return vec3((2.*st-1.)*frustum,-1.);}
  vec3 worldRay(vec2 st){return mat3(eyeWorld)*ray(st);}
  float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`
// A half-size buffer shares reconstructed depth between the diffuse contact
// shading and the integral of sunlight along each eye ray. Reuse the actual
// directional shadow atlas so every opening in a fire escape admits light.
const airPass=/*glsl*/`
  #include <packing>
  uniform sampler2D shadowTex;
  uniform mat4 lightMatrix;
  vec3 xyz(vec2 st){return ray(st)*zAt(st);}
  vec3 grad(vec3 p,vec2 d){
    vec3 a=xyz(uv0+d)-p,b=p-xyz(uv0-d);
    return abs(a.z)<abs(b.z)?a:b;
  }
  float cavities(float depth,float seed){
    if(depth>126.)return 1.;
    vec3 p=ray(uv0)*depth;
    vec3 N=normalize(cross(grad(p,vec2(pixel.x,0.)),grad(p,vec2(0.,pixel.y))));
    float radius=min(2.1,.64+depth*.026);
    float r=clamp(radius*.5/frustum.y/depth,pixel.y*4.,.15);
    float a=6.283185*seed;
    vec2 v=vec2(cos(a),sin(a));
    float occ=0.;
    for(int i=0;i<AO_COUNT;i++){
      float k=(float(i)+.68)/float(AO_COUNT);
      vec2 d=v*vec2(pixel.x/pixel.y,1.)*(pixel.y*1.12+k*k*r);
      vec3 D=xyz(uv0+d)-p;
      float dist2=dot(D,D)+.00001;
      float cosTerm=max(0.,dot(N,D)*inversesqrt(dist2)-.122);
      occ+=cosTerm*max(0.,1.-dist2/(radius*radius));
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
    }
    return clamp(1.-(2.31/float(AO_COUNT))*occ,.38,1.);
  }
  float scatterIntegral(vec3 V,float dist,float jitter){
    float limit=min(92.,dist);
    vec3 start=(lightMatrix*vec4(eyeWorld[3].xyz,1.)).xyz;
    vec3 stepV=(lightMatrix*vec4(V,0.)).xyz*(limit/float(SUN_COUNT));
    vec3 p=start+stepV*jitter;
    float energy=.0;
    float y=eyeWorld[3].y;
    for(int i=0;i<SUN_COUNT;i++){
      float t=(float(i)+jitter)*(limit/float(SUN_COUNT));
      float m=unpackRGBAToDepth(textureLod(shadowTex,p.xy,0.));
      float edge=.5-max(abs(p.x-.5),abs(p.y-.5));
      float density=max(0.,1.-t/96.)*(1.-.82*smoothstep(5.,42.,y+V.y*t));
      energy+=step(p.z-.00012,m)*smoothstep(.0,.041,edge)*density;
      p+=stepV;
    }
    return energy*limit/(float(SUN_COUNT)*52.);
  }
  void main(){
    float d=zAt(uv0);
    vec3 w=worldRay(uv0);
    float j=bayer(gl_FragCoord.xy);
    float ao=cavities(d,j);
    float s=scatterIntegral(normalize(w),d*length(w),j);
    gl_FragColor=vec4(ao,s,min(1.,sqrt(d/180.)),1.);
  }
`
const bloom=/*glsl*/`
  varying vec2 uv0;
  uniform sampler2D tex;
  uniform vec2 offset;
  uniform float start;
  vec3 tap(vec2 st){
    vec3 c=texture2D(tex,st).rgb;
    if(start>.5){
      float l=dot(c,vec3(.235,.661,.104));
      c=clamp(c,0.,4.)*smoothstep(.31,1.3,l);
    }
    return c;
  }
  void main(){
    vec2 d=offset;
    vec3 c=tap(uv0)*.2;
    c+=.2*(tap(uv0+d)+tap(uv0-d)+tap(uv0+vec2(-d.x,d.y))+tap(uv0+vec2(d.x,-d.y)));
    gl_FragColor=vec4(c,1.);
  }`
const grade=/*glsl*/`
  uniform sampler2D air,bloom0,bloom1,bloom2;
  uniform vec2 airPx;
  vec2 resolveAir(float d){
    float z=min(1.,sqrt(d/180.));
    vec3 m=texture2D(air,uv0).xyz;
    vec2 sum=m.xy*.65;
    float total=.65;
    for(int i=0;i<6;i++){
      float a=float(i)*1.04719755+.23;
      vec2 v=vec2(cos(a),sin(a))*airPx;
      vec3 data=texture2D(air,uv0+v*1.15).rgb;
      float w=1.-smoothstep(.006,.083,abs(data.b-z));
      sum+=data.xy*w;
      total+=w;
    }
    return sum/total;
  }
  vec3 film(vec3 x){
    x=max(x,vec3(.0));
    vec3 f=(x*(2.51*x+.041))/(x*(2.43*x+.61)+.148);
    vec3 soft=x/(x+.483);
    vec3 col=mix(f,soft,.23);
    col=pow(clamp(col,0.,1.),vec3(.454545));
    float y=lum(col);
    col=mix(vec3(y),col,1.092-rain*.16);
    col*=vec3(.979,1.,1.024);
    col=(col-.36)*1.092+.36;
    col+=vec3(.031,.056,.069)*pow(max(0.,1.-y),3.);
    col+=vec3(.04,.011,-.045)*smoothstep(.4,1.,y);
    return col;
  }
  void main(){
    vec3 dir=normalize(worldRay(uv0));
    float d=zAt(uv0);
    vec2 fog=resolveAir(d);
    vec3 glints=texture2D(bloom0,uv0).rgb*.041+texture2D(bloom1,uv0).rgb*.049+texture2D(bloom2,uv0).rgb*.068;
    vec3 color=texture2D(frame,uv0).rgb;
    float lit=lum(color);
    float ao=mix(fog.r,1.,smoothstep(.12,.64,lit));
    color*=ao;
    float theta=max(0.,dot(dir,sol));
    float sunPhase=.048+.118*pow(theta,4.)+.175*pow(theta,12.);
    vec3 glow=sunColor*sunPhase*fog.g*scatter;
    color+=glow+glints*vec3(1.03,1.,.927);
    vec2 q=uv0-.5;
    color*=exposure*(1.027-.59*dot(q,q));
    color=film(color);
    float grain=bayer(gl_FragCoord.xy);
    color+=.017*(grain-.5);
    gl_FragColor=vec4(color,1.);
  }
`
const blit=/*glsl*/`
  varying vec2 uv0;
  uniform sampler2D now,last;
  uniform float dissolve;
  void main(){
    vec3 c=texture2D(now,uv0).rgb;
    if(dissolve>0.)c=mix(c,texture2D(last,uv0).rgb,dissolve);
    gl_FragColor=vec4(c,1.);
  }
`
export function makeLens(r,light,hdr,quality){
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  // Sample counts vary across GPU/format pairs. Pick a common count so
  // distant suspenders remain legible on a small phone render target.
  const gl=r.getContext()
  const counts=fmt=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)||[])
  const depthCounts=counts(gl.DEPTH_COMPONENT24)
  const available=counts(hdr?gl.RGBA16F:gl.RGBA8).filter(n=>depthCounts.includes(n))
  const samples=(quality?[4,2]:[2,4]).find(n=>available.includes(n))||0
  const frame=new T.WebGLRenderTarget(1,1,{
    type,samples,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),resolveDepthBuffer:true
  })
  const air=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
  const levels=Array.from({length:6},()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
  let output=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),previous=output.clone()
  let cutAt=-9999
  const val=x=>({value:x}),vec=()=>val(new T.Vector2())
  const u={
    ...light.u,frame:val(frame.texture),depthBuffer:val(frame.depthTexture),
    air:val(air.texture),pixel:vec(),frustum:vec(),clipZ:vec(),eyeWorld:val(null),
    lightMatrix:val(light.key.shadow.matrix),shadowTex:val(null),
    tex:val(null),offset:vec(),start:val(0),airPx:vec(),
    bloom0:val(levels[1].texture),bloom1:val(levels[3].texture),bloom2:val(levels[5].texture),
    now:val(null),last:val(null),dissolve:val(0)
  }
  const shader=(fragmentShader,defines={})=>new T.ShaderMaterial({uniforms:u,defines,
    vertexShader:vertex,fragmentShader,depthTest:false,depthWrite:false})
  const scatter=shader(common+airPass,{AO_COUNT:quality?15:8,SUN_COUNT:quality?35:16})
  const diffuse=shader(bloom),tone=shader(common+grade),present=shader(blit)
  const cam=new T.OrthographicCamera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),scatter)
  quad.frustumCulled=false
  function draw(dst,material){
    quad.material=material;r.setRenderTarget(dst);r.render(quad,cam)
  }
  function resize(w,h){
    output.setSize(w,h);previous.setSize(w,h)
    frame.setSize(w,h)
    const step=quality?2:3
    air.setSize(Math.ceil(w/step),Math.ceil(h/step))
    for(let i=0;i<levels.length;i++){
      const k=[3,3,7,7,16,16][i]
      levels[i].setSize(Math.ceil(w/k),Math.ceil(h/k))
    }
    u.pixel.value.set(1/w,1/h);u.airPx.value.set(1/air.width,1/air.height)
    cutAt=-9999
  }
  function render(scene,camera){
    r.setRenderTarget(frame)
    r.render(scene,camera)
    const e=camera.projectionMatrix.elements
    u.frustum.value.set(1/e[0],1/e[5])
    u.clipZ.value.set(camera.near,1-camera.near/camera.far)
    u.eyeWorld.value=camera.matrixWorld
    u.shadowTex.value=light.key.shadow.map.texture
    draw(air,scatter)
    for(let i=0;i<levels.length;i++){
      const src=i===0?frame:levels[i-1],dst=levels[i]
      u.tex.value=src.texture
      const k=i%2?1.41:.87
      u.offset.value.set(k/src.width,k/src.height)
      u.start.value=+(i===0);draw(dst,diffuse)
    }
    draw(output,tone)
    u.now.value=output.texture;u.last.value=previous.texture
    u.dissolve.value=1-T.MathUtils.smoothstep(performance.now()-cutAt,0,640)
    draw(null,present)
  }
  return {render,resize,samples,transition(){
    const temp=previous;previous=output;output=temp
    cutAt=performance.now()
  },get dissolving(){return performance.now()-cutAt<700}}
}
