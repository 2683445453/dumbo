// Washington Street. One unit = one metre. A negative Z heads to the river.
export const blocks = [
  [-1,10.5, 30, -6, 7], [ 1,10.5, 30, -6, 6],
  [-1,10.5,-18,-46, 6], [ 1,10.5,-18,-46, 7],
  [-1,15,  -59,-94, 5], [ 1,15,  -59,-94, 6],
  [-1,10.5, 76, 41, 6], [ 1,10.5, 76, 41, 5],
].map(([side,inner,near,far,floors],style)=>({
  side,inner,near,far,floors,style,h:4.8+(floors-1)*3.65
}))
export const sun = [-.284,.672,-.693]
export const court={x:66.25,z:-76.6}
export const tankLocations=[[-18,13],null,null,[15.5,-37.5],[-20.5,-70],null,null,[18.5,50]]
export const cars = [
  { x:-4.91, z:.24, yaw:-.286, type:'cab' },
  { x:5.46, z:-27, yaw:3.02, type:'wagon' },
  { x:-5.8, z:-39, yaw:-.1, type:'sedan' },
  { x:9.65, z:-78, yaw:1.79, type:'van' },
  { x:5.34, z:23, yaw:-.015, type:'sedan' },
  { x:-19.8, z:-52, yaw:1.28, type:'wagon' }
]
export const crossings = [[-6,-18],[-46,-59],[41,30]]
export const lamps = [
  [7.47,-4.55],[-7.52,-19.7],[7.59,-43.9],[-8.2,-60.7],
  [8.55,-91.6],[-7.45,25.6],[7.57,44.8]
]
