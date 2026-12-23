extends TestCase
## T4: during hit stop the two of them stand still while a chair rolling in the same room rolls on.


func run() -> void:
	for a: Array in [[&"", "attack"], [&"", "kick"], [&"office_chair", "attack"], [&"metal_rod", "attack"]]:
		await _one(a[0], a[1])


func _one(thing: StringName, button: String) -> void:
	await fresh(Vector3(0, 0, -1.0))
	var p := room.player
	var o := room.opponent
	if thing:
		await give(thing)
	var chair := room.put(&"office_chair", Vector3(-3.0, 0.52, 3.0))
	await frame(4)
	chair.launch(Vector3(4.0, 0, 0), null)
	var stop := [0]
	var was := {}
	var moved := {"p": 0.0, "o": 0.0, "stol": INF, "n": 0}
	var land := func(e: HitEvent) -> void:
		if e.victim == o:
			stop[0] = now()
	Events.hit_landed.connect(land)
	watch(func() -> void:
		var i := now() - int(stop[0])
		var pose := {"p": _pose(p.body), "o": _bones(o), "stol": chair.global_position}
		# the tick of the hit itself is the first of the frozen pictures
		if stop[0] > 0 and i >= 2 and i < p.runner.def.hitstop if p.runner.active() else false:
			moved["p"] = maxf(moved["p"], _apart(was["p"], pose["p"]))
			moved["o"] = maxf(moved["o"], _apart(was["o"], pose["o"]))
			moved["stol"] = minf(moved["stol"], (pose["stol"] as Vector3).distance_to(was["stol"]))
			moved["n"] += 1
		was.merge(pose, true))
	await tap(button)
	await frame(40)
	Events.hit_landed.disconnect(land)
	var name_ := "%s %s" % [thing if thing else &"næve", button]
	ok(moved["n"] >= 2, "%s: intet frys at måle på" % name_)
	ok(moved["p"] < 0.002, "%s: angriberen flytter sig %.1f mm i frysets ticks" % [name_, moved["p"] * 1000.0])
	ok(moved["o"] < 0.002, "%s: offeret flytter sig %.1f mm i frysets ticks" % [name_, moved["o"] * 1000.0])
	ok(moved["stol"] > 0.03, "%s: stolen i rummet stod også stille" % name_)
	fact("%s: %d ticks målt, stolen rullede mindst %.0f mm pr. tick" % [name_, moved["n"], moved["stol"] * 1000.0])


static func _pose(b: ActorBody) -> PackedVector3Array:
	var out := PackedVector3Array()
	for n: StringName in [&"Hips", &"Head", &"LeftHand", &"RightHand", &"LeftFoot", &"RightFoot"]:
		out.append(b.bone_world(n).origin)
	return out


static func _bones(o: Opponent) -> PackedVector3Array:
	var out := PackedVector3Array()
	for pb: Node3D in o.ragdoll.bones.values():
		out.append(pb.global_position)
	return out


static func _apart(a: PackedVector3Array, b: PackedVector3Array) -> float:
	var m := 0.0
	for i in a.size():
		m = maxf(m, a[i].distance_to(b[i]))
	return m
