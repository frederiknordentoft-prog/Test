extends PropTrait
## Hold it down and it runs, and bites twelve times a second into whatever is before it: the arm, the leg or the head of a robot it is
## put to, a thing, a rack. It stays in the one it is in until that is gone. A quick press only strikes with it. The tank does not
## last for ever, and then it is a club.

const LASTS_S := 14.0              ## of running
const EVERY := 5                   ## ticks between two bites
const READY := 0.7                 ## of its full speed: before that it takes nothing
const NS := {Defs.Grip.LONG: 24.0, Defs.Grip.ONE_HAND: 16.0}          ## out of a robot, a bite
const THING_NS := {Defs.Grip.LONG: 95.0, Defs.Grip.ONE_HAND: 62.0}    ## and out of what does not move
const PUSH := 0.35                 ## how much of that moves him: he shakes and is not sent off
const REACH_M := 1.75              ## from the middle of him to the one he saws, when he looks for one
const CONE := 0.6
const FROM_BAR_M := 0.34           ## a bone no further from the bar than this is sawn
const STAYS_M := 0.16              ## and it stays in the one it is in until another is so much nearer
const THING_M := 1.55
const HIGH := {1: 1.6, 0: 1.2, -1: 0.45}     ## where he puts it, by what he aims for, m
const MEANT := {1: ["Head"], 0: ["Chest", "UpperChest", "Spine"], -1: ["LeftUpperLeg", "RightUpperLeg", "LeftLowerLeg", "RightLowerLeg"]}
const MEANT_M := 0.25              ## or in what he points at
const THROUGH_M := 0.3             ## he points it through him, or a short one tips up in front of his chest
const LEANS_IN := 0.5              ## m/s: it pulls itself in,
const CLOSE_M := {Defs.Grip.LONG: 1.05, Defs.Grip.ONE_HAND: 0.76}     ## until he stands so close to him: a short one has to get past his arms
const PIXELS := 5

var left := LASTS_S
var motor: Motor
var _t := 0
var _in: Node3D                    ## what it is in
var _bone := &""
var _at := Vector3.INF             ## where he points it (world)


func setup() -> void:
	motor = Motor.on_prop(prop)


func can_hold() -> bool:
	return left > 0.0 and motor != null


func on_taken(by: Node3D) -> void:
	super(by)
	if left > 0.0 and motor:
		motor.start()


## Where the bar is to point.
func aims_at() -> Vector3:
	return _at


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	left -= delta
	motor.start()
	motor.races = true
	_t += 1
	if left <= 0.0:
		motor.dry = true
		ImpactFx.dust(room(), prop.global_position, 0.6, 8, Color(0.3, 0.3, 0.3, 0.5))
	var dir := by.facing()
	var foe := _foe(by, dir)
	var thing := HitResolver.thing_ahead(by, THING_M, dir, _in as Prop if is_instance_valid(_in) else null) if foe == null else null
	_at = _point(by, dir, foe, thing)
	var away := (foe.body_at() - by.global_position).slide(Vector3.UP).length() if foe else INF
	by.arms_m = minf(Actor.ARMS_M, float(CLOSE_M.get(prop.def.grip, 1.05)))
	by.push_back(dir * (LEANS_IN if away > float(CLOSE_M.get(prop.def.grip, 1.05)) else 0.05))
	if motor.on < READY:
		return true
	if foe:
		motor.bites = _into_him(by, dir, foe)
	elif thing:
		motor.bites = true
		if _t % EVERY == 0:
			_into_it(by, dir, thing)
	else:
		motor.bites = _into_the_shop(by, dir)
	return true


## The nearest before him, also one who lies there and is not out.
func _foe(by: Actor, dir: Vector3) -> Actor:
	var best: Actor = null
	var near := REACH_M
	for n in by.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == by or a.dead or not a.can_be_hit():
			continue
		var to := (a.body_at() - by.global_position).slide(Vector3.UP)
		if to.length() < near and (dir.dot(to.normalized()) > CONE or to.length() < 0.4):
			near = to.length()
			best = a
	return best


func _point(by: Actor, dir: Vector3, foe: Actor, thing: Prop) -> Vector3:
	var from := by.global_position
	if foe and foe.is_down():
		return foe.body_at() + Vector3.UP * 0.1
	if foe:
		var limb := _limb(foe)
		if limb:
			return (foe as Opponent).limbs.joint(limb)
		var high: float = HIGH[(by as Player).intent.zone if by is Player else 0]
		return foe.body_at().slide(Vector3.UP) + dir * THROUGH_M + Vector3.UP * (from.y + high)
	if thing:
		return thing.nearest(from + dir * 0.5 + Vector3.UP * 1.15)
	return from + dir * 2.0 + Vector3.UP * 1.05


func _into_him(by: Actor, dir: Vector3, foe: Actor) -> bool:
	var bar := prop.nozzle.global_transform
	var tip := bar.origin + bar.basis.y.normalized() * float(prop.nozzle.get_meta(&"long", 0.4))
	var found := _bone_at(foe, bar.origin, tip)
	if found.is_empty():
		_in = null
		return false
	if foe != _in:
		_in = foe
		fired(found[1])
	_bone = found[0]
	if _t % EVERY > 0:
		return true
	var e := HitEvent.new()
	e.attacker = by
	e.victim = foe
	e.prop = prop
	e.grinds = true
	e.bone = _bone
	e.point = found[1]
	e.touch = e.point
	e.direction = dir
	e.impulse_ns = float(NS.get(prop.def.grip, 24.0)) * PUSH
	e.hurt = (HitResolver.HEAD if _bone == &"Head" else 1.0) / PUSH
	Events.hit_landed.emit(e)
	return true


## The arm or the leg he points at now: he can take it from one to the other while it runs.
func _limb(foe: Actor) -> StringName:
	var i := (prop.holder as Player).intent if prop.holder is Player else null
	return (foe as Opponent).limb_on(i.zone, i.side) if i and i.side != 0 and i.zone <= 0 and foe is Opponent and not foe.is_down() else &""


## The bone nearest to the bar, or the one it is in, and where on it. Empty: it does not get to him.
func _bone_at(foe: Actor, from: Vector3, to: Vector3) -> Array:
	var o := foe as Opponent
	if o == null or not o.is_physical():
		var high := foe.body_at() + Vector3.UP * clampf(to.y - foe.global_position.y, 0.1, 1.6)
		var on := Geometry3D.get_closest_point_to_segment(high, from, to)
		return [foe.bone_at(high), high - (high - on).limit_length(0.12)] if on.distance_to(high) < FROM_BAR_M + 0.1 else []
	var best := []
	var limb := _limb(foe)
	var meant: Array = Limbs.bones_of(limb) if limb else MEANT.get((prop.holder as Player).intent.zone if prop.holder is Player else 0, [])
	var least := FROM_BAR_M
	for n: String in o.ragdoll.bones:
		var at := (o.ragdoll.bones[n] as Node3D).global_position
		var on := Geometry3D.get_closest_point_to_segment(at, from, to)
		var d := on.distance_to(at) - (STAYS_M if foe == _in and StringName(n) == _bone else 0.0) - (MEANT_M if n in meant else 0.0)
		if d < least:
			least = d
			best = [StringName(n), at - (at - on).limit_length(0.05)]
	return best


func _event(by: Actor, dir: Vector3, victim: Node3D, at: Vector3) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = victim
	e.prop = prop
	e.grinds = true
	e.point = at
	e.direction = dir
	e.impulse_ns = float(THING_NS.get(prop.def.grip, 95.0)) / prop.def.bite          # it is the chain that is hard, not the thing
	return e


func _into_it(by: Actor, dir: Vector3, thing: Prop) -> void:
	var e := _event(by, dir, thing, thing.nearest(prop.nozzle.global_position))
	if thing != _in:
		_in = thing
		fired(e.point)
	Events.hit_landed.emit(e)
	thing.struck(e)


## What stands there by the row, a rack, a table, a wall.
func _into_the_shop(by: Actor, dir: Vector3) -> bool:
	var hit := HitResolver.fixed_ahead(by, THING_M, dir)
	if hit.is_empty():
		_in = null
		return false
	if hit["collider"] != _in:
		_in = hit["collider"]
		fired(hit["position"])
	if _t % EVERY > 0:
		return true
	var e := _event(by, dir, hit["collider"], hit["position"])
	if (hit["collider"] as CollisionObject3D).collision_layer == Layers.GOODS:
		e.impulse_ns *= PUSH
		Events.goods_struck.emit(e, [e.point] as Array[Vector3])
	else:
		Events.fixed_struck.emit(e)
	return true
