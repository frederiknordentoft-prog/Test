extends PropTrait
## The first hard blow or throw knocks a hole in it, and it runs out under whoever it hit. Going to pieces it always does.

const RADIUS := 1.0
const LIFE_S := 20.0
var _holed := false


func _init() -> void:
	on_light = false


func on_hit(_e: HitEvent, victim: Actor, _thrown: bool) -> void:
	if prop.hp > 1:                 # else it goes to pieces when the hit stop is over, and not a drop before
		_run_out(victim.body_at())


## Whole it keeps the water: one whose last blow this is goes to pieces from it.
func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	if prop.hp > 1:
		_run_out(prop.global_position)
	elif prop.state == Defs.PropState.THROWN and prop.wear():
		prop.break_after(1)


func on_break(at: Vector3, _v: Vector3) -> void:
	_holed = false
	_run_out(at)


func _run_out(at: Vector3) -> void:
	if _holed or not once():
		return
	_holed = true
	FloorPatch.lay(room(), FloorPatch.Kind.WATER, at, RADIUS, {"life": LIFE_S})
	fired(at)
