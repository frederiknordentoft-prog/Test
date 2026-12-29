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
const CHARRED := 0.62                       ## so black is one who has burnt and still stands
const BEAT_S := 0.9
const OUT := Color(0.24, 0.25, 0.27)        ## and one who will not get up again has gone out like a lamp, he and his clothes: darker than the
const GONE := 0.9                           ## pale ones, and seen only from the chest up over a shelf he is not taken for somebody waiting there

var o: Opponent
var _ring := AimMark._make(0.13)
var _shown := 0                             ## 1: he can hardly stand, 2: he is out, 3: burnt and out, 4: burnt
var _t := 0.0


func _init(who: Opponent) -> void:
	o = who
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_ring)


func _physics_process(delta: float) -> void:
	var worn := o.taken_ns >= o.max_ns * Opponent.WEAK
	var now := 3 if o.dead and o.charred else 2 if o.dead else 4 if o.charred else int(worn)
	if now != _shown:
		_shown = now
		var to: Color = [PALE, PALE, OUT, Fires.COAL, Fires.COAL][now]
		var k: float = [0.0, DRAINED, GONE, GONE, CHARRED][now]
		o.body.tint(o.kind.main.lerp(to, k), o.kind.joints.lerp(to, k), to, k if o.dead or o.charred else 0.0)
		if o.dead:
			Clothes.lights_out(o)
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
