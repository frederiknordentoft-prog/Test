class_name HitResolver
## Turns what a swing touched into hits. One HitEvent per victim; everybody who cares listens to Events.hit_landed.

const TOUCH_M: Array[float] = [0.0, 0.05, 0.1, 0.2]   ## how far from him it may be and still lie against him; the nearest counts


const FROM_THEM := 0.7            ## there are more of them than of the player: a thing in their hands hurts him so much of what it says
const HEAD := 1.4                 ## how much worse a thing is against the head than against the body
const NEAR_HEAD_M := 0.2          ## swung at his head and no further from it than this, it strikes it: arms he has up do not stop it, m
const NEAR_LIMB_M := 0.2          ## and so it is with an arm or a leg,
const NEAR_FIST_M := 0.3          ## also for a fist or a foot
const NEAR_THROWN_M := 0.4        ## and for what flies at it: a hand that hangs before the leg does not have it instead
const NEW_NS := 60.0              ## what a thing does to him on top the first time he meets one of its kind: nobody is ready for that. Fists he knows
const EARNEST_MS := 5.0           ## when it comes at him this fast; what only rolls against his foot startles him less
const STOPS_KG := 6.0              ## a loose thing no lighter than this slows what strikes it as much as he does
const SPARE_M := 0.15              ## a thing this much further off than he strikes is struck all the same
const CONE_DEG := 40.0             ## and so far to the side of the way he strikes
const HIGH_M := Vector2(0.1, 1.9)
const FIXED_M: Array[float] = [1.2, 0.65, 0.3, 0.07]     ## how high he looks for what stands there for good
const GOODS_M: Array[float] = [1.25, 0.8, 0.53, 0.25]    ## and for what stands by the row, on it
const CROWN_M := 0.06             ## this far under the joint of the head it is still the head, m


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
		var cover := a.cover(attacker)
		e.point = cover if cover.is_finite() else info["point"]
		e.met = a.held if cover.is_finite() else null
		e.direction = attacker.runner.sends if attacker.runner.sends else (a.global_position - from).slide(Vector3.UP).normalized().lerp(aim, 0.5).normalized()
		e.swing = info.get("swing", Vector3.ZERO)
		e.impulse_ns = def.impulse_ns * (prop.strike_bonus() if prop else 1.0)
		e.power = attacker.runner.power
		e.hitstop = def.hitstop
		e.across = prop != null and prop.def.grip != Defs.Grip.OVERHEAD
		if prop and a is Opponent:
			e.touch = _touch(prop, attacker.body.prop_world, a)
			e.aimed_high = attacker is Player and (attacker as Player).zone > 0 and _meets_head(prop, attacker.body.prop_world, a)
			if e.aimed_high:
				e.meant = (attacker as Player).means_head
				e.bone = &"Head"
				if e.touch.is_finite():
					e.touch = e.touch.lerp((a as Opponent).head() * Actor.TEMPLE, 0.5)
			elif e.touch.is_finite():
				e.bone = a.bone_at(e.touch)      # what one sees it land on
		if attacker is Player and a is Opponent and not e.aimed_high and not cover.is_finite():
			_at_limb(e, attacker as Player, a as Opponent)
		_land(e, false, heavy)
	for p in things:
		var e := HitEvent.new()
		e.attacker = attacker
		e.victim = p
		e.prop = prop
		e.point = sweep.found[p]["point"]
		e.direction = aim
		e.impulse_ns = def.impulse_ns
		if actors.is_empty() and not prop is HeldBody:
			e.hitstop = _drags(def, 1.0 if p.is_anchored() else sqrt(p.mass / STOPS_KG))
			sweep.drag = maxi(sweep.drag, e.hitstop)
		Events.hit_landed.emit(e)
		p.struck(e)
	if actors.is_empty() and attacker is Player:
		sweep.back = _met(attacker, def, prop, sweep, aim, things)
	if not sweep.goods.is_empty() and not attacker.runner.stopped:
		_through_goods(attacker, def, prop, sweep, aim)
	return actors.size()


## What stands by the row goes with whatever else the blow does; what is before it, a pane of glass, has had its share already.
static func _through_goods(attacker: Actor, def: AttackDef, prop: Prop, sweep: HitSweep, aim: Vector3) -> void:
	var e := HitEvent.new()
	e.attacker = attacker
	e.prop = prop
	e.point = sweep.goods[0]
	e.direction = aim
	e.swing = sweep.goods_way
	e.impulse_ns = def.impulse_ns
	sweep.drag = maxi(sweep.drag, 1)
	Events.goods_struck.emit(e, sweep.goods)


## So long it drags through a thing: as through him when that weighs something or is fast, and through a cup only just.
static func _drags(def: AttackDef, share: float) -> int:
	return clampi(roundi(def.hitstop * share), mini(def.hitstop, 1), def.hitstop)


## What stands there for good and was struck, when nothing else was or it goes to pieces itself. Gives how hard what he struck is.
static func _met(attacker: Actor, def: AttackDef, prop: Prop, sweep: HitSweep, aim: Vector3, things: Array[Prop]) -> float:
	var back := 0.0
	for p in things:
		if is_instance_valid(p):
			back = maxf(back, p.def.bite)
	if sweep.fixed and is_instance_valid(sweep.fixed) and not attacker.runner.stopped and (things.is_empty() or sweep.fixed.has_meta(&"whole")):
		var e := HitEvent.new()
		e.attacker = attacker
		e.victim = sweep.fixed
		e.prop = prop
		e.point = sweep.fixed_at
		e.direction = aim
		e.impulse_ns = def.impulse_ns
		var hard := 0.3 if (sweep.fixed.get_meta(&"stuff") as Array)[0] == Defs.Mat.PAPER else 1.0
		e.hitstop = _drags(def, hard)
		sweep.drag = maxi(sweep.drag, e.hitstop)
		Events.fixed_struck.emit(e)
		back = maxf(back, hard)
	return back


## Where the thing, as it lands, lies against his body: `point` is only somewhere between the middle of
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


## Aimed at an arm or a leg it lands on that, when it gets anywhere near it. At his legs but at neither of them: on the nearest.
static func _at_limb(e: HitEvent, by: Player, o: Opponent) -> void:
	var part := by.limb() if by.limb() or by.runner.def.id == &"kick" else by.part
	if by.zone > 0 and e.prop == null and by.runner.def.id != &"kick":
		_lands_on(e, by.body.bone_world(by._striking_bone()), o, ["Head"], NEAR_FIST_M)      # past the arms he has up
	elif part and by.points_at(o):
		# a fist can have brushed against his chest on the way down there, and his arms are up before what is meant for his chest
		var bones: Array = Limbs.bones_of(part)
		_lands_on(e, by.body.prop_world if e.prop else by.body.bone_world(by._striking_bone()), o, bones, NEAR_LIMB_M if e.prop else NEAR_FIST_M)
		e.meant = String(e.bone) in bones
	elif by.zone < 0 and e.prop:
		_lands_on(e, by.body.prop_world, o, Limbs.bones_of(Limbs.LEG_L) + Limbs.bones_of(Limbs.LEG_R))
		e.meant = Limbs.part_of(e.bone) in [Limbs.LEG_L, Limbs.LEG_R]


## On the one of `bones` that is nearest to it, where the two are nearest one another. `at`: where the thing is, or the fist.
static func _lands_on(e: HitEvent, at: Transform3D, o: Opponent, bones: Array, near := NEAR_LIMB_M) -> void:
	if o.is_down():
		return
	var best := &""
	var where := e.point
	for n: String in bones:
		if o.limbs.lacks(n):
			continue
		var c := o.ragdoll._capsule(o.ragdoll.bones[n])
		for i in 5:
			var on := (c[0] as Vector3).lerp(c[1], i / 4.0)
			var from := at.origin
			if e.prop:
				var box := (e.prop as Prop).bounds()
				from = at * (at.affine_inverse() * on).clamp(box.position, box.end)
			var d := on.distance_to(from) - float(c[2])
			if d < near:
				near = d
				best = StringName(n)
				where = on + (from - on).limit_length(float(c[2]))
	if best == &"":
		return
	e.bone = best
	e.point = where
	if e.touch.is_finite():
		e.touch = where


static func _meets_head(prop: Prop, at: Transform3D, victim: Actor) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.RAGDOLL
	q.margin = NEAR_HEAD_M
	for c in prop.shapes:
		q.shape = c.shape
		q.transform = at * c.transform
		for hit in prop.get_world_3d().direct_space_state.intersect_shape(q, 32):
			var pb := hit["collider"] as PhysicalBone3D
			if pb and pb.get_meta(&"actor") == victim and pb.bone_name == "Head":
				return true
	return false


## A thing in flight hit somebody.
static func land_prop(e: HitEvent) -> void:
	var a := e.victim as Actor
	if a == null or not a.can_be_hit():
		return
	if e.prop and (e.prop as Prop).aimed_high and a is Opponent and not a.is_down():
		_lands_on(e, (e.prop as Prop).global_transform, a as Opponent, ["Head"], NEAR_THROWN_M)      # past the arms he has up in front of it
		if e.bone == &"Head":
			e.aimed_high = true
			e.meant = true
			(e.prop as Prop).aimed_high = false
	elif e.prop and (e.prop as Prop).aimed_at and a is Opponent:
		_lands_on(e, (e.prop as Prop).global_transform, a as Opponent, Limbs.bones_of((e.prop as Prop).aimed_at), NEAR_THROWN_M)
		e.meant = Limbs.part_of(e.bone) == (e.prop as Prop).aimed_at
		(e.prop as Prop).aimed_at = &""
	e.flew = true
	_land(e, true, true)
	if is_instance_valid(e.prop) and not (e.prop as Prop).owns_hits and (e.prop as Prop).wear():
		(e.prop as Prop).break_after(e.hitstop)


## A thing hurts by what it is and where it lands. Bare hands and the opponent's own blows say it all themselves.
static func _weigh(e: HitEvent) -> void:
	var o := e.victim as Opponent
	if o == null and e.prop and e.attacker is Opponent:
		# soft is soft in their hands too
		var its := (e.prop as Prop).def
		e.moves = FROM_THEM * (1.0 if e.jet or its.shove == 0.0 else minf(maxf(its.shove, its.bite), 1.0))
		e.hurt = FROM_THEM * (1.0 if e.jet else minf(its.bite, 1.0))
	if e.meant and Actor.fist_of(e) and e.bone in Limbs.TRUNK:
		e.hurt = 1.0 / HEAD         # fists go for the head, unless it is his chest that is pointed at
	if o == null or e.prop == null or e.jet:
		return
	var d := (e.prop as Prop).def
	e.tears = d.tears
	e.hurt = d.bite
	e.moves = d.shove
	if not o.is_down() and on_head(e, o):
		e.hurt *= HEAD
		e.moves *= HEAD
	if not o.has_met.has(d.id):
		e.startles = NEW_NS * d.bite * minf(e.impulse_ns / e.kg / EARNEST_MS, 1.0)


## Something big is against both his head and his chest; then it is what was aimed at that counts.
static func on_head(e: HitEvent, o: Opponent) -> bool:
	return e.aimed_high or e.seen_at().y > o.head().origin.y - CROWN_M


static func _land(e: HitEvent, thrown: bool, heavy: bool) -> void:
	_weigh(e)
	Events.hit_landed.emit(e)
	var p := e.prop as Prop
	if p and not e.stopped:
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
		if a == attacker or sweep.found.has(a) or attacker.held is HeldBody and (attacker.held as HeldBody).man == a:
			continue
		var low := a.is_down()
		if low and (a.dead or attacker.held == null and def.id != &"kick"):
			continue                      # fists do not reach the floor
		var to := (a.body_at() - attacker.global_position).slide(Vector3.UP)
		if to.length() - 0.22 - a.cover_m(attacker) > attacker.runner.reach or rad_to_deg(aim.angle_to(to)) > def.arc_deg * 0.5:
			continue
		var kick := def.id == &"kick" and not low      # where the sole is, not up in his chest
		sweep.found[a] = {"bone": &"" if kick else &"UpperChest", "point": a.body_at() + Vector3.UP * (0.25 if low else (Actor.SOLE_Y if kick else 1.25)) - to.normalized() * 0.15, "d": 0.0}
	if attacker is Player and not sweep.found.keys().any(func(who: Variant) -> bool: return is_instance_valid(who) and who is Actor):
		_reach_thing(attacker as Player, def, sweep, aim)


## Nobody there: the blow finds the thing he goes for, whatever the arc makes of it, or else what stands there for good.
static func _reach_thing(by: Player, def: AttackDef, sweep: HitSweep, aim: Vector3) -> void:
	if by.runner.stopped or not by.goes_for_things(def):
		return
	var far := def.reach_m + SPARE_M
	if is_instance_valid(by.goal_on) and sweep.found.is_empty() and (by.goal_at - by.global_position).slide(Vector3.UP).length() <= far:
		_at_place(sweep, by.goal_on, by.goal_at)
		return
	var first := by.goal if is_instance_valid(by.goal) and by.goal.can_grab() else null
	var p := thing_ahead(by, far, aim, first)
	if p and not sweep.found.has(p):
		sweep.found[p] = {"bone": &"", "point": p.nearest(_level(by, p.global_position.y)), "d": 0.0}
	if p or not sweep.found.is_empty():
		return
	var hit := fixed_ahead(by, far, aim)
	if hit.is_empty():
		return
	if sweep.fixed == null or not sweep.fixed.has_meta(&"whole") or (hit["collider"] as CollisionObject3D).collision_layer == Layers.GOODS and sweep.goods.is_empty():
		_at_place(sweep, hit["collider"], hit["position"])


static func _at_place(sweep: HitSweep, what: Node3D, at: Vector3) -> void:
	if (what as CollisionObject3D).collision_layer == Layers.GOODS:
		sweep.goods_at(what, at)
	else:
		sweep.fixed = what
		sweep.fixed_at = at


## Out of him, as high as what he goes for or as near to that as his arms and legs get.
static func _level(by: Actor, y: float) -> Vector3:
	return by.global_position + Vector3.UP * clampf(y - by.global_position.y, HIGH_M.x, HIGH_M.y)


## The thing he means who strikes along `aim`: `first`, when he gets to it, or else the nearest one ahead of him, no further than
## `far` from the middle of him to the outside of it and `cone` degrees to the side, and with nothing solid in between.
static func thing_ahead(by: Actor, far: float, aim: Vector3, first: Prop = null, cone := CONE_DEG) -> Prop:
	var best: Prop = null
	var least := INF
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p == by.held or not p.can_grab() or p.global_position.distance_to(by.global_position) > far + 3.0:
			continue
		var from := _level(by, p.global_position.y)
		var at := p.nearest(from)
		var to := (at - from).slide(Vector3.UP)
		var off := rad_to_deg(minf(aim.angle_to(to), aim.angle_to((p.global_position - from).slide(Vector3.UP)))) if to.length() > 0.05 else 0.0
		var cost := to.length() + off * 0.01 - (100.0 if p == first else 0.0)
		if to.length() > far or off > cone or at.y - by.global_position.y > HIGH_M.y + 0.3 or cost >= least:
			continue
		if _in_between(by, from, at) and _in_between(by, from, p.global_position):
			continue
		least = cost
		best = p
	return best


static func _in_between(by: Actor, from: Vector3, to: Vector3) -> bool:
	return not by.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to, Layers.WORLD)).is_empty()


## What stands there by the row and would be struck first along `aim`, or the pane of glass before it.
static func goods_ahead(by: Actor, far: float, aim: Vector3) -> Dictionary:
	for y in GOODS_M if Goods.one else []:
		var from := by.global_position + Vector3.UP * y
		var hit := by.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + aim * far, Layers.WORLD | Layers.GOODS))
		if not hit.is_empty() and ((hit["collider"] as CollisionObject3D).collision_layer == Layers.GOODS or (hit["collider"] as Node).has_meta(&"glass")):
			return hit
	return {}


## What stands there by the row, or for good, and is struck by a blow along `aim`: at the height of the blow, or lower when there is nothing
## but a wall.
static func fixed_ahead(by: Actor, far: float, aim: Vector3) -> Dictionary:
	var row := goods_ahead(by, far, aim)
	if not row.is_empty() and not (row["collider"] as Node).has_meta(&"glass"):
		return row
	var wall := {}
	for y in FIXED_M:
		var from := by.global_position + Vector3.UP * y
		var hit := by.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + aim * far, Layers.WORLD))
		if not hit.is_empty() and (hit["collider"] as Node).has_meta(&"whole"):
			return hit
		if wall.is_empty() and not hit.is_empty() and (hit["collider"] as Node).has_meta(&"stuff"):
			wall = hit
	return wall
