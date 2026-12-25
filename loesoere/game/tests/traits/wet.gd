extends TestCase
## WET: the first hard blow or throw makes a hole; the pool lies under whoever it hit, for twenty seconds.

const POOL := FloorPatch.Kind.WATER


func run() -> void:
	await _struck()
	await _thrown()
	await _missed()
	await _runs_out()
	await _restarted()
	await _with_current()
	await _steps_into_it()


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"WET"])
	from_now()
	await tap("attack")
	await frame(50)
	ok(patches(POOL).is_empty(), "et let slag slog hul")
	room.opponent.queue_free()
	add_foe(Vector3(0, 0, -1.4))
	await frame(12)
	var at := room.opponent.global_position
	await hard()
	await frame(40)
	var pools := patches(POOL)
	ok(pools.size() == 1 and seen(&"WET") == 1, "hårdt slag: %d pytter, trækket viste sig %d gange" % [pools.size(), seen(&"WET")])
	if not pools.is_empty():
		ok(pools[0].global_position.distance_to(at) < 0.4, "pytten ligger %.1f m fra offeret" % pools[0].global_position.distance_to(at))
		ok(is_equal_approx(pools[0].radius * 2.0, 2.0), "pytten er %.1f m bred, skal være 2" % (pools[0].radius * 2.0))
	await hard()
	await frame(40)
	ok(patches(POOL).size() == 1, "andet slag slog hul igen")


func _thrown() -> void:
	for lasts: int in [9, 1]:                # holds, or goes to pieces on him: one pool either way
		await fresh(Vector3(0, 0, -3.6))
		await give_with(&"potted_plant", [&"WET"], lasts)
		from_now()
		var at := room.opponent.global_position
		await tap("grab")
		await frame(120)
		var pools := patches(POOL)
		if ok(pools.size() == 1 and seen(&"WET") == 1, "kast (holder %d): %d pytter, viste sig %d gange" % [lasts, pools.size(), seen(&"WET")]):
			ok(pools[0].near(at), "pytten ligger ikke under offeret")


func _missed() -> void:
	for id: StringName in [&"office_chair", &"metal_rod", &"potted_plant", &"chair_back"]:
		await fresh()
		var p := await give_with(id, [&"WET"])
		from_now()
		await tap("grab")
		await frame(120)
		ok(patches(POOL).size() == 1 and seen(&"WET") == 1, "%s kastet i gulvet: %d pytter" % [id, patches(POOL).size()])
		for w in patches(POOL):
			ok(w.global_position.z < START.z - 1.0 and absf(w.global_position.z) < TestRoom.SIZE.y * 0.5, "%s: pytten ligger ved z %.1f, tingen ved %.1f" % [id, w.global_position.z, p.global_position.z])


## With a hole in it already it still runs out when it goes to pieces; and after twenty seconds the floor is dry.
func _runs_out() -> void:
	await fresh(Vector3(0, 0, -1.4))
	await give_with(&"metal_rod", [&"WET"], 2)
	from_now()
	await hard()
	await frame(50)
	room.opponent.queue_free()
	add_foe(Vector3(0, 0, -1.4))
	await frame(12)
	await hard()
	await frame(40)
	ok(room.player.held == null or room.player.held.def.id != &"metal_rod", "den gik ikke i stykker")
	ok(seen(&"WET") == 2 and patches(POOL).size() == 2, "i stykker: %d pytter i alt, skal være 2" % patches(POOL).size())
	await frame(17 * 60)
	ok(patches(POOL).size() == 2, "pytten var væk før tid")
	await frame(3 * 60 + 5)
	ok(patches(POOL).is_empty(), "pytten ligger der endnu efter 20 s")


func _restarted() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"WET"], 1)
	await tap("grab")
	await frame(24)
	room.restart()
	await frame(40)
	ok(patches(POOL).is_empty(), "pytten overlevede, at rummet begyndte forfra")


## The water comes first, and then the current goes through it to the one beside him.
func _with_current() -> void:
	await fresh(Vector3(0, 0, -3.6))
	var o := room.opponent
	var beside := add_foe(Vector3(0.7, 0, -3.9))
	await frame(10)
	await give_with(&"potted_plant", [&"WET", &"SHOCK"])
	await tap("grab")
	var both := false
	for i in 60:
		await frame()
		both = both or o.shock_s > 0.0 and beside.shock_s > 0.0
	ok(both, "strømmen gik ikke gennem dens egen pyt")


## The step into a blow is not running: he does not slip in it and lose the blow.
func _steps_into_it() -> void:
	for z: float in [-1.4, -1.6]:
		await fresh(Vector3(0, 0, z))
		await give_with(&"potted_plant", [&"SHIELD"])
		FloorPatch.lay(room, POOL, room.opponent.global_position, 1.0)
		await tap("attack")
		var slid := false
		for i in 50:
			await frame()
			slid = slid or room.player.doing == Player.Do.SLIDE
		ok(not slid and room.opponent.taken_ns > 0.0, "slag ind over pytten fra %.1f m: gled %s, ramte med %.0f N·s" % [-z, slid, room.opponent.taken_ns])
