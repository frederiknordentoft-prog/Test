extends TestCase
## T6: a throw or a kick deals mass * delta_v, within 10 %, and the reaction follows the thresholds.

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
