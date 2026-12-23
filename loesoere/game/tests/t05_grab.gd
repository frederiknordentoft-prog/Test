extends TestCase
## T5: at most 15 ticks from the press to HELD, standing, running and in a roll; and the hands stay on the grips.

const THINGS: Array[StringName] = [&"office_chair", &"potted_plant", &"metal_rod", &"fire_extinguisher", &"chair_base", &"plant_stem"]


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
		await tap("attack", 3 if i % 2 == 0 or pr.has_trait(&"SPRAY") else 30)
		await frame(50)
	unwatch()
	off.sort()
	var p95 := off[int(off.size() * 0.95)]
	fact("%s: 95 %% af tiden højst %.1f cm fra grebet, værst %.1f" % [id, p95 * 100.0, off[-1] * 100.0])
	ok(p95 <= 0.03, "%s: hånden er %.1f cm fra grebet (højst 3 i 95 %% af tiden)" % [id, p95 * 100.0])


## From the palm (not the wrist) to the grip.
func _gap(p: Player, grip: Transform3D, left: bool) -> float:
	return LimbIK.grip_from_wrist(p.body.hand_world(left), left).origin.distance_to((p.held.global_transform * grip).origin)
