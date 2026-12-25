extends TestCase
## T6: a throw or a kick deals mass * delta_v, within 10 %, and the reaction follows the thresholds. A jet in the face
## counts as one hit and takes his sight. It comes out of a horn he aims, and hits when the powder is there.

var _got: HitEvent


func run() -> void:
	Events.hit_landed.connect(_note)
	for id: StringName in [&"office_chair", &"potted_plant", &"metal_rod", &"fire_extinguisher", &"chair_base", &"chair_back", &"shelf_board", &"pot_shard"]:
		for m: float in [2.0, 4.0]:
			await _flight(id, m, true)
	for id: StringName in [&"office_chair", &"potted_plant", &"chair_base"]:
		await _flight(id, 2.6, false)
	Events.hit_landed.disconnect(_note)
	await _reactions()
	await _dust()
	for id: StringName in [&"metal_rod", &"office_chair", &"fire_extinguisher", &"shelf_board"]:
		await _touches(id, false)
		if id != &"fire_extinguisher":      # held down, it sprays
			await _touches(id, true)
	await _jet()
	for away: float in [1.3, 2.0, 2.8]:
		await _aims(away)


## The heavier the blow, the more dust: every blow with a thing beats more out of him than any fist or kick, and a heavy
## one more than a light one. A pot's own pieces say it.
func _dust() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var fist := 0.0
	for id: StringName in [&"jab", &"cross", &"kick"]:
		fist = maxf(fist, 0.5 * AttackLib.get_attack(id).bends)
	var e := HitEvent.new()
	e.victim = room.opponent
	for id: StringName in [&"metal_rod", &"office_chair", &"fire_extinguisher", &"shelf_board"]:
		var p := room.put(id, START + Vector3(2.0, 1.0, 0.0))
		e.prop = p
		e.impulse_ns = AttackLib.for_prop(p.def.light, p.def).impulse_ns
		var light := RoomFeel.ring_of(e)
		e.impulse_ns = AttackLib.for_prop(p.def.heavy, p.def).impulse_ns
		var heavy := RoomFeel.ring_of(e)
		ok(light > fist and heavy > light, "%s: støvet er %.2f og %.2f m, næver og spark giver op til %.2f" % [id, light, heavy, fist])
		fact("%s: støvring %.2f og %.2f m" % [id, light, heavy])
	e.prop = room.put(&"potted_plant", START + Vector3(2.0, 1.0, 0.0))
	ok(RoomFeel.ring_of(e) == 0.0, "støvet skjuler pottens skår")


## What is beaten out of him comes from where the thing lies against him in the hit stop, not from the air between them.
func _touches(id: StringName, heavy: bool) -> void:
	await fresh(Vector3(0, 0, -1.7))
	var pr := await give(id)
	_got = null
	var near := {"thing": INF, "body": INF}
	var land := func(e: HitEvent) -> void:
		if _got == null and e.victim == room.opponent:
			_got = e
			for c in pr.shapes:
				var box := c.shape.get_debug_mesh().get_aabb()
				var at := (room.player.body.prop_world * c.transform).affine_inverse() * e.touch
				near["thing"] = minf(near["thing"], at.distance_to(at.clamp(box.position, box.end)))
			near["body"] = _from_body(e.touch)
	Events.hit_landed.connect(land)
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(20)
	Events.hit_landed.disconnect(land)
	var what := "%s %s" % [id, "hårdt" if heavy else "let"]
	if not ok(_got != null and _got.touch.is_finite(), "%s: ingen berøring" % what):
		return
	ok(_got.seen_at() == _got.touch, "%s: støvet kommer ikke fra berøringen" % what)
	ok(near["thing"] < 0.12 and near["body"] < 0.12, "%s: støvet står %.0f cm fra tingen og %.0f fra kroppen" % [what, near["thing"] * 100.0, near["body"] * 100.0])
	fact("%s: støvet %.0f cm fra tingen, %.0f fra kroppen" % [what, near["thing"] * 100.0, near["body"] * 100.0])


## How far a place is from the nearest part of an opponent, m.
func _from_body(at: Vector3) -> float:
	var q := PhysicsShapeQueryParameters3D.new()
	var ball := SphereShape3D.new()
	q.shape = ball
	q.transform.origin = at
	q.collision_mask = Layers.RAGDOLL
	for cm in range(1, 60):
		ball.radius = cm * 0.01
		if not room.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty():
			return ball.radius
	return INF


## Tank hanging from one hand, horn in the other and at his face; the jet kicks him back; and nothing is hit before the
## powder has had the time to get there. Afterwards he throws it, and the hands have never lost it.
func _aims(away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var o := room.opponent
	var pr := await give(&"fire_extinguisher")
	var seen := {"hit": -1, "from": -1, "off": INF, "hangs": 0.0, "ready": 0.0, "back": INF, "into": 0.0, "gap": 0.0}
	var note := func(e: HitEvent) -> void: seen["hit"] = now() if e.jet and seen["hit"] < 0 else seen["hit"]
	Events.hit_landed.connect(note)
	watch(func() -> void:
		var leans := rad_to_deg(asin(p.body.bone_world(&"UpperChest").basis.y.normalized().dot(p.facing())))
		if p.held:
			seen["gap"] = maxf(seen["gap"], maxf(p.body.hand_gap(), p.body.hand_gap(false)))
		if p.doing == Player.Do.SPRAY and p._jet_tick == 0:
			seen["ready"] = leans
		if p._jet_tick == 1 and seen["from"] < 0:
			seen["from"] = now()
			var mouth := pr.hose.mouth()
			seen["flight"] = mouth.origin.distance_to(_face(o)) / Hose.SPEED * 60.0
			seen["off"] = (_face(o) - mouth.origin).slide(mouth.basis.y.normalized()).length()
			seen["hangs"] = pr.global_basis.y.y
		elif seen["from"] > 0 and p.doing == Player.Do.SPRAY:
			seen["back"] = minf(seen["back"], leans)
			seen["into"] = leans)
	await tap("attack", 60)
	p.intent.move = Vector3.LEFT
	await frame(6)
	await tap("grab")
	await frame(20)
	p.intent.move = Vector3.ZERO
	Events.hit_landed.disconnect(note)
	var name_ := "sprøjt på %.1f m" % away
	if not ok(seen["hit"] > 0 and seen["from"] > 0, "%s rammer ikke" % name_):
		return
	var took: int = seen["hit"] - seen["from"]
	ok(took >= floorf(seen["flight"]), "%s: rammer %d ticks efter, at det kom ud, og er %.0f om vejen" % [name_, took, seen["flight"]])
	ok(seen["off"] < 0.2, "%s: hornet peger %.0f cm forbi hans ansigt" % [name_, seen["off"] * 100.0])
	ok(seen["hangs"] > 0.85, "%s: slukkeren hænger ikke ned fra hånden (%.2f)" % [name_, seen["hangs"]])
	ok(seen["ready"] - seen["back"] > 12.0, "%s: strålen slår ham kun %.0f grader tilbage" % [name_, seen["ready"] - seen["back"]])
	ok(seen["into"] > 8.0, "%s: han læner sig kun %.0f grader ind i den bagefter" % [name_, seen["into"]])
	ok(seen["gap"] < 0.03, "%s: en hånd er %.0f cm fra sit greb" % [name_, seen["gap"] * 100.0])
	fact("%s: rammer efter %d ticks, %.0f cm forbi, slår ham %.0f grader tilbage, så %.0f grader ind i den, hånd %.1f cm fra greb" % [name_, took, seen["off"] * 100.0, seen["ready"] - seen["back"], seen["into"], seen["gap"] * 100.0])


static func _face(o: Opponent) -> Vector3:
	return o.head() * Vector3(0.0, 0.1, 0.0)


func _jet() -> void:
	await fresh(Vector3(0, 0, -2.0))
	await give(&"fire_extinguisher")
	var o := room.opponent
	var hits := [0]
	var note := func(e: HitEvent) -> void: hits[0] += 1 if e.victim == o and e.jet else 0
	Events.hit_landed.connect(note)
	var from := o.global_position
	var fends := [0]
	watch(func() -> void: fends[0] += 1 if o.body.action == "sprayed" else 0)
	await tap("attack", 60)
	unwatch()
	ok(fends[0] > 15, "han værger sig ikke mod strålen")
	await frame(30)
	Events.hit_landed.disconnect(note)
	ok(hits[0] == 1, "et langt sprøjt tæller som %d træf, skal være 1" % hits[0])
	ok(o.blind_s > 1.0 and o.body.action == "blinded", "han hoster ikke, når strålen er væk")
	ok(from.z - o.global_position.z > 0.6, "strålen driver ham kun %.1f m" % (from.z - o.global_position.z))


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.prop and _got == null:
		_got = e


func _flight(id: StringName, m: float, thrown: bool) -> void:
	await fresh(Vector3(0, 0, -m))
	var p := room.player
	var pr: Prop
	if thrown:
		pr = await give(id)
	else:
		pr = room.put(id, START + Vector3(0, 0, -0.85))
		pr.position.y = pr.height * 0.5 + 0.01
	pr.hp = 99
	pr.traits = pr.traits.filter(func(t: PropTrait) -> bool: return t.id != &"SHATTER")
	await frame(4)
	_got = null
	var v: Array[Vector3] = []
	var at := [-1]
	watch(func() -> void:
		if _got and at[0] < 0:
			at[0] = v.size()
		v.append(pr._stored_v if pr.freeze_ticks > 0 else pr.linear_velocity))
	await tap("grab" if thrown else "kick")
	await frame(100)
	var name_ := "%s %s på %.1f m" % [id, "kastet" if thrown else "sparket", m]
	if not ok(at[0] > 8, "%s rammer ikke" % name_):
		return
	# fastest just before the hit; slowest once it has bounced off, before the floor has its say
	var before := v[at[0] - 1]
	for i in range(at[0] - 3, at[0]):
		if v[i].length() > before.length():
			before = v[i]
	var after := v[at[0]]
	var ns := pr.mass * (before - after).length()
	ok(absf(_got.impulse_ns - ns) <= ns * 0.1, "%s: %.0f N·s meldt, %.0f målt" % [name_, _got.impulse_ns, ns])
	fact("%s: %.0f N·s, %s" % [name_, _got.impulse_ns, Defs.Reaction.keys()[Actor.reaction_for(_got.impulse_ns)]])


func _reactions() -> void:
	var up := {Defs.Reaction.FLINCH: [0, 0], Defs.Reaction.STUMBLE: [0, 0], Defs.Reaction.KNOCKDOWN: [0, 0]}
	var bones: Array[StringName] = [&"UpperChest", &"Head", &"Hips", &"RightUpperLeg", &"LeftUpperArm"]
	for ns: float in [15.0, 38.0, 45.0, 85.0, 92.0, 130.0]:
		var r := Actor.reaction_for(ns)
		for i in bones.size():
			await fresh(Vector3(0, 0, -1.2))
			var o := room.opponent
			var dir := Vector3.FORWARD.rotated(Vector3.UP, i * 1.9)
			hit(o, room.player, ns, dir, bones[i])
			var seen := {"down": -1, "stumble": false}
			watch(func() -> void:
				seen["stumble"] = seen["stumble"] or o.ragdoll.stumbling()
				if o.is_down() and seen["down"] < 0:
					seen["down"] = o._tick)
			var from := o._tick
			await frame(110)
			var t: int = seen["down"] - from
			up[r][1] += 1
			up[r][0] += 1 if seen["down"] < 0 else 0
			var name_ := "%.0f N·s i %s" % [ns, bones[i]]
			match r:
				Defs.Reaction.FLINCH:
					ok(seen["down"] < 0, "%s vælter ham efter %d ticks (kun et ryk ventet)" % [name_, t])
				Defs.Reaction.STUMBLE:
					ok(seen["stumble"], "%s: han snubler ikke" % name_)
				Defs.Reaction.KNOCKDOWN:
					ok(seen["down"] >= 0 and t <= 12, "%s vælter ham ikke straks (%d)" % [name_, t])
	ok(up[Defs.Reaction.STUMBLE][0] >= 6, "kun %d af %d snublere bliver på benene" % up[Defs.Reaction.STUMBLE])
	fact("på benene efter FLINCH %d/%d, STUMBLE %d/%d, KNOCKDOWN %d/%d" % (up[Defs.Reaction.FLINCH] + up[Defs.Reaction.STUMBLE] + up[Defs.Reaction.KNOCKDOWN]))
