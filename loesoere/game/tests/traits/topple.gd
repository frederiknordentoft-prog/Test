extends TestCase
## Pushed or struck hard it goes over the way it was pushed, onto whoever stands there, and breaks on the floor.

const T: Array[StringName] = [&"TOPPLE"]


func run() -> void:
	await _over(T, "skub")
	await _over(T, "spark")
	await _over([&"TOPPLE", &"PIN"], "skub")
	await _too_soft()
	await _aside()
	await _holds()
	await _thrown_against()
	await _restart()


func _put(foe: Vector3, traits: Array[StringName], lasts := 1) -> Prop:
	await fresh(foe)
	var pr := put_with(&"bookshelf", traits, START + Vector3(0, 0.95, -0.95), lasts)
	await frame()
	pr.come_loose()
	await frame(15)
	from_now()
	return pr


func _over(traits: Array[StringName], how: String) -> void:
	var pr := await _put(Vector3(0, 0, -2.3), traits)
	var o := room.opponent
	var hits := [0]
	var note := func(e: HitEvent) -> void: hits[0] += 1 if e.victim == o and e.prop == pr else 0
	Events.hit_landed.connect(note)
	await tap("grab" if how == "skub" else "kick")
	var fell := -1
	var broke := -1
	for i in 150:
		await frame()
		if fell < 0 and o.is_down():
			fell = i
		if broke < 0 and not is_instance_valid(pr):
			broke = i
	Events.hit_landed.disconnect(note)
	ok(hits[0] == 1 and fell >= 0, "%s %s: ramte ham %d gange og %s" % [how, traits, hits[0], "fældede ham" if fell >= 0 else "fældede ham ikke"])
	ok(broke > fell, "%s: gik ikke i stykker i gulvet" % how)
	ok(seen(&"TOPPLE") == 1, "%s: virkede %d gange" % [how, seen(&"TOPPLE")])
	ok(room.player.taken_ns == 0.0, "%s: den ramte ham, der skubbede" % how)
	if &"PIN" in traits:
		ok(seen(&"PIN") == 1 and o.is_down(), "PIN holdt ham ikke nede sammen med TOPPLE")
	fact("%s: ligger efter %d ticks, i stykker efter %d" % [how, fell, broke])


## A tap only rocks it.
func _too_soft() -> void:
	var pr := await _put(Vector3.INF, T)
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = pr
	e.direction = Vector3.FORWARD
	e.impulse_ns = 20.0
	pr.struck(e)
	await frame(90)
	ok(is_instance_valid(pr) and pr.global_basis.y.angle_to(Vector3.UP) < 0.2 and seen(&"TOPPLE") == 0, "et let slag væltede den")


## Whoever stands beside it goes free.
func _aside() -> void:
	await _put(Vector3(1.6, 0, -1.6), T)
	await tap("grab")
	await frame(120)
	ok(seen(&"TOPPLE") == 1 and room.opponent.taken_ns == 0.0, "ramte en, der stod ved siden af")


## One that holds together lies there and hits nobody any more.
func _holds() -> void:
	var pr := await _put(Vector3.INF, T, 5)
	await tap("grab")
	await frame(150)
	ok(is_instance_valid(pr) and pr.global_basis.y.angle_to(Vector3.UP) > 1.3 and not pr.owns_hits and pr.hp == 4 and is_equal_approx(pr.mass, pr.def.mass_kg), "ligger ikke hel på gulvet bagefter")
	pr.get_trait(&"TOPPLE").call("push_over", Vector3.FORWARD, room.player)
	await frame(30)
	ok(is_instance_valid(pr) and seen(&"TOPPLE") == 1 and pr.hp == 3, "en, der ligger ned, væltede igen (%d gange, holder til %d)" % [seen(&"TOPPLE"), pr.hp])


## It comes down on the one who is thrown at it.
func _thrown_against() -> void:
	var pr := await _put(Vector3(0, 0, -2.4), T)
	pr.get_trait(&"TOPPLE").on_bumped(Vector3.BACK, room.player, false)
	await frame(100)
	ok(room.opponent.taken_ns > 100.0 and seen(&"TOPPLE") == 1, "faldt ikke ned over ham, der blev kastet mod den")


func _restart() -> void:
	await _put(Vector3(0, 0, -2.3), T)
	await tap("grab")
	await frame(20)
	ok(seen(&"TOPPLE") == 1, "væltede ikke")
	room.restart()
	await frame(90)
	ok(seen(&"TOPPLE") == 1 and tree.get_nodes_in_group("props").size() == room.things().size() and room.player.taken_ns == 0.0, "noget væltede videre efter genstart")
