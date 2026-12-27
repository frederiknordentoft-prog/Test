extends PropTrait
## Winds itself round the legs of the one it hits: for two seconds he cannot take a step, and the next blow fells him. What is
## limp (PropDef.winds) leaves the hands for it and falls off him when he gets loose.

const TIED_S := 2.0
var _wound := false           ## once for each throw


func _init() -> void:
	on_light = false
	zone = -1


func on_taken(_by: Node3D) -> void:
	_wound = false


func on_launched(_v: Vector3) -> void:
	_wound = false


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if _wound:
		return
	_wound = thrown
	victim.root_for(Player.DAZED_S if victim is Player else TIED_S)       # there are more of them than of him
	Rope.tie(victim, Rope.hue(prop), prop.def.material == Defs.Mat.METAL, prop if prop.def.winds else null, e.hitstop)
	fired(e.point)
