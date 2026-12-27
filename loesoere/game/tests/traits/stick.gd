extends TestCase
## In the wall, in the wood and in him.

const WALL_Z := -5.0            ## the far wall of the room


func run() -> void:
	await _wrench()
	await _open_floor()
	await _in_him()
	await _thrown_in_wall()
	await _by_the_edge()
	await _straight_up()
	await _straight_down()
	await _thrown_in_wood()
	await _thrown_in_him()
	await _again_and_again()
	await _held_back()
	await _box()
	await _host_taken()
	await _restart()


func _at_wall(off: float) -> Prop:
	await fresh()
	room.player.global_position = Vector3(0, 0, WALL_Z + off)
	return await give_with(&"metal_rod", [&"STICK", &"SWEEP"])


func _wrench() -> void:
	for off: float in [0.45, 1.0, 1.6]:
		var h := await _at_wall(off)
		var p := room.player
		from_now()
		await hard(45)
		ok(seen(&"STICK") == 1, "%.1f m fra væggen: satte sig fast %d gange" % [off, seen(&"STICK")])
		var tip := h.global_transform * h.grip_a(false) * Vector3(0, h.beyond_grip(false), 0)
		ok(absf(tip.z - WALL_Z) < 0.2, "%.1f m fra væggen: spidsen er %.2f m fra den" % [off, tip.z - WALL_Z])
		await frame(60)
		ok(p.runner.active() and p.held == h, "den kom ud af sig selv")
		p.intent.attack = true
		var t := 0
		while p.runner.active() and t < 90:
			await frame()
			t += 1
		p.intent.attack = false
		ok(t > 12 and t < 40, "han vred i %d ticks" % t)
		ok(is_equal_approx(h.strike_bonus(), 1.5), "næste slag er %.2f gange så hårdt" % h.strike_bonus())
		await frame(20)
		# and that blow is it, and only that one
		var o := add_foe(p.global_position - START + Vector3(0, 0, 1.3))
		o.max_ns = 9999.0
		p.intent.aim = Vector3.BACK
		p.global_position += Vector3(0, 0, -0.2)
		await frame(20)
		await tap("attack")
		await frame(40)
		var first := o.taken_ns
		ok(is_equal_approx(h.strike_bonus(), 1.0), "bonussen blev siddende")
		ok(first > h.def.light.impulse_ns * 1.3, "slaget efter gav %.0f N·s" % first)
	# struck while he stands there, he is out of it
	await _at_wall(1.2)
	await hard(45)
	hit(room.player, null, 50.0, Vector3.BACK)
	await frame(60)
	ok(room.player.doing == Player.Do.FREE and room.player.held != null, "ramt mens den sad fast: han sidder der endnu")


func _open_floor() -> void:
	await fresh()
	var h := await give_with(&"metal_rod", [&"STICK", &"SWEEP"])
	from_now()
	await hard(70)
	ok(seen(&"STICK") == 0 and not room.player.runner.active() and is_equal_approx(h.strike_bonus(), 1.0), "den satte sig fast i luften")


## With it he is taken along instead of sent away.
func _in_him() -> void:
	var gone: Array[float] = []
	for id: StringName in [&"DISARM", &"STICK"]:
		await fresh(Vector3(0, 0, -1.6))
		var o := room.opponent
		var h := await give_with(&"metal_rod", [id, &"STUN"])
		from_now()
		await hard()
		await frame(50)
		gone.append((START - o.body_at()).z)
		if id == &"STICK":
			ok(seen(&"STICK") == 1 and seen(&"STUN") == 1, "i kroppen: STICK %d og STUN %d gange" % [seen(&"STICK"), seen(&"STUN")])
			ok(is_equal_approx(h.strike_bonus(), 1.5), "i kroppen: næste slag er ikke hårdere")
	ok(gone[1] < gone[0] - 0.3, "han blev ikke revet med: %.2f m væk, %.2f uden trækket" % [gone[1], gone[0]])


func _thrown_in_wall() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, WALL_Z + 2.6)
	var h := await give_with(&"metal_rod", [&"STICK", &"SWEEP"])
	from_now()
	await tap("grab")
	await frame(60)
	ok(seen(&"STICK") == 1 and h.is_anchored(), "kastet i væggen: STICK %d gange" % seen(&"STICK"))
	var tip := h.global_transform * h.grip_a(false) * Vector3(0, h.beyond_grip(false), 0)
	ok(tip.z < WALL_Z and h.global_position.z > WALL_Z + 0.2, "spidsen er ikke i væggen (%.2f m)" % (tip.z - WALL_Z))
	var at := h.global_position
	await frame(120)
	ok(h.is_anchored() and h.global_position.distance_to(at) < 0.01, "den blev ikke siddende")
	room.player.global_position = Vector3(h.global_position.x, 0, WALL_Z + 1.2)
	room.player.intent.grab = true
	var t := 0
	while room.player.held != h and t < 120:
		await frame()
		t += 1
	room.player.intent.grab = false
	ok(t > 15 and t < 60, "han rev den løs på %d ticks" % t)
	ok(is_equal_approx(h.strike_bonus(), 1.5), "revet løs af væggen: næste slag er ikke hårdere")
	await frame(40)
	ok(h.holder == room.player and seen(&"STICK") == 1 and not h.is_in_group("anchored"), "løsrevet: den hænger ved")
	# and a blow brings it down
	await tap("grab")
	await frame(50)
	if ok(h.is_anchored(), "andet kast satte sig ikke fast"):
		var e := HitEvent.new()
		e.direction = Vector3.BACK
		e.impulse_ns = 45.0
		h.struck(e)
		await frame(90)
		ok(not h.is_anchored() and h.global_position.z > WALL_Z + 1.0 and h.can_grab(), "slået løs: den hænger der endnu")


## An axe goes in with its edge, which a marker says, and the shaft hangs down along the wall.
func _by_the_edge() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, WALL_Z + 2.6)
	var h := await give_with(&"metal_rod", [&"STICK", &"SWEEP"])
	var m := Marker3D.new()
	m.name = "Point"
	m.transform = Transform3D(Basis(Vector3.BACK, -PI * 0.5), Vector3(0.1, 0.6, 0))
	h.add_child(m)
	await tap("grab")
	await frame(60)
	ok(h.is_anchored() and absf(m.global_position.z - WALL_Z) < 0.15 and m.global_basis.y.z < -0.9, "æggen er ikke i væggen")
	ok(h.global_basis.y.y > 0.9, "skaftet hænger ikke ned")


## Up under something there is no way in from the side: it falls down again.
func _straight_up() -> void:
	await fresh()
	var over := StaticBody3D.new()
	var c := CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	(c.shape as BoxShape3D).size = Vector3(2.0, 0.2, 2.0)
	over.add_child(c)
	over.collision_layer = Layers.WORLD
	over.position = START + Vector3(0, 2.6, -2.0)
	room.add_child(over)
	var h := put_with(&"metal_rod", [&"STICK", &"SWEEP"], START + Vector3(0, 1.2, -2.0))
	await frame()
	h.come_loose()
	from_now()
	h.launch(Vector3.UP * 9.0, room.player)
	var top := 0.0
	for i in 90:
		await frame()
		top = maxf(top, h.global_position.y + h.height * 0.5)
	ok(top > 2.4, "den nåede kun %.2f m op og ramte ikke undersiden" % top)
	ok(seen(&"STICK") == 0 and not h.is_anchored(), "den satte sig fast i undersiden")
	ok(h.global_transform.is_finite() and h.global_position.y < 1.0, "den faldt ikke ned igen (%s)" % h.global_position)


## Dropped straight down on him there is no way it goes, level. It still sits in him, whole, and falls off.
func _straight_down() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var h := put_with(&"metal_rod", [&"STICK", &"SWEEP"], o.global_position + Vector3.UP * 2.7)
	await frame()
	h.come_loose()
	from_now()
	h.launch(Vector3.DOWN * 8.0, room.player)
	var sat := 0
	var worst := 0.0
	for i in 60:
		await frame()
		if h.holder == o:
			sat += 1
			worst = maxf(worst, absf(h.global_basis.determinant() - 1.0))
	ok(sat > 30 and seen(&"STICK") == 1, "den sad i ham i %d ticks" % sat)
	ok(worst < 0.01, "den blev trykket flad, mens den sad i ham")


## It goes where the wood goes, and falls down when that is gone.
func _thrown_in_wood() -> void:
	await fresh(Vector3.INF)
	var case := put_with(&"bookshelf", [&"PIN"], START + Vector3(0, 0.95, -3.0))
	await frame(5)
	var h := await give_with(&"metal_rod", [&"STICK", &"SWEEP"])
	from_now()
	await tap("grab")
	await frame(60)
	if not ok(h.is_anchored() and seen(&"STICK") == 1, "den satte sig ikke i reolen"):
		return
	var rel := case.global_transform.affine_inverse() * h.global_transform
	case.come_loose()
	case.freeze = true
	case.global_position += Vector3(0.5, 0, 0)
	await frame(5)
	ok((case.global_transform.affine_inverse() * h.global_transform).origin.distance_to(rel.origin) < 0.02, "den fulgte ikke med reolen")
	PropBreaker.shatter(case, Vector3.ZERO, room.player)
	await frame(60)
	ok(not h.is_anchored() and h.global_position.y < 0.6, "reolen er væk, og den hænger der endnu")
	# not in metal
	await fresh()
	case = put_with(&"bookshelf", [&"PIN"], START + Vector3(0, 0.95, -3.0))
	case.def.material = Defs.Mat.METAL
	await frame(5)
	h = await give_with(&"metal_rod", [&"STICK", &"SWEEP"])
	from_now()
	await tap("grab")
	await frame(60)
	ok(not h.is_anchored() and seen(&"STICK") == 0, "den satte sig i metal")


func _thrown_in_him() -> void:
	await fresh(Vector3(0, 0, -3.4))
	var o := room.opponent
	var h := await give_with(&"metal_rod", [&"STICK", &"STUN"], 1)
	from_now()
	await tap("grab")
	var sat := 0
	for i in 120:
		await frame()
		if is_instance_valid(h) and h.holder == o:
			sat += 1
	ok(seen(&"STICK") == 1 and seen(&"STUN") == 1, "kast i ham: STICK %d gange" % seen(&"STICK"))
	ok(absf(sat / 60.0 - 0.7) < 0.1, "den sad i ham i %.2f s" % (sat / 60.0))
	ok(not is_instance_valid(h) or h.state == Defs.PropState.BROKEN, "slidt op og hel endnu")


## Out of him again, the very next blow is the hard one; knocked out of a wall and kicked, it bites once more.
func _again_and_again() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	o.max_ns = 9999.0
	var h := await give_with(&"metal_rod", [&"STICK", &"DISARM"])
	await tap("grab")
	await frame(90)
	room.player._hold(h)
	ok(h.holder == room.player and is_equal_approx(h.strike_bonus(), 1.5), "taget op efter et kast i ham: slaget er %.1f gange så hårdt" % h.strike_bonus())
	await fresh()
	room.player.global_position = Vector3(0, 0, WALL_Z + 2.6)
	h = await give_with(&"metal_rod", [&"STICK", &"DISARM"])
	from_now()
	await tap("grab")
	await frame(60)
	h.come_loose(Vector3(0, 0, 20))
	await frame(60)
	o = add_foe(Vector3(0, 0, -1.0))
	await frame(20)
	h.freeze = true
	h.global_position = Vector3(0, 1.2, 1.5)
	h.freeze = false
	h.launch(Vector3(0, 0.5, -8), room.player)
	await frame(25)
	ok(h.holder == o and seen(&"STICK") == 2, "slået løs og sparket i ham: den satte sig ikke")


## Held back while he walks up to the wall: he still has the point in it and not the shaft.
func _held_back() -> void:
	var h := await _at_wall(2.2)
	var p := room.player
	from_now()
	p.intent.attack = true
	p.intent.move = Vector3.FORWARD * 0.6
	await frame(70)
	p.intent.attack = false
	p.intent.move = Vector3.ZERO
	await frame(30)
	var tip := h.global_transform * h.grip_a(false) * Vector3(0, h.beyond_grip(false), 0)
	ok(seen(&"STICK") == 1 and absf(tip.z - WALL_Z) < 0.4, "holdt tilbage og gået frem: STICK %d, spidsen er %.2f m fra væggen" % [seen(&"STICK"), tip.z - WALL_Z])


## Something with no point to speak of sits on the wall by what gets there first.
func _box() -> void:
	await fresh()
	var p := room.player
	p.global_position = Vector3(0, 0, WALL_Z + 1.0)
	var h := await give_with(&"potted_plant", [&"STICK", &"SPILL"])
	var at: Array[Vector3] = []
	var note := func(_p: Node3D, id: StringName, where: Vector3) -> void:
		if id == &"STICK":
			at.append(where)
	Events.trait_fired.connect(note)
	await hard(45)
	Events.trait_fired.disconnect(note)
	ok(at.size() == 1 and absf(at[0].z - WALL_Z) < 0.1 and p.runner.active(), "en kasse satte sig ikke i væggen")
	await tap("attack", 40)
	ok(is_equal_approx(h.strike_bonus(), 1.5) and not p.runner.active(), "en kasse kom ikke fri")


## Somebody picks up the wood it sits in: it falls out, and is not carried about.
func _host_taken() -> void:
	await fresh()
	var chair := put_with(&"office_chair", [&"SPIN"], START + Vector3(0, 0.52, -3.0))
	chair.def.material = Defs.Mat.WOOD
	var h := put_with(&"metal_rod", [&"STICK", &"DISARM"], START + Vector3(0, 0.45, -1.2))
	h.rotation = Vector3(-PI * 0.5, 0, 0)
	h.come_loose()
	await frame(20)
	h.freeze = true
	h.global_position = START + Vector3(0, 0.45, -1.2)
	h.freeze = false
	h.launch(Vector3(0, 1.0, -9), room.player)
	await frame(30)
	ok(h.is_anchored(), "den satte sig ikke i stolen")
	room.player._hold(chair)
	await frame(60)
	ok(not h.is_anchored() and not h.is_in_group("anchored") and h.can_grab() and h.global_position.y < 0.6, "stolen er taget, og den sidder der endnu")


func _restart() -> void:
	await _at_wall(1.0)
	await hard(45)
	ok(room.player.runner.active(), "satte sig ikke fast")
	room.restart()
	await frame(20)
	ok(room.player.held == null and room.player.doing == Player.Do.FREE, "genstart mens den sad fast")
	# the thing is taken away from him in the wall
	var h := await _at_wall(1.0)
	await hard(45)
	room.player.lose_item()
	h.queue_free()
	await frame(60)
	ok(room.player.doing == Player.Do.FREE, "tingen forsvandt, og han hænger der endnu")
