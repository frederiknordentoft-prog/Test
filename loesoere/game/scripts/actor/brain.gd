class_name Brain
extends RefCounted
## What an opponent makes up his mind to: to go for a thing, to strike or throw with it, to wait for his turn. The kind
## says what he likes; the body does the rest.

const LOOKS := 60                ## he has had his eyes on a thing for so many ticks before he gets to it
const STANDS_FIRST := 26         ## so many of them he stands still, pointing
const SEES_M := 6.0
const RESTS_MS := 0.4            ## what moves faster than this he leaves alone
const IN_THE_WAY := 0.15         ## he does not stand there and point while he hides so much of somebody
const HIS_M := 1.0               ## and what the other one stands over
const CROWDED_M := 1.15          ## with the other one closer than this he has no time for things
const PICK_M := 0.45             ## from here he bends down for it
const OVER_IT_M := 0.72          ## and from here for what he takes from the front, over the seat of it
const ROUND_IT_M := 0.75         ## no nearer than this to it on the way to the side where he can get hold of it
const DOWN_TICKS := 13.0         ## to get his hands on it
const UP_TICKS := 18.0           ## and up with it
const LIFT_TICKS := 26.0         ## something heavy to his chest, and then as long again to get it over his head
const GIVES_UP := 330            ## 8 m round a shelf
const AGAIN := 100               ## ticks before he looks round once more
const THROWS_M := Vector2(2.0, 5.5)
const WAITS_M := Vector2(2.3, 3.1)   ## so far off he goes round until it is his turn
const ELBOW_M := 1.2             ## and no closer than this to the others
const ASIDE_MS := 2.5            ## and straight behind one of them in the picture he goes out to the side, this fast at most
const HOLDS_OFF_M := 1.15        ## with something up before him he stays where the other one does not stand in it
const TAUNT_TICKS := 64
const SEEN_COS := 0.94
const IN_TICKS := 60             ## so long at most he goes straight on in from the door
const NEARLY_M := 1.1            ## from here he goes straight up to a shelf: it is no longer in the way
const ROUND_COS := 0.5           ## further off than this from where the thing is, he goes round something
const HELD_UP := 12              ## ticks he gets nowhere before he tries the other way round
const HELD_MS := 0.1             ## slower than this is nowhere
const LOOSE_M := 0.4
const LOOSE_TICKS := 14
const TRIES := 3

var o: Opponent
var marks: Marksman
var thing: Prop:                 ## what he is after; his own legs do not kick it away from him
	set(p):
		if is_instance_valid(thing):          # it may have gone to pieces meanwhile
			o.passes(thing, false)
		thing = p
		if p:
			o.passes(p, true)
var seen := 0                    ## ticks he has looked at it
var means_to_throw := false
var taunt := 0
var _reach := 0                  ## ticks he has been bending down for it; 0: not yet
var _after := 0
var _next := 40
var _no_use: Prop                ## what he had to give up last: something else first
var _held_up := 0
var _loose := 0                  ## ticks he goes _loose_to of where he was stuck
var _loose_to := Vector3.ZERO
var _tries := 0
var _goes_well := 0
var _round := Vector3.ZERO       ## the way he goes while that is not towards it


func _init(of: Opponent) -> void:
	o = of
	marks = Marksman.new(of)


static func of(who: Opponent) -> Brain:
	return DummyBrain.new(who) if who.kind.dummy else TimidBrain.new(who) if who.kind.timid else Brain.new(who)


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
		elif _reach == 0:
			go += Vector3.RIGHT * (1.0 if off.x > 0.0 else -1.0) * Actor._hides(off, Vector3.ZERO) * ASIDE_MS
	go = _gets_loose(go)
	return go if thing != null or _loose > 0 else _minds_his_step(go)      # on his way to a thing he has seen to that already


## When he gets no further he goes a step or two where there is room for all of him, longer each time, and tries the other
## way round. A thing it goes wrong with again and again he gives up.
func _gets_loose(go: Vector3) -> Vector3:
	if _loose > 0:
		_loose -= 1
		return _loose_to * maxf(go.length(), Opponent.PACE)
	_goes_well = _goes_well + 1 if o.get_real_velocity().length() > 0.5 else 0
	if _goes_well > HELD_UP * 5:
		_tries = 0
	_held_up = _held_up + 1 if go.length() > 0.3 and o.get_real_velocity().length() < HELD_MS else 0
	if _held_up <= HELD_UP or o.doing != Opponent.Do.FIGHT:
		return go
	_held_up = 0
	_tries += 1
	o._strafe = -o._strafe
	if thing != null and _tries >= TRIES:
		_no_use = thing
		let_be()
	for a: float in [0.8, -0.8, 1.6, -1.6, 2.4, -2.4, PI]:
		_loose_to = go.normalized().rotated(Vector3.UP, a * o._strafe)
		if not o.test_move(o.global_transform, _loose_to * LOOSE_M):
			_loose = LOOSE_TICKS * mini(_tries, 3)
			break
	return go


## Sideways or backwards he goes round what stands there, or stays where he is.
func _minds_his_step(go: Vector3) -> Vector3:
	var looks := minf(go.dot(o.facing()), go.dot((o._last_seen - o.global_position).slide(Vector3.UP).normalized()))      # or is about to
	return o._free_way(go.normalized()) * go.length() if looks < go.length() * 0.25 and go != Vector3.ZERO else go


func _want() -> Vector3:
	_next -= 1
	if o.sees_enemy():
		o._last_seen = o.enemy.global_position
	if o.held == null and (thing != null or _looks_round()):
		return _fetch()
	if o.held and marks.step():
		return Vector3.ZERO
	if o.held and means_to_throw and o.sees_enemy():
		return _aim()
	return o.fight()


## How near and how far from the other one he keeps, m.
func ring() -> Vector2:
	if not _my_turn():
		return WAITS_M
	if o.held == null:
		return Vector2(Opponent.NEAR, Opponent.FAR)
	if marks.gun():
		return marks.ring()
	var r := _next_blow().reach_m
	var near := maxf(r - 0.4, HOLDS_OFF_M if o.kind.guards and o.held.def.grip in [Defs.Grip.WIDE, Defs.Grip.SHIELD] else 0.8)
	return Vector2(near, maxf(r, near) + 0.15)


## The two nearest are at him; the rest go round outside them. So does who can hardly stand when the one who comes to relieve him
## has got there; in a wave they all keep at it.
func _my_turn() -> bool:
	if o.weak() and not (o.get_parent() as TestRoom)._in_waves and Turns.others(o).any(func(a: Opponent) -> bool: return not a.weak() and not a.kind.timid and a.global_position.distance_to(o.enemy.global_position) < WAITS_M.y):
		return false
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
	if o.global_position.distance_to(o.enemy.global_position) < CROWDED_M or o.in_the_way(o.global_position, Turns.others(o)) > IN_THE_WAY:
		return false
	var least := INF
	for n in o.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p == _no_use or not _good(p) or _hidden_at(p.global_position) > IN_THE_WAY or p.linear_velocity.length() > RESTS_MS or Turns.others(o).any(func(a: Opponent) -> bool: return a.brain.thing == p):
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


## How much he would hide of somebody there, or somebody of him. Who is after something himself is seen where that lies.
func _hidden_at(at: Vector3) -> float:
	return Turns.others(o).reduce(func(sum: float, a: Opponent) -> float:
			return sum + Actor._hides(at, a.brain.thing.global_position if is_instance_valid(a.brain.thing) else a.global_position), 0.0)


func _good(p: Prop) -> bool:
	return (p.def.grip in o.kind.wants or o.kind.shoots and _shoots(p)) and o.limbs.can_hold(p.def.grip) and p.def.mass_kg <= o.kind.most_kg and p.can_grab() and not p.is_anchored() and p.def.light != null \
		and (p.global_position - o.enemy.global_position).slide(Vector3.UP).length() > HIS_M


## A pistol with something in it.
static func _shoots(p: Prop) -> bool:
	var g := p.get_trait(&"GUN") if p.def.grip == Defs.Grip.ONE_HAND else null
	return g != null and g.shots() > 0 and not g.auto()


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
	o.face(to if _round == Vector3.ZERO else _round, 0.16)
	o.body.gaze = thing.global_position
	var looks := o.facing().dot(to.normalized()) > SEEN_COS
	if looks or _round != Vector3.ZERO:
		seen += 1
	elif seen < STANDS_FIRST:
		seen = 0
	if seen < STANDS_FIRST:
		o.body.fist_left = o.main_left
		o.body.fist_to = thing.global_position
		o.body.fist = 0.75 * smoothstep(4.0, 14.0, seen)
		return Vector3.ZERO
	var at := _stand(thing)
	if not at.is_finite():
		let_be()
		return Vector3.ZERO
	var shelved := (thing.global_position - at).slide(Vector3.UP).length() > PICK_M + 0.05
	var way := ((at if shelved else _stands_for(thing)) - o.global_position).slide(Vector3.UP)
	var far := way.length()
	if far > 0.08:
		# there when he has looked long enough, not before
		var dir := _past(way, to) if not shelved else o._way(at) if far < NEARLY_M else o._around(o._way(at))
		# he minds his feet when that is another way than where it is
		_round = dir if far > NEARLY_M and dir.dot(to.normalized()) < ROUND_COS else Vector3.ZERO
		return dir * minf(Opponent.PACE * 1.5, maxf(far, 0.3) / maxf((LOOKS + 2 - seen) / 60.0, 0.05))
	_round = Vector3.ZERO
	if seen <= LOOKS or not looks:
		return Vector3.ZERO
	_reach = 1
	thing.grip_from(-o.facing())
	if carried(o, thing) == "guard_wide":
		thing.back_out()
	var hands := thing.global_transform * thing.hold_frame().origin
	o.low = clampf(1.25 - hands.y, 0.0, 1.0)
	o.over = remap((hands - o.global_position).slide(Vector3.UP).length(), PICK_M, OVER_IT_M, 0.0, 30.0) if not shelved else 0.0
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


## Where he stands to take it: at the side its grips are on, else on this side of it.
func _stands_for(p: Prop) -> Vector3:
	var hands := (p.global_transform * p.hold_frame().origin - p.global_position).slide(Vector3.UP)
	var here := (o.global_position - p.global_position).slide(Vector3.UP).normalized()
	if hands.length() < 0.1:
		return p.global_position + here * PICK_M
	var turned := carried(o, p) == "guard_wide"
	var spot := p.global_position + hands + hands.normalized() * (-OVER_IT_M if turned else PICK_M)
	var q := PhysicsRayQueryParameters3D.create(p.global_position, Vector3(spot.x, p.global_position.y, spot.z) + (spot - p.global_position).slide(Vector3.UP).normalized() * 0.2, Layers.WORLD | Layers.PROPS, [p.get_rid()])
	return spot if o.get_world_3d().direct_space_state.intersect_ray(q).is_empty() else p.global_position + here * PICK_M


## Straight there, but round the thing and not through it. `to`: where that is from him.
func _past(way: Vector3, to: Vector3) -> Vector3:
	var end := way - to
	var near := Geometry3D.get_closest_point_to_segment(Vector3.ZERO, -to, end).length()
	var turn := (-to).signed_angle_to(end, Vector3.UP)
	if near > ROUND_IT_M or absf(turn) < 0.4:
		return way.normalized() if to.length() < 1.2 else o._around(o._way(o.global_position + way))
	return o._way(o.global_position + (-to).normalized().rotated(Vector3.UP, clampf(turn, -0.6, 0.6)) * ROUND_IT_M * 1.15 + to)


func _bend_down() -> Vector3:
	if not is_instance_valid(thing):
		let_be()
		return Vector3.ZERO
	_reach += 1
	var b := o.body
	b.reach = smoothstep(0.0, DOWN_TICKS - 3.0, _reach)
	b.gaze = thing.global_position
	o.bow = smoothstep(0.0, DOWN_TICKS, _reach)
	if _reach >= DOWN_TICKS:
		var p := thing
		thing = null
		_reach = 0
		b.grasp = 1.0
		b.reach = 1.0
		b.carry_as = carried(o, p)
		if o.kind.lifts and p.is_heavy():
			# to his chest first
			b.carry_as = "carry_chest" if p.def.grip == Defs.Grip.OVERHEAD else ""
			o.press = 0
		o.held = p
		p.take(o)
		means_to_throw = o.rng.randf() < o.kind.throws and not (o.kind.shoots and _shoots(p))
		o._cool = maxi(o._cool, 80 if o.press == 0 else 30)
	return Vector3.ZERO


static func carried(who: Opponent, p: Prop) -> String:
	return "carry_overhead" if who.kind.lifts else "guard_wide" if who.kind.guards and p.def.grip == Defs.Grip.WIDE else ""


## Hit, called away or beaten to it, or it is in pieces.
func let_be() -> void:
	marks.drop()
	if _reach > 0 and is_instance_valid(thing) and thing.holder == o:
		o.body.prop = null
		o.body.transition(6)
		if thing.state != Defs.PropState.BROKEN:
			thing.let_go()
	_reach = 0
	_round = Vector3.ZERO
	thing = null
	seen = 0
	taunt = 0
	_next = AGAIN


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
	if not _open(to):
		return o._around(to.normalized()) * Opponent.PACE       # round what is in the way
	if d < THROWS_M.x:
		return -to.normalized() * Opponent.PACE * 0.8
	o._look_for_a_place(THROWS_M * Vector2(1.0, 0.7))
	return o._round_him(to)


func _clear(to: Vector3) -> bool:
	return _open(to) and not Turns.others(o).any(func(a: Opponent) -> bool:
			var off := (a.global_position - o.global_position).slide(Vector3.UP)
			return off.dot(to.normalized()) > 0.0 and off.length() < to.length() and off.slide(to.normalized()).length() < 0.6)


## No wall or shelf between them.
func _open(to: Vector3) -> bool:
	var from := o.global_position + Vector3.UP * 1.4
	return o.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + to, Layers.WORLD | Layers.PROPS)).is_empty()


func throw_with(p: Prop) -> AttackDef:
	return AttackLib.get_attack(&"throw_over" if o.kind.lifts else p.how_thrown())


# --- what goes on around him -----------------------------------------------------------------------------------------

## True when it means more to him than a look over there.
func hears(_at: Vector3) -> bool: return false
func sees_fall(_who: Actor) -> void: pass
func calling() -> bool: return false
