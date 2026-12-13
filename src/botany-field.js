// One field drives the verdigris in the road texture as well as the grass.
// It is safe to sample from a texture baker before a DOM or GL context exists.
export function random(seed) {
  return () => {
    let x = seed = seed + 0x6D2B79F5 | 0
    x = Math.imul(x ^ x >>> 15, x | 1)
    x ^= x + Math.imul(x ^ x >>> 7, x | 61)
    return ((x ^ x >>> 14) >>> 0) / 4294967296
  }
}

export const clamp = x => Math.min(1,Math.max(0,x))
export const smooth = (a,b,x) => {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}

const seed = random(6185)
const grid = Float32Array.from({length:16384}, () => 2*seed()-1)
export function field(x,y) {
  const i = Math.floor(x), j = Math.floor(y)
  const a = i&127, b = (i+1)&127, c = (j&127)<<7, d = ((j+1)&127)<<7
  x-=i; y-=j
  x*=x*(3-2*x); y*=y*(3-2*y)
  return (grid[c+a]*(1-x)+grid[c+b]*x)*(1-y)
    +(grid[d+a]*(1-x)+grid[d+b]*x)*y
}

function patch(x,z,w,h) {
  x/=w; z/=h
  return Math.max(0,1-x*x-z*z)
}

export function meadow(x,z) {
  const ax = Math.abs(x)
  const a = field(.27*x-2,.19*z+9)
  const b = field(x*.83,z*.7)
  const c = field(x*2.4,z*2.1)
  const d = field(x*5.5,z*5.2)
  const mottled = .48*b+.27*c+.14*d
  const cross = Math.min(Math.abs(z+12),Math.abs(z+52.5),Math.abs(z-35.5))
  const verge = smooth(3.5,6.8,ax+1.1*a+1.07*mottled)
  const sidewalk = verge*smooth(1.65,5.95,cross+.83*a+.87*b)
  // Locally the roots have forced their way through the pitching stones.
  const islands =
    patch(x-4.7,z-2.4,2.53,5.7)+patch(x+5.1,z-2.2,2.71,4.6)
    +patch(x-4.15,z+15.4,3.0,4.9)+patch(x+3.43,z+28.9,2.31,6.2)
    +patch(x-2.87,z+41,2.1,3.3)+patch(x+1.51,z+67.6,3.2,5.2)
  const island = smooth(.06,.78,islands+.51*mottled)
  const mud = smooth(.43,.95,.48*a+.87*b+.39*c+.27*d)
  const path = .18+.82*smooth(.35,3.63,ax+.45*a)
  return clamp(
    Math.max(sidewalk*(.78+.33*a+.55*mottled),island*(.82+.4*mottled))
    + path*mud*.59
  )
}
