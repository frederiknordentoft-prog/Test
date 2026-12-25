extends TestCase
## It goes on along the floor by itself, and takes the legs when it comes with weight.

const T: Array[StringName] = [&"ROLL"]


func run() -> void:
	await _rolls()
	await _legs(T)
	await _legs([&"ROLL", &"STUN"])
	await _too_light()
	await _struck()
	await _breaks()
	await _restart()


func _kick(id: StringName, foe: Vector3, traits: Array[StringName], lasts := 9) -> Prop:
	await fresh(foe)
	var pr := put_with(id, traits, START + Vector3(0, 0.52, -0.95), lasts)
	await frame(15)
	from_now()
	await tap("kick")
	return pr


## Kicked with nobody in the way it goes much further than the same thing without castors.
func _rolls() -> void:
	var way: Array[float] = []
	for traits: Array[StringName] in [T, [] as Array[StringName]]:
		var pr := await _kick(&"office_chair", Vector3.INF, traits)
		var from := pr.global_position
		await frame(150)
		way.append((pr.global_position - from).slide(Vector3.UP).length())
		ok(seen(&"ROLL") == (1 if traits == T else 0), "et spark virkede %d gange" % seen(&"ROLL"))
	ok(way[0] > 2.5 and way[0] > way[1] * 1.5, "rullede %.1f m, uden ROLL %.1f m" % [way[0], way[1]])
	fact("ruller %.1f m, uden ROLL %.1f m" % [way[0], way[1]])


func _legs(traits: Array[StringName]) -> void:
	var pr := await _kick(&"office_chair", Vector3(0, 0, -3.6), traits)
	var down := false
	for i in 90:
		await frame()
		down = down or room.opponent.is_down()
	ok(down, "stolen i benene fældede ham ikke (%s)" % [traits])
	ok(seen(&"ROLL") == 2 and pr.hp == 8, "rulle og ramme: virkede %d gange, slidt %d" % [seen(&"ROLL"), 9 - pr.hp])
	if &"STUN" in traits:
		ok(seen(&"STUN") == 1 and room.opponent.stun_s > 0.0, "STUN virkede %d gange sammen med ROLL" % seen(&"STUN"))


func _too_light() -> void:
	var pr := await _kick(&"pot_shard", Vector3(0, 0, -3.0), T)
	var down := false
	for i in 90:
		await frame()
		down = down or room.opponent.is_down()
	ok(not down and is_instance_valid(pr), "et potteskår i benene fældede ham")


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var pr := await give_with(&"office_chair", T)
	from_now()
	await tap("attack")
	await frame(60)
	ok(room.player.held == pr and seen(&"ROLL") == 0, "et slag virkede som et rul")


func _breaks() -> void:
	await _kick(&"office_chair", Vector3(0, 0, -3.0), T, 1)
	await frame(90)
	ok(room.opponent.is_down() and tree.get_nodes_in_group("props").all(func(p: Prop) -> bool: return p.def.id != &"office_chair"), "gik ikke i stykker mod benene")


func _restart() -> void:
	await _kick(&"office_chair", Vector3.INF, T)
	await frame(25)
	ok(seen(&"ROLL") == 1, "rullede ikke")
	room.restart()
	await frame(40)
	ok(seen(&"ROLL") == 1 and tree.get_nodes_in_group("props").size() == room.things().size(), "noget rullede videre efter genstart")
