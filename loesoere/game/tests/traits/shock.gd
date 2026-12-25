extends TestCase
## SHOCK: he drops everything and shakes for a second, and so does everybody in the same water.

func run() -> void:
	await _hits(Vector3(0, 0, -1.4))
	await _hits(Vector3(0, 0, -3.6))
	await _in_water()
	await _own_medicine()
	await _can_do_nothing()
	await _comes_down_in_water()
	await _restarted()


## Struck from close by, thrown from further off.
func _hits(foe: Vector3) -> void:
	var how := "slag" if foe.z > -2.0 else "kast"
	await fresh(foe)
	var o := room.opponent
	o.passive = false
	o._cool = 9999
	var his := room.put(&"metal_rod", Vector3(3, 1, 3))
	await frame()
	his.come_loose()
	his.take(o)
	o.held = his
	o.body.prop = his
	await give_with(&"metal_rod", [&"SHOCK"])
	from_now()
	if how == "slag":
		await tap("attack")
	else:
		await tap("grab")
	var shook := 0
	var struck := false
	for i in 160:
		await frame()
		shook += int(o.shock_s > 0.0)
		struck = struck or o.shock_s > 0.0 and o.runner.active()
	ok(o.held == null and his.holder == null, "%s: han holdt fast i det, han havde" % how)
	ok(absi(shook - 60) <= 12, "%s: han rystede i %d ticks, skal være et sekund" % [how, shook])
	ok(not struck, "%s: han slog, mens han rystede" % how)
	ok(seen(&"SHOCK") == 1, "%s: trækket viste sig %d gange" % [how, seen(&"SHOCK")])


func _in_water() -> void:
	await fresh(Vector3(0, 0, -3.6))
	var o := room.opponent
	var wet := add_foe(Vector3(1.2, 0, -3.8))
	var dry := add_foe(Vector3(-2.2, 0, -3.8))
	await frame(10)
	FloorPatch.lay(room, FloorPatch.Kind.WATER, START + Vector3(0.6, 0, -3.8), 1.0)
	await give_with(&"potted_plant", [&"SHOCK"])
	from_now()
	await tap("grab")
	var got := [false, false, false]
	for i in 60:
		await frame()
		for k in 3:
			got[k] = got[k] or [o, wet, dry][k].shock_s > 0.0
	ok(got == [true, true, false], "ramt, i pytten og på det tørre fik stød: %s" % str(got))
	ok(seen(&"SHOCK") == 1, "trækket viste sig %d gange" % seen(&"SHOCK"))


## Standing in the pool he strikes into, he gets it too, in the middle of his own blow.
func _own_medicine() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var p := await give_with(&"potted_plant", [&"SHOCK"], 1)
	await tap("attack")
	while room.player.runner.tick < room.player.runner.def.contact_tick() - 1:
		await frame()
	FloorPatch.lay(room, FloorPatch.Kind.WATER, START + Vector3(0, 0, -0.7), 1.2)       # now, or he slips in it on his way
	await frame(20)
	ok(room.player.shock_s > 0.0 and room.opponent.shock_s > 0.0, "ikke begge i pytten fik stød")
	ok(room.player.held == null, "spilleren holdt fast i den")
	await frame(90)
	ok(room.player.doing == Player.Do.FREE, "spilleren sidder fast i stødet")
	ok(not is_instance_valid(p) or p.holder == null, "tingen hænger i luften")


## For as long as he shakes the player strikes no more than an opponent does.
func _can_do_nothing() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var p := room.player
	Substances.shock(p, room.opponent, null)
	var struck := 0
	for i in 60:
		p.intent.attack = i % 4 < 2
		await frame()
		struck += int(p.shock_s > 0.0 and p.runner.active())
	p.intent.attack = false
	ok(struck == 0, "spilleren slog i %d ticks, mens han rystede" % struck)


func _comes_down_in_water() -> void:
	await fresh()
	var o := add_foe(Vector3(1.5, 0, -4.4))          # not in the way of it
	await frame(10)
	FloorPatch.lay(room, FloorPatch.Kind.WATER, START + Vector3(0.4, 0, -4.4), 2.0)
	await give_with(&"potted_plant", [&"SHOCK"])
	from_now()
	await tap("grab")
	var got := false
	for i in 120:
		await frame()
		got = got or o.shock_s > 0.0
	ok(got, "strømmen landede i pytten uden at give stød")
	ok(seen(&"SHOCK") == 1, "i vandet: trækket viste sig %d gange" % seen(&"SHOCK"))


func _restarted() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"SHOCK", &"SHATTER"], 1)
	await tap("attack")
	await frame(18)
	room.restart()
	await frame(40)
	ok(room.player.shock_s <= 0.0 and room.player.doing == Player.Do.FREE, "stødet fulgte med over i det nye rum")
