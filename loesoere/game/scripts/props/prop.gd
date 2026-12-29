class_name Prop
extends RigidBody3D
## A thing. It is anchored, strained, loose, held, thrown or broken; which grip and traits it has comes from its PropDef.

## Less than this share of its momentum lost: only a touch.
const MOST_SPIN := 4.0             ## of something thin round its own length, rad/s
const CATCH_AFTER := 24
const GRAZE := 0.12
const BOUNCE := 0.1
const BOUNCE_LONG := 0.25         ## a pole or a board springs off him
const THROWN_MIN_SPEED := 1.6     ## slower than this a thrown thing is just lying about, m/s
const HIT_COOLDOWN := 20
const BUMP_MS := 2.2              ## it has to lose so much speed, or the floor and the walls do not count, m/s
const LIGHT_KG := 2.8          ## thrown at a thing, what weighs less strikes it as if it weighed this: hard and small it goes in
const ALL_OF_IT := 0.75            ## what it runs into has at least so much of its momentum: end first it goes off again with the rest
const OFF_TICKS := 12             ## it springs off him, whatever his arms do in its way meanwhile
const HEAVY_KG := 8.0
const HEAVY_OFF := Vector2(0.2, 0.2)       ## how much of its speed something heavy is thrown back off him with, and up
const OFF_MS := 3.0                        ## when it came no slower than this, m/s
const GOES_OVER := Vector2(5.0, 9.0)       ## and how fast it turns over then, at least and at most, rad/s
const ROLLS_OVER := 7.0                    ## and what stands on wheels: its own weight is against it, rad/s
const CHEST_M := 1.1
const HANDS_UP := Vector2(0.6, 0.8) ## something heavy is lifted by so far up its sides, share of its height: what is low and what is tall
const HANDS_IN_M := 0.16            ## and no further in on it than this, m
const ASKEW := 0.35                 ## and by one who stands no more than this round from square to it, less if it is wide, radians
const TOO_BIG_M := 0.8              ## his arms do not go round what is so big both ways
const CLEAR_OF_M := 0.31            ## his middle is so far from the edge of it, m
const STANDS_M := Vector2(0.38, 0.75) ## and so far from the grips at least, and at most

@export var def: PropDef

var state := Defs.PropState.LOOSE
var hp := 1
var suffered := 0.0               ## how much of it blows and falls against it have used up, 1: all. Apart from hp, which its own blows take
var holder: Node3D
var instigator: Node3D:           ## who set it moving, if he is still there
	get: return instigator if is_instance_valid(instigator) else null
var aimed_high := false           ## thrown at somebody's head
var aimed_at := &""               ## or at this arm or leg of his
var anchor: PropAnchor
var traits: Array[PropTrait] = []
var nozzle: Node3D                ## of one that sprays without a hose: where it comes out, +Y the way it goes
var hose: Hose                    ## of one that sprays
var chain: ChainBall              ## of a ball on a chain
var freeze_ticks := 0             ## it hangs still for so long (hold_still)
var shapes: Array[CollisionShape3D] = []
var last_dv := 0.0                ## what somebody it struck took off its speed in this flight, m/s; 0: it has struck nobody yet
var _rod := Vector3.ZERO           ## which way it is long, when it is thin (space of the thing)
var height := 0.3                 ## how high it stands on the floor, m

var _grip_a: Marker3D
var _behind := false              ## it was lifted from behind
var _grip_turn := Transform3D.IDENTITY   ## which side of a round thing is held, or of one that is pushed from both sides
var _grip_b: Marker3D
var near := 0.0                   ## 1: he has hold of it where he lifts it, 0: where he carries it
var _box := AABB()
var _rooms: Array[AABB] = []      ## what each of its shapes takes up, in its own space
var _prev_v := Vector3.ZERO
var _hits := {}                   ## actor -> tick of the last hit
var _pending: Array[Dictionary] = []
var _tick := 0
var _air_ticks := 0
var _stored_v := Vector3.ZERO
var _stored_w := Vector3.ZERO
var _calm := 0


func _ready() -> void:
	add_to_group("props")
	_grip_a = get_node_or_null("GripA") as Marker3D
	_grip_b = get_node_or_null("GripB") as Marker3D
	if def.grip == Defs.Grip.OVERHEAD:
		_palms_up()
	for c in find_children("*", "CollisionShape3D", false):
		shapes.append(c as CollisionShape3D)
	mass = def.mass_kg
	hp = def.durability_hits
	contact_monitor = true
	max_contacts_reported = 64           # with fewer, the floor and the shelves crowd out the man it strikes
	continuous_cd = true
	freeze_mode = RigidBody3D.FREEZE_MODE_KINEMATIC
	hose = Hose.on(self)
	nozzle = get_node_or_null("Nozzle") as Node3D
	chain = ChainBall.on(self)
	for id in def.traits:
		var t := PropTrait.make(id)
		if t:
			t.prop = self
			traits.append(t)
			t.setup()
	_box = bounds()
	for c in shapes:
		_rooms.append(c.shape.get_debug_mesh().get_aabb())
	var size := _box.size
	height = size.y
	var axis := size.max_axis_index()
	if size[axis] > 5.0 * size[(axis + 1) % 3] and size[axis] > 5.0 * size[(axis + 2) % 3]:
		_rod[axis] = 1.0
	_solid(true)
	if def.anchor != Defs.Anchor.NONE:
		state = Defs.PropState.ANCHORED
		freeze = true
		anchor = PropAnchor.new(self)
		add_to_group("anchored")
	_show_wear()


# --- shape and grips -------------------------------------------------------------------------------------------------

func bounds() -> AABB:
	var out := AABB()
	for i in shapes.size():
		var b := shapes[i].transform * shapes[i].shape.get_debug_mesh().get_aabb()
		out = b if i == 0 else out.merge(b)
	return out


func grip_a(left: bool) -> Transform3D:
	var g := _grip_turn * _nearer(_grip_b if left and _sided() else _grip_a)
	if hose:
		return hose.main_grip(g, left)
	# round a handle the left palm comes from the other side: what lies beyond the fingers of the one does so for the other
	return g * Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO) if left and def.grip in [Defs.Grip.ONE_HAND, Defs.Grip.LONG] else g


func grip_b(left: bool) -> Transform3D:
	if _grip_b == null:
		return _grip_a.transform
	var g := _grip_turn * _nearer(_grip_a if left and _sided() else _grip_b)
	return hose.other_grip(g) if hose else g


## Over his head a thing stands on his hands: the thumbs point back at him, however the markers are turned.
func _palms_up() -> void:
	var back := Vector3.UP.cross(_grip_b.position - _grip_a.position).normalized()
	for g: Marker3D in [_grip_a, _grip_b]:
		var palm := g.basis.z.slide(back).normalized()
		g.basis = Basis(back.cross(palm), back, palm)


## The hand comes from `side` (world): something round is taken there, not on the far side of it. `to_lift`: with both arms.
func grip_from(side: Vector3, to_lift := false) -> void:
	_grip_turn = Transform3D.IDENTITY
	near = 0.0
	_behind = false
	if to_lift:
		near = 1.0 if def.grip != Defs.Grip.WIDE or _alike() else 0.0
		if _any_way():
			_grip_turn = Transform3D(Basis(Vector3.UP, faced().signed_angle_to(-side, Vector3.UP)), Vector3.ZERO)
		elif faced().dot(side) > 0.0 and _alike():
			_grip_turn = Transform3D(Basis(Vector3.UP, PI), _other_side())       # the same from behind: he takes it as he stands
			_behind = true
	if def.grip == Defs.Grip.PUSH or def.grip == Defs.Grip.SHIELD:
		var away := side if def.grip == Defs.Grip.PUSH else -side       # what he hides behind has its back to him, or its front if he took it from there
		_grip_turn = Transform3D(Basis(Vector3.UP, PI if global_basis.z.dot(away) < 0.0 else 0.0), Vector3.ZERO)
		return
	if def.held_as and (global_basis * _grip_a.basis.y).dot(Vector3.UP.cross(side)) < 0.0:
		_grip_turn = Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO)       # alike at both ends: he does not turn it round first
	if not def.round_grip:
		return
	var to := (global_basis.inverse() * side).slide(Vector3.UP)
	if _grip_b:
		to = to.rotated(Vector3.UP, PI * 0.5)      # one hand on each side of it
	var at := _grip_a.position.slide(Vector3.UP)
	if to.length() > 0.01:
		_grip_turn = Transform3D(Basis(Vector3.UP, at.signed_angle_to(to, Vector3.UP)), Vector3.ZERO)


## His hands go over to where he carries it: 1 is where he lifted it, 0 there. What sprays he turns round in them on the way,
## if he took it from behind: it has to come out away from him.
func carry_on(still: float) -> void:
	if nozzle and near > 0.0 and _behind:
		_grip_turn = Transform3D(Basis(Vector3.UP, PI * still), _other_side() * still)
	near = still


## Something to hold where the hands would be on the other side of it.
func _alike() -> bool:
	var at := _nearer(_grip_a).origin * Vector3(-1.0, 1.0, -1.0) + _other_side()
	return shapes.any(func(c: CollisionShape3D) -> bool: return (c.transform * c.shape.get_debug_mesh().get_aabb()).grow(0.06).has_point(at))


## Turned about its middle, so that no more of it sticks out towards him than from the front.
func _other_side() -> Vector3:
	return Vector3(0.0, 0.0, maxf(_box.get_center().z, 0.0) * 2.0)


## Held by the same two places from the other side: its back is to whoever comes, not to the one who holds it.
func back_out() -> void:
	var at := (_grip_a.position + _grip_b.position) * 0.5
	_grip_turn = Transform3D(Basis(Vector3.UP, PI), at - Basis(Vector3.UP, PI) * at)


## Things with a left and a right side; poles have an upper and a lower grip instead.
func _sided() -> bool:
	return def.grip != Defs.Grip.ONE_HAND and def.grip != Defs.Grip.LONG and _grip_b != null


## Frame between the two hands: +X from right to left hand, +Y the way the thumbs point, +Z away from the carrier.
func hold_frame() -> Transform3D:
	if _grip_b == null:
		return _grip_turn * _grip_a.transform
	var x := (_grip_b.position - _grip_a.position).normalized()
	var y := (_grip_a.basis.y + _grip_b.basis.y).slide(x).normalized()
	return _grip_turn * Transform3D(Basis(x, y, x.cross(y)), (_nearer(_grip_a).origin + _nearer(_grip_b).origin) * 0.5)


## Where the hand is that lifts something heavy: flat against the side of it, on the half nearest him and not at the bottom.
## While he gets it up the hands go over to where he carries it (`near`).
func _nearer(g: Marker3D) -> Transform3D:
	if near <= 0.0:
		return g.transform
	var side := signf(g.position.x)
	var on := AABB()                    # what of it sticks furthest out to the side
	for i in shapes.size():
		var b := shapes[i].transform * shapes[i].shape.get_debug_mesh().get_aabb()
		if b.end.y < _box.position.y + _box.size.y * 0.35:
			continue                    # its foot
		if on.size == Vector3.ZERO or b.end.x > on.end.x + 0.01:
			on = b
	var half := on.size.x * 0.5
	if half > absf(g.position.x) + 0.15:
		return g.transform              # wider than his arms: it has something else to hold by
	var at := Vector3(0.0, clampf(_box.position.y + _box.size.y * lerpf(HANDS_UP.x, HANDS_UP.y, clampf(inverse_lerp(0.25, 0.5, _box.size.y), 0.0, 1.0)), on.position.y + 0.02, on.end.y - 0.02), 0.0)
	at.z = minf(g.position.z, (_box.position.z if _grip_turn.basis.z.z > 0.0 else -_box.end.z) + HANDS_IN_M)
	at.x = side * (half if not _is_round() else sqrt(maxf(half * half - at.z * at.z, 0.01)))
	var palm := Vector3(-side, 0.0, 0.0)
	var flat := Basis(g.basis.y.cross(palm), g.basis.y, palm)
	return Transform3D(flat, at).interpolate_with(g.transform, 1.0 - near)


func _is_round() -> bool:
	return shapes[0].shape is CylinderShape3D or shapes[0].shape is SphereShape3D


## Round and standing up, or flat on the floor, and he lifts it by its sides: it is the same whichever way he comes.
func _any_way() -> bool:
	return (def.grip == Defs.Grip.OVERHEAD or _box.size.y < 0.1) and _is_round() and global_basis.y.y > 0.95 and absf(_grip_a.position.x) < _box.size.x * 0.5


## Lifted from the knees with a hand on each side of it.
func in_both_arms() -> bool:
	return def.grip in [Defs.Grip.WIDE, Defs.Grip.OVERHEAD] and _sided() and def.held_as == &"" and (_box.size.z < TOO_BIG_M or _box.size.x < TOO_BIG_M)


## By one who stands on that side of it: it has not been knocked over, and there is something to take hold of there.
func can_be_lifted(side: Vector3) -> bool:
	_grip_turn = Transform3D.IDENTITY
	return absf(global_basis.y.y) > 0.6 and (def.grip == Defs.Grip.SHIELD or faced().dot(side) <= 0.0 or _alike())


## Which way he looks who takes it with a hand on each side, level. Zero: it lies so that he cannot.
func faced() -> Vector3:
	var x := (global_basis * _grip_turn.basis * (_grip_b.position - _grip_a.position)).normalized()
	return x.cross(Vector3.UP).normalized() if absf(x.y) < 0.6 else Vector3.ZERO


## Where he stands to lift it who comes from there: square to it or nearly so, within reach and clear of it.
func lifted_from(from: Vector3, most := ASKEW) -> Vector3:
	var mid := global_transform * hold_frame().origin
	var his := (from - mid).slide(Vector3.UP).normalized()
	var way := -faced() if not _any_way() else Vector3.ZERO
	var askew := most * minf(0.6 / grip_a(true).origin.distance_to(grip_b(true).origin), 1.0)
	way = way.rotated(Vector3.UP, clampf(way.signed_angle_to(his, Vector3.UP), -askew, askew)) if way != Vector3.ZERO else his
	var out := 0.0
	for i in 8:
		out = maxf(out, (global_transform * _box.get_endpoint(i) - mid).dot(way))
	var at := mid + way * clampf(out + CLEAR_OF_M, STANDS_M.x, STANDS_M.y)
	return Vector3(at.x, from.y, at.z)


## What room it takes up when it is carried in `hold`: the frame an attack's key pose gives, see ActorBody._hands.
func room_in(hold: Transform3D, left: bool) -> AABB:
	var grip := grip_a(left) if def.grip in [Defs.Grip.ONE_HAND, Defs.Grip.LONG] else hold_frame()
	var xf := hold * grip.affine_inverse()
	var out := AABB()
	for i in shapes.size():
		var b := xf * shapes[i].transform * shapes[i].shape.get_debug_mesh().get_aabb()
		out = b if i == 0 else out.merge(b)
	return out


## How far ahead (+Z) it gets then.
func front(hold: Transform3D, left: bool) -> float:
	return room_in(hold, left).end.z


## How far a long thing goes on past the main hand, m.
func beyond_grip(left: bool) -> float:
	var to := grip_a(left).affine_inverse()
	var b := bounds()
	var out := 0.0
	for i in 8:
		out = maxf(out, (to * b.get_endpoint(i)).y)
	return out


## Which way it comes off the wall: towards whoever pulls, along the bracket's own axis.
func pull_dir(from: Vector3) -> Vector3:
	var n := (anchor.out if anchor and anchor.out else anchor.rest.basis.z if anchor else global_basis.z).slide(Vector3.UP).normalized()
	return n * (1.0 if n.dot(from - global_position) >= 0.0 else -1.0)


func is_anchored() -> bool:
	return state == Defs.PropState.ANCHORED or state == Defs.PropState.STRAINING


func can_grab() -> bool:
	if state == Defs.PropState.THROWN and (freeze_ticks > 0 or _air_ticks < CATCH_AFTER):
		return false                    # no snatching it back out of its own hit
	return holder == null and state != Defs.PropState.BROKEN and state != Defs.PropState.HELD


## Too heavy to be lifted with the back and carried on the arms alone.
func is_heavy() -> bool:
	return def.mass_kg > HEAVY_KG and def.grip != Defs.Grip.PUSH


## The attack that throws it.
func how_thrown() -> StringName:
	if def.held_as:
		return "throw_" + def.held_as
	match def.grip:
		Defs.Grip.ONE_HAND: return &"throw_one"
		Defs.Grip.LONG: return &"throw_under" if is_heavy() else &"throw_long"
		Defs.Grip.OVERHEAD: return &"throw_over"
		Defs.Grip.SHIELD: return &"throw_heave" if is_heavy() else &"throw_flat"
	return &"throw_two"


## Where the jet comes out, +Y the way it goes (world).
func mouth() -> Transform3D:
	return hose.mouth() if hose else nozzle.global_transform.orthonormalized()


func has_trait(id: StringName) -> bool:
	return id in def.traits


func get_trait(id: StringName) -> PropTrait:
	for t in traits:
		if t.id == id:
			return t
	return null


# --- states ----------------------------------------------------------------------------------------------------------

func set_state(to: Defs.PropState) -> void:
	if state == to:
		return
	var from := state
	state = to
	Events.prop_state_changed.emit(self, from, to)


func _solid(on: bool) -> void:
	collision_layer = Layers.PROPS if on else 0
	collision_mask = (Layers.WORLD | Layers.PROPS | Layers.RAGDOLL) if on else 0


## Off the wall by itself or by force.
func come_loose(push := Vector3.ZERO) -> void:
	if not is_anchored():
		return
	anchor.leave_mount(get_parent() as Node3D)
	freeze = false
	sleeping = false
	set_state(Defs.PropState.LOOSE)
	linear_velocity = push / mass
	angular_velocity = push.cross(Vector3.UP).limit_length(2.0) * -0.5


func strain_start() -> void:
	if state == Defs.PropState.ANCHORED:
		set_state(Defs.PropState.STRAINING)


func strain_stop() -> void:
	if state == Defs.PropState.STRAINING:
		set_state(Defs.PropState.ANCHORED)


func take(by: Node3D) -> void:
	if anchor and is_anchored():
		anchor.leave_mount(get_parent() as Node3D)
	holder = by
	instigator = by
	freeze = true
	_solid(false)
	set_state(Defs.PropState.HELD)
	for t in traits:
		t.on_taken(by)


## Placed by the hands, once per tick.
func hold_at(xf: Transform3D) -> void:
	global_transform = xf
	if chain:
		chain.step(xf, holder as Actor)


func let_go(v := Vector3.ZERO, w := Vector3.ZERO, thrown := false) -> void:
	if is_instance_valid(holder):
		_this_side(holder.global_position + Vector3.UP * CHEST_M)
	holder = null
	freeze = false
	sleeping = false
	_solid(true)
	linear_velocity = v
	angular_velocity = w
	_prev_v = v
	_air_ticks = 0
	last_dv = 0.0
	aimed_high = false
	aimed_at = &""
	_hits.clear()
	set_state(Defs.PropState.THROWN if thrown else Defs.PropState.LOOSE)


## Out of the wall the hands had it in, seen from whoever held it.
func _this_side(from: Vector3) -> void:
	var b := bounds()
	for i in 8:
		var at := global_transform * b.get_endpoint(i)
		var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, at, Layers.WORLD))
		if not hit.is_empty():
			var out: Vector3 = hit["normal"]
			global_position += out * (out.dot((hit["position"] as Vector3) - at) + 0.02)


## Kicked or struck: off along `v`.
func launch(v: Vector3, by: Node3D) -> void:
	instigator = by
	_sent_off(v)
	_air_ticks = 0
	last_dv = 0.0
	_hits.clear()
	set_state(Defs.PropState.THROWN)
	for t in traits:
		t.on_launched(v)


func _sent_off(v: Vector3) -> void:
	sleeping = false
	linear_velocity = v
	_prev_v = v
	if freeze_ticks > 0:
		_stored_v = v                   # hanging there from another blow it goes off with this one


## Somebody's legs are caught in it: it stands fast and tips instead of getting away under him.
func wedge() -> void:
	sleeping = false
	for t in traits:
		t.on_wedged()


func wear(amount := 1) -> bool:
	if state == Defs.PropState.BROKEN:
		return false
	hp -= amount
	_show_wear()
	return hp <= 0


## Blows with this thing are this much harder right now.
func strike_bonus() -> float:
	var k := 1.0
	for t in traits:
		k *= t.strike_bonus()
	return k


## Worn out by a hit in flight: goes to pieces when nothing holds it.
func break_after(ticks: int) -> void:
	_break_in = maxi(ticks, 1)

var _break_in := -1
var _graze := {}
## A trait deals out this thing's blows itself for now, and says when it breaks (a falling bookcase).
var owns_hits := false


func _show_wear() -> void:
	var w := get_node_or_null("Wear") as Node3D
	if w:
		w.visible = hp <= 1 and def.durability_hits > 1 or suffered >= Harm.WORN[1]
	var i := 1
	while has_node("Stack%d" % i):
		(get_node("Stack%d" % i) as Node3D).visible = hp >= i
		i += 1


## So much of it is used up, 1: all. Its blows are fewer for it, but it is not worn out before it has had it. True when it has.
func suffer(much: float) -> bool:
	var had := ceili(def.durability_hits * (1.0 - suffered))
	suffered += much
	var fell := had - ceili(def.durability_hits * (1.0 - suffered))
	hp = maxi(hp - fell, 0 if suffered >= 1.0 else mini(hp, 1))
	_show_wear()
	return suffered >= 1.0


## What a blow does to it, and the mark it leaves. True when that was all it could take.
func _hurt_by(e: HitEvent) -> bool:
	var was := suffered
	var much := Harm.done(e.impulse_ns * Harm.hardness(e), def.material, Harm.takes(def))
	var out := suffer(much)
	if out or much <= 0.0:
		return out
	var at := _skin(e.point, e.direction)
	var aside := at[1].cross(Vector3(0.3, 1.0, 0.2)).normalized() * 0.06
	for i in 3 if was < Harm.WORN[0] and suffered >= Harm.WORN[0] else 1:       # from here on it is seen from afar
		Harm.scar(self, at[0] + aside.rotated(at[1], i * 2.1) * i, at[1], Harm.color_of(self), minf(much * 2.0, 1.0))
	return false


## Where on the outside of it a blow along `way` through `at` lands, and the way out from there.
func _skin(at: Vector3, way: Vector3) -> Array[Vector3]:
	var q := PhysicsRayQueryParameters3D.create(at - way * 0.8, at + way * 0.8, Layers.PROPS)
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if not hit.is_empty() and hit["collider"] == self:
		return [hit["position"], hit["normal"]]
	return [global_transform * (global_transform.affine_inverse() * (at - way * 0.8)).clamp(_box.position, _box.end), -way]


## Where on it, or in it, is nearest to `from`.
func nearest(from: Vector3) -> Vector3:
	var best := Vector3.INF
	for i in shapes.size():
		var xf := global_transform * shapes[i].transform
		var at := xf * (xf.affine_inverse() * from).clamp(_rooms[i].position, _rooms[i].end)
		best = at if at.distance_squared_to(from) < best.distance_squared_to(from) else best
	return best


## Struck by a weapon, a foot or a body.
func struck(e: HitEvent) -> void:
	if state == Defs.PropState.HELD or state == Defs.PropState.BROKEN:
		return
	var bats := e.prop != null and (e.prop as Prop).has_trait(&"REFLECT")
	if bats and state == Defs.PropState.THROWN and freeze_ticks > 0:
		return                          # on its way back already
	var out := _hurt_by(e)
	if out and not ((bats or e.prop == null and not e.blast and not e.burns) and mass <= HEAVY_KG and not is_anchored()):
		_had_it(e)
		return
	if is_anchored():
		_yanked(e)
		return
	if e.grinds:                        # it shakes where it stands
		for id: StringName in [&"ROCKET", &"SALVO"]:
			if has_trait(id):
				get_trait(id).on_struck(e)
		if e.burns:
			return
		sleeping = false
		apply_central_impulse((e.direction.cross(Vector3.UP) * (1.0 if _tick % 2 else -1.0) + Vector3.UP * 0.4) * minf(mass, 20.0) * 0.35)
		return
	# what a kick or a bat sends off goes to pieces where it comes down, and not on the way
	for t in traits:
		if t.on_struck(e):
			return
	var speed := clampf(e.impulse_ns * 1.73 / mass, 0.6, 9.0)
	var up := 0.0 if height > 0.6 else 0.12
	launch(e.direction * speed + Vector3.UP * speed * up, e.attacker)


## Off what holds it, or it shivers there.
func _yanked(e: HitEvent) -> void:
	if e.grinds or e.impulse_ns < def.anchor_break_ns:
		anchor.jolt(e.direction, e.impulse_ns)
		return
	come_loose(e.direction * e.impulse_ns)
	for t in traits:
		t.on_struck(e)


## That was the last it could take: it goes to pieces here and now, along the blow.
func _had_it(e: HitEvent) -> void:
	come_loose()
	_sent_off(e.direction * clampf(e.impulse_ns * 1.73 / mass, 2.0, 9.0))
	if e.attacker:
		instigator = e.attacker
	break_after(1)


## Something in flight ran into it. The push it has had already from the two of them meeting.
func run_into(e: HitEvent) -> void:
	if state == Defs.PropState.HELD or state == Defs.PropState.BROKEN:
		return
	if _hurt_by(e):
		_had_it(e)
	elif is_anchored():
		_yanked(e)


# --- flight and collisions -------------------------------------------------------------------------------------------

func hold_still(ticks: int) -> void:
	if ticks <= 0 or freeze_ticks > 0:
		return
	freeze_ticks = ticks
	_stored_v = linear_velocity
	_stored_w = angular_velocity
	freeze = true


func _integrate_forces(s: PhysicsDirectBodyState3D) -> void:
	var v := s.linear_velocity
	var dv := v - _prev_v - s.total_gravity * s.step
	var n := s.get_contact_count()
	if n > 0:
		var impulse := dv.length() * mass
		if state == Defs.PropState.THROWN and _prev_v.length() > THROWN_MIN_SPEED:
			# a body before a thing, and that before the floor, and of several the one nearest the middle of it, as in a swing. The solver works on several
			# threads and lists them in any order: taking the first one, the same fight went differently from run to run.
			# (The 500 and 1000 put all else behind every body, and where it touches settles a tie.)
			var at := -1
			var near_by := Vector4.INF
			for i in n:
				var it := s.get_contact_collider_object(i)
				var body := it is PhysicalBone3D and it.has_meta(&"actor") or it is Player and it != instigator
				if not body and (it is PhysicalBone3D or impulse <= mass * BUMP_MS and not it is Prop or absf(_prev_v.y) + _prev_v.length() <= 3.0):
					continue
				var where := s.get_contact_collider_position(i)
				var key := Vector4(where.distance_squared_to(s.transform.origin) + (0.0 if body else 500.0 if it is Prop else 1000.0), where.x, where.y, where.z)
				if key < near_by:
					near_by = key
					at = i
			if at >= 0:
				var other := s.get_contact_collider_object(at)
				var hit := {"actor": null, "other": other, "point": s.get_contact_collider_position(at), "impulse": impulse,
					"dir": _prev_v.normalized(), "v": _prev_v}
				if other is PhysicalBone3D:
					hit["actor"] = other.get_meta(&"actor")
					hit["bone"] = other.get("bone_name")
				elif other is Player and other != instigator:
					hit["actor"] = other
					hit["bone"] = (other as Player).bone_at(hit["point"])
				_pending.append(hit)
	_prev_v = v


func _physics_process(delta: float) -> void:
	_tick += 1
	if not is_instance_valid(instigator):
		instigator = null              # carried out of the room meanwhile
	if freeze_ticks > 0:
		freeze_ticks -= 1
		if freeze_ticks == 0 and holder == null and state != Defs.PropState.BROKEN:
			freeze = false
			linear_velocity = _stored_v
			angular_velocity = _stored_w
			_prev_v = _stored_v
	if _break_in > 0:
		_break_in -= 1
		if _break_in == 0 and holder == null:
			PropBreaker.shatter(self, _prev_v * 0.25, instigator)
			return
	if anchor and is_anchored():
		anchor.tick()
	for t in traits:
		t.tick(delta)
	if not _pending.is_empty():
		var p := _pending[0]
		_pending.clear()
		_collided(p)
	if _rod != Vector3.ZERO and holder == null and not freeze and not sleeping:
		var way := global_basis * _rod
		var spin := angular_velocity.dot(way)
		if absf(spin) > MOST_SPIN:            # or it stands on its end like a top
			angular_velocity -= way * (spin - MOST_SPIN * signf(spin))
	if state == Defs.PropState.THROWN and freeze_ticks == 0:
		_air_ticks += 1
		_calm = _calm + 1 if linear_velocity.length() < THROWN_MIN_SPEED and angular_velocity.length() < 1.0 else 0
		if _calm > 12:
			_calm = 0
			set_state(Defs.PropState.LOOSE)
			for t in traits:
				t.on_rest()
			if suffered >= 1.0 and state != Defs.PropState.BROKEN:
				PropBreaker.shatter(self, Vector3.ZERO, instigator)
				return
	if global_position.y < -5.0:
		Events.prop_lost.emit(self)
		queue_free()


## Something heavy that comes at him in earnest does not hang there against him and set itself down on its wheels.
## What goes to pieces on him has that to show for it.
func _is_thrown_off(v: Vector3) -> bool:
	return mass >= HEAVY_KG and hp > 1 and v.length() > OFF_MS


## How it turns then: about the place that struck him, as a blow of that size there sends it.
func _over(at: Vector3, dv: Vector3) -> Vector3:
	var turn := angular_velocity * 0.5 + get_inverse_inertia_tensor() * (at - global_transform * center_of_mass).cross(dv * mass)
	var flat := turn.slide(Vector3.UP)
	if def.grip == Defs.Grip.PUSH:
		# on its wheels it goes over the side it is narrowest to, not end over end on top of him
		var side := (global_basis * (Vector3.BACK if _box.size.z > _box.size.x else Vector3.RIGHT)).slide(Vector3.UP).normalized()
		flat = side * ROLLS_OVER * (1.0 if flat.dot(side) >= 0.0 else -1.0) + flat.limit_length(1.5)
	elif flat.length() < 0.5:
		flat = Vector3.UP.cross(dv)
	return flat.normalized() * clampf(flat.length(), GOES_OVER.x, GOES_OVER.y) + Vector3.UP * clampf(turn.y, -3.0, 3.0)


func _collided(p: Dictionary) -> void:
	if state == Defs.PropState.BROKEN or owns_hits:
		return
	var actor := p["actor"] as Node3D
	if actor == null:
		_runs_into(p)
		if p["impulse"] <= mass * BUMP_MS and suffered < 1.0:
			return                      # something light, that hardly slowed it
		Events.prop_bumped.emit(self, p["point"], p["impulse"])
		for t in traits:
			t.on_ground_hit(p["point"], p["impulse"])
		# what drops off somebody it struck has had its wear from him
		if last_dv == 0.0 and p["impulse"] > mass * 4.0 and wear() or suffered >= 1.0:
			PropBreaker.shatter(self, p["v"] * 0.3, instigator)
		return
	if _hits.has(actor) and _tick - int(_hits[actor]) < HIT_COOLDOWN:
		return
	var g: Array = _graze.get(actor, [-100, Vector3.ZERO])
	var before: Vector3 = g[1] if _tick - int(g[0]) <= 6 else p["v"]
	# the player has no limbs to brush: his capsule gives way a little every tick and would never be struck in earnest
	if not actor is Player and p["impulse"] < GRAZE * mass * before.length():
		# a castor brushing a toe: not the blow itself, which comes a tick or two later
		_graze[actor] = [_tick, before]
		return
	_graze.erase(actor)
	# The body stops the thing. Left to the solver, a chair spends its momentum on a forearm here and a thigh there
	# over six ticks, and how hard it hits is down to chance.
	var long := def.grip == Defs.Grip.LONG and not is_heavy()
	var bounce := BOUNCE_LONG if long else BOUNCE
	var after := Vector3(before.x * -bounce, minf(before.y, 0.0) * 0.3, before.z * -bounce)
	var stops := (before - after).length()          # what it takes only to stop it
	if _is_thrown_off(before):
		after = Vector3(before.x * -HEAVY_OFF.x, before.slide(Vector3.UP).length() * HEAVY_OFF.y, before.z * -HEAVY_OFF.x)
		angular_velocity = _over(p["point"], after - before)
	else:
		# the end that struck him is thrown back too; turning on, a pole would lay itself round him and hang there
		var on := angular_velocity.cross((p["point"] as Vector3) - global_position).dot(before)
		angular_velocity *= -0.5 if long and on > 0.0 else 0.5
	last_dv = (before - after).length()
	linear_velocity = after
	_prev_v = after                                # what stopped it is no second blow
	if actor is Opponent:
		(actor as Opponent).clear_of(self, OFF_TICKS)
	_hits[actor] = _tick
	var e := HitEvent.new()
	e.attacker = instigator
	e.victim = actor
	e.prop = self
	e.bone = p["bone"]
	e.point = p["point"]
	e.direction = (p["dir"] as Vector3).slide(Vector3.UP).normalized()
	if e.direction == Vector3.ZERO:
		e.direction = -(actor as Actor).facing()      # straight down on him: a blow always goes some way
	e.impulse_ns = mass * last_dv
	e.into_him = stops / last_dv
	HitResolver.land_prop(e)


## What it meets in flight has its share of it: another thing, or what stands there for good.
func _runs_into(p: Dictionary) -> void:
	var other := p["other"] as Node3D
	if other == null or _hits.has(other) and _tick - int(_hits[other]) < HIT_COOLDOWN or not (other is Prop or other.has_meta(&"stuff")):
		return
	_hits[other] = _tick
	var e := HitEvent.new()
	e.attacker = instigator
	e.victim = other
	e.prop = self
	e.point = p["point"]
	e.direction = p["dir"]
	e.impulse_ns = maxf(p["impulse"], mass * (p["v"] as Vector3).length() * ALL_OF_IT) * maxf(LIGHT_KG / mass, 1.0)
	if other is Prop:
		Events.hit_landed.emit(e)
		(other as Prop).run_into(e)
	else:
		Events.fixed_struck.emit(e)
