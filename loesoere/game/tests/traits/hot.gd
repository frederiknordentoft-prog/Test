extends TestCase
## HOT: he lets go of everything and jumps away, and nobody stands on that spot for three seconds.

const SPOT := FloorPatch.Kind.HOT


func run() -> void:
	await _jumps(Vector3(0, 0, -1.4))
	await _jumps(Vector3(0, 0, -3.6))
	await _keeps_away()
	await _against_the_wall()
	await _missed()
	await _several()
	await _with_glass()
	await _with_water()
	await _breaking()


## With the trait against the same blow without it.
func _jumps(foe: Vector3) -> void:
	var how := "slag" if foe.z > -2.0 else "kast"
	var went := {}
	for hot: bool in [false, true]:
		await fresh(foe)
		var o := room.opponent
		var his := room.put(&"metal_rod", Vector3(3, 1, 3))
		await frame()
		his.come_loose()
		his.take(o)
		o.held = his
		o.body.prop = his
		var mine_now := await give_with(&"potted_plant", _only(hot))
		var at := o.global_position
		from_now()
		await tap("attack" if how == "slag" else "grab")
		var fell := false
		for i in 75:
			await frame()
			fell = fell or o.is_down()
		went[hot] = o.body_at().distance_to(at)
		if hot:
			ok(not fell and patches(SPOT).all(func(p: FloorPatch) -> bool: return not p.near(o.global_position)), "%s: faldt %s, eller han står endnu i det varme" % [how, fell])
		ok((o.held == null) == hot, "%s, varm %s: han har %s i hånden" % [how, hot, o.held])
		ok(seen(&"HOT") == int(hot) and patches(SPOT).size() == int(hot), "%s: viste sig %d gange, %d pletter" % [how, seen(&"HOT"), patches(SPOT).size()])
		if how == "slag":
			ok(room.player.held == mine_now, "%s, varm %s: spilleren tabte den selv" % [how, hot])
		for i in 135 if hot else 0:
			await frame()
		ok(patches(SPOT).is_empty(), "gulvet er varmt endnu efter 3 s")
	ok(went[true] > went[false] + 0.3, "%s: han kom %.2f m væk, uden varme %.2f" % [how, went[true], went[false]])
	fact("%s: %.2f m væk, uden varme %.2f" % [how, went[true], went[false]])


## An angry one on his way over the spot does not get to stand there.
func _keeps_away() -> void:
	await fresh()
	await give_with(&"potted_plant", [&"HOT"])
	room.player.global_position = START
	await tap("grab")
	await frame(45)
	if not ok(patches(SPOT).size() == 1, "kast uden offer: %d pletter" % patches(SPOT).size()):
		return
	var spot := patches(SPOT)[0]
	var o := add_foe(spot.global_position - START + Vector3(1.6, 0, 0))
	await frame(8)
	var inside := 0
	for i in 100:
		if o._hop == 0:
			o._flat = Vector3(-1.4, 0, 0)       # walking, and he tries again
		await frame()
		inside += int(is_instance_valid(spot) and spot.near(o.global_position))
	fact("i det varme i %d af 100 ticks" % inside)
	ok(inside < 30, "han stod i det varme i %d ticks" % inside)


## No floor behind him: the spot is smaller, whoever struck him stands clear of it, and he gets away along the wall.
func _against_the_wall() -> void:
	for heavy: bool in [false, true]:
		await fresh()
		room.player.global_position = Vector3(0, 0, -3.35)
		var o := room.spawn_opponent(Vector3(0, 0, -4.6))
		o.passive = true
		var p := await give_with(&"potted_plant", [&"HOT"])
		if heavy:
			await hard()
		else:
			await tap("attack")
		var inside := 0
		var kept := true
		for i in 160:
			await frame()
			kept = kept and room.player.held == p
			inside += int(patches(SPOT).any(func(s: FloorPatch) -> bool: return s.near(o.global_position)))
		ok(kept, "ved væggen, hårdt %s: spilleren brændte sig og tabte den" % heavy)
		ok(inside < 40, "ved væggen, hårdt %s: han stod i det varme i %d ticks" % [heavy, inside])


func _missed() -> void:
	await fresh()
	await give_with(&"office_chair", [&"HOT"], 1)
	from_now()
	await tap("grab")
	await frame(90)
	ok(seen(&"HOT") == 1, "kastet i væggen: trækket viste sig %d gange" % seen(&"HOT"))


## A blow that takes several burns every one of them.
func _several() -> void:
	await fresh(Vector3(0, 0, -1.4))
	add_foe(Vector3(-1.0, 0, -1.3))
	await frame(10)
	await give_with(&"metal_rod", [&"SWEEP", &"HOT"])
	from_now()
	await hard()
	await frame(60)
	ok(seen(&"HOT") >= 2 and seen(&"HOT") == seen(&"SWEEP"), "slaget i en bue ramte %d og brændte %d" % [seen(&"SWEEP"), seen(&"HOT")])


func _with_glass() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"HOT", &"SHATTER"], 1)
	from_now()
	await tap("grab")
	await frame(20)
	var down := false
	for i in 40:
		await frame()
		down = down or room.opponent.is_down()
	ok(down and seen(&"HOT") == 1 and seen(&"SHATTER") == 1 and patches(SPOT).size() == 1, "kaffekanden: væltet %s, varm %d, glas %d" % [down, seen(&"HOT"), seen(&"SHATTER")])
	room.restart()
	await frame(5)
	ok(patches(SPOT).is_empty(), "det varme overlevede, at rummet begyndte forfra")


## Boiling water in one's own pool: nobody sees anything for the steam.
func _with_water() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"HOT", &"WET"])
	await tap("grab")
	await frame(70)
	ok(tree.get_nodes_in_group("clouds").size() == 1, "elkedlen dampede ikke")
	ok(patches(FloorPatch.Kind.WATER).size() == 1, "elkedlen løb ikke ud")


## He burns himself while his thing is about to go to pieces from his own blow: he drops it, and no more comes of it.
func _breaking() -> void:
	for wait in range(20, 30, 2):
		await fresh(Vector3(0, 0, -1.4))
		await give_with(&"office_chair", [&"SHIELD"], 1)
		await tap("attack")
		await frame(wait - 3)
		FloorPatch.lay(room, SPOT, room.player.global_position, 0.8, {"life": 0.5})
		await frame(90)
		ok(room.player.doing == Player.Do.FREE, "brændt %d ticks inde i slaget: han sidder fast" % wait)


func _only(with_it: bool) -> Array[StringName]:
	var out: Array[StringName] = [&"HOT"]
	return out if with_it else out.slice(1)
