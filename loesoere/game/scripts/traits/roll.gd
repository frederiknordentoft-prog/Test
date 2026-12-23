extends PropTrait
## Keeps rolling along the floor. Into the legs with more than 50 N·s: down they go.

const LEGS: Array[StringName] = [&"LeftUpperLeg", &"RightUpperLeg", &"LeftLowerLeg", &"RightLowerLeg", &"LeftFoot", &"RightFoot"]
const TRIP_NS := 50.0
const SLICK := 0.06
const WEDGED := 0.9
const WEDGED_TICKS := 30
var _slick := PhysicsMaterial.new()
var _seen := false
var _wedged := 0


func setup() -> void:
	_slick.friction = SLICK
	_slick.bounce = 0.15
	prop.physics_material_override = _slick
	prop.linear_damp = 0.25


func on_launched(_v: Vector3) -> void:
	_seen = false


## Feet against the castors: they do not roll until he is on his way over.
func on_wedged() -> void:
	_wedged = WEDGED_TICKS
	_slick.friction = WEDGED


func tick(_delta: float) -> void:
	if _wedged > 0:
		_wedged -= 1
		if _wedged == 0:
			_slick.friction = SLICK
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
