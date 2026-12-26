extends TestCase
## T19: what takes both arms and weighs something is lifted: both hands are on it before it moves, and it comes up in front of
## him and never through him, whichever way he is to face with it afterwards.
##   LIFT_IDS=cement_bag,car_tire LIFT_TRACE=1 tools/test t19

const TURNS: Array[float] = [0.0, 90.0, -150.0]
const ASKEW: Array[float] = [0.0, 0.6, -0.6]     ## and it does not lie square to him, radians
const HEIGHTS: Array[float] = [0.0, 0.6]
const SQUARE := Vector2(3.0, 7.0)           ## no further than this from the grips, and no further when it leaves the floor, cm
const SLANTED := Vector2(6.5, 12.0)         ## one hand comes later to what lies askew
const BRUSH_TICKS := 6                      ## as T05: it may brush his thigh on its way past
const LIGHT: Array[StringName] = [&"dummy_tv", &"monitor", &"trash_bin"]     ## and these, which he takes the same way


func run() -> void:
	var only := OS.get_environment("LIFT_IDS").split(",", false)
	var each: Array[StringName] = []
	for id in PropRegistry.ids():
		var d := PropRegistry.get_def(id)
		if (d.mass_kg > Prop.HEAVY_KG or id in LIGHT or not only.is_empty()) and d.grip in [Defs.Grip.OVERHEAD, Defs.Grip.WIDE] and (only.is_empty() or String(id) in only):
			each.append(id)
	for i in each.size():
		if not mine(i):
			continue
		for h in HEIGHTS:
			for k in TURNS.size():
				await _lift(each[i], h, TURNS[k], (PI if k % 2 == int(h > 0.0) else 0.0) + ASKEW[k])


func _lies(id: StringName, at: Vector3, up: float, about := 0.0) -> Prop:
	var pr := room.put(id, at)
	await frame()
	pr.come_loose()
	if up > 0.0:
		var under := StaticBody3D.new()
		var c := CollisionShape3D.new()
		c.shape = BoxShape3D.new()
		(c.shape as BoxShape3D).size = Vector3(1.4, up, pr.bounds().size.z + 0.1)
		under.add_child(c)
		under.collision_layer = Layers.WORLD
		room.add_child(under)
		under.global_position = Vector3(at.x, up * 0.5, at.z)
	pr.global_position = Vector3(at.x, up - pr.bounds().position.y + 0.01, at.z)
	pr.rotation = Vector3(0, about, 0)
	pr.reset_physics_interpolation()
	await frame(12)
	return pr


func _lift(id: StringName, up: float, turn: float, about: float) -> void:
	await fresh()
	var p := room.player
	var pr := await _lies(id, START + Vector3(0, 0, -0.85), up, about)
	if not pr.can_be_lifted(p.global_position - pr.global_position):
		fact("%s fra %.1f m, vendt %.0f: intet at tage fat i fra den side" % [id, up, turn])
		return
	var slanted := absf(sin(about)) > 0.1
	var probe := MotionProbe.new(p)
	var lay := pr.global_position
	var seen := {"held": -1, "up": -1, "t": 0, "loose": -1.0, "gap": INF}
	var trace := OS.get_environment("LIFT_TRACE") != ""
	watch(func() -> void:
		var was := probe.deep_cm
		probe.sample(seen["t"])
		seen["t"] += 1
		if seen["loose"] < 0.0 and pr.global_position.distance_to(lay) > 0.01:
			seen["loose"] = seen["gap"]
		seen["gap"] = maxf(p.body.hand_gap(), p.body.hand_gap(false))
		if seen["held"] < 0 and p.held:
			seen["held"] = seen["t"]
		if seen["up"] < 0 and p.held and p.body.pick >= 1.0:
			seen["up"] = seen["t"]
		if trace:
			var c := p.global_transform.affine_inverse() * (pr.global_transform * pr.hold_frame().origin)
			print("%3d pick %.2f gap %5.1f %5.1f deep %4.1f %s hold (%.2f %.2f %.2f) head %.2f" % [seen["t"], p.body.pick, p.body.hand_gap() * 100.0, p.body.hand_gap(false) * 100.0,
				probe.deep_cm if probe.deep_cm > was else 0.0, probe.deep_bone if probe.deep_cm > was else "", c.x, c.y, c.z, p.body.bone_world(&"Head").origin.y]))
	p.intent.aim = Vector3.FORWARD.rotated(Vector3.UP, deg_to_rad(turn))
	await tap("grab")
	await frame(60)
	unwatch()
	ok(seen["loose"] * 100.0 < (SLANTED.y if slanted else SQUARE.y), "%s: den rykker sig, mens hænderne er %.0f cm fra den" % [id, seen["loose"] * 100.0])
	_judge("%s fra %.1f m%s, vendt %.0f" % [id, up, "" if absf(about) < 1.0 else " bagfra", turn], probe, seen, slanted)
	ok(seen["held"] >= 0 and seen["held"] <= 16, "%s: %d ticks om at blive taget" % [id, seen["held"]])


func _judge(what: String, probe: MotionProbe, seen: Dictionary, slanted := false) -> void:
	var line := "%s: greb %.1f cm (t%d), %.1f cm inde i %s (t%d, %d ticks), spring %.0f %s (t%d), taget %d, oppe %d" % [what, probe.gap_cm, probe.gap_tick, probe.deep_cm, probe.deep_bone, probe.deep_tick, probe.deep_ticks,
		probe.jump_deg, probe.jump_bone, probe.jump_tick, seen["held"], seen["up"]]
	fact(line + (", løs ved %.1f" % (seen["loose"] * 100.0) if seen.has("loose") else ""))
	ok(probe.gap_cm <= (SLANTED.x if slanted else SQUARE.x) and probe.deep_ticks <= BRUSH_TICKS and probe.jump_deg <= 60.0, line)
