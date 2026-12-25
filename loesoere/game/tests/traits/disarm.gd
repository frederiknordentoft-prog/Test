extends TestCase
## What he has in his hands is on the floor, and the blow he had begun comes to nothing.

func run() -> void:
	await _struck(false)
	await _struck(true)
	await _thrown()
	await _close()
	await _parried()
	await _empty()


## Gives the opponent a rod to hold.
func _arm(o: Opponent) -> Prop:
	var p := put_with(&"metal_rod", [&"FAST"], o.global_position + Vector3(0, 1.0, 0.4))
	await frame()
	p.come_loose()
	o.held = p
	o.body.prop = p
	p.take(o)
	await frame(10)
	return p


func _struck(heavy: bool) -> void:
	await fresh(Vector3(0, 0, -1.4))
	var o := room.opponent
	await give_with(&"plant_stem", [&"DISARM", &"FAST"])
	var his := await _arm(o)
	ok(o.held == his, "modstanderen holder den ikke")
	o._begin(AttackLib.get_attack(&"foe_swing"))
	from_now()
	if heavy:
		await hard()
	else:
		await tap("attack")
	for i in 60:
		await frame()
		if seen(&"DISARM") > 0:
			break
	await frame(20)
	ok(o.held == null and his.holder == null, "han holder den endnu")
	ok(o.doing != Opponent.Do.ATTACK and room.player.taken_ns == 0.0, "hans eget slag kom alligevel")
	ok(seen(&"DISARM") == 1, "udløst %d gange af ét slag" % seen(&"DISARM"))
	await frame(60)
	ok(his.global_position.y < 0.4, "tingen ligger ikke på gulvet (%.1f m)" % his.global_position.y)


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.2))
	var o := room.opponent
	var p := await give_with(&"plant_stem", [&"DISARM"], 1)
	var his := await _arm(o)
	from_now()
	await tap("grab")
	await frame(60)
	ok(not is_instance_valid(p) and o.held == null and his.holder == null, "kastet slog den ham ikke af hænde")
	ok(seen(&"DISARM") == 1, "udløst %d gange af ét kast" % seen(&"DISARM"))
	room.restart()
	await frame(10)


## From close by it strikes him, falls down along him and strikes him again: that is one throw all the same.
func _close() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await give_with(&"chair_back", [&"DISARM"])
	from_now()
	await tap("grab")
	await frame(100)
	ok(seen(&"DISARM") == 1, "udløst %d gange af ét kast tæt på" % seen(&"DISARM"))


## Turned aside it does nothing to him.
func _parried() -> void:
	await fresh(Vector3(0, 0, -4.0))
	var his := await give_with(&"metal_rod", [&"FAST"])
	var p := put_with(&"plant_stem", [&"DISARM", &"WRAP"], START + Vector3(0, 1.3, -3.0))
	from_now()
	p.let_go(Vector3(0, 1.2, 9.0), Vector3.ZERO, true)
	p.instigator = room.opponent
	for i in 40:
		room.player.parry_ticks = 0
		await frame()
	ok(room.player.held == his and room.player.root_s <= 0.0 and seen(&"DISARM") == 0, "et kast, han parerede, virkede alligevel på ham")


## Nothing in his hands: nothing goes wrong.
func _empty() -> void:
	await fresh(Vector3(0, 0, -1.3))
	await give_with(&"metal_rod", [&"DISARM", &"SWEEP"])
	await tap("attack")
	await frame(40)
	ok(room.opponent.held == null, "han fik noget i hånden")
