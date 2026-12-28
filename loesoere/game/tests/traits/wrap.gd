extends TestCase
## Wound round the legs he cannot get away for two seconds; what would only make him stumble fells him.

func run() -> void:
	await _thrown()
	await _struck()
	await _falls(true)
	await _falls(false)
	await _torn_down()
	for id: StringName in [&"chain", &"jump_rope"]:
		for button: String in ["attack", "grab"]:
			await _all_of_it(id, button)
	await _tied_again()
	await _tied()


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	await give_with(&"plant_stem", [&"WRAP", &"DISARM"])
	from_now()
	await tap("grab")
	for i in 60:
		await frame()
		if seen(&"WRAP") > 0:
			break
	ok(o.root_s > 1.9 and o.has_node("Coils"), "kastet vikler sig ikke om benene (%.1f s)" % o.root_s)
	await frame(10)
	o.passive = false
	o._cool = 1000
	var at := o.global_position
	await frame(100)
	var held_m := o.global_position.distance_to(at)
	ok(held_m < 0.25 and not o.is_down(), "han gik %.2f m med bundne ben" % held_m)
	ok(o.has_node("Coils"), "viklingerne er væk, før benene er fri")
	await frame(70)
	ok(o.root_s <= 0.0 and not o.has_node("Coils"), "viklingerne sidder der endnu")
	ok(o.global_position.distance_to(at) > held_m + 0.3, "han kom ikke fri igen")
	ok(seen(&"WRAP") == 1 and seen(&"DISARM") == 1, "udløst %d gange ved ét kast, og det andet træk %d" % [seen(&"WRAP"), seen(&"DISARM")])


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var o := room.opponent
	await give_with(&"metal_rod", [&"WRAP"])
	from_now()
	await tap("attack")
	await frame(50)
	ok(seen(&"WRAP") == 0 and o.root_s <= 0.0, "et let slag vikler sig om ham")
	o.taken_ns = o.max_ns - 1.0           # the hard one is his last, so he lies there with it on
	await hard()
	await frame(30)
	ok(seen(&"WRAP") == 1 and o.root_s > 0.0, "det hårde slag udløste det %d gange" % seen(&"WRAP"))
	# also as he goes down with his legs apart it is round his shins, and not stretched out between them
	var off := PackedFloat32Array()
	var wide := 0.0
	var n := 0
	while o.has_node("Coils"):
		for side: String in ["Left", "Right"]:
			var coil := o.body.skeleton.get_node(side + "Coil").get_child(0) as MeshInstance3D
			var box := coil.mesh.get_aabb()
			var knee := o.bone_now(StringName(side + "LowerLeg")).origin
			var ankle := o.bone_now(StringName(side + "Foot")).origin
			var at := coil.global_transform * box.get_center()
			off.append(at.distance_to(Geometry3D.get_closest_point_to_segment(at, knee, ankle)))
			wide = maxf(wide, box.size[box.size.max_axis_index()])
		n += 1
		await frame()
	off.sort()
	var most := off[-3]             # the tick he lets go of the floor he is drawn one behind, both legs of him
	ok(n > 20 and most < 0.08 and wide < 0.3, "viklingerne sidder %.2f m fra skinnebenet og er %.2f m store (%d ticks)" % [most, wide, n])
	ok(o.body.skeleton.find_children("*Coil*", "", true, false).is_empty(), "viklinger tilbage på benene")


func _falls(tied: bool) -> void:
	await fresh(Vector3(0, 0, -3.0))
	var o := room.opponent
	if tied:
		o.root_for(2.0)
	hit(o, room.player, 60.0, Vector3.FORWARD)
	await frame(40)
	ok(o.is_down() == tied, "et stød, han snubler af, %s, når benene er %s" % ["vælter ham" if not tied else "vælter ham ikke", "bundet" if tied else "fri"])


func _torn_down() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var p := await give_with(&"plant_stem", [&"WRAP"], 1)
	await tap("grab")
	await frame(50)
	ok(not is_instance_valid(p) and room.opponent.has_node("Coils"), "han kom fri, da tingen gik i stykker")
	room.opponent.body.tint(Color.GRAY, Color.GRAY, Color.BLACK, 0.5)       # as when he is out
	room.restart()
	await frame(20)
	ok(room.find_children("Coils", "", true, false).is_empty(), "viklinger tilbage efter genstart")


## What is limp strikes his legs, and all of it goes round them: there is never one in the hands and another on him.
func _all_of_it(id: StringName, button: String) -> void:
	var how := "%s %s" % [id, button]
	await fresh(Vector3(0, 0, -1.5 if button == "attack" else -3.2))
	var o := room.opponent
	var p := await give(id)
	var hit_at := []
	var note := func(e: HitEvent) -> void:
		if e.victim == o:
			hit_at.append((p.global_transform * p.bounds().get_center()).y)        # a coil of rope reaches from his knees to his hips
	Events.hit_landed.connect(note)
	from_now()
	if button == "attack":
		await hard()
	else:
		await tap(button)
	var twice := 0
	for i in 70:
		await frame()
		var coil := o.body.skeleton.get_node_or_null(^"LeftCoil") as Node3D
		twice += int(coil != null and coil.visible and p.visible)
	Events.hit_landed.disconnect(note)
	ok(not hit_at.is_empty() and hit_at[0] < 0.95, "%s: rammer ikke benene (%s)" % [how, hit_at])
	ok(seen(&"WRAP") == 1 and o.has_node("Coils") and twice == 0, "%s: to af dem på én gang i %d ticks" % [how, twice])
	ok(room.player.held == null and p.holder == o and not p.visible, "%s: den er stadig i hånden" % how)
	await frame(110)
	ok(not o.has_node("Coils") and p.visible and p.can_grab(), "%s: den faldt ikke af ham igen" % how)
	ok(p.global_position.distance_to(o.body_at()) < 2.0 and p.global_position.y < 0.5, "%s: den ligger ikke ved ham (%s)" % [how, p.global_position - o.body_at()])


## Struck by another of the kind while the chain is round his legs: it stays there until they are free, and is nowhere else meanwhile.
func _tied_again() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	var p := await give(&"chain")
	from_now()
	await tap("grab")
	for i in 90:
		await frame()
		if not p.visible:
			break
	ok(not p.visible, "kæden kom ikke om benene")
	await give_with(&"plant_stem", [&"WRAP"])
	await tap("grab")
	var twice := 0
	var n := 0
	while o.has_node("Coils") and n < 400:
		await frame()
		n += 1
		var coil := o.body.skeleton.get_node_or_null(^"LeftCoil") as Node3D
		twice += int(coil != null and coil.visible and p.visible)
	await frame(5)
	ok(seen(&"WRAP") == 2 and n > 120, "han blev ikke ramt igen (%d gange, bundet i %d ticks)" % [seen(&"WRAP"), n])
	ok(twice == 0, "bundet igen: kæden er to steder på én gang i %d ticks" % twice)
	ok(o.root_s <= 0.0 and p.visible and p.can_grab() and p.global_position.distance_to(o.body_at()) < 2.0, "bundet igen: kæden faldt ikke af ham")
	fact("bundet igen: om benene i %d ticks, to steder i %d" % [n, twice])


## Neither his own blow nor a dive gets anybody off the spot.
func _tied() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var o := room.opponent
	o.passive = false
	o._cool = 0
	o.root_for(3.0)
	var at := o.global_position
	var far := 0.0
	for i in 170:
		await frame()
		far = maxf(far, o.global_position.distance_to(at))
	ok(far < 0.25, "han gled %.2f m i sine egne slag med bundne ben" % far)
	await fresh(Vector3(0, 0, -1.9))
	var p := room.player
	p.root_for(3.0)
	at = p.global_position
	await tap("attack")
	await frame(50)
	p.intent.move = Vector3.RIGHT
	await tap("dodge")
	await frame(40)
	p.intent.move = Vector3.ZERO
	ok(p.global_position.distance_to(at) < 0.1, "spilleren kom %.2f m med bundne ben" % p.global_position.distance_to(at))
