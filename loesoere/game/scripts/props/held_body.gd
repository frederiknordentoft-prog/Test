class_name HeldBody
extends Prop
## A beaten man as a thing: the hands, the blow and the throw of the player treat him like any other. Its own space is the
## frame between the hands: +X from the belt to the collar, +Z into him. He himself hangs in it, limp but for his trunk.

const KG := 75.0
const COLLAR := Vector3(0.0, 0.12, 0.13)      ## in the space of his upper chest, m
const BELT := Vector3(0.0, 0.07, 0.12)        ## and of his hips
const APART_M := 0.42                         ## between them
const MIDDLE_M := 1.21                        ## how high up him the middle between them is when he stands, m
const DEEP_M := 0.13                          ## from there in to his spine
const TRUNK: Array[String] = ["UpperChest", "Chest", "Spine", "Hips"]
const SAG := 0.2                              ## and so much more than the one above it each of them hangs, lying level, radians
const THIGHS: Array[String] = ["LeftUpperLeg", "RightUpperLeg"]
const LEGS := Vector3(0.3, 0.3, 1.0)          ## how much they point away from the holder, on along his back and down
const TRAIL := 0.35                           ## and back where they come from, for each m/s he is swung with
const SWUNG_NS := 40.0                        ## what it costs him to be struck with
const ALONG: Array[float] = [-0.25, 0.2, 0.5] ## along him: hips, chest and head, m
const THICK_M := 0.2                          ## and no closer than this to a wall
const FOLDS := 0.42                           ## struck, his trunk gives in each joint and his ends come after, radians
const FOLDS_BY := Vector3(0.05, 7.0, 9.0)     ## in so long (s), and how fast that dies out and swings back, 1/s
const STRUCK_NS := 60.0                       ## all of that from here up
const JUMP_M := 1.0                           ## further than this in one tick is no swing: whoever holds him was put elsewhere
static var _def: PropDef
var man: Opponent
var squeezed := Vector3.ZERO                  ## how far a wall has moved him out of the hands this tick
var _front := 1.0                             ## 1: held by the shirt, -1: by the collar behind
var _was := {}
var _goes := Vector3.ZERO                     ## how fast his hips have gone lately, m/s
var _hips := Vector3.INF
var _struck := Vector3.ZERO                   ## which way the last blow drove him, as hard as it was, 0..1
var _struck_s := 0.0                          ## and how long since


static func on(o: Opponent, by: Node3D) -> HeldBody:
	if _def == null:
		_def = PropDef.new()
		_def.id = &"mand"
		_def.display_name = "Mand"
		_def.mass_kg = KG
		_def.grip = Defs.Grip.WIDE
		_def.material = Defs.Mat.FABRIC
		_def.throw_speed_ms = 6.5
		_def.light = AttackLib.get_attack(&"body_swing")
		_def.heavy = _def.light
	var h := HeldBody.new()
	h.def = _def
	h.man = o
	h._front = 1.0 if o.facing().dot(by.global_position - o.global_position) > 0.0 else -1.0
	h._mark("GripA", Vector3(-APART_M * 0.5, 0.0, 0.0), Vector3.RIGHT)
	h._mark("GripB", Vector3(APART_M * 0.5, 0.0, 0.0), Vector3.LEFT)
	var c := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = Vector3(1.3, 0.35, 0.5)
	c.shape = b
	c.position = Vector3(-0.1, 0.0, 0.22)
	h.add_child(c)
	c.owner = h                       # Prop only finds what is its own
	o.get_parent().add_child(h)
	h.freeze = true
	h._solid(false)
	h.holder = by
	h.follow()
	h.reset_physics_interpolation()
	return h


static func clear() -> void:
	_def = null


## A fist closed on his clothes from outside, the thumbs towards each other.
func _mark(called: String, at: Vector3, thumb: Vector3) -> void:
	var m := Marker3D.new()
	m.name = called
	m.transform = Transform3D(Basis(thumb.cross(Vector3.BACK), thumb, Vector3.BACK), at)
	add_child(m)


func hold_frame() -> Transform3D:
	return Transform3D.IDENTITY


func how_thrown() -> StringName:
	return &"throw_body"


## While he still stands: where his collar and his belt are.
func follow() -> void:
	var side := Vector3(1.0, 1.0, _front)
	var chest := man.bone_now(&"UpperChest")
	var collar := chest * (COLLAR * side)
	var belt := man.bone_now(&"Hips") * (BELT * side)
	var x := (collar - belt).normalized()
	var z := (chest.basis.z * -_front).slide(x).normalized()
	global_transform = Transform3D(Basis(x, z.cross(x), z), (collar + belt) * 0.5)


## In the hands: his trunk goes where they are this very tick, the rest of him hangs from it.
func hold_at(xf: Transform3D) -> void:
	if not is_instance_valid(man):
		return
	squeezed = _off_the_walls(xf)
	xf.origin += squeezed
	if global_position.distance_to(xf.origin) > JUMP_M:
		_comes_along(xf.origin - global_position)
	super(xf)
	var turn := xf.basis * Basis(Vector3(0.0, _front, 0.0), Vector3.RIGHT, Vector3(0.0, 0.0, -_front))
	# held by the collar he sags in the middle, more the further down him and the flatter he lies
	var level := (-xf.basis.x).cross(Vector3.DOWN)
	var at := xf * Vector3(_up(TRUNK[0]) - MIDDLE_M, 0.0, DEEP_M)
	var fold := _folds()
	for i in TRUNK.size():
		if fold.length() > 0.01:
			turn = Basis(fold.normalized(), fold.length() * (1.0 if i > 0 else -0.8)) * turn
		if i > 0:
			at -= turn.y * (_up(TRUNK[i - 1]) - _up(TRUNK[i]))
			turn = Basis(level.normalized(), SAG * level.length()) * turn if level.length() > 0.01 else turn
		_place(TRUNK[i], Transform3D(turn, at) * (man.ragdoll.bones[TRUNK[i]] as PhysicalBone3D).body_offset)
	# his legs hang from that and drag, clear of the ones that carry him, and come after him when he is swung
	_goes = _goes.lerp((at - _hips) * 60.0 if _hips.is_finite() else Vector3.ZERO, 0.3)
	_hips = at
	var down := (xf.basis.z * LEGS.x - xf.basis.x * LEGS.y + Vector3.DOWN * LEGS.z - _goes * TRAIL).normalized()
	var swing := Basis(Quaternion(-turn.y, down)) * turn
	for n in THIGHS:
		var rest := man.body.skeleton.get_bone_global_rest(man.body.skeleton.find_bone(n))
		var kicks := Basis(swing.x.normalized(), -man._air.ahead(n)) if man._air else Basis.IDENTITY
		_place(n, Transform3D(kicks * swing * rest.basis, at + turn * Vector3(rest.origin.x, rest.origin.y - _up("Hips"), 0.0)) * (man.ragdoll.bones[n] as PhysicalBone3D).body_offset)


## How each joint of his back is bent by the last blow: round the axis, radians.
func _folds() -> Vector3:
	if _struck == Vector3.ZERO:
		return Vector3.ZERO
	var now := smoothstep(0.0, FOLDS_BY.x, _struck_s) * exp(-_struck_s * FOLDS_BY.y) * cos(_struck_s * FOLDS_BY.z)
	return (global_basis.x).cross(_struck) * FOLDS * now


## All of him at once, so that head, arms and feet are not left behind for the joints to fetch.
func _comes_along(by: Vector3) -> void:
	for b: PhysicalBone3D in man.ragdoll.bones.values():
		PhysicsServer3D.body_set_state(b.get_rid(), PhysicsServer3D.BODY_STATE_TRANSFORM, b.global_transform.translated(by))
	for n: String in _was:
		_was[n] += by
	if _hips.is_finite():
		_hips += by


func _up(n: String) -> float:
	return man.body.skeleton.get_bone_global_rest(man.body.skeleton.find_bone(n)).origin.y


func _place(n: String, to: Transform3D) -> void:
	to.basis = to.basis.orthonormalized()
	var v := ((to.origin - (_was[n] as Vector3)) * 60.0).limit_length(12.0) if _was.has(n) else Vector3.ZERO
	_was[n] = to.origin
	# the step takes it the last bit there, with the speed the limbs are to follow it at
	var state := (man.ragdoll.bones[n] as PhysicalBone3D).get_rid()
	PhysicsServer3D.body_set_state(state, PhysicsServer3D.BODY_STATE_TRANSFORM, to.translated(-v / 60.0))
	PhysicsServer3D.body_set_state(state, PhysicsServer3D.BODY_STATE_LINEAR_VELOCITY, v)
	PhysicsServer3D.body_set_state(state, PhysicsServer3D.BODY_STATE_ANGULAR_VELOCITY, Vector3.ZERO)


## How far he must be moved to be on this side of the walls, seen from the one who holds him (level, m).
func _off_the_walls(xf: Transform3D) -> Vector3:
	var off := Vector3.ZERO
	for x in ALONG:
		var at := xf * Vector3(x, 0.0, DEEP_M) + off
		var from := Vector3(holder.global_position.x, at.y, holder.global_position.z)
		var to := at + (at - from).normalized() * THICK_M
		var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to, Layers.WORLD))
		if not hit.is_empty():
			var n := (hit["normal"] as Vector3).slide(Vector3.UP).normalized()
			off += n * maxf(((hit["position"] as Vector3) - to).dot(n), 0.0)
	return off


## One hard swing is all; it is the player who says when.
func wear(_amount := 1) -> bool:
	if is_instance_valid(man):
		man.taken_ns = minf(man.taken_ns + SWUNG_NS, man.max_ns)
	return false


func let_go(v := Vector3.ZERO, w := Vector3.ZERO, thrown := false) -> void:
	if is_instance_valid(man):
		man.flung(v, w, holder as Actor if thrown else null)
	leave()


## Only the hands are gone.
func leave() -> void:
	holder = null
	remove_from_group("props")
	queue_free()


## What was meant for the one who holds him up.
func takes(e: HitEvent) -> void:
	var on := HitEvent.new()
	on.attacker = e.attacker
	on.victim = man
	on.prop = e.prop
	on.bone = man.bone_at(e.point)
	on.point = e.point
	on.direction = e.direction
	on.impulse_ns = e.impulse_ns
	on.hurt = e.hurt
	on.tears = e.tears
	on.moves = e.moves
	man._on_hit_landed(on)


## By a blow that landed on him, whoever it was meant for.
func jolted(e: HitEvent) -> void:
	_struck = e.direction.slide(Vector3.UP).normalized() * clampf(remap(e.impulse_ns, 0.0, STRUCK_NS, 0.4, 1.0), 0.4, 1.0)
	_struck_s = 0.0


func _physics_process(delta: float) -> void:
	super(delta)
	_struck_s += delta
	if not is_instance_valid(man) and holder is Actor:
		(holder as Actor).lose_item()
		leave()
