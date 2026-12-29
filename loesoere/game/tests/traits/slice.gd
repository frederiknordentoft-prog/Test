extends TestCase
## Everybody in the arc is cut by one blow, whatever stands by the row goes for as long as it is on its way, and it shows where it went.

var _hit: Array[Node3D] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	for heavy: bool in [false, true]:
		await _through(heavy)
	await _goes_on()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_hit.append(e.victim)


func _through(heavy: bool) -> void:
	await fresh()
	for x: float in [-0.75, 0.75]:
		add_foe(Vector3(x, 0, -1.6)).max_ns = 9999.0
	await frame(12)
	var pr := await give_with(&"metal_rod", [&"SLICE"])
	from_now()
	_hit.clear()
	var bands := [0]
	watch(func() -> void: bands[0] = maxi(bands[0], tree.get_nodes_in_group("trails").size()))
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(70)
	unwatch()
	var name_ := "hårdt" if heavy else "let"
	ok(_hit.size() == 2 and seen(&"SLICE") == 2 and pr.hp == 8, "%s: ramte %d af 2, virkede %d gange, slidt %d" % [name_, _hit.size(), seen(&"SLICE"), 9 - pr.hp])
	ok(bands[0] == 1 and tree.get_nodes_in_group("trails").is_empty(), "%s: %d bånd i luften, %d bagefter" % [name_, bands[0], tree.get_nodes_in_group("trails").size()])


## Three heaps so far round that the blow has landed when it gets to the last one: it goes on through that too, and only once through each place.
func _goes_on() -> void:
	var took := {}
	for id: StringName in [&"SWEEP", &"SLICE"]:
		await fresh()
		var g := Goods.new()
		room.add_child(g)
		Goods.one = g
		for a: float in [-50.0, 0.0, 50.0]:
			var at := START + Vector3.FORWARD.rotated(Vector3.UP, deg_to_rad(a)) * 1.35
			g.rows(&"aeske", at + Vector3.UP * 0.55, 3, 3, 3)
		g.show_all()
		await frame(3)
		await give_with(&"metal_rod", [id])
		var events := [0]
		var count := func(_e: HitEvent, _at: Array[Vector3]) -> void: events[0] += 1
		Events.goods_struck.connect(count)
		await hard()
		await frame(60)
		Events.goods_struck.disconnect(count)
		took[id] = g.count() - g.left()
		ok(events[0] <= 10, "%s: ét slag ramte varerne %d gange" % [id, events[0]])
	fact("tre stabler i en bue: %d varer, med SWEEP %d" % [took[&"SLICE"], took[&"SWEEP"]])
	ok(took[&"SLICE"] >= took[&"SWEEP"] * 1.4, "tog %d varer i buen, SWEEP %d" % [took[&"SLICE"], took[&"SWEEP"]])


func _restart() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"SLICE"])
	await tap("attack")
	await frame(12)
	room.restart()
	await frame(40)
	ok(room.player.held == null and tree.get_nodes_in_group("trails").is_empty(), "genstart midt i slaget: båndet hænger der endnu")
