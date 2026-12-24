class_name HitResolver
## Turns what a swing touched into hits. One HitEvent per victim; everybody who cares listens to Events.hit_landed.

const TOUCH_M: Array[float] = [0.0, 0.05, 0.1, 0.2]   ## how far from him it may be and still lie against him; the nearest counts


## `aim`: the way the attacker faces. Returns how many actors were hit.
static func resolve(attacker: Actor, def: AttackDef, prop: Prop, sweep: HitSweep, aim: Vector3, heavy: bool) -> int:
	_reach_out(attacker, def, sweep, aim)
	var actors: Array[Actor] = []
	var things: Array[Prop] = []
	for who: Variant in sweep.found:
		if not is_instance_valid(who):
			continue                      # went to pieces between the swing and the contact
		if who is Actor and (who as Actor).can_be_hit():
			actors.append(who)
		elif who is Prop:
			things.append(who)
	var from := attacker.global_position
	actors.sort_custom(func(a: Actor, b: Actor) -> bool: return _score(a, from, aim) < _score(b, from, aim))
	if actors.size() > 1 and not (prop and prop.traits.any(func(t: PropTrait) -> bool: return t.hits_all(heavy))):
		actors.resize(1)
	for a in actors:
		var info: Dictionary = sweep.found[a]
		var e := HitEvent.new()
		e.attacker = attacker
		e.victim = a
		e.prop = prop
		e.bone = info["bone"] if info["bone"] != &"" else a.bone_at(info["point"])
		e.point = info["point"]
		e.direction = attacker.runner.sends if attacker.runner.sends else (a.global_position - from).slide(Vector3.UP).normalized().lerp(aim, 0.5).normalized()
		e.swing = info.get("swing", Vector3.ZERO)
		e.impulse_ns = def.impulse_ns * (prop.strike_bonus() if prop else 1.0)
		e.hitstop = def.hitstop
		if prop and a is Opponent:
			e.touch = _touch(prop, attacker.body.prop_world, a)
		_land(e, false, heavy)
	for p in things:
		var e := HitEvent.new()
		e.attacker = attacker
		e.victim = p
		e.prop = prop
		e.point = sweep.found[p]["point"]
		e.direction = aim
		e.impulse_ns = def.impulse_ns
		e.hitstop = 0
		if actors.is_empty() and p.is_anchored() and def.impulse_ns >= p.def.anchor_break_ns:
			e.hitstop = def.hitstop
		Events.hit_landed.emit(e)
		p.struck(e)
	return actors.size()


## Where the thing, as the hit stop will hold it, lies against his body: `point` is only somewhere between the middle of
## the one and the middle of the other, which for a pole is in the air half a metre in front of him. INF if it is not there.
static func _touch(prop: Prop, at: Transform3D, victim: Actor) -> Vector3:
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.RAGDOLL
	for n in victim.get_tree().get_nodes_in_group("actors"):
		if n != victim and n is Opponent:
			q.exclude += (n as Opponent).ragdoll.bones.values().map(func(b: PhysicalBone3D) -> RID: return b.get_rid())
	for near in TOUCH_M:
		q.margin = near
		var sum := Vector3.ZERO
		var many := 0
		for c in prop.shapes:
			q.shape = c.shape
			q.transform = at * c.transform
			for p in prop.get_world_3d().direct_space_state.collide_shape(q, 16):
				sum += p
				many += 1
		if many > 0:
			return sum / many
	return Vector3.INF


## A thing in flight hit somebody.
static func land_prop(e: HitEvent) -> void:
	var a := e.victim as Actor
	if a == null or not a.can_be_hit():
		return
	_land(e, true, true)
	if is_instance_valid(e.prop) and not (e.prop as Prop).owns_hits and (e.prop as Prop).wear():
		(e.prop as Prop).break_after(e.hitstop)


static func _land(e: HitEvent, thrown: bool, heavy: bool) -> void:
	Events.hit_landed.emit(e)
	var p := e.prop as Prop
	if p:
		for t in p.traits:
			if thrown or heavy or t.on_light:
				t.on_hit(e, e.victim as Actor, thrown)


static func _score(a: Actor, from: Vector3, aim: Vector3) -> float:
	var to := (a.global_position - from).slide(Vector3.UP)
	return to.length() + (1.0 - to.normalized().dot(aim)) * 1.5 + (2.0 if a.is_down() else 0.0)


## The reach and arc of the attack count too: what looks like a hit is one, also when limbs happen to be elsewhere.
static func _reach_out(attacker: Actor, def: AttackDef, sweep: HitSweep, aim: Vector3) -> void:
	for n in attacker.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == attacker or sweep.found.has(a):
			continue
		var low := a.is_down()
		if low and (a.dead or attacker.held == null and def.id != &"kick"):
			continue                      # fists do not reach the floor
		var to := (a.body_at() - attacker.global_position).slide(Vector3.UP)
		if to.length() - 0.22 > attacker.runner.reach or rad_to_deg(aim.angle_to(to)) > def.arc_deg * 0.5:
			continue
		var kick := def.id == &"kick" and not low      # where the sole is, not up in his chest
		sweep.found[a] = {"bone": &"" if kick else &"UpperChest", "point": a.body_at() + Vector3.UP * (0.25 if low else (Actor.SOLE_Y if kick else 1.25)) - to.normalized() * 0.15, "d": 0.0}
	if def.id != &"kick" or not sweep.found.is_empty():
		return
	# nobody there: the foot finds what lies on the floor in front of him
	var best: Prop = null
	var near := def.reach_m + 0.15
	for n in attacker.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var to := (p.global_position - attacker.global_position).slide(Vector3.UP)
		if p.can_grab() and not p.is_anchored() and to.length() < near and rad_to_deg(aim.angle_to(to)) < 40.0:
			near = to.length()
			best = p
	if best:
		sweep.found[best] = {"bone": &"", "point": best.global_position, "d": 0.0}
