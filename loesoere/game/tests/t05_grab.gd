extends TestCase
## T5: at most 15 ticks from the press to HELD, standing, running and in a roll; and the hands stay on the grips.
## Every blow and throw with something over his head, before his chest or in each hand: feet that stand, no jumps, no
## thing through himself. And what shows on a body that has something wrong with it.

const THINGS: Array[StringName] = [&"office_chair", &"potted_plant", &"metal_rod", &"fire_extinguisher", &"chair_base", &"plant_stem",
	&"water_jug", &"trash_bin", &"whiteboard", &"framed_picture", &"broom", &"wood_stick", &"soda_maker", &"leaf_blower"]


func run() -> void:
	var worst := 0
	for id in THINGS:
		for way: String in ["stående", "i løb", "i rul"]:
			var t := await _pick(id, way)
			worst = maxi(worst, t)
			ok(t >= 0 and t <= 15, "%s %s: %s" % [id, way, "blev ikke grebet" if t < 0 else "%d ticks" % t])
	fact("langsomste greb: %d ticks" % worst)
	for id in THINGS:
		await _hands(id)
	for id: StringName in [&"fire_extinguisher", &"metal_rod", &"whiteboard"]:
		await _tear(id)
	for left: bool in [false, true]:
		for ticks: int in [3, 40]:
			await _low(left, ticks)
	await _part()
	for id: StringName in [&"water_jug", &"trash_bin", &"whiteboard", &"framed_picture"]:
		for left: bool in [false, true]:
			for how: String in ["let", "hårdt", "kast", "liggende"]:
				await _measured(id, how, left)
	await _two()
	for id: StringName in [&"soda_maker", &"leaf_blower", &"trash_bin"]:
		await _points(id)
	await _shows()
	await _dies()


const DEEP_TICKS := 6         ## a thing that turns over close to him may brush him for this long


## The limits for a pose, from the press until he stands with it again.
func _measured(id: StringName, how: String, left: bool) -> void:
	var down := how == "liggende"
	await fresh(Vector3(0, 0, {"kast": -3.0, "liggende": -0.5}.get(how, -1.4) as float))
	var p := room.player
	p.main_left = left
	p.body.main_left = left
	p.body.snap()
	await give(id)
	if down:
		hit(room.opponent, p, 100.0, Vector3.FORWARD)
		await frame(55)
		p.intent.aim = (room.opponent.body_at() - p.global_position).slide(Vector3.UP).normalized()
	var probe := MotionProbe.new(p)
	var seen := {"clip": ""}
	watch(func() -> void:
		probe.sample(0)
		if p.runner.active():
			seen["clip"] = p.body.action)
	if how == "hårdt":
		await hard()
	else:
		await tap("grab" if how == "kast" else "attack")
	await frame(60)
	unwatch()
	var what := "%s %s (%s, %s)" % [id, how, seen["clip"], "venstre" if left else "højre"]
	ok(String(seen["clip"]).ends_with("_down") == down, "%s: forkert klip" % what)
	_limits(probe, what)


func _limits(probe: MotionProbe, what: String) -> void:
	ok(probe.slide_ticks > 0 and probe.slide_cm <= 6.0, "%s: foden glider %.1f cm (højst 6)" % [what, probe.slide_cm])
	ok(probe.jump_deg <= 60.0, "%s: %s springer %.0f grader på en tick (højst 60)" % [what, probe.jump_bone, probe.jump_deg])
	ok(probe.gap_cm <= 3.0, "%s: hånden er %.1f cm fra grebet (højst 3)" % [what, probe.gap_cm])
	ok(probe.deep_ticks <= DEEP_TICKS, "%s: %.1f cm inde i %s i %d ticks" % [what, probe.deep_cm, probe.deep_bone, probe.deep_ticks])
	fact("%s: fod %.1f cm, spring %.0f grader, greb %.1f cm, %.1f cm inde i ham" % [what, probe.slide_cm, probe.jump_deg, probe.gap_cm, probe.deep_cm])


## Worn out it is one in each hand.
class Splits extends PropTrait:
	func splits() -> bool: return true


## A broom breaks and he has a stick in each hand: he strikes with them in turn, rolls and throws one, and each palm stays on its own.
func _two() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var p := room.player
	var broom := await give(&"broom")
	broom.traits = [Splits.new()] as Array[PropTrait]
	broom.hp = 1
	await tap("attack")
	await frame(60)
	var a := p.held
	var b := p.spare
	if not ok(a != null and b != null and a.def.id == &"wood_stick" and b.def.id == &"wood_stick", "en knækket kost bliver ikke til en pind i hver hånd"):
		return
	for n: Prop in [a, b]:
		n.hp = 99
	await frame(10)
	var probe := MotionProbe.new(p)
	var struck: Array[Prop] = []
	var worst := [0.0, 0.0, INF]       # palm to stick, a stick's turn in one tick, and how near each other the far ends come outside a blow
	var was := {}
	watch(func() -> void:
		probe.sample(0)
		if p.runner.at_contact():
			struck.append(p.held)
		if p.held and p.spare:
			worst[0] = maxf(worst[0], maxf(_gap(p, p.held.grip_a(p.main_left), p.main_left), _palm(p, not p.main_left).distance_to((p.spare.global_transform * p.spare.grip_a(not p.main_left)).origin)))
			for n: Prop in [p.held, p.spare]:
				var up := n.global_basis.y.normalized()
				if was.has(n) and not p.runner.active() and p.doing == Player.Do.FREE:
					worst[1] = maxf(worst[1], rad_to_deg((was[n] as Vector3).angle_to(up)))
				was[n] = up
			if not p.runner.active() and p.doing == Player.Do.FREE and p.intent.move == Vector3.ZERO:
				worst[2] = minf(worst[2], (p.held.global_transform * (Vector3.UP * p.held.height * 0.5)).distance_to(p.spare.global_transform * (Vector3.UP * p.spare.height * 0.5))))
	for i in 3:
		await tap("attack")
		await frame(50)
	await hard()
	await frame(60)
	_limits(probe, "to pinde")
	ok(struck.size() == 4 and struck[0] == a and struck[1] == b and struck[2] == a and struck[3] == b, "to pinde: hænderne slår ikke på skift (%d slag)" % struck.size())
	p.intent.move = Vector3.RIGHT
	await frame(20)
	await tap("dodge")
	await frame(50)
	p.intent.move = Vector3.ZERO
	await frame(20)
	ok(worst[0] <= 0.03, "to pinde: en hånd er %.1f cm fra sin pind (højst 3)" % (worst[0] * 100.0))
	ok(worst[1] <= 60.0, "to pinde: en pind springer %.0f grader på en tick (højst 60)" % worst[1])
	ok(worst[2] > 0.15, "to pinde: spidserne er kun %.0f cm fra hinanden" % (worst[2] * 100.0))
	fact("to pinde: hænderne højst %.1f cm fra dem, højst %.0f grader på en tick, spidserne mindst %.0f cm fra hinanden" % [worst[0] * 100.0, worst[1], worst[2] * 100.0])
	unwatch()
	var first := p.held
	var second := p.spare
	await tap("grab")
	await frame(45)
	ok(first.state != Defs.PropState.HELD and p.held == second and p.spare == null, "to pinde: efter et kast står han ikke med den anden")
	await tap("grab")
	await frame(45)
	ok(p.held == null and second.state != Defs.PropState.HELD, "to pinde: den anden kan ikke kastes")


## Held down it is in use for as long as he likes.
class Squirts extends PropTrait:
	func can_hold() -> bool: return true
	func hold(by: Actor, _delta: float) -> bool:
		by.push_back(-by.facing())
		return true


## What has no hose is held out and pointed at him, hands on it all the time.
func _points(id: StringName) -> void:
	await fresh(Vector3(0, 0, -2.4))
	var p := room.player
	var pr := await give(id)
	if pr.nozzle == null:
		pr.nozzle = Marker3D.new()          # a bin has none, but there will be things for both hands that do
		pr.nozzle.position = Vector3(0, pr.height * 0.5, 0)
		pr.add_child(pr.nozzle)
	var t := Squirts.new()
	t.prop = pr
	pr.traits = [t] as Array[PropTrait]
	var probe := MotionProbe.new(p)
	var worst := [0.0, 0]
	watch(func() -> void:
		probe.sample(0)
		if p.doing == Player.Do.SPRAY and p._spray_tick > 14:
			var mouth := p.body.prop_world * pr.nozzle.transform
			worst[0] = maxf(worst[0], rad_to_deg(mouth.basis.y.angle_to(p.body.jet_at - mouth.origin)))
			worst[1] += 1)
	await tap("attack", 60)
	await frame(30)
	unwatch()
	var what := "%s holdt nede" % id
	ok(worst[1] > 30 and p.doing == Player.Do.FREE, "%s: sprøjter kun i %d ticks" % [what, worst[1]])
	ok(worst[0] < 6.0, "%s: peger %.0f grader ved siden af" % [what, worst[0]])
	ok(probe.jump_deg <= 60.0 and probe.gap_cm <= 3.0, "%s: %s springer %.0f grader, hånden er %.1f cm fra grebet" % [what, probe.jump_bone, probe.jump_deg, probe.gap_cm])
	fact("%s: peger højst %.1f grader ved siden af, spring %.0f grader, greb %.1f cm" % [what, worst[0], probe.jump_deg, probe.gap_cm])


## What is wrong with him shows, and is gone again when it is over.
func _shows() -> void:
	for a: Array in [
			["shocked", func(o: Opponent) -> void: o.shock_for(0.7)],
			["dizzy", func(o: Opponent) -> void: o.stun_for(0.7)],
			["listening", func(o: Opponent) -> void: o.distract(Vector3(4, 0, -2), 0.7)],
			["tangled", func(o: Opponent) -> void: o.root_s = 0.7],
			["hooded", func(o: Opponent) -> void:
				o.blind_for(0.7)
				var bin := room.put(&"trash_bin", o.global_position + Vector3.UP * 2.2)
				Attached.on(bin, o, &"Head", Attached.over_head(bin), 0.7)],
			["blinded", func(o: Opponent) -> void: o.blind_for(0.7)]]:
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		(a[1] as Callable).call(o)
		await frame(20)
		var clip := o.body.action
		await frame(60)
		ok(clip == a[0], "%s: modstanderen viser \"%s\"" % [a[0], clip])
		ok(o.body.action != a[0], "%s: bliver ved, efter det er ovre" % a[0])
	for a: Array in [
			["slipping", func(p: Player) -> void: p.slip(Vector3.FORWARD * 3.0)],
			["tripping", func(p: Player) -> void: p.trip(Vector3.FORWARD * 3.0)],
			["shocked", func(p: Player) -> void: p.shock_for(0.5)]]:
		await fresh()
		var p := room.player
		await give(&"metal_rod")
		var probe := MotionProbe.new(p)
		watch(probe.sample.bind(0))
		(a[1] as Callable).call(p)
		await frame(8)
		var clip := p.body.action
		await frame(60)
		unwatch()
		ok(clip == a[0], "%s: spilleren viser \"%s\"" % [a[0], clip])
		ok(p.doing == Player.Do.FREE and p.body.action == "" and p.body.planter.enabled, "%s: spilleren kommer ikke ud af det" % a[0])
		ok(probe.jump_deg <= 60.0 and probe.gap_cm <= 3.0, "%s: %s springer %.0f grader, hånden er %.1f cm fra stangen" % [a[0], probe.jump_bone, probe.jump_deg, probe.gap_cm])
	# a shock while he leans on something takes his hands off it, or they are on nothing when it goes to pieces
	await fresh()
	var p := room.player
	var shelf := room.put(&"bookshelf", START + Vector3(0, 0.95, -0.95))
	await frame(4)
	p.intent.grab = true
	for i in 90:
		if p.doing == Player.Do.SHOVE:
			break
		await frame()
	p.intent.grab = false
	var shoved := p.doing == Player.Do.SHOVE and p.body.prop == shelf
	p.shock_for(0.5)
	ok(shoved and p.body.prop == null, "shocked: hænderne bliver på reolen" if shoved else "han skubber ikke til reolen")


## The rod at somebody on the floor, light and hard, either hand: it never goes through the one who swings it.
func _low(left: bool, ticks: int) -> void:
	await fresh(Vector3(0, 0, -0.9))
	var p := room.player
	p.main_left = left
	p.body.main_left = left
	await give(&"metal_rod")
	hit(room.opponent, p, 100.0, Vector3.FORWARD)
	await frame(55)
	p.intent.aim = (room.opponent.body_at() - p.global_position).slide(Vector3.UP).normalized()
	var probe := MotionProbe.new(p)
	var seen := {"hits": 0, "clip": ""}
	var note := func(e: HitEvent) -> void: seen["hits"] += 1 if e.victim == room.opponent else 0
	Events.hit_landed.connect(note)
	watch(func() -> void:
		probe.sample(0)
		if p.runner.at_contact():
			seen["clip"] = p.body.action)
	await tap("attack", ticks)
	await frame(50)
	unwatch()
	Events.hit_landed.disconnect(note)
	var what := "stangen %s mod en liggende (%s)" % ["hårdt" if ticks > 9 else "let", "venstre" if left else "højre"]
	ok(seen["hits"] == 1 and String(seen["clip"]).ends_with("_down"), "%s: %d træf med %s" % [what, seen["hits"], seen["clip"]])
	ok(probe.deep_cm <= 2.0, "%s: %.1f cm inde i %s" % [what, probe.deep_cm, probe.deep_bone])


func _pick(id: StringName, way: String) -> int:
	await fresh()
	var p := room.player
	var far := {"stående": 0.8, "i løb": 2.0, "i rul": 2.6}[way] as float
	var pr := room.put(id, START + Vector3(far, 0.0, 0.0))
	await frame()
	pr.come_loose()
	pr.global_position.y = pr.height * 0.5 + 0.02
	pr.rotation = Vector3.ZERO if pr.def.grip != Defs.Grip.LONG else Vector3(PI * 0.5, 0, 0)
	pr.reset_physics_interpolation()
	await frame(10)
	p.intent.aim = Vector3.RIGHT if way == "stående" else Vector3.ZERO
	await frame(6)
	if way != "stående":
		p.intent.move = Vector3.RIGHT
		if way == "i rul":
			await tap("dodge", 2)
			while p._dodge_tick < 9:
				await frame()
		else:
			while (pr.global_position - p.global_position).slide(Vector3.UP).length() > 1.15:
				await frame()
	var pressed := now()
	var held := [-1]
	watch(func() -> void:
		if held[0] < 0 and pr.state == Defs.PropState.HELD:
			held[0] = now())
	await tap("grab")
	await frame(20)
	return held[0] - pressed if held[0] >= 0 else -1


## Walking, running, turning and swinging with it: how far is each palm from its grip?
func _hands(id: StringName) -> void:
	await fresh()
	var p := room.player
	var pr := await give(id)
	pr.hp = 99
	var off: Array[float] = []
	watch(func() -> void:
		if p.held == pr:
			off.append(_gap(p, pr.grip_a(p.main_left), p.main_left))
			if pr.get_node_or_null("GripB") != null and pr.def.grip != Defs.Grip.ONE_HAND:
				off.append(_gap(p, pr.grip_b(p.main_left), not p.main_left)))
	await frame(20)
	for i in 4:
		p.intent.move = Vector3.RIGHT.rotated(Vector3.UP, i * PI * 0.5) * (1.0 if i % 2 == 0 else 0.4)
		p.intent.aim = p.intent.move.normalized()
		await frame(24)
		await tap("attack", 3 if i % 2 == 0 or pr.def.can_be_held_down() else 30)
		await frame(50)
	unwatch()
	off.sort()
	var p95 := off[int(off.size() * 0.95)]
	fact("%s: 95 %% af tiden højst %.1f cm fra grebet, værst %.1f" % [id, p95 * 100.0, off[-1] * 100.0])
	ok(p95 <= 0.03, "%s: hånden er %.1f cm fra grebet (højst 3 i 95 %% af tiden)" % [id, p95 * 100.0])


## Both hands stay on it from the moment they have got to it on the wall until it is carried.
func _tear(id: StringName) -> void:
	await fresh(Vector3.INF, true)
	var p := room.player
	var pr: Prop
	if tree.get_nodes_in_group("anchored").all(func(n: Node) -> bool: return (n as Prop).def.id != id):
		room.put(id, Vector3(0.0, 1.45, -TestRoom.SIZE.y * 0.5 + 0.03))
		await frame()
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == id:
			pr = n
	var out := pr.pull_dir(Vector3.ZERO)
	p.global_position = (pr.global_position + out * 0.75).slide(Vector3.UP)
	p.face(-out)
	p.intent.aim = -out
	p.body.snap()
	await frame(8)
	var worst := [0.0]
	var on := [0]
	watch(func() -> void:
		on[0] += 1 if pr.state == Defs.PropState.STRAINING else 0
		if on[0] > 8 and p.body.prop == pr:
			worst[0] = maxf(worst[0], maxf(p.body.hand_gap(), p.body.hand_gap(false))))
	p.intent.grab = true
	await frame(80)
	p.intent.grab = false
	unwatch()
	fact("%s rives løs: hænderne højst %.1f cm fra grebet" % [id, worst[0] * 100.0])
	ok(p.held == pr and worst[0] <= 0.03, "%s rives løs med hænderne %.1f cm fra grebet (højst 3)" % [id, worst[0] * 100.0])


## The pot breaks in a blow: what is left of it is in the hand from the first tick.
func _part() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var p := room.player
	var pr := await give(&"potted_plant")
	pr.hp = 1
	var worst := [0.0]
	watch(func() -> void:
		if p.held and p.held.def.id != &"potted_plant":
			worst[0] = maxf(worst[0], p.body.hand_gap()))
	await tap("attack")
	await frame(60)
	unwatch()
	ok(p.held != null and p.held.def.id == &"plant_stem" and worst[0] <= 0.03, "resten af potten er %.1f cm fra hånden (højst 3)" % (worst[0] * 100.0))


## From the palm (not the wrist) to the grip.
func _gap(p: Player, grip: Transform3D, left: bool) -> float:
	return _palm(p, left).distance_to((p.held.global_transform * grip).origin)


func _palm(p: Player, left: bool) -> Vector3:
	return LimbIK.grip_from_wrist(p.body.hand_world(left), left).origin


## Knocked out with his hands on something: it is not his any more, and does not hang in the air with him gone.
func _dies() -> void:
	for how: String in ["et tungt løft", "et ryk i væggen", "et greb i en mand"]:
		await fresh(Vector3(0, 0, -1.1))
		var p := room.player
		var o := room.opponent
		var pr: Prop
		if how == "et greb i en mand":
			o.taken_ns = o.max_ns * 0.65
			await frame(20)
		else:
			o.global_position = START + Vector3(5, 0, 0)
			pr = room.put(&"water_jug" if how == "et tungt løft" else &"fire_extinguisher", START + Vector3(0, 0.3 if how == "et tungt løft" else 1.15, -0.7))
			await frame()
			if how == "et tungt løft":
				pr.come_loose()
				await frame(20)
		p.intent.grab = true
		await frame(6)
		var at_it := p.doing == Player.Do.SEIZE if pr == null else p._grab == pr
		ok(at_it and (how != "et tungt løft" or p.body.hoists), "%s: han var slet ikke i gang" % how)
		p.taken_ns = p.max_ns - 1.0
		hit(p, null, 50.0, Vector3.BACK)
		await frame(30)
		ok(p.dead, "%s: slaget slog ham ikke ud" % how)
		ok(p._grab == null and p._man == null and p.body.prop == null, "%s: slået ud har han stadig fat" % how)
		if pr:
			ok(pr.holder == null and (pr.freeze == pr.is_anchored()), "%s: tingen hænger i luften" % how)
		else:
			ok(o.carrier == null and room.find_children("*", "HeldBody", true, false).is_empty(), "%s: manden er stadig grebet" % how)
		p.intent.grab = false
