extends TestCase
## T11: every thing there is. A bot takes each of them, hits somebody light and hard, throws it at somebody, sees both of
## its traits happen, and wears it out on the right blow. What is pushed is pushed over or sent off instead.
##   tools/test t11:0/8     or some of them only:  T11_IDS=fire_axe,monitor tools/test t11

const NEAR := Vector3(0, 0, -1.15)
var _d: PropDef
var _hits: Array[HitEvent] = []
var _broke := 0


func run() -> void:
	var only := OS.get_environment("T11_IDS").split(",", false)
	var ids := PropRegistry.ids()
	for i in ids.size():
		if (only.is_empty() and mine(i)) or String(ids[i]) in only:
			_d = PropRegistry.get_def(ids[i])
			from_now()
			var before := fails.size()
			if _d.grip == Defs.Grip.PUSH:
				await _shove()
			else:
				await _blows()
				await _throw(3.0)
				await _last_chance()
				await _wear_out()
			for t in _d.traits:
				ok(seen(t) > 0, "%s: %s viste sig aldrig" % [_d.id, t])
			if fails.size() > before:
				fact("DUMPET %s" % _d.id)


func ok(good: bool, text: String) -> bool:
	if not good and fails.size() < 60:
		fails.append(text)
	return good


func _listen(on: bool) -> void:
	if on and not Events.trait_fired.is_connected(_note_trait):
		Events.trait_fired.connect(_note_trait)          # a fresh room lets go of it
	if on == Events.hit_landed.is_connected(_note):
		return
	if on:
		Events.hit_landed.connect(_note)
		Events.prop_broken.connect(_note_broken)
	else:
		Events.hit_landed.disconnect(_note)
		Events.prop_broken.disconnect(_note_broken)


func close() -> void:
	_listen(false)
	await super()


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.prop and not e.jet:
		_hits.append(e)


func _note_broken(p: Node3D, _by: Node3D) -> void:
	_broke += 1 if (p as Prop).def == _d else 0


## Picked up from the floor or off the wall by the button, then struck with light and hard.
func _blows() -> void:
	await fresh(Vector3(2.5, 0, 2.0))
	_listen(true)
	var p := room.player
	var pr := room.put(_d.id, START + Vector3(0, 1.2, -0.75))
	await frame()
	if pr.is_anchored():
		pr.position.y = 1.2
	else:
		pr.global_position.y = pr.height * 0.5 + 0.02
	await frame(10)
	p.intent.aim = Vector3.FORWARD
	p.intent.grab = true
	var t := 0
	while pr.state != Defs.PropState.HELD and t < 90:
		await frame()
		t += 1
	p.intent.grab = false
	if not ok(pr.state == Defs.PropState.HELD, "%s: kunne ikke tages" % _d.id):
		return
	ok(pr.def.anchor != Defs.Anchor.NONE or t <= 15, "%s: %d ticks om at blive taget" % [_d.id, t])
	await frame(40)
	ok(p.body.hand_gap() < 0.05, "%s: hånden er %.0f cm fra grebet" % [_d.id, p.body.hand_gap() * 100.0])
	ok(_d.grip == Defs.Grip.ONE_HAND or p.body.hand_gap(false) < 0.05, "%s: den anden hånd er %.0f cm fra grebet" % [_d.id, p.body.hand_gap(false) * 100.0])
	for heavy: bool in [false, true]:
		await fresh(NEAR)
		_listen(true)
		pr = await give(_d.id)
		_hits.clear()
		if heavy:
			await hard(50 if _d.can_be_held_down() else 40)
		else:
			await tap("attack")
		await frame(70)
		if heavy and _d.can_be_held_down():
			continue          # held down it sprays or runs
		ok(_hits.size() >= 1, "%s: %s slag ramte ikke" % [_d.id, "hårdt" if heavy else "let"])


func _throw(far: float) -> void:
	await fresh(Vector3(0, 0, -far))
	_listen(true)
	await give(_d.id)
	_hits.clear()
	await tap("grab")
	await frame(100)
	ok(_hits.size() >= 1, "%s: kastet fra %.0f m ramte ikke" % [_d.id, far])


## Some traits need more than a body in front of them.
func _last_chance() -> void:
	for t in _d.traits:
		if seen(t) > 0:
			continue
		await fresh(NEAR)
		_listen(true)
		var pr := await give(_d.id)
		var p := room.player
		match t:
			&"SHIELD":
				hit(p, room.opponent, 30.0, Vector3.BACK)
				await frame(20)
			&"SPRAY", &"SAW":
				await tap("attack", 90)
				await frame(20)
			&"REFLECT":
				var stone := room.put(&"pot_shard", START + Vector3(0, 1.3, -4.0))
				await frame()
				stone.let_go(Vector3(0, 1.2, 9.0), Vector3.ZERO, true)
				stone.instigator = room.opponent
				room.opponent.global_position = START + Vector3(0, 0, -4.5)
				await frame(9)
				await tap("attack")
				await frame(30)
			&"STICK":
				room.opponent.queue_free()
				p.global_position = Vector3(0, 0, -4.0)
				await frame(4)
				await hard()
				await frame(60)
			&"DOUBLE", &"SPILL", &"WET", &"SHATTER", &"CLOUD":
				if is_instance_valid(pr):
					while pr.hp > 1:
						pr.wear()
				await tap("attack")
				await frame(60)
			&"TETHER", &"ROLL":
				room.opponent.queue_free()
				await tap("grab")
				await frame(150)
			&"BAIT":
				room.opponent.global_position = START + Vector3(1.2, 0, -2.2)
				p.intent.aim = Vector3(-0.8, 0, -0.6)
				await tap("grab")
				await frame(240)
			&"TOPPLE":
				p.lose_item()
				room.opponent.queue_free()
				pr.set_state(Defs.PropState.LOOSE)
				pr.queue_free()
				pr = room.put(_d.id, START + Vector3(0, 0, -0.9))
				pr.global_position.y = pr.height * 0.5 + 0.01
				await frame()
				if pr.is_anchored():
					pr.anchor.rest.origin.y = pr.height * 0.5 + 0.01
					pr.come_loose()
				await frame(8)
				_knock(pr, 90.0)
				await frame(160)
			_:
				await hard()
				await frame(90)


## Holds for just as many blows as the list says, and leaves what it should.
func _wear_out() -> void:
	await fresh(NEAR)
	_listen(true)
	var pr := await give(_d.id)
	unload(pr)
	while pr.hp > 1:
		pr.wear()
	_broke = 0
	ok(pr.get_node_or_null("Wear") == null or _d.durability_hits == 1 or (pr.get_node("Wear") as Node3D).visible, "%s viser ikke slid" % _d.id)
	pr.hp = 2 if _d.durability_hits > 1 else 1
	for i in pr.hp:
		if i > 0:
			room.opponent.queue_free()
			add_foe(NEAR)
			room.player.global_position = START
			await frame(8)
		if not ok(_broke == 0, "%s gik i stykker et slag for tidligt" % _d.id):
			return
		await tap("attack")
		await frame(75)
	ok(_broke == 1, "%s gik ikke i stykker på det sidste slag" % _d.id)
	if not _d.breaks_into.is_empty() and _broke == 1:
		ok(room.player.held != null, "%s: der er ingen rest i hånden" % _d.id)


## Up to it from the front, the button, and it goes over or off, onto somebody who stands behind it.
func _shove() -> void:
	await fresh(Vector3(0, 0, -2.3))
	_listen(true)
	var pr := room.put(_d.id, START + Vector3(0, 0, -0.9))
	pr.position.y = pr.height * 0.5 + 0.01
	await frame()
	if pr.is_anchored():
		pr.anchor.rest.origin.y = pr.height * 0.5 + 0.01
	await frame(8)
	room.player.intent.grab = true
	await frame(90)
	room.player.intent.grab = false
	await frame(200)
	ok(_hits.size() >= 1, "%s: skubbet ramte den ingen" % _d.id)
	for t in _d.traits:
		if seen(t) == 0 and is_instance_valid(pr) and pr.state != Defs.PropState.BROKEN:
			while pr.hp > 1:
				pr.wear()
			add_foe(Vector3(0, 0, -2.6))
			await frame(6)
			_knock(pr, 110.0)
			await frame(160)


func _knock(pr: Prop, ns: float) -> void:
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = pr
	e.direction = Vector3.FORWARD
	e.point = pr.global_position
	e.impulse_ns = ns
	pr.struck(e)
