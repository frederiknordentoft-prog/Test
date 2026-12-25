extends TestCase
## The heavy blow hits everybody it passes; the light one only the first.

var _hit: Array[Node3D] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	for id: StringName in [&"office_chair", &"metal_rod"]:
		await _round(id, [&"SPIN"], true)
		await _round(id, [&"SPIN"], false)
		await _round(id, [&"PIN"], true)
	await _round(&"office_chair", [&"SPIN", &"STUN"], true)
	await _thrown()
	await _breaks()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_hit.append(e.victim)


func _three() -> void:
	await fresh()
	for a: float in [-0.6, 0.0, 0.6]:
		var o := add_foe(Vector3(0, 0, -1.2).rotated(Vector3.UP, a))
		o.max_ns = 9999.0
	await frame(12)


func _round(id: StringName, traits: Array[StringName], heavy: bool) -> void:
	await _three()
	var pr := await give_with(id, traits)
	from_now()
	_hit.clear()
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(60)
	var all := heavy and &"SPIN" in traits
	var what := "%s %s, %s" % [id, "hårdt" if heavy else "let", traits]
	ok(_hit.size() == (3 if all else 1), "%s: ramte %d, skal være %d" % [what, _hit.size(), 3 if all else 1])
	ok(pr.hp == 8, "%s: slidt %d af ét slag" % [what, 9 - pr.hp])
	if all:
		ok(seen(&"SPIN") == 3, "%s: virkede %d gange på 3 ramte" % [what, seen(&"SPIN")])
	if &"STUN" in traits:
		ok(seen(&"STUN") == 3, "STUN tog kun %d af 3" % seen(&"STUN"))


func _thrown() -> void:
	await _three()
	await give_with(&"office_chair", [&"SPIN"])
	from_now()
	await tap("grab")
	await frame(60)
	ok(seen(&"SPIN") == 0, "et kast virkede som et slag rundt")


func _breaks() -> void:
	await _three()
	await give_with(&"office_chair", [&"SPIN"], 1)
	_hit.clear()
	await hard()
	await frame(60)
	ok(_hit.size() == 3 and room.player.held != null and room.player.held.def.id == &"chair_base", "det sidste slag ramte %d, og resten er ikke i hånden" % _hit.size())


func _restart() -> void:
	await _three()
	await give_with(&"office_chair", [&"SPIN"])
	from_now()
	await hard()
	for i in 60:
		if seen(&"SPIN") > 0:
			break
		await frame()
	await frame(2)
	room.restart()
	await frame(40)
	ok(room.player.held == null and seen(&"SPIN") == 3, "genstart midt i slaget: virkede %d gange" % seen(&"SPIN"))
