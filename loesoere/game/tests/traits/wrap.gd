extends TestCase
## Wound round the legs he cannot get away for two seconds; what would only make him stumble fells him.

func run() -> void:
	await _thrown()
	await _struck()
	await _falls(true)
	await _falls(false)
	await _torn_down()
	await _tied()


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	await give_with(&"plant_stem", [&"WRAP", &"DISARM"])
	from_now()
	await tap("grab")
	for i in 60:
		await frame()
		if seen(&"WRAP") > 0:
			break
	ok(o.root_s > 1.9 and o.has_node("Coils"), "kastet vikler sig ikke om benene (%.1f s)" % o.root_s)
	await frame(10)
	o.passive = false
	o._cool = 1000
	var at := o.global_position
	await frame(100)
	var held_m := o.global_position.distance_to(at)
	ok(held_m < 0.25 and not o.is_down(), "han gik %.2f m med bundne ben" % held_m)
	ok(o.has_node("Coils"), "viklingerne er væk, før benene er fri")
	await frame(70)
	ok(o.root_s <= 0.0 and not o.has_node("Coils"), "viklingerne sidder der endnu")
	ok(o.global_position.distance_to(at) > held_m + 0.3, "han kom ikke fri igen")
	ok(seen(&"WRAP") == 1 and seen(&"DISARM") == 1, "udløst %d gange ved ét kast, og det andet træk %d" % [seen(&"WRAP"), seen(&"DISARM")])


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var o := room.opponent
	await give_with(&"metal_rod", [&"WRAP"])
	from_now()
	await tap("attack")
	await frame(50)
	ok(seen(&"WRAP") == 0 and o.root_s <= 0.0, "et let slag vikler sig om ham")
	await hard()
	await frame(30)
	ok(seen(&"WRAP") == 1 and o.root_s > 0.0, "det hårde slag udløste det %d gange" % seen(&"WRAP"))


func _falls(tied: bool) -> void:
	await fresh(Vector3(0, 0, -3.0))
	var o := room.opponent
	if tied:
		o.root_for(2.0)
	hit(o, room.player, 60.0, Vector3.FORWARD)
	await frame(40)
	ok(o.is_down() == tied, "et stød, han snubler af, %s, når benene er %s" % ["vælter ham" if not tied else "vælter ham ikke", "bundet" if tied else "fri"])


func _torn_down() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var p := await give_with(&"plant_stem", [&"WRAP"], 1)
	await tap("grab")
	await frame(50)
	ok(not is_instance_valid(p) and room.opponent.has_node("Coils"), "han kom fri, da tingen gik i stykker")
	room.restart()
	await frame(20)
	ok(room.find_children("Coils", "", true, false).is_empty(), "viklinger tilbage efter genstart")


## Neither his own blow nor a dive gets anybody off the spot.
func _tied() -> void:
	await fresh(Vector3(0, 0, -1.5))
	var o := room.opponent
	o.passive = false
	o._cool = 0
	o.root_for(3.0)
	var at := o.global_position
	var far := 0.0
	for i in 170:
		await frame()
		far = maxf(far, o.global_position.distance_to(at))
	ok(far < 0.25, "han gled %.2f m i sine egne slag med bundne ben" % far)
	await fresh(Vector3(0, 0, -1.9))
	var p := room.player
	p.root_for(3.0)
	at = p.global_position
	await tap("attack")
	await frame(50)
	p.intent.move = Vector3.RIGHT
	await tap("dodge")
	await frame(40)
	p.intent.move = Vector3.ZERO
	ok(p.global_position.distance_to(at) < 0.1, "spilleren kom %.2f m med bundne ben" % p.global_position.distance_to(at))
