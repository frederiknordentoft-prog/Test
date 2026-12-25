extends TestCase
## In two: one in each hand, and they strike by turns; thrown, two on the floor.

func run() -> void:
	await _in_his_hands()
	await _thrown(Vector3(0, 0, -3.0), "ham")
	await _thrown(Vector3.INF, "væggen")
	await _not_yet()
	await _one_worn_out()


func _in_his_hands() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var p := room.player
	room.opponent.max_ns = 9999.0
	var chair := await give_with(&"office_chair", [&"DOUBLE", &"SPIN"], 1)
	from_now()
	await tap("attack")
	await frame(60)
	if not ok(not is_instance_valid(chair) and p.held and p.spare and p.held != p.spare, "ikke én halvdel i hver hånd"):
		return
	ok(seen(&"DOUBLE") == 1, "knækkede %d gange" % seen(&"DOUBLE"))
	var used: Array[Prop] = []
	var note := func(e: HitEvent) -> void:
		if e.prop and not used.has(e.prop):
			used.append(e.prop)
	Events.hit_landed.connect(note)
	for i in 2:
		var o := add_foe(Vector3(0, 0, -1.3).rotated(Vector3.UP, 0.4 + i))
		p.intent.aim = (o.global_position - p.global_position).normalized()
		await frame(8)
		var with := p.held
		await tap("attack")
		await frame(50)
		ok(p.held != with, "slag %d: han skiftede ikke hånd" % (i + 1))
	Events.hit_landed.disconnect(note)
	ok(used.size() == 2, "kun %d af de to blev brugt til at slå med" % used.size())
	await tap("grab")
	await frame(40)
	ok(p.held != null and p.spare == null, "efter et kast har han ikke netop den ene tilbage")
	room.restart()
	await frame(10)


func _thrown(foe: Vector3, at: String) -> void:
	await fresh(foe)
	var chair := await give_with(&"office_chair", [&"DOUBLE"])
	from_now()
	await tap("grab")
	await frame(110)
	ok(not is_instance_valid(chair) and seen(&"DOUBLE") == 1, "kastet mod %s knækkede den %d gange" % [at, seen(&"DOUBLE")])
	var ids: Array[StringName] = []
	for n in tree.get_nodes_in_group("props"):
		ids.append((n as Prop).def.id)
	ok(ids.size() == 2 and ids.has(&"chair_back") and ids.has(&"chair_base"), "mod %s blev der %s" % [at, ids])


## Knocked about or dropped it holds together.
func _not_yet() -> void:
	await fresh()
	var chair := await give_with(&"office_chair", [&"DOUBLE"])
	from_now()
	room.player.drop_item()
	await frame(30)
	chair.launch(Vector3(0, 1.0, -6.0), room.player)
	await frame(80)
	ok(is_instance_valid(chair) and seen(&"DOUBLE") == 0, "den knækkede af et spark")


## The half he stops a blow with goes to pieces and leaves nothing: he has the other one, not a thing hanging in the air.
func _one_worn_out() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var p := room.player
	room.opponent.max_ns = 9999.0
	await give_with(&"office_chair", [&"DOUBLE"], 1)
	await tap("attack")
	await frame(90)
	if p.held and not p.held.has_trait(&"SHIELD"):
		p._other_hand()
	var other := p.spare
	if not ok(p.held != null and other != null, "ikke én halvdel i hver hånd"):
		return
	p.held.hp = 1
	hit(p, room.opponent, 40.0, Vector3.BACK)
	await frame(20)
	p.intent.move = Vector3.RIGHT
	await frame(40)
	p.intent.move = Vector3.ZERO
	ok(p.held == other and p.spare == null, "den anden halvdel kom ikke over i hånden")
	ok(other.global_position.distance_to(p.global_position) < 1.6, "den anden halvdel hænger %.1f m fra ham" % other.global_position.distance_to(p.global_position))
