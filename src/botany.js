export { meadow } from './botany-field.js'
import { nursery } from './botany-batch.js'
import { addTrees } from './botany-trees.js'
import { addIvy } from './botany-ivy.js'
import { addGrass } from './botany-grass.js'

export function addBotany(scene,blocks,quality=true) {
  const world=nursery(scene,quality)
  addTrees(world,blocks)
  addIvy(world,blocks)
  addGrass(world)
  return world.finish()
}
