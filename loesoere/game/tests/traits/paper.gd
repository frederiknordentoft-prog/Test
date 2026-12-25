extends TestCase
## PAPER: four seconds of paper; the ones who come running after him slip in it, and he does not.

const SHEETS := FloorPatch.Kind.SHEETS


func run() -> void:
	await _shows("attack", Vector3(0, 0, -1.4), 9)
	await _shows("grab", Vector3(0, 0, -3.6), 9)
	await _shows("grab", Vector3(0, 0, -3.6), 1)
	await _shows("grab", Vector3.INF, 9)
	await _every_blow()
	await _held_back()
	await _restarted_by_it()
	await _trips()
	await _with_glass()


func _shows(button: String, foe: Vector3, lasts: int) -> void:
	var how := "%s, mål %s, holder %d" % [button, foe, lasts]
	await fresh(foe)
	await give_with(&"potted_plant", [&"PAPER"], lasts)
	var at := room.opponent.global_position if room.opponent else Vector3.INF
	from_now()
	await tap(button)
	var fell := false
	var first := 0
	var last := 0
	for i in 400:
		await frame()
		fell = fell or room.opponent != null and room.opponent.is_down()
		if not patches(SHEETS).is_empty():
			if first == 0:
				first = i
				ok(at == Vector3.INF or patches(SHEETS)[0].near(at), "%s: papiret ligger ikke ved offeret" % how)
			last = i
	ok(button != "attack" or not fell, "%s: et let slag væltede ham i papiret" % how)
	ok(seen(&"PAPER") == 1, "%s: trækket viste sig %d gange" % [how, seen(&"PAPER")])
	ok(absi(last - first - 240) < 5, "%s: papiret lå der i %d ticks, skal være 4 s" % [how, last - first])


## Quick blows one after the other each let some go.
func _every_blow() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give_with(&"potted_plant", [&"PAPER", &"FAST"])
	from_now()
	for i in 3:
		await tap("attack")
		await frame(26)
	fact("tre hurtige slag: papir %d gange, FAST %d" % [seen(&"PAPER"), seen(&"FAST")])
	ok(seen(&"PAPER") == seen(&"FAST") and seen(&"PAPER") >= 2, "papir %d gange i %d slag" % [seen(&"PAPER"), seen(&"FAST")])


## The longest hit stop there is, and then it goes to pieces: still the same blow.
func _held_back() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"office_chair", [&"PAPER"], 1)
	from_now()
	room.player.intent.attack = true
	await frame(62)
	room.player.intent.attack = false
	await frame(80)
	ok(room.player.held == null or room.player.held.def.id != &"office_chair", "ladet slag: stolen holdt")
	ok(seen(&"PAPER") == 1, "ladet slag, der knækker den: papir %d gange" % seen(&"PAPER"))


## The room begins again in the very tick it lands.
func _restarted_by_it() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"PAPER"])
	Events.trait_fired.connect(func(_p: Node3D, _id: StringName, _at: Vector3) -> void: room.restart(), CONNECT_ONE_SHOT)
	await tap("grab")
	await frame(60)
	ok(patches(SHEETS).is_empty() and room.player.held == null, "papiret kom med over i det nye rum")


func _trips() -> void:
	await fresh()
	await give_with(&"potted_plant", [&"PAPER"])
	await tap("grab")
	await frame(45)
	if not ok(patches(SHEETS).size() == 1, "der ligger %d gange papir" % patches(SHEETS).size()):
		return
	var at := patches(SHEETS)[0].global_position
	var o := add_foe(at - START + Vector3(-2.4, 0, 0))
	var p := room.player
	p.global_position = at + Vector3(0, 0, 2.0)
	p.intent.move = Vector3.FORWARD
	var fell := false
	for i in 70:
		o._flat = Vector3(3.6, 0, 0)
		await frame()
		fell = fell or p.doing == Player.Do.SLIDE
		if o.is_down():
			break
	ok(o.tripped == 1, "han løb gennem papiret")
	ok(not fell, "spilleren snublede i sit eget papir")


func _with_glass() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"SHATTER", &"PAPER"], 1)
	from_now()
	await tap("grab")
	await frame(40)
	ok(seen(&"PAPER") == 1 and seen(&"SHATTER") == 1, "med glas: papir %d, glas %d" % [seen(&"PAPER"), seen(&"SHATTER")])
	room.restart()
	await frame(5)
	ok(patches(SHEETS).is_empty(), "papiret overlevede, at rummet begyndte forfra")
