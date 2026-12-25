extends TestCase
## A throw goes on from the first to two more; with nobody left it hops and lies still.

const T: Array[StringName] = [&"BOUNCE"]
var _hit: Array[Node3D] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	await _many(4, 3, T)
	await _many(2, 2, T)
	await _many(3, 3, [&"BOUNCE", &"STUN"])
	await _one()
	await _close_by()
	for how: String in ["falder", "er væk", "står bag en væg"]:
		await _lost(how)
	await _nobody()
	await _with_return()
	await _struck()
	await _breaks()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.prop:
		_hit.append(e.victim)


func _throw(foes: int, traits: Array[StringName], lasts := 9) -> Prop:
	await fresh()
	for i in foes:
		add_foe([Vector3(0, 0, -3.5), Vector3(1.8, 0, -4.6), Vector3(-1.2, 0, -5.4), Vector3(3.2, 0, -3.0)][i])
	await frame(12)
	var pr := await give_with(&"pot_shard", traits, lasts)
	from_now()
	_hit.clear()
	await tap("grab")
	return pr


func _many(foes: int, most: int, traits: Array[StringName]) -> void:
	var pr := await _throw(foes, traits)
	var top := [0.0]
	watch(func() -> void:
		if seen(&"BOUNCE") > 0:
			top[0] = maxf(top[0], pr.global_position.y))
	await frame(150)
	unwatch()
	var who := {}
	for a in _hit:
		who[a] = true
	ok(who.size() == most and _hit.size() == most, "%d modstandere: ramte %d af dem med %d træf, skal være %d" % [foes, who.size(), _hit.size(), most])
	ok(seen(&"BOUNCE") == 1, "%d modstandere: virkede %d gange, skal være 1 pr. kast" % [foes, seen(&"BOUNCE")])
	ok(top[0] > 1.6, "ingen bue imellem dem (%.1f m)" % top[0])
	await frame(60)
	ok(pr.linear_velocity.length() < 0.3 and pr.state == Defs.PropState.LOOSE and pr.collision_layer == Layers.PROPS, "ligger ikke stille bagefter")
	ok(tree.get_nodes_in_group("trails").is_empty(), "sporet blev hængende")
	if &"STUN" in traits:
		ok(seen(&"STUN") == most, "STUN virkede %d gange på %d ramte" % [seen(&"STUN"), most])


func _one() -> void:
	var pr := await _throw(1, T)
	var up := 0.0
	for i in 60:
		await frame()
		if seen(&"BOUNCE") > 0:
			up = maxf(up, pr.global_position.y)
	await frame(100)
	ok(_hit.size() == 1 and seen(&"BOUNCE") == 1, "én modstander: %d træf, virkede %d gange" % [_hit.size(), seen(&"BOUNCE")])
	ok(up > 1.5, "hoppede ikke (%.1f m)" % up)
	ok(pr.linear_velocity.length() < 0.3, "ligger ikke stille efter hoppet")
	fact("uden flere mål: hop til %.1f m, ligger %.1f m fra ham" % [up, (pr.global_position - room.opponent.body_at()).slide(Vector3.UP).length()])


## At the wall it hops too.
func _nobody() -> void:
	var pr := await _throw(0, T)
	await frame(200)
	ok(seen(&"BOUNCE") == 1, "en forbier hoppede %d gange, skal være 1" % seen(&"BOUNCE"))
	ok(pr.linear_velocity.length() < 0.3, "ruller stadig efter en forbier")


func _with_return() -> void:
	for order: Array[StringName] in [[&"BOUNCE", &"RETURN"] as Array[StringName], [&"RETURN", &"BOUNCE"] as Array[StringName]]:
		var pr := await _throw(2, order)
		await frame(170)
		ok(_hit.size() == 2 and room.player.held == pr and seen(&"RETURN") == 1 and seen(&"BOUNCE") == 1, "%s: %d træf og %s" % [order, _hit.size(), "i hånden" if room.player.held == pr else "ikke i hånden"])
	# only one there: back at once
	var one := await _throw(1, [&"BOUNCE", &"RETURN"])
	await frame(110)
	ok(room.player.held == one and seen(&"BOUNCE") == 1 and seen(&"RETURN") == 1, "én modstander: kom ikke tilbage fra ham")


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.1))
	add_foe(Vector3(1.8, 0, -2.0))
	var pr := await give_with(&"pot_shard", T)
	from_now()
	await hard()
	await frame(50)
	ok(room.player.held == pr and seen(&"BOUNCE") == 0, "et slag fik den til at springe")


func _breaks() -> void:
	await _throw(3, T, 2)
	await frame(120)
	ok(_hit.size() == 2 and tree.get_nodes_in_group("trails").is_empty(), "holder til to: ramte %d" % _hit.size())


func _restart() -> void:
	await _throw(3, T)
	for i in 100:
		await frame()
		if seen(&"BOUNCE") > 0:
			break
	await frame(5)
	ok(not tree.get_nodes_in_group("trails").is_empty(), "der er intet spor efter den i luften")
	room.restart()
	await frame(60)
	ok(tree.get_nodes_in_group("trails").is_empty(), "noget blev tilbage efter genstart midt i springet")


## The hop does not hit them once more: a pole falls down among them and is worn by it.
func _close_by() -> void:
	for id: StringName in [&"metal_rod", &"chair_back"]:
		await fresh(Vector3(0, 0, -3.5))
		add_foe(Vector3(1.2, 0, -4.2))
		await frame(12)
		var pr := await give_with(id, T)
		_hit.clear()
		await tap("grab")
		await frame(200)
		ok(_hit.size() == 2 and pr.hp >= 6, "%s mellem to tætte: %d træf, slidt %d" % [id, _hit.size(), 9 - pr.hp])


## The one it is on its way to is not there any more.
func _lost(how: String) -> void:
	await fresh()
	var walled := how == "står bag en væg"
	add_foe(Vector3(0, 0, -3.0))
	var o := add_foe(Vector3(3.0, 0, -3.0) if walled else Vector3(1.5, 0, -4.8))
	if walled:
		room._block(Vector3(0.2, 4.0, 4.0), START + Vector3(1.5, 2.0, -3.0), null)
	await frame(12)
	var pr := await give_with(&"pot_shard", T)
	from_now()
	_hit.clear()
	await tap("grab")
	while seen(&"BOUNCE") == 0:
		await frame()
	await frame(6)
	if how == "falder":
		hit(o, room.player, 120.0, Vector3.RIGHT)
	elif not walled:
		o.queue_free()
	await frame(200)
	ok(seen(&"BOUNCE") == 1 and _hit.size() == 1, "den næste %s: virkede %d gange på %d træf" % [how, seen(&"BOUNCE"), _hit.size()])
	ok(pr.collision_layer == Layers.PROPS and pr.state == Defs.PropState.LOOSE and pr.linear_velocity.length() < 0.3, "den næste %s: ligger ikke stille og fast bagefter" % how)
