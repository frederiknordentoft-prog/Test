extends TestCase
## What is thrown at him goes back to the one who threw it; what lies about goes off faster.

func run() -> void:
	await _back(-14, false)
	await _back(2, true)
	await _back(12, true)
	await _back(30, false)
	await _nobody()
	await _held_back()
	await _gone()
	var plain := await _loose([&"FAST"])
	var more := await _loose([&"REFLECT"])
	ok(more > plain * 1.3, "en løs ting får %.1f m/s, uden trækket %.1f" % [more, plain])
	fact("løs ting: %.1f m/s mod %.1f" % [more, plain])
	await _broken()


## Somebody at `from` throws a pot-stem at the player's chest.
func _at_him(id: StringName, by: Actor, speed := 9.0) -> Prop:
	var p := put_with(id, [&"FAST"], by.global_position + Vector3(0, 1.3, 0) - (by.global_position - START).normalized() * 0.7)
	p.come_loose()
	var to := START - p.global_position
	var t := to.slide(Vector3.UP).length() / speed
	p.let_go(to.slide(Vector3.UP).normalized() * speed + Vector3.UP * (4.9 * t - 0.1 / t), Vector3.ZERO, true)
	p.instigator = by
	return p


## The swing begins `late` ticks after the throw, or that much before it.
func _back(late: int, on_time: bool) -> void:
	await fresh(Vector3(0, 0, -4.5))
	var o := room.opponent
	await give_with(&"metal_rod", [&"REFLECT", &"SWEEP"])
	from_now()
	var hits := {}
	var note := func(e: HitEvent) -> void: hits[e.victim] = int(hits.get(e.victim, 0)) + 1
	Events.hit_landed.connect(note)
	var p: Prop = null
	var coming := 0.0
	var fastest := 0.0
	var in_time := false
	for i in 100:
		if i == maxi(-late, 0):
			p = _at_him(&"plant_stem", o)
		if i == maxi(late, 0):
			room.player.intent.attack = true
		if i == maxi(late, 0) + 3:
			room.player.intent.attack = false
		await frame()
		in_time = in_time or seen(&"REFLECT") > 0 and not hits.has(room.player)
		if p == null:
			continue
		if p.instigator != room.player:
			coming = p.linear_velocity.length()
		else:
			fastest = maxf(fastest, -p.linear_velocity.z)
	Events.hit_landed.disconnect(note)
	var when := "slag efter %d ticks" % late
	if on_time:
		ok(seen(&"REFLECT") == 1, "%s: sendt retur %d gange" % [when, seen(&"REFLECT")])
		ok(hits.get(o, 0) == 1 and not hits.has(room.player), "%s: kasteren blev ramt %d gange og spilleren %d" % [when, hits.get(o, 0), hits.get(room.player, 0)])
		ok(p.instigator == room.player and fastest >= coming * 0.98, "%s: den kom med %.1f m/s og fløj retur med %.1f" % [when, coming, fastest])
	else:
		# too late it lies before his feet, and the blow sends it off from there like anything else that lies about
		ok(not in_time and (late > 0 or seen(&"REFLECT") == 0) and hits.get(room.player, 0) == 1, "%s, og han blev ramt %d gange, retur %d" % [when, hits.get(room.player, 0), seen(&"REFLECT")])


## Whoever threw it is gone, or nobody did: it just goes back the way it came.
func _nobody() -> void:
	await fresh(Vector3(0, 0, -4.0))
	await give_with(&"metal_rod", [&"REFLECT"])
	from_now()
	var p := _at_him(&"plant_stem", room.opponent)
	room.opponent.queue_free()
	await frame(12)
	await tap("attack")
	await frame(20)
	ok(seen(&"REFLECT") == 1 and p.linear_velocity.z < -3.0, "uden kaster fløj den ikke retur (%.1f m/s)" % -p.linear_velocity.z)


## A blow held back is no shield: what comes meanwhile strikes him.
func _held_back() -> void:
	await fresh(Vector3(0, 0, -4.5))
	await give_with(&"metal_rod", [&"REFLECT"])
	from_now()
	room.player.intent.attack = true
	await frame(80)
	ok(room.player.charge > 0, "han holder ikke slaget tilbage")
	_at_him(&"plant_stem", room.opponent)
	await frame(60)
	room.player.intent.attack = false
	ok(seen(&"REFLECT") == 0 and room.player.taken_ns > 0.0, "et slag, der holdes tilbage, sender alt retur")


## It strikes just the same when the one who threw it is no longer there.
func _gone() -> void:
	await fresh(Vector3(0, 0, -4.0))
	_at_him(&"plant_stem", room.opponent)
	room.opponent.queue_free()
	await frame(50)
	ok(room.player.taken_ns > 0.0, "en ting, hvis kaster er væk, rammer ingen")


func _loose(traits: Array[StringName]) -> float:
	await fresh()
	var chair := put_with(&"office_chair", [&"FAST"], START + Vector3(0, 0.52, -1.3))
	await frame(20)
	await give_with(&"metal_rod", traits)
	from_now()
	var out := [0.0]
	watch(func() -> void: out[0] = maxf(out[0], -chair.linear_velocity.z))
	room.player.intent.zone = -1
	await hard()
	await frame(40)
	unwatch()
	ok(seen(&"REFLECT") == (1 if traits.has(&"REFLECT") else 0), "slaget til en løs ting udløste det %d gange" % seen(&"REFLECT"))
	return out[0]


## The weapon goes to pieces, and the room is started again, while the thing hangs against it.
func _broken() -> void:
	for restart: bool in [false, true]:
		await fresh(Vector3(0, 0, -4.0))
		var rod := await give_with(&"metal_rod", [&"REFLECT"])
		from_now()
		var p := _at_him(&"plant_stem", room.opponent)
		await frame(12)
		room.player.intent.attack = true
		for i in 40:
			await frame()
			if seen(&"REFLECT") > 0:
				break
		room.player.intent.attack = false
		if restart:
			room.restart()
		else:
			PropBreaker.shatter(rod, Vector3.ZERO, room.player)
			room.player.held = null
			room.player.body.prop = null
		await frame(30)
		if not restart:
			ok(is_instance_valid(p) and p.freeze_ticks == 0 and p.global_position.z < START.z - 1.0, "tingen blev hængende, da våbnet gik i stykker")
