extends TestCase
## Held down it runs and bites: into the arm, the leg or the head he points at, into things and into the shop. A quick press only strikes.

const SAW := preload("res://scripts/traits/saw.gd")
var _bites: Array[HitEvent] = []
var _fixed: Array[HitEvent] = []
var _id := &"chainsaw"


func run() -> void:
	Events.hit_landed.connect(_note)
	Events.fixed_struck.connect(_note_fixed)
	var ids := PropRegistry.ids().filter(func(i: StringName) -> bool: return PropRegistry.get_def(i).traits.has(&"SAW"))
	ok(ids.size() >= 1, "intet har motor")
	for i: StringName in ids:
		_id = i
		await _tapped()
		await _through_him()
		for zone: int in [1, -1]:
			await _where_he_aims(zone)
		await _walks()
		await _things()
		await _the_shop()
		await _runs_dry()
	_id = &"chainsaw"
	await _he_cannot_strike()
	await _on_the_floor()
	await _nobody_there()
	await _in_their_hands()
	Events.hit_landed.disconnect(_note)
	Events.fixed_struck.disconnect(_note_fixed)


func _note(e: HitEvent) -> void:
	if e.prop and (e.prop as Prop).def.id == _id:
		_bites.append(e)


func _note_fixed(e: HitEvent) -> void:
	_fixed.append(e)


func _trait() -> SAW:
	return room.player.held.get_trait(&"SAW") as SAW


## A quick press is a blow like any other, and it does not run by itself.
func _tapped() -> void:
	await fresh(Vector3(0, 0, -1.35))
	await give(_id)
	_bites.clear()
	await tap("attack")
	await frame(60)
	ok(_bites.size() == 1 and not _bites[0].grinds, "%s: et kort tryk giver %d træf, ikke ét slag" % [_id, _bites.size()])
	ok(_trait().left == SAW.LASTS_S, "%s: et kort tryk bruger af tanken" % _id)


func _through_him() -> void:
	await fresh(Vector3(0, 0, -1.35))
	await give(_id)
	_bites.clear()
	var o := room.opponent
	var from := now()
	var shakes := {"way": 0.0, "turns": 0, "last": 0.0}
	watch(func() -> void:
		if o.is_down() or _bites.is_empty():
			return
		var v := (o.ragdoll.bones["Head"] as PhysicalBone3D).linear_velocity.x
		if absf(v) > 0.15 and signf(v) != shakes["way"]:
			shakes["way"] = signf(v)
			shakes["turns"] += 1)
	room.player.intent.attack = true
	while not o.dead and now() - from < 200:
		await frame()
	var ticks := now() - from
	room.player.intent.attack = false
	ok(o.dead and ticks < 150, "%s: kontormanden er ikke ude efter %d ticks" % [_id, ticks])
	ok(_bites.size() >= 8, "%s: kun %d bid" % [_id, _bites.size()])
	if _bites.is_empty():
		return
	ok(_bites.all(func(e: HitEvent) -> bool: return e.grinds and e.bone != &"" and o.ragdoll.bones.has(String(e.bone)) and e.blow_ns() > 5.0 and e.point.distance_to(e.victim.global_position) < 2.2),
		"%s: et bid siger ikke, hvilken knogle det sidder i, eller hvor hårdt det er" % _id)
	var same := {}
	for e in _bites:
		same[e.bone] = int(same.get(e.bone, 0)) + 1
	ok((same.values().max() as int) >= 5, "%s: den springer fra knogle til knogle: %s" % [_id, same])
	ok(shakes["turns"] >= 4, "%s: han ryster ikke (hovedet vender %d gange)" % [_id, shakes["turns"]])
	fact("%s: kontormanden ude på %d ticks med %d bid à %.0f, i %s" % [_id, ticks, _bites.size(), _bites[0].harm_ns(), same])


func _where_he_aims(zone: int) -> void:
	await fresh(Vector3(0, 0, -1.3))
	await give(_id)
	_bites.clear()
	room.player.intent.zone = zone
	room.player.intent.attack = true
	await frame(60)
	room.player.intent.attack = false
	var want: Array = [&"Head", &"Neck", &"UpperChest"] if zone > 0 else Opponent.LOW
	var right := _bites.filter(func(e: HitEvent) -> bool: return e.bone in want).size()
	ok(_bites.size() > 3 and right >= _bites.size() * 0.7, "%s: sigtet på %s sidder %d af %d bid der" % [_id, "hovedet" if zone > 0 else "benene", right, _bites.size()])


## He walks and turns with it, but slower than without.
func _walks() -> void:
	var fast := []
	for saws: bool in [false, true]:
		await fresh()
		await give(_id)
		room.player.intent.attack = saws
		await frame(20)
		room.player.intent.move = Vector3.RIGHT
		room.player.intent.aim = Vector3.RIGHT
		await frame(40)
		fast.append(room.player.velocity.length())
		if saws:
			ok(room.player.facing().dot(Vector3.RIGHT) > 0.9, "%s: han kan ikke vende sig, mens den kører" % _id)
	ok(fast[1] > 1.0 and fast[1] < fast[0] * 0.75, "%s: han går %.1f m/s med den i gang og %.1f uden" % [_id, fast[1], fast[0]])


func _things() -> void:
	for id: StringName in [&"filing_cabinet", &"coffee_table"]:
		await fresh()
		await give(_id)
		var pr := room.put(id, START + Vector3(0, 0, -3.0))
		var b := pr.bounds()
		pr.position = START + Vector3(-b.get_center().x, 0.01 - b.position.y, -0.75 - b.end.z)
		await frame(4)
		var at := pr.global_position
		var from := now()
		var way := 0.0
		ImpactFx.chips_flown = 0
		room.player.intent.attack = true
		while is_instance_valid(pr) and pr.state != Defs.PropState.BROKEN and now() - from < 240:
			way = maxf(way, pr.global_position.distance_to(at))
			await frame()
		var ticks := now() - from
		room.player.intent.attack = false
		ok(ticks < 150, "%s: %s holder i %d ticks" % [_id, id, ticks])
		ok(way < 0.5, "%s: %s flytter sig %.1f m i stedet for at blive savet over" % [_id, id, way])
		ok(ImpactFx.chips_flown > 40, "%s: der flyver intet af %s" % [_id, id])
		fact("%s: %s i stykker på %d ticks" % [_id, id, ticks])


func _the_shop() -> void:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(4)
	var s := room as Storeroom
	var p := room.player
	await give(_id)
	var at := StockPlan.BOTTLES
	p.global_position = Vector3(at.get_center().x, 0, at.end.y + 0.55)
	p.yaw = PI
	p.intent.aim = Vector3.FORWARD
	await frame(6)
	_fixed.clear()
	p.intent.attack = true
	p.intent.move = Vector3.FORWARD
	await frame(100)
	p.intent.attack = false
	var gone := s.goods.count() - s.goods.left()
	ok(gone >= 20 and _fixed.size() >= 2, "%s: på 100 ticks tog den %d flasker og %d bid af trappen under dem" % [_id, gone, _fixed.size()])
	fact("%s: %d flasker og %d bid i træ på 100 ticks" % [_id, gone, _fixed.size()])


## Then it is a thing to strike with, light and hard.
func _runs_dry() -> void:
	await fresh(Vector3(0, 0, -1.35))
	await give(_id)
	_trait().left = 0.4
	room.opponent.max_ns = 1e6
	room.player.intent.attack = true
	await frame(60)
	room.player.intent.attack = false
	await frame(20)
	ok(not _trait().can_hold() and room.player.doing == Player.Do.FREE, "%s: den kører endnu, da tanken er tom" % _id)
	_bites.clear()
	await hard()
	await frame(60)
	ok(_bites.size() == 1 and not _bites[0].grinds, "%s: tom slår den ikke hårdt (%d)" % [_id, _bites.size()])


func _he_cannot_strike() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give(_id)
	var o := room.opponent
	o.max_ns = 1e6
	room.player.intent.attack = true
	await frame(40)
	o.passive = false
	_bites.clear()
	var struck := {"n": 0}
	watch(func() -> void: struck["n"] += int(o.runner.swinging()))
	await frame(120)
	room.player.intent.attack = false
	ok(_bites.size() > 10 and struck["n"] == 0, "han slår igen med saven i sig (%d bid)" % _bites.size())


func _on_the_floor() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give(_id)
	var o := room.opponent
	o.max_ns = 1e6
	hit(o, room.player, 120.0, Vector3.FORWARD)
	await frame(70)
	if not o.is_down():
		return
	room.player.global_position = Vector3(o.hips().x, 0, o.hips().z + 0.9)
	_bites.clear()
	room.player.intent.attack = true
	await frame(50)
	room.player.intent.attack = false
	ok(_bites.size() >= 3, "han når ikke ned til en, der ligger (%d bid)" % _bites.size())


func _nobody_there() -> void:
	await fresh()
	var pr := await give(_id)
	_bites.clear()
	room.player.intent.attack = true
	await frame(60)
	ok(_bites.is_empty() and pr.get_node("Motor") != null and _trait().motor.on >= 1.0, "alene i rummet kører den ikke, som den skal")
	room.player.intent.attack = false
	room.player.drop_item()
	await frame(60)
	ok(not (pr.get_trait(&"SAW") as SAW).motor._runs, "motoren går endnu, et sekund efter at han slap den")


## An opponent only strikes with it: he never runs it.
func _in_their_hands() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var o := room.opponent
	var pr := room.put(_id, START + Vector3(0, 1, -1))
	await frame()
	ScenarioRun.arm(o, pr)
	o.passive = false
	room.player.max_ns = 1e6
	_bites.clear()
	await frame(900)
	ok(not _bites.is_empty(), "modstanderen slår aldrig med den")
	ok(_bites.all(func(e: HitEvent) -> bool: return not e.grinds) and (pr.get_trait(&"SAW") as SAW).left == SAW.LASTS_S, "modstanderen sætter den i gang")
	ok(o.held == null or not o.runner.heavy, "han slår hårdt med den")
