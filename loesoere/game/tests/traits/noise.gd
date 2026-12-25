extends TestCase
## Everybody within six metres turns to it and forgets the rest for two seconds; the player does not.

func run() -> void:
	await _thrown()
	await _struck()
	await _in_the_air()
	await _his_own()


func _thrown() -> void:
	await fresh()
	var near := add_foe(Vector3(-3.2, 0, -2.8))          # well within hearing of where it lands
	var far := add_foe(Vector3(6.2, 0, 2.5))
	near.passive = false
	near._cool = 0
	await give_with(&"plant_stem", [&"NOISE", &"BLIND"])
	var swung := [0]
	var note := func(a: Node3D, _h: bool) -> void: swung[0] += int(a == near)
	from_now()
	room.player.intent.aim = Vector3(-1.0, 0, -0.1).normalized()
	await tap("grab")
	for i in 80:
		await frame()
		if seen(&"NOISE") > 0:
			break
	Events.swing_started.connect(note)
	var at := near.look_to
	ok(near.look_s > 1.9 and far.look_s <= 0.0, "de forkerte hører den (%.1f s, %.1f s)" % [near.look_s, far.look_s])
	ok(room.player.look_s <= 0.0, "spilleren ser også derhen")
	await frame(40)
	var to := (at - near.global_position).slide(Vector3.UP).normalized()
	ok(near.facing().dot(to) > 0.9, "han ser ikke derhen")
	await frame(70)
	ok(swung[0] == 0, "han slår, mens han ser derhen")
	await frame(30)
	ok(near.look_s <= 0.0, "han ser derhen for evigt")
	await frame(90)
	ok(near.facing().dot((room.player.global_position - near.global_position).normalized()) > 0.9, "han vendte sig ikke mod spilleren igen")
	ok(seen(&"NOISE") == 1, "ét kast larmede %d gange" % seen(&"NOISE"))
	Events.swing_started.disconnect(note)


## A sweep that hits two is one noise.
func _struck() -> void:
	await fresh(Vector3(-0.35, 0, -1.4))
	var b := add_foe(Vector3(0.45, 0, -1.4))
	var c := add_foe(Vector3(3.0, 0, -2.0))
	await give_with(&"metal_rod", [&"SWEEP", &"NOISE"])
	from_now()
	await tap("attack")
	await frame(50)
	ok(seen(&"NOISE") == 0, "et let slag larmer")
	await hard()
	await frame(30)
	ok(seen(&"SWEEP") >= 2 and seen(&"NOISE") == 1, "ét slag mod to larmede %d gange" % seen(&"NOISE"))
	ok(c.look_s > 0.0 and b.look_s > 0.0, "de andre hørte det ikke")


## Broken by it, and the room started again meanwhile.
func _in_the_air() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var p := await give_with(&"plant_stem", [&"NOISE"], 1)
	from_now()
	await tap("grab")
	await frame(40)
	ok(not is_instance_valid(p) and seen(&"NOISE") == 1 and room.opponent.look_s > 0.0, "den, der gik i stykker, larmede ikke")
	room.restart()
	await frame(150)
	ok(tree.get_nodes_in_group("opponents").all(func(o: Opponent) -> bool: return o.look_s <= 0.0), "larmen overlevede genstarten")


## An opponent who strikes with it is not startled by himself.
func _his_own() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var o := room.opponent
	var b := add_foe(Vector3(2.0, 0, -2.0))
	var p := put_with(&"plant_stem", [&"NOISE"], o.global_position + Vector3(0, 1.0, 0.4))
	await frame()
	o.held = p
	o.body.prop = p
	p.take(o)
	await frame(10)
	from_now()
	o._begin(AttackLib.get_attack(&"foe_swing"))
	o.runner.heavy = true
	await frame(40)
	ok(seen(&"NOISE") == 1 and b.look_s > 0.0, "modstanderens slag larmer ikke")
	ok(o.look_s <= 0.0, "han vender sig efter sin egen larm")
