extends TestCase
## Held up it takes what comes from the front, a fist or a thing in flight, and wears out instead of him.

func run() -> void:
	await _fist(Vector3(0, 0, -1.2), true)
	await _fist(Vector3(0, 0, 1.2), false)
	await _thrown(Vector3(0, 0, -4.0), [&"SHIELD"], true)
	await _thrown(Vector3(0, 0, 3.0), [&"SHIELD"], false)
	await _thrown(Vector3(0, 0, -4.0), [&"FAST"], false)
	await _through()
	await _worn_out()


func _fist(from: Vector3, stops: bool) -> void:
	await fresh(from)
	var s := await give_with(&"chair_back", [&"SHIELD", &"STUN"], 3)
	from_now()
	hit(room.player, room.opponent, 40.0, -from)
	await frame(12)
	var what := "forfra" if stops else "bagfra"
	ok((room.player.taken_ns == 0.0) == stops, "et slag %s gav %.0f N·s" % [what, room.player.taken_ns])
	ok(s.hp == (2 if stops else 3) and seen(&"SHIELD") == int(stops), "et slag %s kostede skjoldet %d, udløst %d gange" % [what, 3 - s.hp, seen(&"SHIELD")])
	if stops:
		await tap("attack")
		await frame(12)
		hit(room.player, room.opponent, 40.0, -from)
		await frame(2)


## A chair leg from one at `from`. The things on it that do something to people stay out of it too.
func _thrown(from: Vector3, traits: Array[StringName], stops: bool) -> void:
	await fresh(from)
	var s := await give_with(&"chair_back", traits, 3)
	var p := put_with(&"plant_stem", [&"DISARM"], START + from * 0.75 + Vector3.UP * 1.3)
	from_now()
	p.let_go(-from.normalized() * 9.0 + Vector3.UP * 1.2, Vector3.ZERO, true)
	p.instigator = room.opponent
	await frame(50)
	var what := "%s mod %s" % ["forfra" if from.z < 0.0 else "bagfra", traits[0]]
	ok((room.player.taken_ns == 0.0) == stops, "kast %s gav %.0f N·s" % [what, room.player.taken_ns])
	ok(s.hp == (2 if stops else 3) and seen(&"SHIELD") == int(stops), "kast %s kostede %d slag, udløst %d gange" % [what, 3 - s.hp, seen(&"SHIELD")])
	ok((room.player.held == s) == stops, "kast %s: han %s" % [what, "tabte skjoldet" if stops else "beholdt det, han fik slået af hænde"])


## Not while he strikes with it himself.
func _through() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give_with(&"chair_back", [&"SHIELD"], 3)
	room.player.intent.attack = true
	await frame(3)
	room.player.intent.attack = false
	hit(room.player, room.opponent, 30.0, Vector3.BACK)
	await frame(4)
	ok(room.player.taken_ns > 0.0, "skjoldet stopper også, mens han slår med det")


func _worn_out() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var s := await give_with(&"office_chair", [&"SHIELD"], 1)
	hit(room.player, room.opponent, 40.0, Vector3.BACK)
	await frame(20)
	ok(not is_instance_valid(s) and room.player.taken_ns == 0.0, "det opbrugte skjold gik ikke i stykker foran ham")
	ok(room.player.held != null, "han har ikke resten i hånden")
