extends TestCase
## Three stand round the blow: one it hits, one inside the wave, one outside.

const NEAR := Vector3(1.0, 0, -1.7)
const FAR := Vector3(-3.0, 0, -2.4)


func run() -> void:
	await _blow(&"metal_rod", Vector3(0, 0, -1.6), true)
	await _blow(&"metal_rod", Vector3(0, 0, -1.6), false)
	await _on_its_way()
	await _nobody_there()
	await _past_him()
	await _at_his_feet()
	await _throw()
	await _lands()
	await _off_the_wall()
	await _thrower_gone()
	await _where_it_is_now()
	await _breaks()
	await _restart()


## Who is where, and how far each of them has been sent away from `mid` a good second later.
func _blow(id: StringName, at: Vector3, heavy: bool) -> void:
	await fresh(at)
	var hit_one := room.opponent
	var near := add_foe(at + Vector3(1.05, 0, -0.5))
	var far := add_foe(at + Vector3(-1.9, 0, -1.4))
	await give_with(id, [&"SLAM", &"STUN"])
	from_now()
	var from := near.global_position
	var far_from := far.global_position
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(40)
	var how := "hårdt" if heavy else "let"
	ok(hit_one.taken_ns > 0.0, "%s slag ramte ikke" % how)
	ok(seen(&"SLAM") == (1 if heavy else 0), "%s slag: %d trykbølger" % [how, seen(&"SLAM")])
	ok(seen(&"STUN") == 1, "%s slag: STUN ved siden af kom %d gange" % [how, seen(&"STUN")])
	var went := (near.body_at() - from).slide(Vector3.UP)
	ok((went.length() > 0.25) == heavy, "%s slag: ham ved siden af flyttede sig %.2f m" % [how, went.length()])
	if heavy:
		ok(went.dot(near.global_position - at - START) > 0.0, "bølgen sendte ham ind mod midten")
	ok(is_zero_approx(near.taken_ns), "bølgen gjorde ondt (%.0f N·s)" % near.taken_ns)
	ok(far.global_position.distance_to(far_from) < 0.1, "bølgen nåede længere end 1,5 m")


## Until the ring is there he goes on with what he was doing, and it takes him when it is.
func _on_its_way() -> void:
	var at := Vector3(0, 0, -1.6)
	await fresh(at)
	var near := add_foe(at + Vector3(1.05, 0, -0.5))
	await give_with(&"metal_rod", [&"SLAM"])
	var sent := {"at": 0, "delay": 0, "took": 0}
	var note := func(e: HitEvent) -> void:
		if e.victim == near:
			sent["at"] = now()
			sent["delay"] = e.delay
	Events.hit_landed.connect(note)
	var was := [near.global_position]
	var stood := [0]
	watch(func() -> void:
		if sent["at"] > 0 and now() > sent["at"] and sent["took"] == 0:
			if near._pending == null:
				sent["took"] = now() - sent["at"]
			else:
				stood[0] += int(near.global_position.distance_to(was[0]) < 0.005)
		was[0] = near.global_position
		near._flat = Vector3(0, 0, -1.4))      # walking
	await hard()
	await frame(40)
	unwatch()
	Events.hit_landed.disconnect(note)
	ok(sent["delay"] > 2 and absi(sent["took"] - sent["delay"]) <= 1, "bølgen er %d ticks om at nå ham, skal være %d" % [sent["took"], sent["delay"]])
	ok(stood[0] == 0, "han står stille i %d ticks, før bølgen når ham" % stood[0])


## Struck at the floor with nobody there, it still sends him who stands close by.
func _nobody_there() -> void:
	for id: StringName in [&"metal_rod", &"office_chair"]:
		await fresh(Vector3(0, 0, -3.1 if id == &"metal_rod" else -2.4))      # past where it reaches, inside the wave
		var o := room.opponent
		var h := await give_with(id, [&"SLAM", &"ROLL"])
		from_now()
		var from := o.global_position
		room.player.intent.attack = true
		var low := INF
		for i in 80:
			await frame()
			room.player.intent.attack = not room.player.runner.heavy and i < 40
			for c in h.shapes:
				low = minf(low, (h.global_transform * c.transform * c.shape.get_debug_mesh().get_aabb()).position.y)
		ok(low < 0.25, "%s nåede ikke ned i gulvet (%.2f m)" % [id, low])
		ok(seen(&"SLAM") == 1, "%s i gulvet: %d trykbølger" % [id, seen(&"SLAM")])
		ok(o.is_down() or o.body_at().distance_to(from) > 0.25, "%s i gulvet: han blev stående (%.2f m)" % [id, o.body_at().distance_to(from)])
		ok(is_zero_approx(o.taken_ns), "%s i gulvet ramte ham selv" % id)
	ok(room.player.doing == Player.Do.FREE, "han kom ikke op igen efter slaget i gulvet")


## Swung flat at somebody who is no longer there it never gets to the floor: no wave, though he stands within reach of one.
func _past_him() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var o := room.opponent
	await give_with(&"metal_rod", [&"SLAM", &"STUN"])
	from_now()
	room.player.intent.attack = true
	for i in 60:
		await frame()
		room.player.intent.attack = not room.player.runner.heavy
		if room.player.runner.swinging():
			break
	o.global_position += (o.global_position - room.player.global_position).slide(Vector3.UP).normalized() * 1.1
	await frame(3)
	var from := o.body_at()
	await frame(40)
	ok(room.player.doing == Player.Do.FREE and is_zero_approx(o.taken_ns), "slaget forbi ham ramte ham")
	ok(seen(&"SLAM") == 0, "slaget forbi ham gav %d trykbølger" % seen(&"SLAM"))
	ok(o.body_at().distance_to(from) < 0.1, "slaget forbi ham flyttede ham %.2f m" % o.body_at().distance_to(from))


## The ring is at his feet when the middle of him is a little further off, and then it has him.
func _at_his_feet() -> void:
	await fresh(Vector3(0, 0, -5.0))
	var h := await give_with(&"metal_rod", [&"SLAM", &"STUN"])
	for c: Array in [[1.6, true], [1.95, false]]:
		var mid := START + Vector3(3.0, 0, 0)
		var o := add_foe(Vector3(3.0, 0, -c[0]))
		await frame(20)
		var from := o.body_at()
		h.get_trait(&"SLAM").call("_wave", mid, room.player)
		await frame(40)
		ok((o.body.guard == 0.0) == c[1], "%.2f m fra midten: han er %s" % [c[0], "straks i parade igen" if c[1] else "ude af paraden"])
		var went := (o.body_at() - from).slide(Vector3.UP).length()
		ok((went > 0.2) == c[1], "%.2f m fra midten flyttede bølgen ham %.2f m" % [c[0], went])
		o.queue_free()
		await frame()


func _throw() -> void:
	await fresh(Vector3(0, 0, -3.5))
	var hit_one := room.opponent
	var near := add_foe(Vector3(0.9, 0, -3.9))
	var h := await give_with(&"chair_back", [&"SLAM", &"STUN"])
	from_now()
	var from := near.global_position
	await tap("grab")
	await frame(110)
	ok(hit_one.taken_ns > 0.0, "kastet ramte ikke")
	ok(seen(&"SLAM") == 1, "kast: %d trykbølger, også når den falder til jorden bagefter" % seen(&"SLAM"))
	ok(near.body_at().distance_to(from) > 0.25, "kast: ham ved siden af blev stående")
	ok(is_instance_valid(h) and h.hp == h.def.durability_hits - 1, "kastet kostede ikke ét slag")
	# and the next flight has a wave of its own
	h.launch(Vector3(0, 3.0, 3.0), room.player)
	await frame(80)
	ok(seen(&"SLAM") == 2, "sparket videre: %d trykbølger i alt, skal være 2" % seen(&"SLAM"))


## Thrown at nobody it comes down on the floor, and there the wave starts.
func _lands() -> void:
	await fresh()
	var h := await give_with(&"chair_back", [&"SLAM", &"STUN"])
	h.def.throw_speed_ms = 5.0
	var where: Array[Vector3] = []
	var note := func(_p: Node3D, id: StringName, at: Vector3) -> void:
		if id == &"SLAM":
			where.append(at)
	Events.trait_fired.connect(note)
	await tap("grab")
	await frame(100)
	Events.trait_fired.disconnect(note)
	ok(where.size() == 1, "landede: %d trykbølger" % where.size())
	ok(not where.is_empty() and is_zero_approx(where[0].y) and where[0].z < START.z - 1.0, "bølgen kom ikke, hvor den landede")


## Stopped by a wall it comes down softly or slides down it: the wave comes all the same.
func _off_the_wall() -> void:
	for what: Array in [[&"chair_back", -2.0], [&"office_chair", -4.0]]:
		await fresh()
		room.player.global_position = Vector3(0, 0, what[1])
		var h := await give_with(what[0], [&"SLAM", &"STUN"])
		from_now()
		await tap("grab")
		await frame(120)
		ok(seen(&"SLAM") == 1, "%s i væggen: %d trykbølger" % [what[0], seen(&"SLAM")])
		h.freeze = true
		h.global_position = Vector3(0, 0.4, 1)
		h.freeze = false
		h.launch(Vector3(0.7, 0, 0), room.player)      # rolled away it hits nothing
		await frame(60)
		ok(seen(&"SLAM") == 1, "%s puffet til bagefter: %d trykbølger i alt" % [what[0], seen(&"SLAM")])


## Who threw it has been cleared away before it lands.
func _thrower_gone() -> void:
	await fresh(Vector3(0, 0, -5.0))
	var h := put_with(&"chair_back", [&"SLAM", &"SHATTER"], START + Vector3(0, 2.0, 0), 1)
	from_now()
	h.launch(Vector3(0, 0, 5), room.opponent)
	room.opponent.queue_free()
	await frame(90)
	ok(seen(&"SLAM") == 1 and (not is_instance_valid(h) or h.state == Defs.PropState.BROKEN), "kasteren er væk: %d trykbølger" % seen(&"SLAM"))


## A blow that never got to its wave (the thing left his hand on the way) does not put the next one there.
func _where_it_is_now() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var o := room.opponent
	o.max_ns = 9999.0
	var h := await give_with(&"potted_plant", [&"HOOD", &"SLAM"])
	await hard()
	var was := o.global_position
	h.get_node("Attached").call("let_go")
	await frame(90)
	room.player._hold(h)
	o.global_position = was + Vector3(0, 0, -2.5)
	await frame(60)
	var at: Array[Vector3] = []
	var note := func(_p: Node3D, id: StringName, mid: Vector3) -> void:
		if id == &"SLAM":
			at.append(mid)
	Events.trait_fired.connect(note)
	await tap("grab")
	await frame(60)
	Events.trait_fired.disconnect(note)
	ok(at.size() == 1 and at[0].distance_to(o.global_position) < 1.0, "bølgen gik ud fra det forrige slag")


## What goes to pieces on him has sent the wave before that.
func _breaks() -> void:
	await fresh(Vector3(0, 0, -3.5))
	var near := add_foe(Vector3(0.9, 0, -3.9))
	var h := await give_with(&"potted_plant", [&"SLAM", &"SHATTER"], 1)
	from_now()
	var from := near.global_position
	await tap("grab")
	await frame(90)
	ok(not is_instance_valid(h) or h.state == Defs.PropState.BROKEN, "den holdt")
	ok(seen(&"SLAM") == 1 and near.body_at().distance_to(from) > 0.25, "gik i stykker: %d trykbølger" % seen(&"SLAM"))


func _restart() -> void:
	await fresh(Vector3(0, 0, -1.6))
	await give_with(&"metal_rod", [&"SLAM", &"STUN"])
	from_now()
	room.player.intent.attack = true
	for i in 60:
		await frame()
		room.player.intent.attack = not room.player.runner.heavy
		if seen(&"SLAM") > 0:
			break
	room.restart()
	await frame(30)
	ok(room.player.held == null and tree.get_nodes_in_group("actors").size() == 1, "rummet kom ikke i gang igen")
