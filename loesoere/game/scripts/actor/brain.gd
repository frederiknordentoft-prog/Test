class_name Brain
extends RefCounted
## What an opponent makes up his mind to: to go for a thing, to strike or throw with it, to wait for his turn. The kind
## says what he likes; the body does the rest.

const LOOKS := 60                ## he has had his eyes on a thing for so many ticks before he gets to it
const STANDS_FIRST := 26         ## so many of them he stands still, pointing
const SEES_M := 6.0
const RESTS_MS := 0.4            ## what moves faster than this he leaves alone
const HIS_M := 1.0               ## and what the other one stands over
const CROWDED_M := 1.15          ## with the other one closer than this he has no time for things
const PICK_M := 0.45             ## from here he bends down for it
const DOWN_TICKS := 13.0         ## to get his hands on it
const UP_TICKS := 18.0           ## and up with it
const GIVES_UP := 260
const AGAIN := 100               ## ticks before he looks round once more
const THROWS_M := Vector2(2.0, 5.5)
const WAITS_M := Vector2(2.3, 3.1)   ## so far off he goes round until it is his turn
const ELBOW_M := 1.2             ## and no closer than this to the others
const HOLDS_OFF_M := 1.15        ## with something up before him he stays where the other one does not stand in it
const HIS_THING_M := 1.1         ## nor than this to what they are after
const TAUNT_TICKS := 64
const SEEN_COS := 0.94
const IN_TICKS := 60             ## so long at most he goes straight on in from the door
const NEARLY_M := 1.1            ## from here he goes straight up to a shelf: it is no longer in the way
const HELD_UP := 12              ## ticks he gets nowhere before he tries the other way round

var o: Opponent
var thing: Prop                  ## what he is after
var seen := 0                    ## ticks he has looked at it
var means_to_throw := false
var taunt := 0
var _reach := 0                  ## ticks he has been bending down for it; 0: not yet
var _after := 0
var _next := 40
var _no_use: Prop                ## what he had to give up last: something else first
var _held_up := 0


func _init(of: Opponent) -> void:
	o = of


static func of(who: Opponent) -> Brain:
	return TimidBrain.new(who) if who.kind.timid else Brain.new(who)


## Where he wants to go this tick, m/s.
func decide() -> Vector3:
	if o.enemy == null or o.enemy.dead:
		return Vector3.ZERO
	var room := o.get_parent() as TestRoom
	if o._tick < IN_TICKS and o.global_position.distance_to(room.door()) < TestRoom.DOORWAY_M and o.global_position.distance_to(o.enemy.global_position) > CROWDED_M:
		var way := o._way(o.enemy.global_position)      # the next one is right behind him
		o.face(way, 0.2)
		return way * Opponent.PACE * 1.5
	var go := _want()
	for a in Turns.others(o):
		var off := (o.global_position - a.global_position).slide(Vector3.UP)
		if off.length() < ELBOW_M and _reach == 0:
			go += off.normalized() * (ELBOW_M - off.length()) * 2.0
		if is_instance_valid(a.brain.thing):
			go = _round_it(go, a.brain.thing.global_position)
	return go if _reach > 0 else _minds_his_step(go)


## Sideways or backwards he goes round what stands there; and when he gets no further, the other way.
func _minds_his_step(go: Vector3) -> Vector3:
	_held_up = _held_up + 1 if go.length() > 0.3 and o.get_real_velocity().length() < 0.1 else 0
	if _held_up > HELD_UP:
		_held_up = 0
		o._strafe = -o._strafe
	return o._around(go.normalized()) * go.length() if go.dot(o.facing()) < go.length() * 0.25 and go != Vector3.ZERO else go


## What somebody else is after he goes round, not over.
func _round_it(go: Vector3, at: Vector3) -> Vector3:
	var off := (o.global_position - at).slide(Vector3.UP)
	if off.length() > HIS_THING_M or _reach > 0:
		return go
	var n := off.normalized()
	var into := maxf(-go.dot(n), 0.0)
	return go + n * into + n.cross(Vector3.UP) * o._strafe * into + n * (HIS_THING_M - off.length()) * 2.0


func _want() -> Vector3:
	_next -= 1
	if o.held == null and (thing != null or _looks_round()):
		return _fetch()
	if o.held and means_to_throw and o.sees_enemy():
		return _aim()
	return o.fight()


## How near and how far from the other one he keeps, m.
func ring() -> Vector2:
	if not _my_turn():
		return WAITS_M
	if o.held == null:
		return Vector2(Opponent.NEAR, Opponent.FAR)
	var r := _next_blow().reach_m
	var near := maxf(r - 0.4, HOLDS_OFF_M if o.kind.guards and o.held.def.grip in [Defs.Grip.WIDE, Defs.Grip.SHIELD] else 0.8)
	return Vector2(near, maxf(r, near) + 0.15)


## The two nearest are at him; the rest go round outside them.
func _my_turn() -> bool:
	var d := o.global_position.distance_squared_to(o.enemy.global_position)
	var nearer := 0
	for a in Turns.others(o):
		nearer += int(not a.kind.timid and a.global_position.distance_squared_to(o.enemy.global_position) < d)
	return nearer < Turns.MOST


func _next_blow() -> AttackDef:
	return AttackLib.for_prop(o.held.def.light, o.held.def)


## Nothing to do but wait: now and then he lets the other one know what is coming.
func waiting() -> void:
	taunt = maxi(taunt - 1, 0)
	if taunt == 0 and not Turns.others(o).is_empty() and o.rng.randf() < 0.004:
		taunt = TAUNT_TICKS


# --- things ----------------------------------------------------------------------------------------------------------

func _looks_round() -> bool:
	if _next > 0 or o.kind.wants.is_empty() or not o.takes_things or not o.sees_enemy() or o.weak():
		return false
	_next = AGAIN / 4
	if o.global_position.distance_to(o.enemy.global_position) < CROWDED_M:
		return false
	var least := INF
	for n in o.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p == _no_use or not _good(p) or p.linear_velocity.length() > RESTS_MS or Turns.others(o).any(func(a: Opponent) -> bool: return a.brain.thing == p):
			continue
		var d := (p.global_position - o.global_position).slide(Vector3.UP).length() + o.kind.wants.find(p.def.grip) * 1.5
		if d < least and d < SEES_M and _stand(p).is_finite():
			least = d
			thing = p
	if thing == null:
		_no_use = null
	seen = 0
	_reach = 0
	_after = 0
	return thing != null


func _good(p: Prop) -> bool:
	return p.def.grip in o.kind.wants and p.def.mass_kg <= o.kind.most_kg and p.can_grab() and not p.is_anchored() and p.def.light != null \
		and (p.global_position - o.enemy.global_position).slide(Vector3.UP).length() > HIS_M


## Where he stands to take it. INF: he cannot get to it.
func _stand(p: Prop) -> Vector3:
	return (o.get_parent() as TestRoom).beside(o.global_position, p.global_position)


## Eyes on it, a hand out towards it, and then over there; down to it with both hands, and up.
func _fetch() -> Vector3:
	_after += 1
	if _reach > 0:
		return _bend_down()
	if not is_instance_valid(thing) or not _good(thing) or _after > GIVES_UP or not o.sees_enemy() \
			or o.global_position.distance_to(o.enemy.global_position) < CROWDED_M:
		_no_use = thing
		let_be()
		return Vector3.ZERO
	var to := (thing.global_position - o.global_position).slide(Vector3.UP)
	o.face(to, 0.16)
	o.body.gaze = thing.global_position
	seen = seen + 1 if o.facing().dot(to.normalized()) > SEEN_COS else 0
	if seen < STANDS_FIRST:
		o.body.fist_left = false
		o.body.fist_to = thing.global_position
		o.body.fist = 0.75 * smoothstep(4.0, 14.0, seen)
		return Vector3.ZERO
	var at := _stand(thing)
	if not at.is_finite():
		let_be()
		return Vector3.ZERO
	var far := (at - o.global_position).slide(Vector3.UP).length()
	if far > 0.08:
		# there when he has looked long enough, not before
		var way := o._way(at)
		var shelved := (thing.global_position - at).slide(Vector3.UP).length() > PICK_M + 0.05
		return (way if shelved and far < NEARLY_M else o._around(way)) * minf(Opponent.PACE * 1.65, maxf(far, 0.3) / maxf((LOOKS + 2 - seen) / 60.0, 0.05))
	if seen <= LOOKS:
		return Vector3.ZERO
	_reach = 1
	thing.grip_from(-o.facing())
	thing.holder = o
	thing.freeze = true
	thing._solid(false)
	var b := o.body
	b.prop = thing
	b.pick_from = thing.global_transform
	b.pick = 0.0
	b.reach = 0.0
	b.grasp = 0.0
	b.transition(9)
	return Vector3.ZERO


func _bend_down() -> Vector3:
	if not is_instance_valid(thing):
		let_be()
		return Vector3.ZERO
	_reach += 1
	var b := o.body
	b.reach = smoothstep(0.0, DOWN_TICKS - 3.0, _reach)
	b.gaze = thing.global_position
	o.bow = smoothstep(0.0, DOWN_TICKS, _reach) * low()
	if _reach >= DOWN_TICKS:
		var p := thing
		thing = null
		_reach = 0
		b.grasp = 1.0
		b.reach = 1.0
		b.carry_as = carried(o, p)
		o.held = p
		p.take(o)
		means_to_throw = o.rng.randf() < o.kind.throws
		o._cool = maxi(o._cool, 30)
	return Vector3.ZERO


static func carried(who: Opponent, p: Prop) -> String:
	return "carry_overhead" if who.kind.lifts else "guard_wide" if who.kind.guards and p.def.grip == Defs.Grip.WIDE else ""


## Hit, called away or beaten to it.
func let_be() -> void:
	if _reach > 0 and is_instance_valid(thing) and thing.holder == o:
		o.body.prop = null
		o.body.transition(6)
		thing.let_go()
	_reach = 0
	thing = null
	seen = 0
	taunt = 0
	_next = AGAIN


## How far down he bends for it: to the floor all the way, to a shelf less.
func low() -> float:
	return clampf(1.5 - o.body.pick_from.origin.y, 0.0, 1.0)


func reaching() -> bool:
	return _reach > 0


## Out to where he has room for it, and off with it.
func _aim() -> Vector3:
	var to := (o.enemy.global_position - o.global_position).slide(Vector3.UP)
	var d := to.length()
	o._cool -= 1
	o.face(to, 0.14)
	if d > THROWS_M.y:
		return o._around(o._way(o.enemy.global_position)) * Opponent.PACE
	if o._cool <= 0 and o.body.pick >= 1.0 and _clear(to) and o.may_begin(throw_with(o.held)):
		o._begin(throw_with(o.held))
		return Vector3.ZERO
	waiting()
	return -to.normalized() * Opponent.PACE * 0.8 if d < THROWS_M.x else to.normalized().cross(Vector3.UP) * o._strafe * 0.7


func _clear(to: Vector3) -> bool:
	return o.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(o.global_position + Vector3.UP * 1.4, o.global_position + Vector3.UP * 1.4 + to, Layers.WORLD | Layers.PROPS)).is_empty() \
		and not Turns.others(o).any(func(a: Opponent) -> bool:
			var off := (a.global_position - o.global_position).slide(Vector3.UP)
			return off.dot(to.normalized()) > 0.0 and off.length() < to.length() and off.slide(to.normalized()).length() < 0.6)


func throw_with(p: Prop) -> AttackDef:
	return AttackLib.get_attack(&"throw_over" if o.kind.lifts else p.how_thrown())


# --- what goes on around him -----------------------------------------------------------------------------------------

## True when it means more to him than a look over there.
func hears(_at: Vector3) -> bool: return false
func sees_fall(_who: Actor) -> void: pass
func calling() -> bool: return false
