extends PropTrait
## Paper in the air and all over the floor for four seconds: whoever runs after him slips in it.

const RADIUS := 1.2
const LIFE_S := 4.0


func on_hit(_e: HitEvent, victim: Actor, _thrown: bool) -> void:
	var sheets := _scatter(victim.body_at())
	if sheets:
		sheets.spare(victim)          # reeling from the blow is not running: a tap with a ring binder must not floor him


func on_ground_hit(_point: Vector3, _impulse: float) -> void:
	_scatter(prop.global_position)


func on_break(at: Vector3, _v: Vector3) -> void:
	_scatter(at)


func _scatter(at: Vector3) -> FloorPatch:
	if not once():
		return null
	fired(at)
	return FloorPatch.lay(room(), FloorPatch.Kind.SHEETS, at, RADIUS, {"life": LIFE_S, "spares_player": true})
