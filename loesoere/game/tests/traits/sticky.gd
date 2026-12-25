extends TestCase
## Half as fast for four seconds; thrown, the thing itself sits on his chest.

func run() -> void:
	await _slow(false)
	await _slow(true)
	await _worn()
	await _falls_off()
	await _restart()


func _walks(o: Opponent, ticks: int) -> float:
	var top := 0.0
	for i in ticks:
		await frame()
		top = maxf(top, o._flat.length())
	return top


func _slow(thrown: bool) -> void:
	var how := "kast" if thrown else "slag"
	await fresh(Vector3(0, 0, -3.4 if thrown else -1.2))
	var o := room.opponent
	o.max_ns = 9999.0
	var h := await give_with(&"pot_shard", [&"STICKY", &"DISARM"], 5)
	from_now()
	await tap("grab" if thrown else "attack")
	await frame(35)
	ok(seen(&"STICKY") == 1 and seen(&"DISARM") == 1, "%s: STICKY %d og DISARM %d gange" % [how, seen(&"STICKY"), seen(&"DISARM")])
	ok(o.slow_s > 2.8, "%s: han er ikke langsom" % how)
	if thrown:
		ok(h.holder == o and h.global_position.distance_to(o.bone_now(&"UpperChest").origin) < 0.4, "kast: den sidder ikke på brystet")
		ok((h.global_position - o.bone_now(&"UpperChest").origin).dot(o.facing()) > 0.05, "kast: den sidder bag på ham")
	else:
		ok(room.player.held == h and o.body.skeleton.has_node("Lump"), "slag: ingen stump på ham")
		await tap("attack")
		await frame(30)
		ok(o.body.skeleton.find_children("Lump*", "BoneAttachment3D", false, false).size() == 1, "slag: to stumper oven i hinanden")
	# the player is far off, so he runs
	room.player.global_position = START + Vector3(0, 0, 3.0)
	o.global_position = START + Vector3(0, 0, -5.0)
	o.passive = false
	var slow := await _walks(o, 50)
	o.slow_s = minf(o.slow_s, 1.2)
	await frame(80)
	ok(o.slow_s <= 0.0 and not o.body.skeleton.has_node("Lump"), "%s: stumpen sidder der endnu" % how)
	o.global_position = START + Vector3(0, 0, -5.0)
	var fast := await _walks(o, 50)
	ok(slow > 0.3 and absf(slow / fast - 0.5) < 0.12, "%s: han gik %.1f m/s med den og %.1f uden" % [how, slow, fast])
	if thrown:
		await frame(60)
		ok(h.holder == null and h.hp == 4, "kast: den faldt ikke af, eller kostede %d slag" % (5 - h.hp))


## On its last blow it holds until it falls off him.
func _worn() -> void:
	await fresh(Vector3(0, 0, -3.4))
	var h := await give_with(&"pot_shard", [&"STICKY", &"STUN"], 1)
	await tap("grab")
	await frame(100)
	ok(is_instance_valid(h) and h.holder == room.opponent, "den slidte ting blev ikke siddende")
	await frame(200)
	ok(not is_instance_valid(h) or h.state == Defs.PropState.BROKEN, "den slidte ting er hel endnu")


## Off his chest it falls in front of him, not back through him.
func _falls_off() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	var h := await give_with(&"chair_back", [&"STICKY", &"STUN"])
	await tap("grab")
	await frame(60)
	ok(h.holder == o, "stoleryggen kom ikke på brystet")
	var out := INF
	for i in 300:
		await frame()
		if h.holder == null and h.global_position.y > 0.4:
			out = minf(out, (h.global_position - o.global_position).dot(o.facing()))
	ok(out > 0.05 and out < INF and h.global_position.y < 0.4, "den faldt %.2f m foran midten af ham" % out)


func _restart() -> void:
	for button: String in ["attack", "grab"]:
		await fresh(Vector3(0, 0, -1.2))
		await give_with(&"pot_shard", [&"STICKY", &"STUN"])
		await tap(button)
		await frame(30)
		ok(room.opponent.slow_s > 0.0, "ramte ikke")
		room.restart()
		await frame(20)
		ok(tree.get_nodes_in_group("actors").size() == 1, "rummet kom ikke i gang igen")
