class_name Blast
extends Node3D
## Something has gone off. The shock runs out over the floor and takes whatever it gets to: people, things, and what stands there for
## good, each of them a blow like any other, so what goes to pieces in it comes off the debt. What is near goes first, and it is never
## all of it on one tick.

const FAR_M := 2.7
const FULL_M := 0.9               ## nearer than this it is as hard as it gets
const EDGE := 0.3                 ## and so much of that is left where it ends
const MS := 22.0                  ## the shock
const NS := 200.0                 ## what it moves somebody with
const HURTS := 1.7                ## a robot more than that
const TEARS := 1.5                ## what it gets hold of from close by it takes off him, see Limbs
const HIM := 0.5                  ## and the player less: he goes down, and gets up again,
const HALF := 0.5                 ## for it is never more than this of all he can take, with what struck him before it went off
const THING_NS := 550.0
const A_TICK := 3                 ## no more things than this at a time: each of them can go to twenty pieces
const LOFTS_MS := 9.0             ## no thing leaves faster than this
const KICK_M := 0.32              ## the camera

var by: Node3D
var size := 1.0                   ## of the bottle that all the above is about: how far it gets, and how hard it is
var took := 0.0                   ## and that was so much
var _t := 0.0
var _had := {}


## Goes off at `at` in `room`. `who` set it off. A small one is heard and seen as a cracker of `colors`, and puts nobody on the floor.
static func off(room: Node3D, at: Vector3, who: Node3D, big := 1.0, colors := ImpactFx.FIRE) -> Blast:
	var b := Blast.new()
	b.by = who
	b.size = big
	b.add_to_group("blasts")             # gone with the rest when the room starts again
	b.position = room.global_transform.affine_inverse() * at
	room.add_child(b)
	if big < 1.0:
		Events.cracked.emit(at)
		ImpactFx.burst(room, at, FAR_M * big, colors)
		return b
	Events.blasted.emit(at)
	ImpactFx.blast(room, at, FAR_M)
	if room is TestRoom and (room as TestRoom).camera:
		(room as TestRoom).camera.kick(Vector3.DOWN, KICK_M)
	return b


## This one it does not touch: what it came out of.
func spares(what: Node3D) -> void:
	_had[what] = true


func _physics_process(delta: float) -> void:
	_t += delta
	var out := minf(_t * MS, FAR_M * size)
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if not _had.has(a) and a.can_be_hit() and _off(a.body_at() + Vector3.UP * 0.9) - 0.25 < out:
			_had[a] = true
			_takes(a)
	var many := 0
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if _had.has(p) or p.state == Defs.PropState.BROKEN or p.global_position.distance_to(global_position) > out + 1.5:
			continue
		var at := p.nearest(global_position)
		if at.distance_to(global_position) < out:
			many += 1
			if many > A_TICK:
				break
			_had[p] = true
			_strikes(p, at)
	_fixtures(out)
	if not _goods(out) and out >= FAR_M * size and many <= A_TICK:
		queue_free()


func _off(at: Vector3) -> float:
	return (at - global_position).length()


func _share(at: Vector3) -> float:
	return lerpf(1.0, EDGE, clampf(inverse_lerp(FULL_M * size, FAR_M * size, _off(at)), 0.0, 1.0))


func _event(victim: Node3D, at: Vector3, ns: float) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = by if is_instance_valid(by) else null
	e.victim = victim
	e.blast = true
	e.point = at
	var way := (at - global_position).slide(Vector3.UP)
	e.direction = way.normalized() if way.length() > 0.05 else Vector3.RIGHT
	e.impulse_ns = ns * size * _share(at)
	return e


## It gets him from the side it comes from, as high up on him as it went off, and nobody stands in it.
func _takes(a: Actor) -> void:
	var his := a.body_at()
	var out := (global_position - his).slide(Vector3.UP)
	var e := _event(a, his + out.normalized() * minf(0.15, out.length()) + Vector3.UP * clampf(global_position.y - his.y, 0.2, 1.4), NS)
	e.direction = -out.normalized() if out.length() > 0.05 else -a.facing()
	e.bone = a.bone_at(e.point)
	e.hurt = minf(HIM * size, maxf(a.max_ns * HALF - took, 0.0) / e.impulse_ns) if a is Player else HURTS
	e.moves = 1.0
	e.tears = TEARS
	Events.hit_landed.emit(e)
	if size >= 1.0 and a.is_struck() and _share(e.point) > 0.5:
		a.escalate(Defs.Reaction.KNOCKDOWN)


func _strikes(p: Prop, at: Vector3) -> void:
	var e := _event(p, at, THING_NS)
	p.struck(e)
	if is_instance_valid(p) and p.state != Defs.PropState.HELD and p.state != Defs.PropState.BROKEN and not p.freeze:
		p.linear_velocity = p.linear_velocity.limit_length(LOFTS_MS) + Vector3.UP * 2.0 * _share(at)


## What stands by the row, a still box of it a tick, once the glass before it has had its share. True when it got to one.
func _goods(out: float) -> bool:
	for hit in _within(out, Layers.GOODS):
		var box := hit["collider"] as Node3D
		if not _had.has(box):
			_had[box] = true
			var at := Goods.nearest(box, global_position)
			Events.goods_struck.emit(_event(null, at, THING_NS), [at] as Array[Vector3])
			return true
	return false


func _within(out: float, layers: int) -> Array[Dictionary]:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = SphereShape3D.new()
	(q.shape as SphereShape3D).radius = out
	q.transform = Transform3D(Basis.IDENTITY, global_position)
	q.collision_mask = layers
	return get_world_3d().direct_space_state.intersect_shape(q, 48)


## Racks, tables, cartons.
func _fixtures(out: float) -> void:
	for hit in _within(out, Layers.WORLD | Layers.CASE | Layers.RACK):
		var body := hit["collider"] as Node3D
		if body == null or not body.has_meta(&"whole") or _had.has(body.get_meta(&"whole")):
			continue
		_had[body.get_meta(&"whole")] = true
		var c := body.get_meta(&"whole") as Node3D
		var at := c.global_position + (global_position - c.global_position).limit_length(0.4)
		at.y = clampf(global_position.y, 0.1, 1.5)
		var e := _event(body, at, THING_NS)
		e.impulse_ns = THING_NS * size * lerpf(1.0, EDGE, clampf(inverse_lerp(FULL_M * size, FAR_M * size, out), 0.0, 1.0))
		Events.fixed_struck.emit(e)
