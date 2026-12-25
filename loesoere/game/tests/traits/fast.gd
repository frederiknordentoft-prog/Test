extends TestCase
## Three blows in a row, in 0.7 of the time.

func run() -> void:
	var slow := await _three([&"DISARM"])
	var quick := await _three([&"FAST", &"DISARM"])
	fact("tre slag: %d ticks, uden FAST %d" % [quick, slow])
	ok(quick < slow * 0.85, "tre slag tog %d ticks, uden trækket %d" % [quick, slow])
	ok(seen(&"FAST") == 3 and seen(&"DISARM") == 3, "tre slag: FAST %d og DISARM %d gange" % [seen(&"FAST"), seen(&"DISARM")])
	# worn out in the middle of it
	AttackLib.clear()
	await fresh(Vector3(0, 0, -1.2))
	var h := await give_with(&"pot_shard", [&"FAST", &"SHATTER"], 1)
	await tap("attack")
	await frame(60)
	ok((not is_instance_valid(h) or h.state == Defs.PropState.BROKEN) and room.player.doing == Player.Do.FREE, "gik i stykker: han hænger i slaget")
	await tap("attack")
	room.restart()
	await frame(20)
	ok(room.player.doing == Player.Do.FREE, "genstart midt i slaget")
	AttackLib.clear()


## Ticks from the first press until the third blow lands.
func _three(what: Array[StringName]) -> int:
	AttackLib.clear()                 # the sums are kept by the name of the thing, and this one has other traits now
	await fresh(Vector3(0, 0, -1.2))
	var o := room.opponent
	o.max_ns = 9999.0
	await give_with(&"pot_shard", what)
	from_now()
	var landed := [0]
	var count := func(e: HitEvent) -> void:
		if e.victim == o:
			landed[0] += 1
	Events.hit_landed.connect(count)
	var t := 0
	while landed[0] < 3 and t < 200:
		room.player.intent.attack = t % 8 < 3
		await frame()
		t += 1
	Events.hit_landed.disconnect(count)
	room.player.intent.attack = false
	await frame(2)
	return t
