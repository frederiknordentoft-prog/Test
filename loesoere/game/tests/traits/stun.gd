extends TestCase
## A second and a half without striking, and stars to say so.

func run() -> void:
	await _dizzy(false)
	await _dizzy(true)
	await _again()


func _dizzy(thrown: bool) -> void:
	var how := "kast" if thrown else "slag"
	await fresh(Vector3(0, 0, -3.2 if thrown else -1.2))
	var o := room.opponent
	o.max_ns = 9999.0
	await give_with(&"pot_shard", [&"STUN", &"DISARM"])
	from_now()
	o.passive = false
	o._cool = 9999
	await tap("grab" if thrown else "attack")
	for i in 60:
		await frame()
		if o.stun_s > 0.0:
			break
	ok(seen(&"STUN") == 1 and seen(&"DISARM") == 1, "%s: STUN %d og DISARM %d gange" % [how, seen(&"STUN"), seen(&"DISARM")])
	o._cool = 0
	var t := 0
	while o.stun_s > 0.0 and t < 200:
		var d := o.get_node_or_null("Dizzy") as Node3D
		ok(d != null and d.global_position.distance_to(o.head().origin) < 0.6, "%s: ingen stjerner om hovedet" % how)
		ok(not o.runner.active(), "%s: han slår, mens han er svimmel" % how)
		await frame()
		t += 1
	ok(absf(t / 60.0 - 1.5) < 0.15, "%s: svimmel i %.2f s" % [how, t / 60.0])
	await frame(3)
	ok(not o.has_node("Dizzy"), "%s: stjernerne blev" % how)


## Struck again he keeps the one ring, and on the floor it follows his head.
func _again() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var o := room.opponent
	o.max_ns = 9999.0
	await give_with(&"pot_shard", [&"STUN", &"PIN"])
	await tap("attack")
	await frame(40)
	ok(o.is_down(), "han faldt ikke")
	var d := o.get_node_or_null("Dizzy") as Node3D
	ok(d != null and d.global_position.distance_to(o.head() * Vector3(0, 0.12, 0)) < 0.2 and d.global_position.y > (o.head() * Vector3(0, 0.12, 0)).y + 0.05, "liggende: stjernerne er et andet sted")
	Dizzy.on(o)
	ok(o.find_children("Dizzy*", "", false, false).size() == 1, "to ringe om ét hoved")
	room.restart()
	await frame(20)
	ok(tree.get_nodes_in_group("actors").size() == 1, "rummet kom ikke i gang igen")
