extends TestCase
## Light or heavy, everybody in the arc is hit, and with weight behind it they stumble.

var _hit: Array[Node3D] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	for heavy: bool in [false, true]:
		await _arc([&"SWEEP"], heavy)
	await _arc([&"SWEEP", &"DISARM"], false)
	await _arc([&"PIN"], false)
	await _behind()
	await _thrown()
	await _breaks()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_hit.append(e.victim)


func _two() -> void:
	await fresh()
	for x: float in [-0.75, 0.75]:        # as far off, the one as the other: he steps up to the one until the rod just reaches
		var o := add_foe(Vector3(x, 0, -1.6))
		o.max_ns = 9999.0
	await frame(12)


func _arc(traits: Array[StringName], heavy: bool) -> void:
	await _two()
	var all := &"SWEEP" in traits
	var pr := await give_with(&"metal_rod", traits)
	var foes := tree.get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return not o.is_queued_for_deletion())
	if &"DISARM" in traits:
		for o: Opponent in foes:
			var h := put_with(&"pot_shard", [], o.global_position + Vector3.UP)
			o.held = h
			o.body.prop = h
			h.take(o)
	from_now()
	_hit.clear()
	if heavy:
		await hard()
	else:
		await tap("attack")
	var staggers := {}
	for i in 60:
		await frame()
		for o: Opponent in foes:
			if o.is_down() or o.ragdoll.stumbling() or o.velocity.length() > 0.8:
				staggers[o] = true
	var what := "%s %s" % ["hårdt" if heavy else "let", traits]
	ok(_hit.size() == (2 if all else 1) and pr.hp == 8, "%s: ramte %d, slidt %d" % [what, _hit.size(), 9 - pr.hp])
	if all:
		ok(seen(&"SWEEP") == 2, "%s: virkede %d gange på 2 ramte" % [what, seen(&"SWEEP")])
	if heavy:
		ok(staggers.size() == 2, "%s: kun %d af 2 snublede" % [what, staggers.size()])
	if &"DISARM" in traits:
		ok(foes.all(func(o: Opponent) -> bool: return o.held == null) and seen(&"DISARM") == 2, "DISARM tog kun %d af 2" % seen(&"DISARM"))


## The arc is in front of him.
func _behind() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var back := add_foe(Vector3(0, 0, 1.4))
	await give_with(&"metal_rod", [&"SWEEP"])
	_hit.clear()
	await tap("attack")
	await frame(50)
	ok(_hit.size() == 1 and not back in _hit, "ramte en bag sig")


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.8))
	await give_with(&"metal_rod", [&"SWEEP"])
	from_now()
	_hit.clear()
	await tap("grab")
	await frame(70)
	ok(_hit.size() == seen(&"SWEEP") and _hit.size() == 1, "et kast: %d træf, virkede %d gange" % [_hit.size(), seen(&"SWEEP")])


func _breaks() -> void:
	await _two()
	await give_with(&"metal_rod", [&"SWEEP"], 1)
	from_now()
	_hit.clear()
	await tap("attack")
	await frame(60)
	ok(_hit.size() == 2 and seen(&"SWEEP") == 2 and tree.get_nodes_in_group("props").all(func(p: Prop) -> bool: return p.def.id != &"metal_rod"), "det sidste slag ramte %d" % _hit.size())


func _restart() -> void:
	await _two()
	await give_with(&"metal_rod", [&"SWEEP"])
	from_now()
	await tap("attack")
	for i in 60:
		if seen(&"SWEEP") > 0:
			break
		await frame()
	room.restart()
	await frame(40)
	ok(room.player.held == null and seen(&"SWEEP") == 2, "genstart midt i slaget: virkede %d gange" % seen(&"SWEEP"))
