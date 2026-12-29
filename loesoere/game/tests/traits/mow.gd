extends TestCase
## Shoved off it runs by itself for three to four seconds, straight on, over legs, through things and into the shop, and turns at a wall.

const MOW := preload("res://scripts/traits/mow.gd")
const ID := &"lawn_mower"
var _bites: Array[HitEvent] = []
var _fixed := 0


func run() -> void:
	Events.hit_landed.connect(_note)
	Events.fixed_struck.connect(_note_fixed)
	await _shoved()
	await _over_them()
	await _through_things()
	await _turns()
	await _him()
	await _wears()
	await _the_shop()
	Events.hit_landed.disconnect(_note)
	Events.fixed_struck.disconnect(_note_fixed)


func _note(e: HitEvent) -> void:
	if e.prop and (e.prop as Prop).def.id == ID:
		_bites.append(e)


func _note_fixed(_e: HitEvent) -> void:
	_fixed += 1


func _mower(at := Vector3(0, 0, -1.05)) -> Prop:
	var pr := room.put(ID, START + at)
	pr.position.y = pr.height * 0.5 + 0.03
	await frame(20)
	_bites.clear()
	_fixed = 0
	return pr


func _way(pr: Prop) -> Vector3:
	return pr.get_trait(&"MOW").get("way")


## By the button, from behind, on an open floor.
func _shoved() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, 4.0)
	var pr := await _mower(Vector3(0, 0, 1.95))
	ok(_way(pr) == Vector3.ZERO and pr.sleeping or pr.linear_velocity.length() < 0.05, "den kører, før nogen har rørt den")
	from_now()
	await tap("grab")
	await frame(20)
	ok(_way(pr) != Vector3.ZERO, "skubbet af sted går den ikke i gang")
	ok(seen(&"MOW") == 1, "den melder sig %d gange" % seen(&"MOW"))
	var from := now()
	var at := pr.global_position
	var aside := 0.0
	var fast := 0.0
	while _way(pr) != Vector3.ZERO and now() - from < 400:
		if now() - from < 60:
			aside = maxf(aside, absf(pr.global_position.x - at.x))
			fast = maxf(fast, pr.linear_velocity.length())
		await frame()
	var s := (now() - from + 20) / 60.0
	ok(s > 3.0 and s < 4.0, "den kører i %.1f s" % s)
	ok(aside < 0.3 and fast > 4.0, "den kører ikke ligeud og hurtigt (%.2f m til siden, %.1f m/s)" % [aside, fast])
	await frame(90)
	ok(pr.linear_velocity.length() < 0.3, "den står ikke stille bagefter (%.1f m/s)" % pr.linear_velocity.length())
	fact("kører %.1f s, %.1f m/s" % [s, fast])


func _over_them() -> void:
	await fresh(Vector3(0.05, 0, -3.4))
	var second := add_foe(Vector3(-0.05, 0, -5.0))
	var first: Opponent = tree.get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return o != second)[0]
	second.max_ns = 1e6
	first.max_ns = 1e6
	await _mower()
	await tap("grab")
	var down := {}
	for i in 200:
		await frame()
		for o: Opponent in [first, second]:
			if o.is_down():
				down[o] = true
	ok(down.size() == 2, "den tog %d af 2 ned" % down.size())
	ok(first.taken_ns > 100.0 and second.taken_ns > 60.0, "den tog kun %.0f og %.0f af dem" % [first.taken_ns, second.taken_ns])
	var low := _bites.filter(func(e: HitEvent) -> bool: return is_instance_valid(e.victim) and e.victim is Opponent)      # what it ran over of theirs is gone
	ok(not low.is_empty() and (low[0] as HitEvent).bone in Opponent.LOW and low.all(func(e: HitEvent) -> bool: return e.grinds and e.bone != &""), "det første, den tager, er ikke benene")
	fact("to mand i banen: %.0f og %.0f" % [first.taken_ns, second.taken_ns])


func _through_things() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, 4.0)
	var gone: Array[StringName] = []
	var note := func(p: Node3D, _by: Node3D) -> void: gone.append((p as Prop).def.id)
	Events.prop_broken.connect(note)
	room.put(&"office_chair", Vector3(0, 0.52, 1.2))
	room.put(&"coffee_table", Vector3(0, 0.25, -1.0))
	var pr := await _mower(Vector3(0, 0, 1.95))
	await tap("grab")
	await frame(230)
	Events.prop_broken.disconnect(note)
	ok(&"office_chair" in gone and &"coffee_table" in gone, "stol og bord i banen står endnu: %s" % [gone])
	ok(is_instance_valid(pr), "den går i stykker af én tur")


func _turns() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, -room.extent().y * 0.5 + 3.5)
	var pr := await _mower(room.player.global_position - START + Vector3(0, 0, -1.05))
	await tap("grab")
	await frame(30)
	var way := _way(pr)
	await frame(120)
	ok(_way(pr) != Vector3.ZERO and _way(pr).dot(way) < 0.5, "den bliver stående og kører mod væggen")
	ok(pr.global_position.distance_to(Vector3(0, 0, -room.extent().y * 0.5)) > 1.5, "den kommer ikke væk fra væggen")
	ok(pr.global_basis.y.y > 0.9, "den er væltet")


## He who stands in its way is knocked over and hurt, but no more than that.
func _him() -> void:
	await fresh()
	var p := room.player
	var pr := await _mower(Vector3(0, 0, -5.0))
	pr.launch(Vector3.BACK * 3.0, null)
	await frame(150)
	ok(p.taken_ns > 5.0 and p.taken_ns < 60.0, "kørt over tager han %.0f af %.0f" % [p.taken_ns, p.max_ns])


func _wears() -> void:
	await fresh()
	var pr := await _mower()
	var runs := 0
	while is_instance_valid(pr) and pr.state != Defs.PropState.BROKEN and runs < 8:
		pr.global_position = Vector3(0, pr.height * 0.5 + 0.03, 4.0)
		pr.launch(Vector3.FORWARD * 3.0, room.player)
		runs += 1
		for i in 260:
			await frame()
			if not is_instance_valid(pr) or _way(pr) == Vector3.ZERO:
				break
		await frame(30)
	ok(runs == PropRegistry.get_def(ID).durability_hits, "den holder til %d ture" % runs)


## Along the back wall of the storeroom, through what stands there.
func _the_shop() -> void:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(4)
	var s := room as Storeroom
	s.player.global_position = Vector3(-5.35, 0, 4.2)
	var pr := s.put(ID, Vector3(-5.35, 0.5, 3.0))
	await frame(10)
	var owed := s.ledger.left
	pr.launch(Vector3.FORWARD * 3.0, s.player)
	await frame(230)
	ok(_fixed >= 2 and s._fallen.size() >= 3, "kasserne på pallen står endnu (%d bid, %d væk)" % [_fixed, s._fallen.size()])
	ok(s.ledger.left < owed, "gælden falder ikke af det")
	fact("i butikken: %d stykker fast inventar, gælden faldt %d kr. på én tur" % [s._fallen.size(), owed - s.ledger.left])
