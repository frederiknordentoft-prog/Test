extends TestCase
## SPILL: small things over the floor from a hard blow, a throw or going to pieces, twice in all, for twenty seconds.

const HEAP := FloorPatch.Kind.LITTER


func run() -> void:
	await _struck()
	await _thrown()
	await _breaks()
	await _trips()
	await _spared()
	await _coloured()


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"SPILL"])
	from_now()
	for blow: String in ["let", "hårdt", "hårdt igen", "tredje hårde"]:
		room.opponent.queue_free()
		room.player.global_position = START
		add_foe(Vector3(0, 0, -1.4))
		await frame(12)
		var at := room.opponent.global_position
		if blow == "let":
			await tap("attack")
		else:
			await hard()
		await frame(50)
		var want: int = {"let": 0, "hårdt": 1, "hårdt igen": 2, "tredje hårde": 2}[blow]
		ok(patches(HEAP).size() == want and seen(&"SPILL") == want, "%s slag: %d bunker, skal være %d" % [blow, patches(HEAP).size(), want])
		ok(want == 0 or patches(HEAP).any(func(p: FloorPatch) -> bool: return p.global_position.distance_to(at) < 0.4), "%s slag: der ligger intet under offeret" % blow)


func _thrown() -> void:
	for foe: Vector3 in [Vector3(0, 0, -3.6), Vector3.INF]:
		var how := "kast" if foe != Vector3.INF else "kast forbi"
		await fresh(foe)
		await give_with(&"office_chair", [&"SPILL"])
		from_now()
		await tap("grab")
		await frame(120)
		ok(patches(HEAP).size() == 1 and seen(&"SPILL") == 1, "%s: %d bunker, viste sig %d gange" % [how, patches(HEAP).size(), seen(&"SPILL")])


## Nine lives or one: the blow that ends it spills once, not twice.
func _breaks() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"potted_plant", [&"SPILL"], 1)
	from_now()
	await tap("attack")
	await frame(60)
	ok(seen(&"SPILL") == 1, "let slag, der knækker den: %d bunker" % seen(&"SPILL"))
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"SPILL", &"SHATTER"], 1)
	from_now()
	await tap("grab")
	await frame(60)
	ok(seen(&"SPILL") == 1 and patches(FloorPatch.Kind.SHARDS).size() == 1, "kastet i stykker: %d bunker, %d med skår" % [seen(&"SPILL"), patches(FloorPatch.Kind.SHARDS).size()])
	room.restart()
	await frame(5)
	ok(patches(HEAP).is_empty(), "bunken overlevede, at rummet begyndte forfra")


## One who comes running after the player falls over what lies between them, and after twenty seconds nobody does.
func _trips() -> void:
	await fresh()
	await give_with(&"potted_plant", [&"SPILL"], 1)
	await tap("grab")
	await frame(60)
	if not ok(patches(HEAP).size() == 1, "der ligger %d bunker" % patches(HEAP).size()):
		return
	var heap := patches(HEAP)[0]
	var o := add_foe(heap.global_position - START + Vector3(-2.2, 0, 0))
	await frame(10)
	for i in 80:
		o._flat = Vector3(3.6, 0, 0)
		await frame()
		if o.is_down():
			break
	ok(o.tripped == 1, "han løb gennem småtingene")
	await frame(20 * 60)
	ok(patches(HEAP).is_empty(), "småtingene ligger der endnu efter 20 s")


## What he shakes out over the one he strikes he does not trip in himself, running on after him.
func _spared() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"SPILL"])
	var p := room.player
	await hard()
	p.intent.move = Vector3.FORWARD
	for i in 40:
		await frame()
		if not ok(p.doing != Player.Do.SLIDE, "han snubler i det, han selv spildte, %d ticks efter" % i):
			break
	ok(patches(HEAP).size() == 1 and patches(HEAP)[0].global_position.z > p.global_position.z - 1.0, "han kom aldrig gennem bunken: %s" % p.global_position)
	p.intent.move = Vector3.ZERO


func _coloured() -> void:
	await fresh()
	for id: StringName in [&"office_chair", &"potted_plant", &"metal_rod"]:
		var p := put_with(id, [&"SPILL"], START + Vector3(3, 1, 0))
		await frame()
		var c := (p.traits[0].call(&"_color") as Color)
		ok(absf(c.get_luminance() - 0.53) > 0.08 or c.s > 0.3, "%s: småtingene er grå som gulvet" % id)
		fact("%s: %s" % [id, c.to_html(false)])
