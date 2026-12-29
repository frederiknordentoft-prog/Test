extends TestCase
## Fireworks: a blow, a throw or the button lights the fuse, it warns for 0.8 s, and fourteen balls go out to all sides, or where he points.

const ID := &"fireworks"
var _at: Array[Vector3] = []
var _when: Array[int] = []
var _lit := 0
var _lit_at := 0


func run() -> void:
	Events.cracked.connect(_note)
	Events.lit.connect(_light)
	await _what_lights_it()
	await _all_round()
	await _pointed()
	await _him()
	await _sets_off()
	await _breaks()
	await _restart()
	Events.cracked.disconnect(_note)
	Events.lit.disconnect(_light)


func _note(at: Vector3) -> void:
	_at.append(at)
	_when.append(now())


func _light(_p: Vector3) -> void:
	_lit += 1
	_lit_at = now()


func _box(at: Vector3) -> Prop:
	var pr := room.put(ID, START + at)
	await frame(20)
	_lit = 0
	_at.clear()
	_when.clear()
	from_now()
	return pr


func _strike(pr: Prop) -> void:
	pr.get_trait(&"SALVO").call("_light", room.player)


func _what_lights_it() -> void:
	await fresh()
	await _box(Vector3(0, 0.13, -0.95))
	await frame(80)
	ok(_lit == 0 and seen(&"SALVO") == 0, "det går af, når ingen rører det")
	for how: String in ["blow", "struck", "throw", "hold"]:
		await fresh(Vector3(0, 0, -1.4) if how == "blow" else Vector3.INF)
		await _box(Vector3(3, 0.13, 3))
		var pr := await give(ID)
		match how:
			"blow": await tap("attack")
			"struck":
				room.player.drop_item()
				pr.free()
				await give(&"metal_rod")
				room.put(ID, START + Vector3(0, 0.13, -1.0))
				await frame(20)
				_lit = 0
				await hard()
			"throw": await tap("grab")
			"hold": await tap("attack", 20)
		var n := 0
		while n < 90 and _lit == 0:
			await frame()
			n += 1
		ok(_lit == 1, "%s: lunten blev tændt %d gange" % [how, _lit])
		if _lit == 0:
			continue
		n = 0
		while n < 90 and seen(&"SALVO") == 0:
			await frame()
			n += 1
		n = now() - _lit_at
		ok(n >= 40 and n <= 55, "%s: fra lunten til den første kugle gik der %d ticks" % [how, n])
	fact("tændt af slag, kast og hold")


## On the floor: they go to every side, up, and burst over three to four seconds.
func _all_round() -> void:
	await fresh()
	room.player.global_position = START + Vector3(0, 0, 30)
	var pr := await _box(Vector3(0, 0.13, 0))
	_strike(pr)
	var most := [0]
	watch(func() -> void: most[0] = maxi(most[0], tree.get_nodes_in_group("blasts").size()))
	await frame(330)
	unwatch()
	var sides := {}
	for at in _at:
		sides[int(fposmod(atan2(at.x - START.x, at.z - START.z), TAU) / (PI * 0.5))] = true
	ok(seen(&"SALVO") == 14 and _at.size() == 14, "%d kugler ud, %d sprang" % [seen(&"SALVO"), _at.size()])
	if not _when.is_empty():
		ok(_when[-1] - _when[0] > 150 and _when[-1] - _when[0] < 260, "det varede %.1f s" % ((_when[-1] - _when[0]) / 60.0))
	ok(sides.size() == 4, "de gik kun til %d af 4 sider" % sides.size())
	ok(_at.any(func(a: Vector3) -> bool: return a.y > 2.0) and _at.all(func(a: Vector3) -> bool: return a.y < 3.1), "de sprang i %s m" % str(_at.map(func(a: Vector3) -> float: return snappedf(a.y, 0.1))))
	ok(tree.get_nodes_in_group("blasts").is_empty() and most[0] <= 8, "%d i luften på én gang, %d bagefter" % [most[0], tree.get_nodes_in_group("blasts").size()])
	ok(is_instance_valid(pr) and not pr.get_trait(&"SALVO").can_hold(), "det er ikke brændt ud")


## Held down they go where he points, and stop going there when he lets go.
func _pointed() -> void:
	await fresh(Vector3(0, 0, -3.5))
	var o := room.opponent
	o.max_ns = 1e6
	await _box(Vector3(3, 0.13, 3))
	await give(ID)
	var on := [0]                  # near enough that it reaches him, wherever the one before has sent him
	var note := func(at: Vector3) -> void: on[0] += int(at.distance_to(o.body_at() + Vector3.UP * 0.6) < 1.5)
	Events.cracked.connect(note)
	room.player.intent.attack = true
	await frame(300)
	room.player.intent.attack = false
	Events.cracked.disconnect(note)
	ok(on[0] >= 12, "han pegede på ham, og %d af %d sprang der" % [on[0], _at.size()])
	ok(o.taken_ns > 260.0, "alle på ham: %.0f N·s" % o.taken_ns)
	ok(room.player.doing == Player.Do.FREE and room.player.taken_ns == 0.0, "han hænger i det eller ramte sig selv (%.0f)" % room.player.taken_ns)
	fact("holdt mod en kontormand: %d af 14 hos ham, %.0f N·s" % [on[0], o.taken_ns])
	await tap("attack")
	await frame(40)
	ok(room.player.held != null and seen(&"SALVO") == 14, "tomt kan der ikke slås med det")


## He is not safe from his own, but it never takes more than half of him.
func _him() -> void:
	await fresh()
	var pr := await _box(Vector3(0, 0.13, -0.6))
	_strike(pr)
	await frame(330)
	var p := room.player
	ok(p.taken_ns > 0.0 and p.taken_ns < p.max_ns * 0.5, "han stod ved siden af det: %.0f af %.0f" % [p.taken_ns, p.max_ns])
	fact("ved siden af det: %.0f af spillerens %.0f" % [p.taken_ns, p.max_ns])


## Pointed at a bottle of gas it sets that off, and that sets off the next box.
func _sets_off() -> void:
	await fresh()
	await _box(Vector3(3, 0.13, 9))
	await give(ID)
	var gas := room.put(&"gas_bottle", START + Vector3(0, 0.32, -3.6))
	room.put(ID, START + Vector3(1.0, 0.13, -4.2))
	var bang := [0]
	var count := func(_a: Vector3) -> void: bang[0] += 1
	Events.blasted.connect(count)
	await frame(20)
	for i in 400:
		room.player.intent.attack = i < 120
		room.player.intent.on = gas if is_instance_valid(gas) else null
		await frame()
	Events.blasted.disconnect(count)
	ok(bang[0] == 1, "gasflasken, han pegede på, sprang %d gange" % bang[0])
	ok(_lit == 2, "kassen ved siden af gasflasken blev ikke tændt")
	ok(tree.get_nodes_in_group("blasts").is_empty(), "noget springer endnu")


## In pieces with the fuse lit some of them go at once, and without it none.
func _breaks() -> void:
	for lit: bool in [false, true]:
		await fresh()
		var pr := await _box(Vector3(0, 0.13, -2.0))
		if lit:
			_strike(pr)
			await frame(5)
		PropBreaker.shatter(pr, Vector3.ZERO, null)
		await frame(80)
		ok(_at.size() == (5 if lit else 0), "i stykker %s: %d sprang" % ["med tændt lunte" if lit else "uden", _at.size()])


func _restart() -> void:
	await fresh()
	var pr := await _box(Vector3(0, 0.13, -2.0))
	_strike(pr)
	await frame(80)
	room.restart()
	await frame(3)
	_at.clear()
	await frame(120)
	ok(_at.is_empty() and tree.get_nodes_in_group("blasts").is_empty(), "genstart: %d sprang bagefter" % _at.size())
