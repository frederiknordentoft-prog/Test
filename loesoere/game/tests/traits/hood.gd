extends TestCase
## Over his head: blind for four seconds, then it falls off and has cost one blow.

func run() -> void:
	await _put_on(false)
	await _put_on(true)
	await _light_does_not()
	await _only_one()
	await _not_lying()
	await _flat_and_worn()
	await _hole_down()
	await _down_past_him()
	await _restart()


func _strike(thrown: bool) -> void:
	if thrown:
		await tap("grab")
		await frame(40)
	else:
		await hard()


func _put_on(thrown: bool) -> void:
	var how := "kast" if thrown else "slag"
	await fresh(Vector3(0, 0, -3.0 if thrown else -1.3))
	var o := room.opponent
	var h := await give_with(&"potted_plant", [&"HOOD", &"STUN"], 3)
	from_now()
	await _strike(thrown)
	ok(seen(&"HOOD") == 1 and seen(&"STUN") == 1, "%s: HOOD %d og STUN %d gange" % [how, seen(&"HOOD"), seen(&"STUN")])
	ok(room.player.held == null, "%s: han holder den stadig" % how)
	ok(o.blind_s > 2.5 and not o.sees_enemy(), "%s: han kan se" % how)
	var mid := h.global_transform * h.bounds().get_center()
	ok(mid.distance_to(o.head() * Vector3(0, 0.15, 0)) < 0.3, "%s: den sidder %.2f m fra hovedet" % [how, mid.distance_to(o.head().origin)])
	ok((o.head().basis.inverse() * h.global_basis.y).normalized().y < -0.95, "%s: hullet vender ikke nedad" % how)
	ok(not h.can_grab(), "%s: den kan tages af ham" % how)
	var t := 0
	while h.holder and t < 300:
		await frame()
		t += 1
	await frame(2)
	ok(o.blind_s <= 0.1, "%s: blind i %.1f s mere, efter den faldt af" % [how, o.blind_s])
	ok(absf(t / 60.0 - 3.6) < 0.5, "%s: den sad der i %.1f s" % [how, t / 60.0 + 0.4])
	ok(h.hp == 2, "%s: den har brugt %d slag" % [how, 3 - h.hp])
	await frame(60)
	ok(h.global_position.y < 0.6 and h.can_grab(), "%s: den faldt ikke til jorden" % how)
	ok(seen(&"HOOD") == 1, "%s: den satte sig på igen" % how)


func _light_does_not() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give_with(&"potted_plant", [&"HOOD", &"STUN"])
	from_now()
	await tap("attack")
	await frame(20)
	ok(room.opponent.taken_ns > 0.0 and seen(&"HOOD") == 0 and room.player.held != null, "et let slag satte den på hovedet")


## With one on already the next is only a blow.
func _only_one() -> void:
	await fresh(Vector3(0, 0, -1.3))
	await give_with(&"potted_plant", [&"HOOD", &"SWEEP"])
	from_now()
	await hard()
	var h := await give_with(&"plant_stem", [&"HOOD", &"DISARM"])
	room.opponent.global_position = room.player.global_position + Vector3(0, 0, -1.1)
	await hard()
	ok(seen(&"HOOD") == 1 and h.holder == room.player, "to hætter på samme hoved")


func _not_lying() -> void:
	await fresh(Vector3(0, 0, -1.0))
	hit(room.opponent, room.player, 100.0, Vector3.FORWARD)
	await give_with(&"plant_stem", [&"HOOD", &"DISARM"])
	from_now()
	await frame(30)
	await hard()
	ok(room.opponent.is_down() and seen(&"HOOD") == 0, "han fik den på liggende")


## Flat, his head goes through it; on its last blow it goes to pieces when it falls off, not before.
func _flat_and_worn() -> void:
	for thrown: bool in [false, true]:
		await fresh(Vector3(0, 0, -3.0 if thrown else -1.3))
		var o := room.opponent
		var h := await give_with(&"chair_back", [&"HOOD", &"SHATTER"], 1)
		await _strike(thrown)
		await frame(60)
		if not ok(is_instance_valid(h) and h.holder == o, "%s: den slidte ting blev ikke siddende" % ("kast" if thrown else "slag")):
			continue
		var s := h.bounds().size
		ok(absf((o.head().basis.inverse() * h.global_basis[s.min_axis_index()]).normalized().y) > 0.95, "hovedet gik ikke igennem den flade ting")
		await frame(230)
		ok(not is_instance_valid(h) or h.state == Defs.PropState.BROKEN, "den slidte ting faldt af og var hel")


## A cone has its hole at the bottom already, and a marker says so.
func _hole_down() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var h := await give_with(&"potted_plant", [&"HOOD", &"STUN"])
	var m := Marker3D.new()
	m.name = "Hole"
	m.transform = Transform3D(Basis(Vector3.RIGHT, PI), Vector3(0, -0.3, 0))
	h.add_child(m)
	await hard()
	ok(h.holder == room.opponent and (room.opponent.head().basis.inverse() * h.global_basis.y).normalized().y > 0.95, "med hullet nedad blev den vendt om alligevel")


## A frame round his neck or a seat on his head does not stay there: it ends on the floor, and is solid again.
func _down_past_him() -> void:
	for id: StringName in [&"chair_back", &"pot_shard", &"office_chair"]:
		await fresh(Vector3(0, 0, -3.0))
		var o := room.opponent
		o.max_ns = 9999.0
		var h := await give_with(id, [&"HOOD", &"DISARM"])
		await _strike(true)
		ok(h.holder == o, "%s kom ikke på" % id)
		await frame(330)
		ok(not o.is_down() and h.global_position.y < 0.65 and h.holder == null, "%s blev liggende på ham (%.2f m oppe)" % [id, h.global_position.y])
		ok(h.collision_layer == Layers.PROPS and h.collision_mask & Layers.RAGDOLL, "%s er luft for ham bagefter" % id)


func _restart() -> void:
	await fresh(Vector3(0, 0, -1.3))
	await give_with(&"potted_plant", [&"HOOD", &"STUN"])
	await hard()
	room.restart()
	await frame(20)
	ok(tree.get_nodes_in_group("actors").size() == 1, "rummet kom ikke i gang igen")
	# and he can disappear under it
	await fresh(Vector3(0, 0, -1.3))
	var h := await give_with(&"potted_plant", [&"HOOD", &"STUN"])
	await hard()
	room.opponent.queue_free()
	await frame(20)
	ok(h.holder == null and h.state != Defs.PropState.HELD, "hætten blev hængende i luften")
