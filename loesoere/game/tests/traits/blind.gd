extends TestCase
## BLIND: for two seconds he does not know where anybody is.

func run() -> void:
	await _hits("attack", Vector3(0, 0, -1.4), 9)
	await _hits("grab", Vector3(0, 0, -3.6), 9)
	await _hits("grab", Vector3(0, 0, -3.6), 1)
	await _strikes_at_nobody()
	await _with_shock()
	await _from_behind()
	await _held_back()
	for id in PropRegistry.ids():
		if &"BLIND" in PropRegistry.get_def(id).traits:
			for how: String in ["let", "hårdt", "kast"]:
				if how != "hårdt" or not &"SPRAY" in PropRegistry.get_def(id).traits:       # held down it sprays
					await _where(id, how)


func _hits(button: String, foe: Vector3, lasts: int) -> void:
	var how := "%s, holder %d" % [button, lasts]
	await fresh(foe)
	var o := room.opponent
	await give_with(&"potted_plant", [&"BLIND"], lasts)
	from_now()
	await tap(button)
	var blind := 0
	var saw := false
	for i in 240:
		await frame()
		blind += int(o.blind_s > 0.0)
		saw = saw or o.blind_s > 0.0 and o.sees_enemy()
	ok(absi(blind - 120) <= 10, "%s: han var blind i %d ticks, skal være 2 s" % [how, blind])
	ok(not saw, "%s: han så spilleren alligevel" % how)
	ok(seen(&"BLIND") == 1, "%s: trækket viste sig %d gange" % [how, seen(&"BLIND")])
	ok(o.sees_enemy(), "%s: han fik ikke synet igen" % how)


## The player walks round behind him: he does not turn after him until he can see again.
func _strikes_at_nobody() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var o := room.opponent
	await give_with(&"potted_plant", [&"BLIND"])
	await tap("attack")
	await frame(30)
	o.passive = false
	o._cool = 9999
	room.player.global_position = o.global_position + Vector3(0, 0, -2.5)
	await frame(40)
	var to := (room.player.global_position - o.global_position).slide(Vector3.UP).normalized()
	ok(o.blind_s > 0.0 and o.facing().dot(to) < 0.5, "blind fandt han alligevel spilleren")
	await frame(110)
	to = (room.player.global_position - o.global_position).slide(Vector3.UP).normalized()
	ok(o.is_down() or o.facing().dot(to) > 0.8, "han fandt ham ikke igen, da han kunne se")


func _with_shock() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"BLIND", &"SHOCK"], 1)
	from_now()
	await tap("grab")
	await frame(40)
	ok(room.opponent.blind_s > 0.0 and room.opponent.shock_s > 0.0, "projektoren: blind %.1f s, stød %.1f s" % [room.opponent.blind_s, room.opponent.shock_s])
	room.restart()
	await frame(40)
	ok(room.player.doing == Player.Do.FREE, "rummet kom ikke i gang igen")


## Thrown at the back of him it is in his face all the same: he turns round and gets it there.
func _from_behind() -> void:
	await fresh(Vector3(0, 0, -3.6))
	var o := room.opponent
	await give(&"anniversary_cake")
	o.passive = false
	o._cool = 9999
	o.face(Vector3.FORWARD)
	var got := []
	var note := func(e: HitEvent) -> void:
		if e.victim == o:
			got.append([o.facing().dot(-e.direction), HitResolver.on_head(e, o)])
	Events.hit_landed.connect(note)
	await tap("grab")
	await frame(40)
	Events.hit_landed.disconnect(note)
	if ok(not got.is_empty(), "lagkagen rammer ikke"):
		ok(got[0][0] > 0.7 and got[0][1], "lagkagen rammer ham ikke i ansigtet: %s" % [got[0]])
	ok(o.blind_s > 0.0, "han blev ikke blind af lagkagen")


## Held back it does not keep him standing there: he comes and strikes meanwhile. And once it is let go he still turns round to it.
func _held_back() -> void:
	await fresh(Vector3(0, 0, -2.6))
	var o := room.opponent
	await give(&"anniversary_cake")
	o.takes_things = false
	o.passive = false
	room.player.intent.grab = true
	var struck := false
	var way := 0.0
	for i in 400:
		var at := o.global_position
		await frame()
		way += o.global_position.distance_to(at)
		struck = struck or room.player.taken_ns > 0.0
	room.player.intent.grab = false
	ok(way > 1.5 and struck, "han står stille, så længe lagkagen holdes tilbage: gik %.2f m, slog %s" % [way, struck])
	for far: float in [2.6, 3.6]:
		await fresh(Vector3(0, 0, -far))
		o = room.opponent
		await give(&"anniversary_cake")
		o.face(Vector3.FORWARD)
		var got := []
		var note := func(e: HitEvent) -> void:
			if e.victim == o:
				got.append([o.facing().dot(-e.direction), HitResolver.on_head(e, o)])
		Events.hit_landed.connect(note)
		room.player.intent.grab = true
		await frame(60)
		o.passive = false                    # only now does he hear any of it
		o._cool = 9999
		room.player.intent.grab = false
		await frame(40)
		Events.hit_landed.disconnect(note)
		ok(not got.is_empty() and got[0][0] > 0.7 and got[0][1], "holdt tilbage og kastet fra %.1f m rammer den ham ikke i ansigtet: %s" % [far, got])


## Everything that blinds goes for his face, and is near it when it lands.
func _where(id: StringName, how: String) -> void:
	await fresh(Vector3(0, 0, -3.0 if how == "kast" else -1.3))
	var o := room.opponent
	await give(id)
	var got := []
	var note := func(e: HitEvent) -> void:
		if e.victim == o and got.is_empty() and not e.jet:
			got.append([HitResolver.on_head(e, o), e.seen_at().y])
	Events.hit_landed.connect(note)
	if how == "hårdt":
		await hard()
	else:
		await tap("grab" if how == "kast" else "attack")
	await frame(60)
	Events.hit_landed.disconnect(note)
	ok(not got.is_empty() and got[0][0], "%s %s: rammer ikke hovedet (%s)" % [id, how, got])
