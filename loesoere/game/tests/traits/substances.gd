extends TestCase
## The table over pairs: what lies on the floor, what comes down through the air, and what people do there.

func run() -> void:
	var s := Substances
	ok(s.meet(s.WATER, s.POWER) == s.meet(s.POWER, s.WATER) and s.meet(s.WATER, s.POWER) == s.Effect.SHOCKS, "vand og strøm")
	ok(s.meet(s.WATER, s.WATER) == s.Effect.NOTHING and s.meet(s.POWER, s.GLASS) == s.Effect.NOTHING, "par uden virkning")
	await _shock()
	await _run_in(FloorPatch.Kind.WATER, "glider i vand")
	await _run_in(FloorPatch.Kind.LITTER, "snubler i småting")
	await _run_in(FloorPatch.Kind.SHEETS, "snubler i papir")
	await _run_in(FloorPatch.Kind.CORD, "snubler i en snor")
	await _hot()
	await _player_slips()
	await _powder()
	await _glass()


## Two puddles that touch are one; the third is by itself.
func _shock() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var near := room.opponent
	var dry := add_foe(Vector3(3.0, 0, -1.4))
	var far := add_foe(Vector3(0, 0, -3.0))
	await frame(10)
	FloorPatch.lay(room, FloorPatch.Kind.WATER, near.global_position, 1.0)
	FloorPatch.lay(room, FloorPatch.Kind.WATER, far.global_position, 1.0)
	var many := Substances.power(room, near.global_position, room.player, null)
	ok(many == 2, "%d i samme vand fik stød, skal være 2" % many)
	ok(near.shock_s > 0.0 and far.shock_s > 0.0 and dry.shock_s <= 0.0, "de forkerte fik stød")
	await frame(20)
	ok(Substances.power(room, dry.global_position, room.player, null) == 0, "strøm uden vand gav stød")


func _run_in(kind: FloorPatch.Kind, what: String) -> void:
	for running: bool in [true, false]:
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		var at := o.global_position + Vector3(1.6, 0, 0)
		FloorPatch.lay(room, kind, at + (Vector3(0, 0, -0.6) if kind == FloorPatch.Kind.CORD else Vector3.ZERO), 0.7, {"to": at + Vector3(0, 0, 0.6)})
		var down := false
		for i in 100:
			o._flat = Vector3(3.6 if running else 1.2, 0, 0)
			await frame()
			down = down or o.is_down()
			if down:
				break
		ok(down == running, "%s i %s: %s" % [what, "løb" if running else "gang", "faldt" if down else "faldt ikke"])


func _hot() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var at := o.global_position
	FloorPatch.lay(room, FloorPatch.Kind.HOT, at + Vector3(0.1, 0, 0), 0.8, {"life": 3.0})
	await frame(24)
	ok(o.global_position.distance_to(at) > 0.6, "han blev stående i det varme (%.2f m)" % o.global_position.distance_to(at))
	FloorPatch.lay(room, FloorPatch.Kind.WATER, at, 1.0)
	await frame(2)
	ok(tree.get_nodes_in_group("clouds").size() == 1, "vand på varme gav ingen damp")
	await frame(30)
	ok(tree.get_nodes_in_group("clouds").size() == 1, "vandet tog sin egen damp")


func _player_slips() -> void:
	await fresh()
	var p := room.player
	FloorPatch.lay(room, FloorPatch.Kind.WATER, START + Vector3(2.0, 0, 0), 1.0)
	p.intent.move = Vector3.RIGHT
	var slid := false
	for i in 60:
		await frame()
		slid = slid or p.doing == Player.Do.SLIDE
	ok(slid, "spilleren gled ikke i vandet")
	ok(p.doing == Player.Do.FREE or p.doing == Player.Do.SLIDE, "spilleren kom ikke på benene")
	p.intent.move = Vector3.ZERO
	await frame(40)
	ok(p.doing == Player.Do.FREE, "spilleren sidder fast efter glideturen")


func _powder() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var o := room.opponent
	Cloud.puff(room, START + Vector3(0, 0, -1.5), 1.5, 5.0)
	await frame(2)
	ok(not o.sees_enemy(), "han kan se gennem pulveret")
	FloorPatch.lay(room, FloorPatch.Kind.WATER, START + Vector3(0, 0, -1.5), 1.0)
	await frame(40)
	ok(o.sees_enemy(), "vandet tog ikke pulveret")


func _glass() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var o := room.opponent
	FloorPatch.lay(room, FloorPatch.Kind.SHARDS, o.global_position, 1.5, {"fall_ns": 30.0})
	hit(o, room.player, 100.0, Vector3.FORWARD)
	await frame(90)
	ok(is_equal_approx(o.taken_ns, 130.0), "faldet i glas gav %.0f N·s ekstra, skal være 30" % (o.taken_ns - 100.0))
