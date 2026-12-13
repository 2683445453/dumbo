// Traces of the last journeys, tucked behind the outside truss. The subway
// follows the lower rails and never crosses the upper carriageway.
export function abandonedTransit(m) {
  const {cube,span,wire,sign,frame,leaves,r}=m
  const both=[-1,1]
  const shadow=0x191f20,blue=0x39494e,chrome=0xa2a399,silver=0x797d79
  const orange=0xbf7825,brick=0x965421,black=0x222422,steel=0x4a7784
  const glass=()=>[0x31454c,0x425b5d,0x526a71,0x233438][Math.floor(r()*4)]
  const grow=(x,y,z,w,h,yaw)=>leaves(x,y,z,w,h,yaw,0xd5dcbc,true,.02,r()*.17-.09)

  function railcar(cab) {
    cube(0,.28,0,2.31,.31,17.45,blue)
    for(const k of both) {
      cube(0,.175,k*6.4,2.3,.29,3.13,shadow)
      for(const z of [5.4,7.48]) wire([-1.08,.149,k*z],[1.08,.149,k*z],.22,black,'drum')
    }
    cube(0,1.69,0,2.78,2.48,18.02,chrome)
    cube(0,2.98,0,2.57,.18,18.03,silver)
    cube(0,3.094,0,2.19,.084,18.,blue)
    for(const s of both) {
      const side=(x,y,z,h,d,c,w=.07,key)=>cube(s*x,y,z,w,h,d,c,key)
      side(1.393,.52,0,.14,17.96,blue)
      side(1.393,2.82,0,.084,17.96,silver)
      for(let i=0;i<6;i++) side(1.408,.71+i*.118,0,.048,17.93,i%2?silver:0x8d908a)
      for(const z of [-6.87,-2.29,2.29,6.87]) {
        side(1.43,1.58,z,2.17,1.59,blue)
        for(const e of both) {
          side(1.474,1.58,z+e*.36,2.07,.69,0x858986)
          side(1.514,1.996,z+e*.36,.78,.56,glass(),.021,'pane')
        }
      }
      for(const z of [-8.32,-5.22,-3.94,-.64,.64,3.94,5.22,8.32]) {
        side(1.412,2.01,z,.97,1.22,blue)
        side(1.435,2.01,z,.86,1.09,glass(),.07,'pane')
        side(1.45,2.17,z,.043,1.14,silver)
      }
      for(let i=0;i<4;i++) grow(s*1.53,2.66,r()*16-8,.79+r()*1.35,1.48+r()*.99,1.57)
      sign('route',s*1.495,2.04,5.22,.85,.565,s*Math.PI*.5)
      cube(0,1.59,s*9.04,2.6,2.15,.12,silver)
      cube(0,1.68,s*9.13,.89,2.34,.12,shadow)
      for(const e of [-1,0,1]) cube(e*.887,2.04,s*9.2,.655,.84,.08,glass(),'pane')
      for(const e of both) {
        const x=e*1.04
        wire([x,.94,s*9.15],[x,.94,s*9.25],.177,blue,'drum')
        wire([x,.94,s*9.25],[x,.94,s*9.31],.11,cab?0xb29570:0x7c392d,'drum')
      }
    }
    if(cab) sign('route',.87,2.523,9.246,.61,.406)
  }

  function bus() {
    cube(0,.65,0,2.24,.32,8.99,black)
    cube(0,1.75,-.57,2.41,2.07,7.77,orange,'body')
    cube(0,2.72,-.57,2.47,.21,7.85,brick,'body')
    cube(0,2.83,-.57,2.36,.23,7.78,0xcb8c3e,'body')
    cube(0,2.955,-.58,2.12,.095,7.64,0xbf8942,'body')
    cube(0,1.26,3.98,1.74,.85,1.45,orange,'body')
    cube(0,1.24,4.711,1.42,.69,.09,black,'body')
    cube(0,.66,4.76,2.61,.226,.23,blue,'body')
    cube(0,.66,4.897,.42,.145,.031,0xc19451)
    cube(0,.71,-4.56,2.49,.26,.24,blue,'body')
    for(const z of [-2.6,.64]) {
      cube(0,3.04,z,.91,.13,1.12,0x755937,'body')
      cube(0,3.102,z,.76,.07,1.01,0x938a6e)
    }
    for(let j=0;j<10;j++) cube(0,3.008,-3.81+j*.71,2.12,.041,.052,0x945b2c)
    for(let j=0;j<4;j++) cube(j*.39-.585,1.24,4.787,.034,.51,.045,chrome)
    for(let j=0;j<6;j++) cube(0,1.012+j*.083,4.779,1.39,.03,.05,silver)
    for(const k of both) {
      const z=k>0?3.37:-4.512
      sign('school',0,2.736,z,1.32,.261,k>0?0:Math.PI)
      for(const side of both) for(let j=0;j<2;j++) {
        const x=(.778+.23*j)*side
        wire([x,2.742,z-.095*k],[x,2.742,z+.02*k],.106,blue,'drum')
        wire([x,2.742,z+.021*k],[x,2.742,z+.04*k],.083,j?0x933824:0xac6e30,'drum')
      }
      cube(k*.56,2.1,3.315,1.095,.968,.1,black,'body')
      cube(k*.56,2.1,3.371,1.017,.864,.024,glass(),'pane')
      span([k*.18,1.745,3.397],[k*.74,1.84,3.397],.019,.022,black)
      span([k*.47,1.807,3.403],[k*.97,2.13,3.403],.025,.014,black)
      cube(k*1.042,1.22,3.806,.671,.542,1.66,orange,'body')
      cube(k*1.037,1.185,4.65,.533,.244,.085,black,'body')
      for(const a of both) wire([k*(1.04+a*.12),1.185,4.69],[k*(1.04+a*.12),1.185,4.737],.086,a>0?0xb59759:0xcdc4a0,'drum')
      cube(k*1.357,1.211,4.32,.061,.146,.24,0xb3411c)
      for(let j=0;j<8;j++) cube(k*.869,1.486,3.526+j*.123,.026,.091,.052,brick)
      for(const y of [2.08,2.48]) wire([k*1.14,y,3.06],[k*1.524,y,3.42],.019,black)
      cube(k*1.52,2.28,3.42,.236,.48,.114,blue,'body')
      cube(k*1.527,2.29,3.362,.196,.432,.022,silver)
      for(const z of [-2.64,3.67]) {
        wire([k*.89,.47,z],[k*1.31,.47,z],.5,black,'drum')
        wire([k*1.31,.47,z],[k*1.334,.47,z],.283,blue,'drum')
        wire([k*1.334,.47,z],[k*1.354,.47,z],.227,silver,'drum')
        wire([k*1.354,.47,z],[k*1.382,.47,z],.128,black,'drum')
        for(let j=0;j<8;j++) cube(k*1.369,.47+Math.cos(j*.7854)*.184,z+Math.sin(j*.7854)*.184,.046,.045,.045,black)
      }
      for(const y of [.91,1.31,1.58]) cube(k*1.216,y,-.57,.07,.085,7.74,black)
      for(let j=0;j<9;j++) {
        const z=j*.83-3.91
        if(k<0 && j===8) continue
        cube(k*1.211,2.11,z,.07,.966,.798,black)
        cube(k*1.222,2.11,z,.086,.84,.705,glass(),'pane')
        cube(k*1.24,2.16,z,.07,.042,.715,silver)
        cube(k*1.239,1.576,z-.397,.04,1.686,.032,brick)
      }
      cube(k*.77,2.13,-4.478,.61,.83,.075,glass(),'pane')
      cube(k*.995,1.19,-4.49,.18,.39,.1,0x813426)
      for(const z of [-2.94,-1.86,.64,1.28]) grow(k*1.265,2.14,z,1.81,2.12,1.57)
    }
    cube(-1.268,1.57,2.68,.096,2.13,1.02,black)
    for(const z of [2.445,2.916]) for(const y of [1.09,2.078]) cube(-1.32,y,z,.035,.87,.385,glass(),'pane')
    grow(-.964,2.3,3.407,.886,1.136,0)
    grow(1.03,1.06,4.78,1.241,1.33,0)
    cube(0,1.76,-4.5,.92,1.72,.09,brick)
    cube(0,2.11,-4.56,.73,.73,.07,glass(),'pane')
    for(let j=0;j<19;j++) leaves(r()*1.72-.86,3+r()*.23,-3.78+r()*4,1.25,1.36,r()*3.14,0xebebc9,false,r()*1.36)
    for(let j=0;j<18;j++) leaves(.4+r(),.4+r()*.41,-4.59+r()*8.43,1.5,1.7,r()*3.14,0xc3d69a,false,r())
    for(let j=0;j<17;j++) leaves(-1.27-r()*.42,.24+r()*.37,-4.44+r()*7.98,1.12,1.23,r()*3,0xe0e2a7,false,r())
    for(let j=0;j<6;j++) leaves(.584+r()*.57,1.65,3.68+r()*.9,.71,.67,r()*3.14,0xe6e6c4,false,r())
  }

  for(let i=0;i<4;i++) frame(-11.95,28.5,69.25-18.76*i,0,()=>railcar(i===0))
  frame(-9.2,32.59,46.6,.17,bus)

  frame(-10.14,32.61,65.9,0,()=>{
    for(const x of [-4.47,4.47]) {
      cube(x,3.12,0,.21,6.24,.34,steel)
      cube(x,.28,0,.38,.56,.52,blue)
      span([x,4.86,0],[x*.64,5.96,0],.15,.21,steel)
    }
    cube(0,6.03,0,9.46,.21,.48,steel)
    cube(.31,6.01,.26,6.44,2.21,.17,blue)
    sign('sign',.31,6.01,.36,6.35,2.12)
    for(const x of [-2.66,-1.14,1.14,2.66]) cube(x+.31,6.01,.08,.1,2.3,.21,steel)
    grow(-2.47,5.88,.44,1.76,2.82,0)
    grow(3.25,5.95,.41,1.66,2.43,0)
  })
}
