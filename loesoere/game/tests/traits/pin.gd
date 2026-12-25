extends TestCase
## Down, and down for a second and a half: longer than from the same blow without it.

func run() -> void:
	for thrown: bool in [false, true]:
		var how := "kast" if thrown else "slag"
		var lay := await _lies([&"PIN", &"DISARM"], thrown)
		ok(seen(&"PIN") == 1 and seen(&"DISARM") == 1, "%s: PIN %d gange" % [how, seen(&"PIN")])
		ok(lay >= 1.4, "%s: han var oppe efter %.2f s" % [how, lay])
		var without := await _lies([&"SHIELD", &"DISARM"], thrown)
		ok(without == 0.0, "%s: han faldt også uden trækket" % how)
	# worn out on him, the pieces lie there and he is still held
	await fresh(Vector3(0, 0, -1.2))
	await give_with(&"pot_shard", [&"PIN", &"SHATTER"], 1)
	from_now()
	await tap("attack")
	await frame(80)
	ok(seen(&"PIN") == 1 and room.opponent.doing == Opponent.Do.DOWN, "gik i stykker: han blev ikke holdt nede")
	room.restart()
	await frame(20)
	ok(tree.get_nodes_in_group("actors").size() == 1, "rummet kom ikke i gang igen")


## Seconds on the floor before he begins to get up; 0: he never went down.
func _lies(what: Array[StringName], thrown: bool) -> float:
	await fresh(Vector3(0, 0, -3.2 if thrown else -1.2))
	var o := room.opponent
	await give_with(&"pot_shard", what)
	from_now()
	await tap("grab" if thrown else "attack")
	var t := 0
	for i in 240:
		await frame()
		if o.doing == Opponent.Do.DOWN:
			t += 1
		elif t > 0:
			break
	fact("lå i %.2f s" % (t / 60.0))
	return t / 60.0
