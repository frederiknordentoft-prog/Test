extends TestCase
## The cord: what it drags along when it is torn loose, where it lies after a throw, and who falls over it.

func run() -> void:
	await _tears()
	await _throws()
	await _far()
	await _hangs()


func _cords() -> Array[FloorPatch]:
	var out: Array[FloorPatch] = []
	for n in tree.get_nodes_in_group("patches"):
		if (n as FloorPatch).kind == FloorPatch.Kind.CORD:
			out.append(n)
	return out


func _tears() -> void:
	await fresh()
	var p := put_with(&"metal_rod", [&"TETHER"], START + Vector3(0, 1.3, -1.0))
	var near := put_with(&"plant_stem", [&"FAST"], START + Vector3(1.1, 0.2, -1.0))
	var far := put_with(&"plant_stem", [&"FAST"], START + Vector3(-2.6, 0.2, -1.0))
	await frame(30)
	from_now()
	var from := near.global_position
	var rest := far.global_position
	room.player._hold(p)
	for i in 40:
		await frame()
	ok(from.x - near.global_position.x > 0.6, "det nærmeste kom kun %.2f m med" % (from.x - near.global_position.x))
	ok(far.global_position.distance_to(rest) < 0.1, "det fjerne kom med")
	ok(seen(&"TETHER") == 1, "rykket kom %d gange" % seen(&"TETHER"))
	room.player.drop_item()
	await frame(30)
	room.player._hold(p)
	await frame(10)
	ok(seen(&"TETHER") == 1, "den rykker også, når den bare samles op")


func _throws() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var o := room.opponent
	var p := await give_with(&"plant_stem", [&"TETHER", &"DISARM"])
	var from := room.player.global_position
	from_now()
	await tap("grab")
	await frame(60)
	var c := _cords()
	if not ok(c.size() == 1 and seen(&"TETHER") == 1, "%d snore efter kastet, udløst %d gange" % [c.size(), seen(&"TETHER")]):
		return
	ok(seen(&"DISARM") == 1, "det andet træk blev væk")
	ok(c[0].to.distance_to(from.slide(Vector3.UP)) < 0.6 and c[0].global_position.distance_to(o.global_position) < 0.7, "snoren ligger ikke mellem kasteren og nedslaget")
	await frame(90)      # lies still, and the player runs over it unharmed
	room.player.intent.move = Vector3.FORWARD
	var slid := false
	for i in 25:
		await frame()
		slid = slid or room.player.doing == Player.Do.SLIDE
	room.player.intent.move = Vector3.ZERO
	ok(not slid, "spilleren falder i sin egen snor")
	var b := add_foe(Vector3(-2.0, 0, -1.6))
	await frame(10)
	for i in 90:
		if b.is_down():
			break
		b._flat = Vector3(3.6, 0, 0)
		await frame()
	ok(b.is_down(), "han løb hen over snoren uden at falde")
	p.queue_free()
	await frame(300)
	ok(_cords().is_empty(), "snoren ligger der efter 8 s")


func _far() -> void:
	await fresh()
	await give_with(&"metal_rod", [&"TETHER"], 1)
	from_now()
	room.player.intent.aim = Vector3(0.75, 0, -0.65)
	await tap("grab")
	await frame(100)
	var c := _cords()
	if ok(c.size() == 1 and seen(&"TETHER") == 1, "%d snore efter et kast, der ikke ramte nogen" % c.size()):
		var m := c[0].to.distance_to(c[0].global_position)
		ok(m <= 4.01 and m > 3.0, "snoren er %.1f m, må være højst 4" % m)
	room.restart()
	await frame(5)
	ok(_cords().is_empty(), "snoren overlevede genstarten")


func _hangs() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var p := await give_with(&"plant_stem", [&"TETHER"])
	var t := p.get_node("Tail") as MeshInstance3D
	await frame(40)
	ok(t.visible and (t.global_transform * t.get_aabb()).position.y < p.global_position.y - 0.4, "ingen ledning hænger fra tingen i hånden")
	await tap("grab")
	await frame(60)
	ok(not t.visible, "ledningen er både på tingen og på gulvet")
	room.player._hold(p)
	await frame(3)
	ok(t.visible, "ledningen kom ikke igen, da han tog den op")
