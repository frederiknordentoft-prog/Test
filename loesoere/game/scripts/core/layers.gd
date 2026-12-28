class_name Layers
const WORLD := 1
const ACTOR := 1 << 1
const PROPS := 1 << 2
const DEBRIS := 1 << 3
const RAGDOLL := 1 << 9
const FLUNG := 1 << 10         ## the bones of a man in the air: they meet other men's, not each other
const RACK := 1 << 11         ## keeps bodies from going in between the shelves
const CASE := 1 << 12         ## all of a rack from its edge in: the player's head stays out of there, his hands do not
const GOODS := 1 << 13        ## what the shop has standing by the row, see Goods: nothing is stopped by it, blows and what flies look for it
