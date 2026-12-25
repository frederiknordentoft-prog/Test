extends TestCase
## T3: the hit lands exactly on windup + swing for every attack, and a miss freezes nobody.
## What lands is seen to touch him: a heavy thing, a pot with its clay and not only its leaves, and an opponent's fist.
## A quick and a hard blow with a pot are two things, and so are the throws.
## A pole does not go through the one it hits: it takes him along, or springs off him.

var _hits: Array[int] = []
var _start := -1


func run() -> void:
	Events.hit_landed.connect(_note)
	for a: Array in [["attack", &"jab"], ["attack", &"cross"], ["kick", &"kick"]]:
		for near: bool in [true, false]:
			await _swing(&"", a[0], a[1], near)
	for id: StringName in [&"office_chair", &"potted_plant", &"metal_rod", &"fire_extinguisher", &"chair_base", &"chair_back", &"plant_stem", &"shelf_board",
			&"water_jug", &"trash_bin", &"whiteboard", &"framed_picture", &"broom", &"wood_stick", &"soda_maker"]:
		for heavy: bool in [false, true]:
			if heavy and PropRegistry.get_def(id).traits.has(&"SPRAY"):
				continue          # held down it sprays instead
			for near: bool in [true, false]:
				await _swing(id, "heavy" if heavy else "attack", &"", near)
	for id: StringName in [&"foe_jab", &"foe_swing"]:
		await _foe(id)
	for a: Array in [[&"fire_extinguisher", false], [&"chair_base", true], [&"office_chair", false], [&"office_chair", true],
			[&"water_jug", false], [&"water_jug", true], [&"trash_bin", false], [&"trash_bin", true], [&"whiteboard", false], [&"whiteboard", true], [&"framed_picture", false]]:
		for away: float in [1.2, 1.6]:
			await _touch(a[0], a[1], away)
	for away: float in [2.0, 2.9]:
		await _touch(&"whiteboard", true, away)
	await _storms()
	for heavy: bool in [false, true]:
		for away: float in [1.0, 1.4]:
			await _pot(heavy, away)
			await _pot_after(heavy, away)
	for away: float in [1.0, 1.3]:
		await _pot_drawn(away)
	var quick := await _weight(&"metal_rod", false)
	var hard := await _weight(&"metal_rod", true)
	await _weight(&"fire_extinguisher", false)
	ok(hard > quick + 0.08, "stangen: hovedet er %.0f cm foran hoften i det hårde slag og %.0f i det lette" % [hard * 100.0, quick * 100.0])
	var pole := await _comes_round(&"metal_rod")
	var chair := await _comes_round(&"office_chair")
	ok(chair["ticks"] >= pole["ticks"] * 1.5, "stolen er %d ticks om at komme rundt, stangen %d: den vejer ingenting" % [chair["ticks"], pole["ticks"]])
	ok(chair["behind"] < 0.35, "stolen er %.0f %% rundt, når hoften er halvvejs: den slæber ikke efter" % (chair["behind"] * 100.0))
	await _ways()
	await _throws()
	for heavy: bool in [false, true]:
		for away: float in [1.0, 1.4, 1.7, 2.1]:
			await _not_through(heavy, away)
	for away: float in [2.0, 3.0, 3.8, 5.0]:
		await _springs_off(away)
	for id: StringName in [&"kick", &"cross", &"pot_light", &"foe_jab", &"foe_swing"]:
		for z: float in [-1.0, 1.0]:
			await _beside(id, z * 1.25)
	for id: StringName in [&"foe_jab", &"foe_swing"]:
		for away: float in [1.1, 1.25, 1.4]:
			await _fist(id, away)
		await _drives(id)
		await _stands(id)
	await _lands()
	for id: StringName in [&"foe_jab", &"foe_swing"]:
		await _takes(id)
	for away: float in [1.15, 1.2]:
		await _punch(&"cross", away)
	for away: float in [1.0, 1.1, 1.25]:
		var jab := await _punch(&"jab", away)
		var high := _hips_y
		var cross := await _punch(&"cross", away)
		ok(cross > jab * 1.5, "på %.2f m ser jab (%.0f cm) og cross (%.0f cm) ens ud" % [away, jab * 100.0, cross * 100.0])
		ok(_hips_y < high - 0.04, "på %.2f m står hoften i %.2f m i cross og %.2f i jab: han lægger sig i det lette slag" % [away, _hips_y, high])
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
	if button == "heavy":
		await hard()
	else:
		await tap(button)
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
	var can := PropRegistry.get_def(thing).traits.filter(func(t: StringName) -> bool: return t != &"HOOD")      # that one leaves his hands as it lands
	await give_with(thing, can)
	_hits.clear()
	var there := HitSweep.new()
	watch(func() -> void:
		if p.runner.active() and p.runner.at_contact():
			there.sweep_prop(p.get_world_3d(), p.held, p.body.prop_world, p.body.prop_world, p))
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(30)
	var name_ := "%s %s på %.1f m" % [thing, "hårdt" if heavy else "let", away]
	ok(_hits.size() == 1, "%s rammer %d gange" % [name_, _hits.size()])
	ok(there.found.has(room.opponent), "%s står i luften foran ham, når det rammer" % name_)


## The hard blow with a board is a run-up: two metres when nobody is in the way, and still at speed when it gets there.
func _storms() -> void:
	await fresh()
	var p := room.player
	await give(&"whiteboard")
	var from := p.global_position
	var seen := {"speed": 0.0}
	watch(func() -> void:
		if p.runner.active() and p.runner.tick == p.runner.def.contact_tick():
			seen["speed"] = p.velocity.length())
	await hard()
	await frame(40)
	var way := (p.global_position - from).dot(Vector3.FORWARD)
	ok(way > 1.7 and way < 2.4, "tavlen hårdt: han stormer %.1f m frem, skal være omkring 2" % way)
	ok(seen["speed"] > 2.5, "tavlen hårdt: han er nede på %.1f m/s, når det skal ramme" % seen["speed"])
	fact("tavlen hårdt: stormer %.1f m frem og har %.1f m/s på i træffet" % [way, seen["speed"]])


const SKULL_R := 0.12


static func _skull(head: Transform3D) -> Vector3:
	return head * Vector3(0.0, 0.1, 0.02)


## While they are held still the pot is whole and against his head, and it goes to pieces there.
func _pot(heavy: bool, away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var o := room.opponent
	await give(&"potted_plant")
	var seen := {"gap": INF, "burst": INF}
	var skull := func() -> Vector3:
		var pb := o.ragdoll.bones["Head"] as PhysicalBone3D
		return _skull(pb.global_transform * pb.body_offset.affine_inverse())
	var burst := func(was: Node3D, _by: Node3D) -> void:
		seen["burst"] = was.global_position.distance_to(skull.call())
	Events.prop_broken.connect(burst)
	watch(func() -> void:
		if p.runner.active() and p.runner.frozen() and p.runner.tick == p.runner.def.contact_tick() + 2:
			var pot := p.held
			var at: Vector3 = pot.global_transform.affine_inverse() * (skull.call() as Vector3)
			var clay := pot.shapes[0]
			var c := clay.shape as CylinderShape3D
			at -= clay.position
			seen["gap"] = Vector2(maxf(Vector2(at.x, at.z).length() - c.radius, 0.0), maxf(absf(at.y) - c.height * 0.5, 0.0)).length() - SKULL_R)
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(30)
	Events.prop_broken.disconnect(burst)
	var name_ := "potten %s på %.1f m" % ["hårdt" if heavy else "let", away]
	ok(seen["gap"] < 0.04, "%s står %.0f cm fra hans hoved, når den rammer" % [name_, seen["gap"] * 100.0])
	ok(seen["burst"] < 0.5, "%s springer %.1f m fra hans hoved" % [name_, seen["burst"]])
	fact("%s: %.0f cm fra hovedet i træffet" % [name_, seen["gap"] * 100.0])


## The quick one goes straight in and sends him reeling back, blind but on his feet; the hard one comes round from the
## side and puts him on the floor.
func _pot_after(heavy: bool, away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var o := room.opponent
	await give(&"potted_plant")
	var seen := {"side": 0.0, "down": false, "blind": false}
	watch(func() -> void:
		if p.held and p.runner.swinging():
			seen["side"] = maxf(seen["side"], absf(p.held.global_position.x - o.global_position.x))
		seen["blind"] = seen["blind"] or o.blind_s > 0.0
		seen["down"] = seen["down"] or o.is_down())
	var from := o.global_position
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(60)
	var name_ := "potten %s på %.1f m" % ["hårdt" if heavy else "let", away]
	var back := from.z - o.global_position.z
	ok(seen["down"] == heavy, "%s: han %s" % [name_, "går ned" if seen["down"] else "bliver stående"])
	ok(seen["blind"], "%s: han får ikke jord i øjnene" % name_)
	ok((seen["side"] > 0.3) == heavy, "%s kommer fra %.0f cm til siden" % [name_, seen["side"] * 100.0])
	fact("%s: fra %.0f cm til siden" % [name_, seen["side"] * 100.0])
	ok(heavy or back > 0.8, "%s: han vakler kun %.1f m baglæns" % [name_, back])


## The quick one is seen coming, straight up the screen: drawn back with the shoulders wound up over the back leg, and
## the clay clear of his own head, neck and shoulders in the camera's line from there until it has landed.
func _pot_drawn(away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	await give(&"potted_plant")
	var seen := {"clear": INF, "travels": 0.0, "wound": 0.0, "on": INF, "from": INF}
	var ahead := func(b: StringName) -> float: return (p.body.bone_world(b).origin - p.global_position).dot(p.facing())
	watch(func() -> void:
		if not p.held or not p.runner.active() or p.held.def.id != &"potted_plant" or p.runner.tick < p.runner.def.windup or p.runner.recovery_tick() > 0:
			return
		var clay := p.body.prop_world * p.held.shapes[0].position
		var out := (clay - p.global_position).dot(p.facing())
		seen["clear"] = minf(seen["clear"], _clear_of(p, clay))
		if p.runner.tick == p.runner.def.windup:
			seen["from"] = out
			var across := (p.body.bone_world(&"LeftUpperArm").origin - p.body.bone_world(&"RightUpperArm").origin).slide(Vector3.UP)
			seen["wound"] = -rad_to_deg(p.global_basis.x.signed_angle_to(across, Vector3.UP))
			seen["on"] = inverse_lerp(ahead.call(&"RightFoot"), ahead.call(&"LeftFoot"), ahead.call(&"Hips"))
		seen["travels"] = out - seen["from"])
	await tap("attack")
	await frame(30)
	var name_ := "potten let på %.1f m" % away
	ok(seen["wound"] > 60.0, "%s: skuldrene er kun trukket %.0f grader om" % [name_, seen["wound"]])
	ok(seen["on"] < 0.27, "%s: %.0f %% af vægten er på forreste ben før slaget" % [name_, seen["on"] * 100.0])
	ok(seen["travels"] > 0.8, "%s: leret går kun %.0f cm frem" % [name_, seen["travels"] * 100.0])
	ok(seen["clear"] > 0.17, "%s: hans egen krop dækker potten, %.0f cm fra den i kameraets linje" % [name_, seen["clear"] * 100.0])
	fact("%s: skuldrene trukket %.0f grader om, %.0f %% af vægten på forreste ben, leret går %.0f cm frem og er mindst %.0f cm fri af ham i kameraets linje" % [name_, seen["wound"], seen["on"] * 100.0, seen["travels"] * 100.0, seen["clear"] * 100.0])


## In the freeze his weight is on the front leg and his trunk behind the blow. Gives how far the head is ahead of the hips, m.
func _weight(thing: StringName, heavy: bool) -> float:
	await fresh(Vector3(0, 0, -1.6))
	var p := room.player
	await give(thing)
	var seen := {"head": 0.0, "on": 0.0}
	watch(func() -> void:
		if p.runner.active() and p.runner.frozen() and p.runner.tick == p.runner.def.contact_tick() + 2:
			var at := func(b: StringName) -> float: return (p.body.bone_world(b).origin - p.global_position).dot(p.facing())
			seen["head"] = at.call(&"Head") - at.call(&"Hips")
			seen["on"] = inverse_lerp(at.call(&"RightFoot"), at.call(&"LeftFoot"), at.call(&"Hips")))
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(40)
	var name_ := "%s %s" % [thing, "hårdt" if heavy else "let"]
	ok(seen["on"] > 0.6, "%s: kun %.0f %% af vægten er på forreste ben" % [name_, seen["on"] * 100.0])
	ok(seen["head"] > 0.15, "%s: hovedet er kun %.0f cm foran hoften" % [name_, seen["head"] * 100.0])
	fact("%s: %.0f %% på forreste ben, hovedet %.0f cm foran hoften" % [name_, seen["on"] * 100.0, seen["head"] * 100.0])
	return seen["head"]


## A hard blow with a thing, from where it is furthest back until it lands. Gives how many ticks it is about it after its
## first 10 degrees, and how much of its way round it has come when the hips have done half of theirs.
func _comes_round(thing: StringName) -> Dictionary:
	await fresh(Vector3(0, 0, -1.6))
	var p := room.player
	await give(thing)
	var turned: Array[float] = []      # the far end about the hips, degrees, one a tick
	var hips: Array[float] = []
	watch(func() -> void:
		if p.held and p.runner.active() and p.runner.tick >= p.runner.def.windup - 2 and p.runner.tick <= p.runner.def.contact_tick():
			var h := p.body.bone_world(&"Hips")
			var out := (p.body.prop_world * p.held.center_of_mass - h.origin).slide(Vector3.UP)
			turned.append(rad_to_deg(p.facing().signed_angle_to(out, Vector3.UP)))
			hips.append(rad_to_deg(p.facing().signed_angle_to(h.basis.z.slide(Vector3.UP), Vector3.UP))))
	await hard()
	await frame(40)
	for a: Array[float] in [turned, hips]:
		for i in range(1, a.size()):
			a[i] = a[i - 1] + wrapf(a[i] - a[i - 1], -180.0, 180.0)
	var from: float = turned.min()
	var ticks := turned.filter(func(d: float) -> bool: return d > from + 10.0).size()
	var half := 0
	while hips[half] < (hips.min() + hips[-1]) * 0.5:
		half += 1
	var behind := (turned[half] - from) / (turned[-1] - from)
	fact("%s hårdt: rundt på %d ticks, %.0f %% rundt når hoften er halvvejs" % [thing, ticks, behind * 100.0])
	return {"ticks": ticks, "behind": behind}


## No two of them come the same way: where the thing is about him at the end of the windup. The pole's quick one is over
## his left shoulder, its hard one high on his right, the chair low on his right, the extinguisher and the jug over his
## head, and the board in front of his chest.
func _ways() -> void:
	for a: Array in [[&"metal_rod", false, -120.0, -30.0, 1.2, 1.7], [&"metal_rod", true, 30.0, 150.0, 1.5, 2.2],
			[&"office_chair", true, 30.0, 150.0, 0.5, 1.2], [&"fire_extinguisher", false, INF, INF, 1.65, 2.4],
			[&"water_jug", false, INF, INF, 1.8, 2.5], [&"water_jug", true, INF, INF, 1.7, 2.5], [&"whiteboard", false, INF, INF, 0.9, 1.4], [&"whiteboard", true, INF, INF, 0.8, 1.3]]:
		await fresh(Vector3(0, 0, -1.6))
		var p := room.player
		await give(a[0])
		var seen := {"y": INF, "side": INF}
		watch(func() -> void:
			if p.held and p.runner.active() and p.runner.tick == p.runner.def.windup:
				var at := p.body.prop_world * p.held.center_of_mass
				seen["y"] = at.y
				seen["side"] = -rad_to_deg(p.facing().signed_angle_to((at - p.body.bone_world(&"Hips").origin).slide(Vector3.UP), Vector3.UP)))
		if a[1]:
			await hard()
		else:
			await tap("attack")
		await frame(40)
		var name_ := "%s %s" % [a[0], "hårdt" if a[1] else "let"]
		ok(seen["y"] > a[4] and seen["y"] < a[5], "%s begynder %.2f m over gulvet, skal være %.2f til %.2f" % [name_, seen["y"], a[4], a[5]])
		ok(a[2] == INF or seen["side"] > a[2] and seen["side"] < a[3], "%s begynder %.0f grader til højre for ham, skal være %.0f til %.0f" % [name_, seen["side"], a[2], a[3]])
		fact("%s begynder %.2f m over gulvet, %.0f grader til højre" % [name_, seen["y"], seen["side"]])


## Over the shoulder, flat round from the side, up from below, over the head, like a tray and up from the knees: seen on
## the thing at the end of the windup.
func _throws() -> void:
	for a: Array in [[&"potted_plant", 1.3, 2.0], [&"metal_rod", 0.85, 1.25], [&"fire_extinguisher", 0.3, 0.8],
			[&"water_jug", 1.8, 2.5], [&"framed_picture", 0.8, 1.25], [&"whiteboard", 0.5, 0.95]]:
		await fresh(Vector3(0, 0, -3.0))
		var p := room.player
		await give(a[0])
		var seen := {"y": INF}
		watch(func() -> void:
			if p.held and p.runner.active() and p.runner.tick == p.runner.def.windup:
				seen["y"] = p.held.global_position.y)
		await tap("grab")
		await frame(30)
		ok(seen["y"] > a[1] and seen["y"] < a[2], "%s kastes fra %.2f m over gulvet, skal være %.2f til %.2f" % [a[0], seen["y"], a[1], a[2]])
		fact("%s kastes fra %.2f m over gulvet" % [a[0], seen["y"]])


## How near the middle of the pole's length comes to the line up through his trunk from one tick to the next, m, in between too:
## it can be on one side of him in one tick and on the other in the next.
func _near_trunk(pole: Array[Vector3], trunk: Array[Vector3], pole_was: Array[Vector3], trunk_was: Array[Vector3]) -> float:
	var least := INF
	for i in 8:
		var f := (i + 1) / 8.0
		var n := Geometry3D.get_closest_points_between_segments(pole_was[0].lerp(pole[0], f), pole_was[1].lerp(pole[1], f), trunk_was[0].lerp(trunk[0], f), trunk_was[1].lerp(trunk[1], f))
		least = minf(least, n[0].distance_to(n[1]))
	return least


func _pole_ends(p: Player, rod: Prop) -> Array[Vector3]:
	var at := p.body.prop_world if p.held == rod else rod.global_transform
	return [at * Vector3(0, -rod.height * 0.5, 0), at * Vector3(0, rod.height * 0.5, 0)]


func _trunk() -> Array[Vector3]:
	var bones := room.opponent.ragdoll.bones
	return [(bones["Hips"] as Node3D).global_position, (bones["UpperChest"] as Node3D).global_position]


func _not_through(heavy: bool, away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var rod := await give(&"metal_rod")
	var from := room.opponent.hips()
	var was := {"pole": _pole_ends(p, rod), "trunk": _trunk()}
	var seen := {"near": INF, "moved": 0.0}
	watch(func() -> void:
		var pole := _pole_ends(p, rod)
		var trunk := _trunk()
		if p.runner.active() and p.runner.recovery_tick() > 0:
			seen["near"] = minf(seen["near"], _near_trunk(pole, trunk, was["pole"], was["trunk"]))
			if p.runner.recovery_tick() == 8:
				seen["moved"] = (room.opponent.hips() - from).slide(Vector3.UP).length()
		was["pole"] = pole
		was["trunk"] = trunk)
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(50)
	var name_ := "stangen %s på %.1f m" % ["hårdt" if heavy else "let", away]
	ok(seen["near"] > 0.08, "%s går gennem ham: %.0f cm fra midten af kroppen" % [name_, seen["near"] * 100.0])
	if heavy:
		ok(seen["moved"] > 0.3, "%s tager ham kun %.0f cm med på 8 ticks" % [name_, seen["moved"] * 100.0])
	fact("%s: mindst %.0f cm fra midten af kroppen, han er %.0f cm væk efter 8 ticks" % [name_, seen["near"] * 100.0, seen["moved"] * 100.0])


## Thrown it lands flat across him and is off him again before he has folded over it.
func _springs_off(away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var rod := await give(&"metal_rod")
	_hits.clear()
	var was := {"pole": _pole_ends(p, rod), "trunk": _trunk()}
	var seen := {"near": INF, "across": -1.0, "off": -1}
	watch(func() -> void:
		var pole := _pole_ends(p, rod)
		var trunk := _trunk()
		if not _hits.is_empty() and rod.freeze_ticks == 0:
			var near := _near_trunk(pole, trunk, was["pole"], was["trunk"])
			seen["near"] = minf(seen["near"], near)
			if seen["across"] < 0.0:
				seen["across"] = rad_to_deg((pole[1] - pole[0]).slide(Vector3.UP).angle_to(Vector3.RIGHT))
				seen["across"] = minf(seen["across"], 180.0 - seen["across"])
			if seen["off"] < 0 and near > 0.35:
				seen["off"] = now() - _hits[0]
		was["pole"] = pole
		was["trunk"] = trunk)
	await tap("grab")
	await frame(90)
	var name_ := "stangen kastet på %.1f m" % away
	if not ok(_hits.size() == 1, "%s rammer %d gange" % [name_, _hits.size()]):
		return
	ok(seen["near"] > 0.08, "%s går gennem ham: %.0f cm fra midten af kroppen" % [name_, seen["near"] * 100.0])
	ok(seen["off"] > 0 and seen["off"] <= 9, "%s hænger på ham i %d ticks" % [name_, seen["off"]])
	if away >= 3.0:      # closer than that it has no time to come round
		ok(seen["across"] < 25.0, "%s ligger %.0f grader skævt på ham" % [name_, seen["across"]])
	fact("%s: ligger %.0f grader skævt på ham, %.0f cm fra midten af kroppen, fri efter %d ticks" % [name_, seen["across"], seen["near"] * 100.0, seen["off"]])


const BESIDE_DEG := 15.0       ## at least this far off the camera's own line, or a back hides the blow


## Straight up or down the screen the attacker steps out to the side, and a kick still sends him the way it was aimed,
## from the place where the sole is.
func _beside(id: StringName, z: float) -> void:
	await fresh(Vector3(0, 0, z))
	var p := room.player
	var o := room.opponent
	var kick := id == &"kick"
	var his := kick or id in [&"cross", &"pot_light"]
	var by: Actor = p if his else o
	var at: Actor = o if his else p
	p.intent.aim = Vector3(0, 0, signf(z))
	p.face(p.intent.aim)
	o.face(-p.intent.aim)
	o._last_seen = p.global_position
	if id == &"pot_light":
		await give(&"potted_plant")
	await frame(12)
	var seen := {"off": 0.0, "way": INF, "high": 0.0}
	var land := func(e: HitEvent) -> void:
		var to := (at.global_position - by.global_position).slide(Vector3.UP)
		seen["off"] = rad_to_deg(atan2(absf(to.x), absf(to.z)))
		seen["way"] = rad_to_deg(e.direction.angle_to(p.intent.aim))
		seen["high"] = e.point.y
	Events.hit_landed.connect(land)
	if kick:
		await tap("kick")
	elif his:
		p.combo = 1
		p._since_attack = 0
		await tap("attack")
	else:
		o._begin(AttackLib.get_attack(id))
	await frame(40)
	Events.hit_landed.disconnect(land)
	var name_ := "%s %s i billedet" % [id, "op" if (z < 0.0) == his else "ned"]
	ok(seen["off"] > BESIDE_DEG, "%s: han står kun %.0f grader ved siden af kameraets linje" % [name_, seen["off"]])
	if kick:
		ok(seen["way"] < 5.0, "%s: sender ham %.0f grader skævt" % [name_, seen["way"]])
		ok(seen["high"] < 1.0, "%s: træffet ligger %.2f m oppe, over foden" % [name_, seen["high"]])
	fact("%s: %.0f grader ved siden af kameraets linje" % [name_, seen["off"]])


## The knuckles are at the player's head while the blow holds him, and he is seen to give way for it.
func _fist(id: StringName, away: float) -> void:
	await fresh(Vector3(0, 0, -away))
	var o := room.opponent
	var p := room.player
	o._last_seen = p.global_position
	o.face(Vector3.BACK, 1.0)
	var from := _skull(p.body.bone_world(&"Head"))
	var seen := {"gap": INF, "drawn": INF, "gone": 0.0, "at_once": 0.0, "apart": 0.0, "clear": 0.0}
	watch(func() -> void:
		if o.runner.at_contact():
			seen["at_once"] = _skull(p.body.bone_world(&"Head")).distance_to(from)
		if o.runner.active() and o.runner.frozen() and p.freeze_ticks == 2:
			var fist := o.body.bone_world(&"RightHand") * ActorBody.KNUCKLES
			var at := _skull(p.body.bone_world(&"Head"))
			seen["gap"] = fist.distance_to(at) - SKULL_R
			seen["drawn"] = 0.0 if o.ragdoll.kinematic.has("RightLowerArm") else INF
			seen["gone"] = at.distance_to(from)
			seen["apart"] = at.distance_to(_skull(o.body.bone_world(&"Head")))
			seen["clear"] = _clear_of(p, fist))
	o._begin(AttackLib.get_attack(id))
	await frame(60)
	var name_ := "%s på %.1f m" % [id, away]
	ok(seen["gap"] < 0.04, "%s: næven er %.0f cm fra hovedet, når den rammer" % [name_, seen["gap"] * 100.0])
	ok(seen["drawn"] == 0.0, "%s: armen tegnes ikke, hvor slaget er" % name_)
	ok(seen["gone"] > 0.06, "%s: hovedet giver sig kun %.0f cm" % [name_, seen["gone"] * 100.0])
	ok(seen["at_once"] > 0.06, "%s: hovedet har kun givet sig %.0f cm på træffets egen tick" % [name_, seen["at_once"] * 100.0])
	ok(seen["apart"] > 0.58, "%s: han står hoved mod hoved med ham, %.0f cm imellem" % [name_, seen["apart"] * 100.0])
	ok(seen["clear"] > 0.09, "%s: spillerens egen krop dækker næven, %.0f cm fra den i kameraets linje" % [name_, seen["clear"] * 100.0])
	fact("%s: næven %.0f cm fra hovedet, som giver sig %.0f cm (%.0f på træffets egen tick), hovederne %.0f cm fra hinanden, næven %.0f cm fri af hans krop i kameraets linje" % [name_, seen["gap"] * 100.0, seen["gone"] * 100.0, seen["at_once"] * 100.0, seen["apart"] * 100.0, seen["clear"] * 100.0])


## How far the game's line of sight to `at` passes from the middle of his neck and shoulders, m.
func _clear_of(p: Player, at: Vector3) -> float:
	var eye := at + Basis(Vector3.RIGHT, deg_to_rad(-CameraRig.PITCH)) * Vector3.BACK * 2.0
	var least := INF
	for ends: Array in [[&"UpperChest", &"Head"], [&"UpperChest", &"LeftUpperArm"], [&"UpperChest", &"RightUpperArm"]]:
		var near := Geometry3D.get_closest_points_between_segments(at, eye, p.body.bone_world(ends[0]).origin, p.body.bone_world(ends[1]).origin)
		least = minf(least, near[0].distance_to(near[1]))
	return least


## His whole body is in it, seen on the body he is drawn with: back over the back leg in the windup, then the hips come
## round and on to the front leg with the head ahead of them.
func _drives(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.25))
	var o := room.opponent
	var p := room.player
	o._last_seen = p.global_position
	o.face(Vector3.BACK, 1.0)
	var at := func(b: String) -> Vector3:
		if o.ragdoll.kinematic.has(b):
			return o.body.bone_world(StringName(b)).origin      # drawn where the blow is, not where the body has got to
		var pb := o.ragdoll.bones[b] as PhysicalBone3D
		return (pb.global_transform * pb.body_offset.affine_inverse()).origin
	var ahead := func(b: String) -> float: return (at.call(b) as Vector3).dot(o.facing())
	var on := func() -> float: return inverse_lerp(ahead.call("RightFoot"), ahead.call("LeftFoot"), ahead.call("Hips"))
	var turned := func() -> float:
		return rad_to_deg(o.global_basis.x.signed_angle_to((at.call("LeftUpperLeg") - at.call("RightUpperLeg")).slide(Vector3.UP), Vector3.UP))
	var seen := {"back": INF, "wound": INF, "on": 0.0, "round": 0.0, "head": 0.0, "chest": 0.0}
	watch(func() -> void:
		if not o.runner.active():
			return
		if o.runner.tick == o.runner.def.windup:
			seen["back"] = on.call()
			seen["wound"] = turned.call()
		elif o.runner.frozen() and p.freeze_ticks == 2:
			seen["on"] = on.call()
			seen["round"] = turned.call() - seen["wound"]
			seen["head"] = ahead.call("Head") - ahead.call("Hips")
			seen["chest"] = (at.call("UpperChest") - p.body.bone_world(&"UpperChest").origin).slide(Vector3.UP).length())
	o._begin(AttackLib.get_attack(id))
	await frame(45)
	ok(seen["back"] < 0.5, "%s: %.0f %% af vægten er på forreste ben, før han slår" % [id, seen["back"] * 100.0])
	ok(seen["on"] > 0.75, "%s: kun %.0f %% af vægten er på forreste ben, når det rammer" % [id, seen["on"] * 100.0])
	ok(seen["round"] > 45.0, "%s: hoften drejer kun %.0f grader med" % [id, seen["round"]])
	ok(seen["head"] > 0.15, "%s: hovedet er kun %.0f cm foran hoften" % [id, seen["head"] * 100.0])
	fact("%s: vægten går fra %.0f til %.0f %% på forreste ben, hoften drejer %.0f grader, hovedet er %.0f cm foran hoften, brysterne %.0f cm fra hinanden" % [id, seen["back"] * 100.0, seen["on"] * 100.0, seen["round"], seen["head"] * 100.0, seen["chest"] * 100.0])


const FLAT_M := 0.125          ## ankle of a foot that stands on the whole sole, m; at most


## After his own blow he has his weight on a foot, sinks over it, and then moves on in short steps. Seen on the body, not
## on the animation it follows.
func _stands(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.25))
	var o := room.opponent
	o.passive = false
	o._last_seen = room.player.global_position
	o.face(Vector3.BACK, 1.0)
	var seen := {"ticks": 0, "stood": 0, "from": o.hips().y, "low": INF}
	watch(func() -> void:
		if o.runner.active() and o.runner.recovery_tick() <= 0:
			return
		seen["ticks"] += 1
		seen["low"] = minf(seen["low"], o.hips().y)
		for side: String in ["Left", "Right"]:
			var pb := o.ragdoll.bones[side + "Foot"] as PhysicalBone3D
			if (pb.global_transform * pb.body_offset.affine_inverse()).origin.y < FLAT_M:
				seen["stood"] += 1
				break)
	o._begin(AttackLib.get_attack(id))
	await frame(85)
	var stood: float = seen["stood"] / float(maxi(seen["ticks"], 1))
	var sank: float = seen["from"] - seen["low"]
	ok(stood > 0.85, "%s: bagefter står han kun på en hel fod %.0f %% af tiden" % [id, stood * 100.0])
	ok(sank > 0.06, "%s: hoften synker kun %.0f cm bagefter" % [id, sank * 100.0])
	fact("%s: står på en hel fod %.0f %% af tiden bagefter, hoften synker %.0f cm" % [id, stood * 100.0, sank * 100.0])


## The big blow carries him on: the back foot pushes from the floor until the hit stop is over, comes through and is down
## ahead of the front one within 10 ticks, and there he stands on both with his hips over them. Seen on the body he is drawn with.
func _lands() -> void:
	await fresh(Vector3(0, 0, -1.25))
	var o := room.opponent
	o._last_seen = room.player.global_position
	o.face(Vector3.BACK, 1.0)
	var at := func(b: String) -> Transform3D:
		if o.ragdoll.kinematic.has(b):
			return o.body.bone_world(StringName(b))
		var pb := o.ragdoll.bones[b] as PhysicalBone3D
		return pb.global_transform * pb.body_offset.affine_inverse()
	var ball := func(side: String) -> Vector3:
		return (at.call(side + "Foot") as Transform3D) * o.body.skeleton.get_bone_pose_position(o.body.skeleton.find_bone(side + "Toes"))
	var seen := {"pushes": 0.0, "up": 0.0, "ahead": INF, "hips": 0.0}
	watch(func() -> void:
		var r := o.runner
		if not r.active() or r.tick < r.def.contact_tick():
			return
		var foot: Vector3 = ball.call("Right")
		if r.recovery_tick() <= 0:
			seen["pushes"] = maxf(seen["pushes"], foot.y)
		elif r.recovery_tick() > 10:
			var on := ((at.call("LeftFoot") as Transform3D).origin + (at.call("RightFoot") as Transform3D).origin) * 0.5
			seen["up"] = maxf(seen["up"], foot.y)
			seen["ahead"] = minf(seen["ahead"], (foot - (ball.call("Left") as Vector3)).dot(o.facing()))
			seen["hips"] = maxf(seen["hips"], absf(((at.call("Hips") as Transform3D).origin - on).dot(o.facing()))))
	o._begin(AttackLib.get_attack(&"foe_swing"))
	await frame(66)
	ok(seen["pushes"] < 0.03, "foe_swing: bageste fod er %.0f cm oppe i træffet" % [seen["pushes"] * 100.0])
	ok(seen["up"] < 0.05, "foe_swing: foden er %.0f cm oppe, efter den er sat ned" % [seen["up"] * 100.0])
	ok(seen["ahead"] > 0.1, "foe_swing: bageste fod sættes kun %.0f cm foran den forreste" % [seen["ahead"] * 100.0])
	ok(seen["hips"] < 0.15, "foe_swing: hoften er %.0f cm fra midt mellem fødderne, når han er landet" % [seen["hips"] * 100.0])
	fact("foe_swing: bageste fod er %.0f cm oppe i træffet, lander %.0f cm foran den forreste og er så højst %.0f cm oppe, hoften højst %.0f cm fra midt imellem" % [seen["pushes"] * 100.0, seen["ahead"] * 100.0, seen["up"] * 100.0, seen["hips"] * 100.0])


## The blow runs on through the player after the hit stop: shoulders round, hips down and a foot out to catch them, and he
## never just stands there with his arms hanging.
func _takes(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.25))
	var o := room.opponent
	var p := room.player
	o._last_seen = p.global_position
	o.face(Vector3.BACK, 1.0)
	var at := func(b: StringName) -> Vector3: return p.body.bone_world(b).origin
	var across := func() -> Vector3: return (at.call(&"LeftUpperArm") - at.call(&"RightUpperArm")).slide(Vector3.UP)
	var apart := func() -> float: return (at.call(&"LeftFoot") - at.call(&"RightFoot")).slide(Vector3.UP).length()
	var was := {"across": across.call(), "hips": at.call(&"Hips").y, "at": at.call(&"Hips"), "apart": apart.call()}
	var from: Vector3 = at.call(&"Head")
	var seen := {"round": 0.0, "sank": 0.0, "out": 0.0, "hand": INF, "gone": 0.0, "with": 0.0, "sent": 0.0}
	watch(func() -> void:
		if p.doing != Player.Do.HURT:
			return
		seen["round"] = maxf(seen["round"], rad_to_deg((was["across"] as Vector3).angle_to(across.call())))
		seen["sank"] = maxf(seen["sank"], was["hips"] - at.call(&"Hips").y)
		seen["out"] = maxf(seen["out"], apart.call() - was["apart"])
		# with his head furthest out: how much of the way the hips have gone with it, on to the foot that is put out
		var gone := (at.call(&"Head") - from).slide(Vector3.UP) as Vector3
		if gone.length() > seen["gone"]:
			seen["gone"] = gone.length()
			seen["with"] = (at.call(&"Hips") - was["at"]).dot(gone.normalized()) / gone.length()
		seen["hand"] = minf(seen["hand"], minf(at.call(&"LeftHand").y, at.call(&"RightHand").y) - at.call(&"Hips").y))
	o._begin(AttackLib.get_attack(id))
	await frame(60)
	seen["sent"] = p.global_position.distance_to(o.global_position) - o.runner.def.stand_m if o.runner.active() else 0.0
	if id == &"foe_swing":
		ok(seen["sent"] > 0.3, "%s: slaget sender ham kun %.0f cm væk" % [id, seen["sent"] * 100.0])
		fact("%s: slaget sender ham %.0f cm væk" % [id, seen["sent"] * 100.0])
	ok(seen["round"] > 15.0, "%s: hans skuldre følger kun slaget %.0f grader" % [id, seen["round"]])
	ok(seen["sank"] > 0.05, "%s: hans hofte synker kun %.0f cm" % [id, seen["sank"] * 100.0])
	ok(seen["out"] > 0.08, "%s: han sætter kun foden %.0f cm ud" % [id, seen["out"] * 100.0])
	ok(seen["with"] > 0.5, "%s: hoften går kun %.0f %% af hovedets vej med ud over støttefoden" % [id, seen["with"] * 100.0])
	ok(seen["hand"] > 0.0, "%s: armene hænger %.0f cm under hoften" % [id, -seen["hand"] * 100.0])
	fact("%s: skuldrene følger slaget %.0f grader, hoften synker %.0f cm, foden går %.0f cm ud, hænderne %.0f cm over hoften, som går %.0f %% af hovedets vej med" % [id, seen["round"], seen["sank"] * 100.0, seen["out"] * 100.0, seen["hand"] * 100.0, seen["with"] * 100.0])


var _hips_y := 0.0              ## how high his hips were in the freeze of the last _punch, m

## The player's own fists the same: at the head, which goes. Gives how far, m. The cross has his body behind it: the hips
## come round from the windup and stand over the front leg with the head ahead of them.
func _punch(id: StringName, away: float) -> float:
	await fresh(Vector3(0, 0, -away))
	var p := room.player
	var o := room.opponent
	if id == &"cross":
		p.combo = 1
		p._since_attack = 0
	var seen := {"gap": INF, "gone": 0.0, "from": Vector3.ZERO, "bone": &"", "on": 0.0, "head": 0.0, "back": INF, "round": 0.0}
	var ahead := func(b: StringName) -> float: return (p.body.bone_world(b).origin - p.global_position).dot(p.facing())
	var turned := func() -> float:
		return rad_to_deg(p.global_basis.x.signed_angle_to((p.body.bone_world(&"LeftUpperLeg").origin - p.body.bone_world(&"RightUpperLeg").origin).slide(Vector3.UP), Vector3.UP))
	var land := func(e: HitEvent) -> void: seen["bone"] = e.bone
	Events.hit_landed.connect(land)
	watch(func() -> void:
		if not p.runner.active() or p.runner.def.id != id:
			return
		var at := _skull(o.head())
		if p.runner.tick < p.runner.def.contact_tick():
			seen["from"] = at
			seen["back"] = minf(seen["back"], turned.call())
		elif p.runner.frozen() and p.runner.tick == p.runner.def.contact_tick() + 2:
			seen["gap"] = (p.body.hand_world(id == &"jab") * ActorBody.KNUCKLES).distance_to(at) - SKULL_R
			seen["gone"] = at.distance_to(seen["from"])
			seen["head"] = ahead.call(&"Head") - ahead.call(&"Hips")
			seen["on"] = inverse_lerp(ahead.call(&"RightFoot"), ahead.call(&"LeftFoot"), ahead.call(&"Hips"))
			seen["round"] = turned.call() - seen["back"]
			_hips_y = p.body.bone_world(&"Hips").origin.y)
	await tap("attack")
	await frame(30)
	Events.hit_landed.disconnect(land)
	var name_ := "%s på %.2f m" % [id, away]
	ok(seen["gap"] < 0.04, "%s: næven er %.0f cm fra hovedet, når den rammer" % [name_, seen["gap"] * 100.0])
	fact("%s: næven %.0f cm fra hovedet, som giver sig %.0f cm (%s)" % [name_, seen["gap"] * 100.0, seen["gone"] * 100.0, seen["bone"]])
	if id == &"cross":
		ok(seen["round"] > 45.0, "%s: hoften drejer kun %.0f grader med" % [name_, seen["round"]])
		ok(seen["on"] > 0.6, "%s: kun %.0f %% af vægten er på forreste ben" % [name_, seen["on"] * 100.0])
		ok(seen["head"] > 0.15, "%s: hovedet er kun %.0f cm foran hoften" % [name_, seen["head"] * 100.0])
	fact("%s: hoften i %.2f m, drejet %.0f grader, %.0f %% på forreste ben, hovedet %.0f cm foran hoften" % [name_, _hips_y, seen["round"], seen["on"] * 100.0, seen["head"] * 100.0])
	return seen["gone"]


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
