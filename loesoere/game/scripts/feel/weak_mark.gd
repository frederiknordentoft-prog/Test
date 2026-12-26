class_name WeakMark
extends Node3D
## One who can hardly stand has lost his colour, and there is a ring round his feet: he can be picked up. Wide and faint
## from afar, shut and strong when the player is near enough to take him.

const WIDE_M := 0.6
const SHUT_M := 0.42
const TALL_M := 0.03
const FAR_M := 2.6               ## from here in it begins to close
const YELLOW := Color(1.0, 0.8, 0.12)
const PALE := Color(0.72, 0.74, 0.76)      ## and he has lost his colour, so much of it
const DRAINED := 0.5
const BEAT_S := 0.9

var o: Opponent
var _ring := AimMark._make(0.13)
var _worn := false
var _t := 0.0


func _init(who: Opponent) -> void:
	o = who
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_ring)


func _physics_process(delta: float) -> void:
	var worn := o.taken_ns >= o.max_ns * Opponent.WEAK
	if worn != _worn:
		_worn = worn
		var k := DRAINED if worn else 0.0
		o.body.tint(o.kind.main.lerp(PALE, k), o.kind.joints.lerp(PALE, k))
	_ring.visible = o.can_be_seized()
	if not _ring.visible:
		_t = 0.0
		return
	_t += delta
	var near := smoothstep(FAR_M, Player.SEIZE_M, o.global_position.distance_to(o.enemy.global_position)) if o.enemy else 0.0
	var beat := 0.5 + 0.5 * cos(_t / BEAT_S * TAU)
	global_position = o.hips().slide(Vector3.UP) + Vector3.UP * (o.global_position.y + TALL_M)
	_ring.scale = Vector3.ONE * lerpf(WIDE_M, SHUT_M, near) * (1.0 + 0.08 * beat)
	((_ring.mesh as TorusMesh).material as StandardMaterial3D).albedo_color = Color(YELLOW, lerpf(0.4, 0.95, near) - 0.25 * beat)
