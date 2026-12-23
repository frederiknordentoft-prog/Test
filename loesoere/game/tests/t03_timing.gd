extends TestCase
## T3: the hit lands exactly on windup + swing for every attack, and a miss freezes nobody.
## A heavy thing that lands is seen to touch him.

var _hits: Array[int] = []
var _start := -1


func run() -> void:
	Events.hit_landed.connect(_note)
	for a: Array in [["attack", &"jab"], ["attack", &"cross"], ["kick", &"kick"]]:
		for near: bool in [true, false]:
			await _swing(&"", a[0], a[1], near)
	for id: StringName in [&"office_chair", &"potted_plant", &"metal_rod", &"fire_extinguisher", &"chair_base", &"chair_back", &"plant_stem", &"shelf_board"]:
		for heavy: bool in [false, true]:
			if heavy and PropRegistry.get_def(id).traits.has(&"SPRAY"):
				continue          # held down it sprays instead
			for near: bool in [true, false]:
				await _swing(id, "heavy" if heavy else "attack", &"", near)
	for id: StringName in [&"foe_jab", &"foe_swing"]:
		await _foe(id)
	for a: Array in [[&"fire_extinguisher", false], [&"chair_base", true], [&"office_chair", false], [&"office_chair", true]]:
		for away: float in [1.2, 1.6]:
			await _touch(a[0], a[1], away)
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Actor:
		_hits.append(now())


func _swing(thing: StringName, button: String, want: StringName, near: bool) -> void:
	await fresh(Vector3(0, 0, -1.0) if near else Vector3.INF)
	var p := room.player
	if thing:
		await give(thing)
	if want == &"cross":
		p.combo = 1
		p._since_attack = 0
	_hits.clear()
	_start = -1
	var seen: Array[AttackDef] = [null]
	var frozen := [0]
	var last := [-1]
	watch(func() -> void:
		if p.runner.active():
			if _start < 0:
				_start = now() - p.runner.tick
			seen[0] = p.runner.def
			frozen[0] += 1 if p.runner.frozen() else 0
			last[0] = now())
	await tap("attack" if button == "heavy" else button, 40 if button == "heavy" else 3)
	await frame(70)
	var name_ := "%s%s" % [thing + " " if thing else "", seen[0].id if seen[0] else "intet"]
	if not ok(seen[0] != null and (want == &"" or seen[0].id == want), "%s: forkert angreb" % name_):
		return
	var d := seen[0]
	if thing:
		ok((d.id == p_heavy(thing)) == (button == "heavy"), "%s: %s gav %s" % [thing, button, d.id])
	if near:
		if ok(_hits.size() == 1, "%s rammer %d gange på 1,0 m" % [name_, _hits.size()]):
			ok(_hits[0] - _start == d.contact_tick(), "%s rammer på tick %d, skal være %d" % [name_, _hits[0] - _start, d.contact_tick()])
			ok(frozen[0] == d.hitstop, "%s fryser %d ticks, skal være %d" % [name_, frozen[0], d.hitstop])
	else:
		ok(_hits.is_empty(), "%s rammer luften" % name_)
		ok(frozen[0] == 0, "%s fryser %d ticks ved et miss" % [name_, frozen[0]])
		ok(last[0] - _start == d.total_ticks(false), "%s varer %d ticks ved et miss, skal være %d" % [name_, last[0] - _start, d.total_ticks(false)])


## Where the thing stands still in the freeze, it is up against him.
func _touch(thing: StringName, heavy: bool, away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	await give(thing)
	_hits.clear()
	var there := HitSweep.new()
	watch(func() -> void:
		if p.runner.active() and p.runner.at_contact():
			there.sweep_prop(p.get_world_3d(), p.held, p.body.prop_world, p.body.prop_world, p))
	await tap("attack", 40 if heavy else 3)
	await frame(30)
	var name_ := "%s %s på %.1f m" % [thing, "hårdt" if heavy else "let", away]
	ok(_hits.size() == 1, "%s rammer %d gange" % [name_, _hits.size()])
	ok(there.found.has(room.opponent), "%s står i luften foran ham, når det rammer" % name_)


func p_heavy(thing: StringName) -> StringName:
	return PropRegistry.get_def(thing).heavy.id


func _foe(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.2))
	var o := room.opponent
	o._last_seen = room.player.global_position
	o.face(Vector3.BACK, 1.0)
	_hits.clear()
	_start = -1
	watch(func() -> void:
		if o.runner.active() and _start < 0:
			_start = now() - o.runner.tick)
	o._begin(AttackLib.get_attack(id))
	var d := o.runner.def
	await frame(60)
	ok(d.windup >= 18, "%s varsles kun i %d ticks (mindst 18)" % [id, d.windup])
	if ok(_hits.size() == 1, "%s rammer %d gange" % [id, _hits.size()]):
		ok(_hits[0] - _start == d.contact_tick(), "%s rammer på tick %d, skal være %d" % [id, _hits[0] - _start, d.contact_tick()])
