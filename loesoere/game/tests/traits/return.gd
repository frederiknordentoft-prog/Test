extends TestCase
## A throw that hits comes back into the hand; one that misses stays where it is; what is pushed rocks back.

const T: Array[StringName] = [&"RETURN"]


func run() -> void:
	await _comes_back(T)
	await _comes_back([&"RETURN", &"STUN"])
	await _misses()
	await _full_hands()
	await _struck()
	await _breaks()
	await _restart()
	await _taken_on_the_way()
	await _pushed()


func _throw(id: StringName, foe: Vector3, traits: Array[StringName], lasts := 9) -> Prop:
	await fresh(foe)
	var pr := await give_with(id, traits, lasts)
	from_now()
	await tap("grab")
	return pr


func _comes_back(traits: Array[StringName]) -> void:
	for far: float in [2.0, 5.0]:
		var pr := await _throw(&"potted_plant", Vector3(0, 0, -far), traits)
		var o := room.opponent
		var top := [0.0]
		var back := -1
		watch(func() -> void:
			if seen(&"RETURN") > 0 and room.player.held == null:
				top[0] = maxf(top[0], pr.global_position.y))
		for i in 150:
			await frame()
			if back < 0 and seen(&"RETURN") > 0 and room.player.held == pr:
				back = i
				break
		await frame(60)
		var ns := o.taken_ns
		unwatch()
		ok(back > 0, "ramte på %.0f m og kom ikke tilbage i hånden" % far)
		ok(room.player.held == pr and pr.collision_layer == 0 and not pr.owns_hits, "på %.0f m: den sidder ikke ordentligt i hånden" % far)
		ok(seen(&"RETURN") == 1, "på %.0f m: virkede %d gange, skal være 1" % [far, seen(&"RETURN")])
		ok(ns > 20.0, "på %.0f m: kastet ramte ikke først" % far)
		ok(top[0] > 1.7, "på %.0f m: buen tilbage er kun %.1f m høj" % [far, top[0]])
		ok(tree.get_nodes_in_group("trails").is_empty(), "sporet blev hængende")
		if &"STUN" in traits:
			ok(seen(&"STUN") == 1, "STUN virkede %d gange sammen med RETURN" % seen(&"STUN"))
		fact("fra %.0f m tilbage i hånden efter %d ticks, %.1f m oppe" % [far, back, top[0]])
		# and it can be thrown again
		await tap("grab")
		await frame(20)
		ok(room.player.held == null, "kunne ikke kastes igen")


func _misses() -> void:
	var pr := await _throw(&"potted_plant", Vector3.INF, T)
	await frame(150)
	ok(room.player.held == null and seen(&"RETURN") == 0, "kom tilbage uden at have ramt nogen")
	ok(pr.global_position.distance_to(START) > 3.0 and pr.linear_velocity.length() < 0.5, "blev ikke liggende efter en forbier")


func _full_hands() -> void:
	var pr := await _throw(&"potted_plant", Vector3(0, 0, -4.0), T)
	await frame(16)
	var other := await give(&"pot_shard")
	await frame(110)
	ok(room.player.held == other, "tog det ud af hånden, han havde")
	ok(seen(&"RETURN") == 1 and (pr.global_position - room.player.global_position).slide(Vector3.UP).length() < 1.3, "med fulde hænder ligger den ikke ved hans fødder")
	ok(pr.can_grab() and pr.collision_layer == Layers.PROPS, "kan ikke tages op ved hans fødder")


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var pr := await give_with(&"potted_plant", T)
	from_now()
	await hard()
	await frame(50)
	ok(room.opponent.taken_ns > 20.0 and room.player.held == pr and seen(&"RETURN") == 0, "et slag fik den til at flyve")


func _breaks() -> void:
	await _throw(&"potted_plant", Vector3(0, 0, -3.5), T, 1)
	await frame(120)
	ok(seen(&"RETURN") == 0 and room.player.held == null, "en ting i stykker kom tilbage")


func _restart() -> void:
	await _throw(&"potted_plant", Vector3(0, 0, -5.0), T)
	for i in 120:
		await frame()
		if seen(&"RETURN") > 0:
			break
	await frame(6)
	ok(not tree.get_nodes_in_group("trails").is_empty(), "der er intet spor efter den på vej tilbage")
	room.restart()
	await frame(60)
	ok(tree.get_nodes_in_group("trails").is_empty() and room.player.held == null, "noget blev tilbage efter genstart midt i flugten")


## Grabbed out of the air it is his, and does not fly on.
func _taken_on_the_way() -> void:
	var pr := await _throw(&"potted_plant", Vector3(0, 0, -5.0), T)
	for i in 120:
		await frame()
		if seen(&"RETURN") > 0:
			break
	await frame(8)
	room.player._hold(pr)
	await frame(60)
	ok(room.player.held == pr and not pr.owns_hits and seen(&"RETURN") == 1, "grebet i luften fløj den videre")


func _pushed() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var pr := put_with(&"bookshelf", T, START + Vector3(0, 0.95, -0.95))
	await frame()
	pr.come_loose()
	await frame(20)
	var home := pr.global_transform
	from_now()
	var most := [0.0]
	watch(func() -> void: most[0] = maxf(most[0], pr.global_position.distance_to(home.origin)))
	await tap("grab")
	await frame(40)
	ok(room.opponent.taken_ns > 40.0, "den skubbede ramte ham ikke")
	var ticks := 0
	while seen(&"RETURN") == 0 or pr.linear_velocity.length() > 0.05:
		await frame()
		ticks += 1
		if not ok(ticks < 200, "den skubbede kom aldrig i ro"):
			break
	await frame(40)
	unwatch()
	ok((room.player.global_position - pr.global_position).slide(Vector3.UP).length() > 0.36, "den svingede ind i ham, der skubbede")
	ok(most[0] > 0.3, "et skub flyttede den kun %.2f m" % most[0])
	ok(pr.global_position.distance_to(home.origin) < 0.15 and pr.global_basis.y.angle_to(Vector3.UP) < 0.1, "svingede ikke tilbage: %.2f m fra sin plads, %.0f° skæv" % [pr.global_position.distance_to(home.origin), rad_to_deg(pr.global_basis.y.angle_to(Vector3.UP))])
	ok(seen(&"RETURN") == 1, "et skub virkede %d gange" % seen(&"RETURN"))
	fact("skubbet: %.2f m ud og tilbage på %.2f m nær" % [most[0], pr.global_position.distance_to(home.origin)])
