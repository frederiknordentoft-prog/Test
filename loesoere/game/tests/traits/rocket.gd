extends TestCase
## A bottle of gas: a hard blow or a throw sets it off, it warns for 0.8 s, shoots away the way it lies, and takes what is near with it.

const ID := &"gas_bottle"
var _at := Vector3.INF
var _tick := 0


func run() -> void:
	Events.blasted.connect(_note)
	await _what_lights_it()
	for turn: float in [0.0, 90.0, 180.0]:
		await _lying(turn)
	await _thrown()
	await _in_his_hands()
	await _near_and_far()
	await _him()
	await _another()
	await _in_the_store()
	Events.blasted.disconnect(_note)


func _note(at: Vector3) -> void:
	_at = at
	_tick = now()


func _bottle(at: Vector3, rot := Vector3.ZERO) -> Prop:
	_at = Vector3.INF
	var pr := room.put(ID, START + at, rot)
	await frame(20)
	return pr


func _is_lit(pr: Prop) -> bool:
	return pr.get_trait(&"ROCKET").get("lit")


func _strike(pr: Prop, ns: float, way := Vector3.FORWARD) -> void:
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = pr
	e.point = pr.global_position
	e.direction = way
	e.impulse_ns = ns
	pr.struck(e)


## Until it has gone off, ticks; -1: it does not.
func _goes_off(most := 130) -> int:
	var from := now()
	for i in most:
		if _at.is_finite():
			return _tick - from
		await frame()
	return -1


func _what_lights_it() -> void:
	await fresh()
	var pr := await _bottle(Vector3(0, 0.32, -0.95))
	await frame(60)
	ok(not _is_lit(pr) and pr.sleeping, "gasflasken er ikke i ro, når ingen rører den")
	await tap("attack")
	await frame(30)
	ok(not _is_lit(pr), "et let slag med næven sætter gasflasken i gang")
	await fresh(Vector3(0, 0, -1.3))
	pr = await give(ID)
	await tap("attack")
	await frame(60)
	ok(not _is_lit(pr) and room.opponent.taken_ns > 0.0, "et let slag med gasflasken sætter den i gang")
	await fresh()
	await give(&"metal_rod")
	pr = await _bottle(Vector3(0, 0.32, -1.1))
	await hard()
	await frame(20)
	ok(_is_lit(pr), "et hårdt slag med jernstangen sætter den ikke i gang")
	ok(await _goes_off() > 0, "den springer ikke efter et hårdt slag")


## Lying on the floor and struck: 0.8 s where it is, more or less, and then along its own axis with its bottom first.
func _lying(turn: float) -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, 5.0)
	var pr := await _bottle(Vector3(0, 0.18, -1.5), Vector3(90, turn, 0))
	var way := (-pr.global_basis.y).slide(Vector3.UP).normalized()
	_strike(pr, 46.0, way)
	var lit_at := now()
	var still := pr.global_position
	await frame(44)
	ok(is_instance_valid(pr) and not _at.is_finite(), "%.0f grader: den springer, før de 0,8 s er gået" % turn)
	ok(pr.global_position.distance_to(still) < 1.6, "%.0f grader: den er væk %.1f m, mens den hvæser" % [turn, pr.global_position.distance_to(still)])
	way = (-pr.global_basis.y).slide(Vector3.UP).normalized()
	still = pr.global_position
	var fast := {"ms": 0.0}
	watch(func() -> void:
		if is_instance_valid(pr):
			fast["ms"] = maxf(fast["ms"], pr.linear_velocity.length()))
	await _goes_off()
	var far := (_at - still).slide(Vector3.UP)
	ok(_tick - lit_at >= 50 and _tick - lit_at <= 90, "%.0f grader: den springer efter %d ticks" % [turn, _tick - lit_at])
	ok(fast["ms"] > 10.0 and far.length() > 2.0, "%.0f grader: den skyder ikke af sted (%.1f m/s, %.1f m)" % [turn, fast["ms"], far.length()])
	ok(far.normalized().dot(way) > 0.9, "%.0f grader: den flyver %.0f grader ved siden af sin egen akse" % [turn, rad_to_deg(far.angle_to(way))])
	fact("liggende, %.0f grader: %.1f m på %d ticks, hurtigst %.1f m/s" % [turn, far.length(), _tick - lit_at, fast["ms"]])


func _thrown() -> void:
	await fresh(Vector3(0, 0, -3.6))
	var pr := await give(ID)
	_at = Vector3.INF
	await tap("grab")
	for i in 60:
		await frame()
		if _is_lit(pr):
			break
	ok(_is_lit(pr), "kastet på ham går den ikke i gang")
	var after := await _goes_off()
	ok(after >= 46, "kastet springer den %d ticks efter, at den har ramt" % after)
	ok(room.player.taken_ns == 0.0, "han får selv %.0f af at kaste den 3,6 m væk" % room.player.taken_ns)


## He has struck somebody with it and still has it: it leaves him when the time is up, the way he looks.
func _in_his_hands() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var pr := await give(ID)
	room.opponent.taken_ns = 0.0
	_at = Vector3.INF
	await hard()
	if not ok(_is_lit(pr), "slået hårdt på ham går den ikke i gang"):
		return
	room.opponent.queue_free()
	while is_instance_valid(pr) and float(pr.get_trait(&"ROCKET").get("_t")) < 0.75:
		await frame()
		if not ok(room.player.held == pr, "han har den ikke længere, mens den hvæser"):
			break
	await _goes_off()
	ok(room.player.held == null and (_at - room.player.global_position).z < -3.0, "den går af %s fra ham" % (_at - room.player.global_position))
	ok(not room.player.dead, "den tager livet af ham, der holdt den")


## How hard it is close by and further off, and past the edge there is nothing.
func _near_and_far() -> void:
	var took := []
	for m: float in [0.8, 1.6, 2.4, 3.6]:
		await fresh(Vector3(0, 0, -4.0))
		var o := room.opponent
		Blast.off(room, o.global_position + Vector3(m, 0.4, 0), room.player)
		await frame(40)
		took.append(o.taken_ns)
		if m < 1.0:
			ok(o.dead, "%.1f m fra den er kontormanden ikke slået ud (%.0f)" % [m, o.taken_ns])
			ok(o.hips().x < START.x - 0.4, "den sender ham ikke væk fra sig (%.1f m)" % (o.hips().x - START.x))
	ok(took[0] > took[1] and took[1] > took[2] and took[2] > 60.0 and took[3] == 0.0, "det aftager ikke udad: %s" % [took])
	fact("skade på kontormanden på 0,8, 1,6, 2,4 og 3,6 m: %s" % [took.map(func(t: float) -> int: return roundi(t))])


## He goes down from it and gets up again.
func _him() -> void:
	await fresh()
	var p := room.player
	Blast.off(room, p.global_position + Vector3(0.6, 0.3, 0), null)
	await frame(6)
	var took := p.taken_ns
	ok(took > 60.0 and took < p.max_ns * 0.6, "tæt på koster den ham %.0f af %.0f" % [took, p.max_ns])
	await frame(150)
	ok(not p.dead, "han dør af én gasflaske")
	fact("spilleren tæt på: %.0f af %.0f" % [took, p.max_ns])


func _another() -> void:
	await fresh()
	room.player.global_position = Vector3(0, 0, 5.0)
	var pr := await _bottle(Vector3(0, 0.32, -4.0))
	Blast.off(room, pr.global_position + Vector3(1.2, 0, 0), room.player)
	await frame(20)
	ok(not is_instance_valid(pr) or _is_lit(pr) or pr.state == Defs.PropState.BROKEN, "en gasflaske ved siden af går ikke med")


## In the storeroom: things, a table and cartons go, and what it all cost comes off the debt.
func _in_the_store() -> void:
	await close()
	var s := (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as Storeroom
	s.human = false
	s.with_opponent = false
	host.add_child(s)
	room = s
	await frame(30)
	s.player.global_position = Vector3(-4.4, 0.0, -2.0)
	var owed := s.ledger.left
	var worst := {"us": 0, "last": Time.get_ticks_usec()}
	watch(func() -> void:
		worst["us"] = maxi(worst["us"], Time.get_ticks_usec() - int(worst["last"]))
		worst["last"] = Time.get_ticks_usec())
	Blast.off(s, Vector3(-4.4, 0.6, -6.3), s.player)
	await frame(90)
	ok(owed - s.ledger.left > 3000, "gælden falder kun %d kr. ved skrivebordet" % (owed - s.ledger.left))
	ok(s._fallen.size() >= 1, "bordet står endnu")
	fact("ved skrivebordet: gælden faldt %d kr., %d stykker fast inventar væk, værste tick %.1f ms" % [owed - s.ledger.left, s._fallen.size(), worst["us"] / 1000.0])
