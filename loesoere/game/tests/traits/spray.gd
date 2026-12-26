extends TestCase
## Hold: the first of it hits like a slap, and then it pushes him away. Powder and cream blind, water wets the floor.

const SPRAY := preload("res://scripts/traits/spray.gd")


func run() -> void:
	var dry := await _spray(&"fire_extinguisher", [&"SPRAY"], false)
	var air := await _spray(&"plant_stem", [&"SPRAY", &"FAST"], true)
	var wet := await _spray(&"plant_stem", [&"SPRAY", &"WET"], true)
	var cream := await _spray(&"plant_stem", [&"SPRAY", &"BLIND"], true)
	ok(dry["blind"] and cream["blind"], "pulver eller fløde blinder ikke")
	ok(not wet["blind"] and not air["blind"], "vand eller luft blinder")
	ok(wet["pools"] == 1 and air["pools"] + dry["pools"] + cream["pools"] == 0, "pytter: vand %d, de andre %d" % [wet["pools"], air["pools"] + dry["pools"] + cream["pools"]])
	ok(wet["back"] > air["back"] + 0.2, "vand skubber %.2f m, luft %.2f" % [wet["back"], air["back"]])
	for o: Dictionary in [dry, air, wet, cream]:
		ok(o["slaps"] == 1, "%s: det første slag kom %d gange" % [o["what"], o["slaps"]])
		ok(o["back"] > 0.3, "%s: han kom kun %.2f m tilbage" % [o["what"], o["back"]])
		ok(o["own"] > 0.05, "%s: den skubber ikke ham, der holder den (%.2f m)" % [o["what"], o["own"]])
		fact("%s: %.2f m tilbage, han selv %.2f" % [o["what"], o["back"], o["own"]])
	await _in_a_row()
	await _runs_dry()
	await _torn_away()


func _nozzle(p: Prop) -> void:
	var n := Marker3D.new()
	n.name = "Nozzle"
	n.position = Vector3(0, 0.1, 0.05)
	n.rotation.x = PI * 0.5
	p.add_child(n)
	p.nozzle = n


func _spray(id: StringName, traits: Array[StringName], nozzle: bool) -> Dictionary:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var p := await give_with(id, traits)
	if nozzle:
		_nozzle(p)
	var out := {"slaps": 0, "blind": false, "what": "%s %s" % [id, traits]}
	var note := func(e: HitEvent) -> void: out["slaps"] += int(e.jet and e.victim == o)
	Events.hit_landed.connect(note)
	from_now()
	var at := o.global_position
	var own := room.player.global_position
	room.player.intent.attack = true
	for i in 70:
		await frame()
		out["blind"] = out["blind"] or o.blind_s > 0.0
	out["own"] = room.player.global_position.z - own.z
	out["back"] = at.z - o.global_position.z
	room.player.intent.attack = false
	await frame(30)
	Events.hit_landed.disconnect(note)
	ok(seen(&"SPRAY") > 0 and room.player.doing == Player.Do.FREE and room.player.held == p, "%s: han kommer ikke ud af det igen" % out["what"])
	out["pools"] = tree.get_nodes_in_group("patches").size()
	return out


## Short presses in a row hit him no more than one long one, whatever comes out; left alone for a while he feels it again.
func _in_a_row() -> void:
	for other: StringName in [&"PAPER", &"WET", &"BLIND"]:
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		o.max_ns = INF
		var p := await give_with(&"plant_stem", [&"SPRAY", other])
		_nozzle(p)
		var out := {"slaps": 0}
		var note := func(e: HitEvent) -> void: out["slaps"] += int(e.jet and e.victim == o)
		Events.hit_landed.connect(note)
		for i in 4:
			await tap("attack", 22)
			await frame(8)
			room.player.global_position = o.global_position + Vector3(0, 0, 2.0)
		ok(out["slaps"] == 1, "%s: fire korte tryk i træk ramte %d gange, skal være 1" % [other, out["slaps"]])
		await frame(roundi(SPRAY.BLIND_S * 60.0) + 10)
		room.player.global_position = o.global_position + Vector3(0, 0, 2.0)
		await tap("attack", 22)
		await frame(8)
		ok(out["slaps"] == 2, "%s: efter en pause ramte det %d gange i alt, skal være 2" % [other, out["slaps"]])
		Events.hit_landed.disconnect(note)


func _runs_dry() -> void:
	await fresh()
	var p := await give_with(&"plant_stem", [&"SPRAY"])
	_nozzle(p)
	room.player.intent.attack = true
	var ticks := 0
	for i in 260:
		await frame()
		ticks += int(room.player._push != Vector3.ZERO or room.player._sprayed != Vector3.ZERO)
	room.player.intent.attack = false
	ok(absi(ticks - 180) < 12, "den sprøjtede i %d ticks, skal være 3 s" % ticks)
	from_now()
	await hard()
	await frame(20)
	ok(seen(&"SPRAY") == 0, "tom sprøjter den endnu")


## Out of his hands, and the room started again, in the middle of it.
func _torn_away() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var p := await give_with(&"plant_stem", [&"SPRAY", &"WET"])
	_nozzle(p)
	room.player.intent.attack = true
	await frame(30)
	hit(room.player, room.opponent, 60.0, Vector3.BACK)
	room.player.drop_item()
	await frame(20)
	ok(room.player.doing != Player.Do.SPRAY, "han sprøjter uden noget i hånden")
	room.player.intent.attack = false
	await frame(20)
	room.player._hold(p)
	await frame(5)
	room.player.intent.attack = true
	await frame(30)
	room.restart()
	await frame(20)
