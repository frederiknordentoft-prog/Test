extends PropTrait
## The first hard blow or throw knocks a hole in it, and it runs out under whoever it hit. Going to pieces it always does.

const RADIUS := 1.0
const LIFE_S := 20.0
var _holed := false


func _init() -> void:
	on_light = false


func on_hit(_e: HitEvent, victim: Actor, _thrown: bool) -> void:
	_run_out(victim.body_at())


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	_run_out(prop.global_position)


func on_break(at: Vector3, _v: Vector3) -> void:
	_holed = false
	_run_out(at)


func _run_out(at: Vector3) -> void:
	if _holed or not once():
		return
	_holed = true
	FloorPatch.lay(room(), FloorPatch.Kind.WATER, at, RADIUS, {"life": LIFE_S})
	fired(at)
