import {random,clamp} from './forms.js'

// Soft stereo beds of foliage, tide and rain. Sparse short phrases sit on
// top of them. The context is only created inside a deliberate user gesture.
export function echoes(){
  const rng=random(7432)
  let ctx,master,wind,surf,rain,canopy,wet,near=0,down=0,on=false,last=-9,due=0
  const gain=(to,amp=0)=>{
    const g=ctx.createGain();g.gain.value=amp;g.connect(to);return g
  }
  function tone(freq,when,duration,level,pan,to,glide=1,attack=.016,release=.001){
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(to)
    const o=ctx.createOscillator(),env=gain(p)
    o.frequency.setValueAtTime(freq,when)
    o.frequency.exponentialRampToValueAtTime(freq*glide,when+duration)
    env.gain.setValueAtTime(.00001,when)
    env.gain.exponentialRampToValueAtTime(level,when+attack)
    env.gain.exponentialRampToValueAtTime(release*level,when+duration)
    o.connect(env);o.start(when);o.stop(when+duration+.025)
    o.onended=()=>{p.disconnect();env.disconnect();o.disconnect()}
  }
  function wash(hz,q,amp,rate,amount){
    const b=ctx.createBuffer(2,Math.floor(ctx.sampleRate*(3.6+rng())),ctx.sampleRate)
    for(let k=0;k<2;k++){
      const f=b.getChannelData(k)
      for(let j=0;j<f.length;j++)f[j]=rng()*2-1
    }
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    src.buffer=b;src.loop=true
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
    const motion=ctx.createOscillator(),mod=ctx.createGain()
    motion.frequency.value=rate;mod.gain.value=amount
    motion.connect(mod);mod.connect(filter.frequency)
    const layer=gain(master,amp)
    src.connect(filter);filter.connect(layer)
    motion.start();src.start()
    return layer
  }
  function setup(){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    master=gain(ctx.destination)
    wind=wash(280,.84,.158,.068,162)
    canopy=wash(2830,1.41,.039,.094,1114)
    rain=wash(4800,.97,0,.14,1050)
    surf=wash(606,.66,.014,.117,334)
    wet=gain(master,.18)
    const d=ctx.createDelay(.6),tail=gain(d,.29),low=ctx.createBiquadFilter()
    low.type='lowpass';low.frequency.value=3470
    d.delayTime.value=.227
    wet.connect(d);d.connect(low);low.connect(tail);low.connect(master)
    due=ctx.currentTime+.53
  }
  function phrase(t){
    const pan=rng()*1.64-.82
    if(down){
      for(let i=0;i<10;i++){
        const f=1300+rng()*1600
        tone(f,t+rng()*2.3,.056+rng()*.097,.001+rng()*.006,rng()*1.7-.85,master,1.38,.004)
      }
      due=t+1.9
    }else if(rng()<.28){
      const f=[329.63,440,493.88,659.255][Math.floor(rng()*4)]
      for(const ratio of [1,2.02,3.005,4.32]){
        tone(f*ratio,t,3.9/Math.sqrt(ratio),.013/ratio,pan,master,1.001,.078)
      }
      due=t+5.2+rng()*8.1
    }else{
      const f=(near>.75?1030:1890)+360*rng(),n=2+Math.floor(rng()*4)
      for(let j=0;j<n;j++){
        const start=t+j*.18,freq=f*(1+.045*j+.11*rng())
        tone(freq,start,.126,.013,pan,master,1.31,.036,.022)
        tone(freq*1.25,start+.091,.101,.007,pan,master,.78,.019)
        tone(freq,start,.17,.027,pan,wet,1.16,.022)
      }
      due=t+3.9+rng()*7.7
    }
  }
  function tick(pos,mood){
    if(!on||!ctx)return
    const t=ctx.currentTime
    if(t-last<.18)return
    near=clamp((-pos.z-66)/54)
    const high=clamp((pos.y-5)/25)
    down=mood===2
    const set=(layer,amount)=>layer.gain.setTargetAtTime(amount,t,.62)
    set(wind,.116+.107*high+.041*Math.sin(t*.549))
    set(canopy,(.035+.015*Math.sin(.72*t))*(1.-.84*near))
    set(rain,down?.129:0)
    set(surf,.013+.113*near+(down?.077:0))
    if(t>=due)phrase(t+.035)
    last=t
  }
  function mix(active){
    if(!ctx)return
    master.gain.setTargetAtTime(on&&active?.66:0,ctx.currentTime,.21)
  }
  async function toggle(active=true){
    if(!ctx)setup()
    if(ctx.state==='suspended')await ctx.resume()
    on=!on;mix(active);last=-9
    return on
  }
  return {toggle,tick,mix}
}
