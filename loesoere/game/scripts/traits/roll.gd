extends PropTrait
## Keeps rolling along the floor. Into the legs with more than 50 N·s: down they go.

const LEGS: Array[StringName] = [&"LeftUpperLeg", &"RightUpperLeg", &"LeftLowerLeg", &"RightLowerLeg", &"LeftFoot", &"RightFoot"]
const TRIP_NS := 50.0
var _slick := PhysicsMaterial.new()
var _seen := false


func setup() -> void:
	_slick.friction = 0.06
	_slick.bounce = 0.15
	prop.physics_material_override = _slick
	prop.linear_damp = 0.25


func on_launched(_v: Vector3) -> void:
	_seen = false


func tick(_delta: float) -> void:
	# castors: roll where it is going, slow down gently, never spin like a top
	if prop.state == Defs.PropState.THROWN and prop.freeze_ticks == 0:
		prop.angular_velocity.y *= 0.99
		if not _seen and prop.linear_velocity.slide(Vector3.UP).length() > 2.0 and absf(prop.linear_velocity.y) < 0.6:
			_seen = true
			fired(prop.global_position)


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if thrown and e.impulse_ns > TRIP_NS and (e.bone in LEGS or e.point.y < 0.55):
		victim.escalate(Defs.Reaction.KNOCKDOWN)
		fired(e.point)
