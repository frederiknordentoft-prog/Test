extends TestCase
## Thrown or kicked it slides along the floor, up to eight metres, and takes the legs.

const T: Array[StringName] = [&"SLIDE"]
var _bones: Array[StringName] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	for id: StringName in [&"chair_back", &"metal_rod", &"pot_shard"]:
		await _far(id)
		for far: float in [1.6, 3.5, 6.0]:
			await _legs(id, far)
	await _beside()
	await _kicked()
	await _sent_back()
	await _at_player()
	await _struck()
	await _lying()
	await _breaks()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.prop:
		_bones.append(e.bone)


func _throw(id: StringName, foe: Vector3, traits: Array[StringName], lasts := 9) -> Prop:
	await fresh(foe)
	var pr := await give_with(id, traits, lasts)
	from_now()
	_bones.clear()
	await tap("grab")
	return pr


## Across the room, where there are fourteen metres.
func _far(id: StringName) -> void:
	await fresh()
	var p := room.player
	p.global_position = Vector3(-6.0, 0, 0)
	p.intent.aim = Vector3.RIGHT
	p.face(Vector3.RIGHT)
	var pr := await give_with(id, T)
	from_now()
	await tap("grab")
	while p.held:
		await frame()
	var from := pr.global_position
	var high := 0.0
	var ticks := 0
	for i in 200:
		await frame()
		if seen(&"SLIDE") > 0 and pr.linear_velocity.length() > 0.5:
			high = maxf(high, pr.global_position.y)
			ticks += 1
	var way := (pr.global_position - from).slide(Vector3.UP).length()
	ok(way > 6.5 and way <= 8.3, "%s gled %.1f m, skal være 6,5 til 8" % [id, way])
	ok(high < 0.35, "%s løftede sig %.2f m fra gulvet" % [id, high])
	ok(pr.state == Defs.PropState.LOOSE and seen(&"SLIDE") == 1 and pr.hp == 9, "%s: %d gange, holder til %d, skal være 1 og 9" % [id, seen(&"SLIDE"), pr.hp])
	ok(tree.get_nodes_in_group("trails").is_empty(), "sporet blev hængende")
	fact("%s: %.1f m på %d ticks" % [id, way, ticks])


func _legs(id: StringName, far: float) -> void:
	var pr := await _throw(id, Vector3(0, 0, -far), T)
	var down := false
	for i in 90:
		await frame()
		down = down or room.opponent.is_down()
	ok(down, "%s på %.1f m fældede ham ikke" % [id, far])
	ok(_bones.size() == 1 and (String(_bones[0]).ends_with("Leg") or String(_bones[0]).ends_with("Foot")), "%s på %.1f m ramte %s" % [id, far, _bones])
	ok(seen(&"SLIDE") == 1 and pr.hp == 8, "%s på %.1f m: virkede %d gange, slidt %d" % [id, far, seen(&"SLIDE"), 9 - pr.hp])


## It goes past whoever stands well clear of it, and stops at the wall.
func _beside() -> void:
	await fresh()
	add_foe(Vector3(1.4, 0, -3.0))
	var pr := await give_with(&"chair_back", T)
	from_now()
	_bones.clear()
	room.player.intent.aim = Vector3(-0.2, 0, -1).normalized()
	await tap("grab")
	await frame(150)
	ok(_bones.is_empty() and not room.opponent.is_down(), "ramte en, der stod 1,5 m ved siden af")
	ok(pr.linear_velocity.length() < 0.3 and pr.global_position.z > -5.0, "stoppede ikke ved væggen")


func _kicked() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var pr := put_with(&"chair_back", T, START + Vector3(0, 0.1, -0.8))
	pr.rotation.x = PI * 0.5
	await frame(20)
	from_now()
	_bones.clear()
	await tap("kick")
	var down := false
	for i in 120:
		await frame()
		down = down or room.opponent.is_down()
	ok(down and seen(&"SLIDE") == 1, "et spark: %s, virkede %d gange" % ["faldt" if down else "faldt ikke", seen(&"SLIDE")])


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var pr := await give_with(&"pot_shard", T)
	from_now()
	await tap("attack")
	await frame(40)
	ok(room.player.held == pr and seen(&"SLIDE") == 0 and not room.opponent.is_down(), "et let slag virkede som et kast")


## Beside another trait, and into somebody who lies there already.
func _lying() -> void:
	var pr := await _throw(&"chair_back", Vector3(0, 0, -3.5), [&"SLIDE", &"STUN"])
	await frame(60)
	ok(seen(&"SLIDE") == 1 and seen(&"STUN") == 1 and pr.hp == 8, "SLIDE og STUN: %d og %d gange" % [seen(&"SLIDE"), seen(&"STUN")])
	ok(room.opponent.is_down() and room.opponent.stun_s > 0.0, "STUN virkede ikke sammen med SLIDE")
	await give_with(&"chair_back", T)
	from_now()
	_bones.clear()
	await tap("grab")
	await frame(60)
	ok(_bones.size() <= 1 and seen(&"SLIDE") == 1, "mod en liggende: %d træf, virkede %d gange" % [_bones.size(), seen(&"SLIDE")])


func _breaks() -> void:
	await _throw(&"pot_shard", Vector3(0, 0, -3.5), T, 1)
	await frame(80)
	ok(seen(&"SLIDE") == 1 and room.opponent.is_down() and tree.get_nodes_in_group("trails").is_empty(), "gik i stykker mod benene: virkede %d gange" % seen(&"SLIDE"))


func _restart() -> void:
	await _throw(&"chair_back", Vector3.INF, T)
	for i in 60:
		await frame()
		if seen(&"SLIDE") > 0:
			break
	await frame(5)
	ok(not tree.get_nodes_in_group("trails").is_empty(), "der er intet spor på gulvet")
	room.restart()
	await frame(60)
	ok(tree.get_nodes_in_group("trails").is_empty(), "noget blev tilbage efter genstart, mens den gled")


## Met by a blow on its way along the floor: held for a moment, and off the other way, all the way.
func _sent_back() -> void:
	await fresh(Vector3(0, 0, -5.0))
	var pr := put_with(&"pot_shard", T, START + Vector3(0, 0.18, -3.7))
	pr.launch(Vector3(0, -3.0, 13.5), room.opponent)
	await frame(12)
	_bones.clear()
	pr.launch(Vector3(0, 4.5, -11.6), room.player)
	pr.hold_still(8)
	await frame(90)
	ok(_bones.size() == 1 and String(_bones[0]).ends_with("Leg"), "slået tilbage langs gulvet nåede den ham ikke (%s)" % [_bones])


func _at_player() -> void:
	await fresh(Vector3(0, 0, -5.0))
	var pr := put_with(&"pot_shard", T, START + Vector3(0, 0.05, -4.0))
	from_now()
	pr.launch(Vector3(0, 0, 9.0), room.opponent)
	await frame(60)
	ok(room.player.taken_ns > 0.0 and seen(&"SLIDE") == 1, "en modstanders kast gik uden om spillerens ben")
