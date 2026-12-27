extends TestCase
## They go for it instead of him, until they have stood there a while or somebody hits them; twice, and then no more.

func run() -> void:
	await _thrown()
	await _hit_meanwhile()
	await _twice()
	await _broken()
	await _pushed_over(1)
	await _pushed_over(9)


## Thrown past him to the side: he goes there, though the player is nearer.
func _thrown() -> void:
	await fresh(Vector3(0.6, 0, -2.6))
	var o := room.opponent
	o.passive = false
	o._cool = 300
	var p := await give_with(&"plant_stem", [&"BAIT", &"FAST"])
	from_now()
	room.player.intent.aim = Vector3(-1, 0, -0.2)      # not into the corner: from beside the player that is further off than he sees
	await tap("grab")
	for i in 150:
		await frame()
		if o.bait:
			break
	if not ok(o.bait == p and seen(&"BAIT") == 1, "ingen gik efter den (udløst %d gange)" % seen(&"BAIT")):
		return
	ok(not p.get_children().filter(func(n: Node) -> bool: return n is Node3D and n.get_script() != null).is_empty(), "man kan ikke se, at den lokker")
	var least := INF
	var stood := 0
	for i in 400:
		await frame()
		var d := (o.global_position - p.global_position).slide(Vector3.UP).length()
		least = minf(least, d)
		stood += int(d < 0.8 and o.bait == p)
		if o.bait == null:
			break
	ok(least < 0.8, "han kom kun %.1f m fra den" % least)
	ok(stood > 100 and stood < 220, "han stod med den i %d ticks" % stood)
	await frame(120)
	ok(o.global_position.distance_to(room.player.global_position) < 2.2, "han kom ikke tilbage til spilleren")
	ok(seen(&"BAIT") == 1, "den, der bliver liggende, lokker %d gange" % seen(&"BAIT"))


func _hit_meanwhile() -> void:
	await fresh(Vector3(0.6, 0, -2.6))
	var o := room.opponent
	await give_with(&"plant_stem", [&"BAIT"])
	room.player.drop_item()
	await frame(60)
	ok(o.bait != null, "tabt på gulvet lokker den ikke")
	hit(o, room.player, 25.0, Vector3.FORWARD)
	await frame(8)
	ok(o.bait == null, "ramt går han stadig efter den")


func _twice() -> void:
	await fresh(Vector3(0.6, 0, -2.6))
	var o := room.opponent
	var p := await give_with(&"plant_stem", [&"BAIT"])
	from_now()
	for i in 3:
		room.player.drop_item()
		await frame(60)
		ok((o.bait == p) == (i < 2), "gang %d: %s" % [i + 1, "lokker ikke" if i < 2 else "lokker endnu"])
		o.bait = null
		room.player._hold(p)
		await frame(5)
	ok(seen(&"BAIT") == 2, "udløst %d gange, må være højst to" % seen(&"BAIT"))


## Gone while he is on his way: he forgets it. Broken by the throw: what is left of it draws him.
func _broken() -> void:
	await fresh(Vector3(3.6, 0, -2.0))
	var o := room.opponent
	var p := await give_with(&"office_chair", [&"BAIT"], 1)
	from_now()
	room.player.intent.aim = Vector3(-0.4, 0, -0.9)
	await tap("grab")
	for i in 150:
		await frame()
		if o.bait:
			break
	ok(not is_instance_valid(p) and o.bait != null and seen(&"BAIT") == 1, "resterne lokker ikke")
	if o.bait:
		PropBreaker.shatter(o.bait, Vector3.ZERO, null)
	await frame(5)
	ok(o.bait == null, "han går efter noget, der er væk")
	room.restart()
	await frame(20)


## Too big to be carried: pushed over it counts as thrown, whole or in pieces.
func _pushed_over(lasts: int) -> void:
	await fresh(Vector3(3.0, 0, -3.0))
	var b := put_with(&"bookshelf", [&"TOPPLE", &"BAIT"], START + Vector3(0, 0.95, -0.9), lasts)
	b.rotation.y = -PI * 0.5
	await frame(3)
	b.come_loose()
	await frame(20)
	from_now()
	room.player.intent.grab = true
	await frame(80)
	room.player.intent.grab = false
	await frame(120)
	ok(seen(&"TOPPLE") == 1 and seen(&"BAIT") == 1 and room.opponent.bait != null, "væltet (%d slag) lokker den %d gange" % [lasts, seen(&"BAIT")])
