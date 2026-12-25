extends TestCase
## SHATTER: the first hard blow or throw is its last; he goes down in the shards, and that hurts.

const SHARDS := FloorPatch.Kind.SHARDS


func run() -> void:
	await _light()
	await _hard()
	await _thrown()
	await _against_the_floor()
	await _with_stack()


## A quick blow does no more than wear on it.
func _light() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var p := await give_with(&"potted_plant", [&"SHATTER"], 3)
	from_now()
	await tap("attack")
	await frame(40)
	ok(room.player.held == p and patches(SHARDS).is_empty() and seen(&"SHATTER") == 0, "et let slag splintrede den")
	ok(not room.opponent.is_down(), "et let slag væltede ham")


func _hard() -> void:
	var took := {}
	for glass: bool in [false, true]:
		await fresh(Vector3(0, 0, -1.4))
		var o := room.opponent
		await give_with(&"potted_plant", _only(glass), 3)
		from_now()
		await hard()
		var down := false
		for i in 120:
			await frame()
			down = down or o.is_down()
		took[glass] = o.taken_ns
		if glass:
			ok(down, "hårdt slag: han blev stående")
			ok(room.player.held != null and room.player.held.def.id == &"plant_stem", "hårdt slag: den holdt endnu")
			ok(patches(SHARDS).size() == 1 and seen(&"SHATTER") == 1, "hårdt slag: %d gange skår, viste sig %d gange" % [patches(SHARDS).size(), seen(&"SHATTER")])
	ok(took[true] > took[false] + 30.0, "skårene gjorde ikke ondt: %.0f N·s mod %.0f uden" % [took[true], took[false]])
	fact("hårdt slag: %.0f N·s, uden glas %.0f" % [took[true], took[false]])


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.6))
	var o := room.opponent
	await give_with(&"potted_plant", [&"SHATTER"], 3)
	from_now()
	await tap("grab")
	var down := false
	for i in 90:
		await frame()
		down = down or o.is_down()
	ok(down and patches(SHARDS).size() == 1 and seen(&"SHATTER") == 1, "kast: væltet %s, %d gange skår, viste sig %d gange" % [down, patches(SHARDS).size(), seen(&"SHATTER")])
	room.restart()
	await frame(5)
	ok(patches(SHARDS).is_empty(), "skårene overlevede, at rummet begyndte forfra")


func _against_the_floor() -> void:
	for id: StringName in [&"chair_back", &"potted_plant"]:        # the first comes down on its edge, softly
		await fresh()
		await give_with(id, [&"SHATTER"], 3)
		from_now()
		await tap("grab")
		await frame(100)
		ok(patches(SHARDS).size() == 1 and seen(&"SHATTER") == 1, "%s kastet uden offer: %d gange skår, viste sig %d gange" % [id, patches(SHARDS).size(), seen(&"SHATTER")])
	await frame(20 * 60)
	ok(patches(SHARDS).is_empty(), "skårene ligger der endnu efter 20 s")


## Of a stack only the uppermost piece goes in a hard blow.
func _with_stack() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var p := await give_with(&"potted_plant", [&"STACK", &"SHATTER"], 5)
	await hard()
	await frame(60)
	ok(is_instance_valid(p) and p.hp == 4, "hele stablen gik i ét slag")


func _only(with_it: bool) -> Array[StringName]:
	var out: Array[StringName] = [&"SHATTER"]
	return out if with_it else out.slice(1)
