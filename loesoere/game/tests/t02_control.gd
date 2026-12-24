extends TestCase
## T2: how quickly he starts, stops and rolls, and that a press a moment too early still counts.


func run() -> void:
	await fresh()
	var p := room.player
	var speeds: Array[float] = []
	watch(func() -> void: speeds.append(Vector2(p.velocity.x, p.velocity.z).length()))
	for want: float in [Player.RUN, Player.WALK]:
		speeds.clear()
		p.intent.move = Vector3.RIGHT * want / Player.RUN
		await frame(20)
		var t := speeds.find_custom(func(v: float) -> bool: return v >= want * 0.99) + 1
		ok(t >= 1 and t <= 8, "%.1f m/s nås på %d ticks (højst 8)" % [want, t])
		ok(speeds.max() <= want * 1.01, "farten når %.2f m/s, skal være %.1f" % [speeds.max(), want])
		speeds.clear()
		p.intent.move = Vector3.ZERO
		await frame(20)
		var s := speeds.find_custom(func(v: float) -> bool: return v < 0.05) + 1
		ok(s >= 1 and s <= 6, "stop fra %.1f m/s tager %d ticks (højst 6)" % [want, s])
		fact("%.1f m/s: i fart på %d ticks, står på %d" % [want, t, s])

	await _gait()

	# the roll
	await fresh()
	p = room.player
	var from := p.global_position
	var safe: Array[int] = []
	var n := [-1]          # the tick of the press itself does not move him
	watch(func() -> void:
		if p.doing == Player.Do.DODGE:
			n[0] += 1
			if not p.can_be_hit():
				safe.append(n[0]))
	p.intent.move = Vector3.LEFT
	await frame()
	p.intent.dodge = true
	await frame(3)
	p.intent.dodge = false
	p.intent.move = Vector3.ZERO
	from = Vector3(from.x, 0, from.z)
	await frame(26)
	var way := (p.global_position - from).slide(Vector3.UP).length()
	ok(n[0] == 25 or n[0] == 26, "rullet tager %d ticks, skal være 26" % n[0])
	ok(absf(way - 3.2) < 0.2, "rullet flytter %.2f m, skal være 3,2" % way)
	ok(not safe.is_empty() and safe[0] == 3 and safe[-1] == 14 and safe.size() == 12, "urørlig i %s, skal være tick 3 til 14" % [safe])
	fact("rul: %d ticks, %.2f m, urørlig %d til %d" % [n[0], way, safe[0] if safe else -1, safe[-1] if safe else -1])

	# the buffer: press `early` ticks before the roll is over
	for button: String in ["attack", "kick", "grab"]:
		for early: int in [2, 7, 12]:
			await fresh()
			p = room.player
			var chair := room.put(&"office_chair", START + Vector3(3.2, 0.52, -0.5)) if button == "grab" else null
			p.intent.move = Vector3.RIGHT
			await frame()
			await tap("dodge", 2)
			p.intent.move = Vector3.ZERO
			while p._dodge_tick < 26 - early:
				await frame()
			await tap(button, 2)
			await frame(early + 6)
			var did := p.held == chair or p._grab == chair if chair else p.doing == Player.Do.ATTACK
			if button == "grab":
				ok(did, "grab %d ticks før rullet slutter tæller ikke" % early)
			else:
				ok(did == (early <= 8), "%s %d ticks før rullet slutter: %s" % [button, early, "slår" if did else "glemt"])


## A run has him off the floor between two steps and leaning into it, and a stop costs him a braking step. Stopped at any
## time in the stride, for the player lets go whenever he likes.
func _gait() -> void:
	var least := {"air": INF, "lean": INF, "sink": INF, "ahead": INF}
	for ticks: int in range(34, 56, 3):
		await fresh()
		var p := room.player
		var b := p.body
		var stood := b.bone_world(&"Hips").origin.y
		var seen := {"air": 0, "lean": 0.0, "n": 0, "low": INF, "ahead": 0.0}
		p.intent.aim = Vector3.RIGHT
		p.intent.move = Vector3.RIGHT
		await frame(12)
		watch(func() -> void:
			var hips := b.bone_world(&"Hips").origin
			var head := b.bone_world(&"Head").origin
			if p.intent.move != Vector3.ZERO:
				seen["n"] += 1
				seen["air"] += 1 if b.planter.feet.all(func(f: FootPlanter.Foot) -> bool: return f.actual.y > 0.08) else 0
				seen["lean"] += rad_to_deg(atan2(head.x - hips.x, head.y - hips.y))
				return
			seen["low"] = minf(seen["low"], hips.y)
			for f in b.planter.feet:
				if f.planted and head.x < hips.x:
					seen["ahead"] = maxf(seen["ahead"], f.actual.x - hips.x))
		await frame(ticks - 12)
		p.intent.move = Vector3.ZERO
		await frame(45)
		unwatch()
		least["air"] = minf(least["air"], seen["air"] / float(seen["n"]))
		least["lean"] = minf(least["lean"], seen["lean"] / seen["n"])
		least["sink"] = minf(least["sink"], stood - seen["low"])
		least["ahead"] = minf(least["ahead"], seen["ahead"])
		ok(b.bone_world(&"Hips").origin.y > stood - 0.04, "han står ikke op igen 45 ticks efter et stop")
	ok(least["air"] > 0.25, "i løb er begge fødder i luften %.0f %% af tiden, skal være over 25" % (least["air"] * 100.0))
	ok(least["lean"] > 20.0, "i løb læner han sig %.0f grader frem, skal være over 20" % least["lean"])
	ok(least["sink"] > 0.1, "i et stop synker hoften %.0f cm, skal være over 10" % (least["sink"] * 100.0))
	ok(least["ahead"] > 0.5, "i et stop står bremsefoden %.0f cm foran hoften med hovedet bagved, skal være over 50" % (least["ahead"] * 100.0))
	fact("løb: i luften %.0f %%, %.0f grader frem; stop: hoften %.0f cm ned, foden %.0f cm foran" % [least["air"] * 100.0, least["lean"], least["sink"] * 100.0, least["ahead"] * 100.0])
