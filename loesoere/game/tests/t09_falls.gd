extends TestCase
## T9: 200 blows from eight directions, 50 of them backwards over the chair: hips in over it, not down in front of it.
## What knocks him down decides how: the hips give before the head goes, one foot goes out, and a rod turns him round.
## Something heavy carries him off along the blow, feet and all, and a hard blow with the chair further than a light one.
## With something short they are seen as two when it lands, and after a blow at his head he goes off, unless it came from above.
## He does not lie there like a thing: he is on his way up as soon as he lies still, and the next one comes at once.
## Bodies stay whole, inside the room and slower than 20 m/s, and everybody gets up again or lies still.

const AT := [Vector3(-4.5, 0, -2.5), Vector3(-1.5, 0, -2.5), Vector3(1.5, 0, -2.5), Vector3(4.5, 0, -2.5),
	Vector3(-4.5, 0, 1.8), Vector3(-1.5, 0, 1.8), Vector3(1.5, 0, 1.8), Vector3(4.5, 0, 1.8)]
const BONES: Array[StringName] = [&"UpperChest", &"Head", &"Hips", &"Spine", &"LeftUpperArm"]
var _fastest := 0.0
var _lowest := INF
var _who := ""
var _low := ""
var _over := 0
var _chairs := {}      ## foe -> the chair behind him
var _onto := {}        ## foes whose hips came in over it


func run() -> void:
	var rng := RandomNumberGenerator.new()
	var still := 0
	var rose := 0
	var n := 0
	var chaired := 0
	for batch in 25:
		rng.seed = 7 + batch
		if not mine(batch):
			continue
		await fresh()
		room.player.global_position = Vector3(0, 0, 4.3)
		var chairs := batch % 4 == 3
		var foes: Array[Opponent] = []
		for i in 8:
			if n >= 200:
				break
			n += 1
			var o := add_foe((AT[i] as Vector3) - START)
			o.face(Vector3.BACK)
			foes.append(o)
			if chairs:
				chaired += 1
				_chairs[o] = room.put(&"office_chair", (AT[i] as Vector3) + Vector3(0, 0.52, -0.75), Vector3(0, rng.randf() * 360.0, 0))
		await frame(14)
		watch(_look.bind(foes))
		for i in foes.size():
			var dir := Vector3.FORWARD if chairs else Vector3.FORWARD.rotated(Vector3.UP, (batch + i) % 8 * PI * 0.25)
			hit(foes[i], room.player, rng.randf_range(60.0, 100.0) if chairs else rng.randf_range(50.0, 240.0), dir, BONES[(batch + i) % 5])
		await frame(240)
		var t := 240
		while t < 840 and foes.any(func(o: Opponent) -> bool: return o.doing != Opponent.Do.FIGHT and not (o.dead and o.ragdoll.hips_speed() < 0.05)):
			await frame(30)
			t += 30
		for o in foes:
			_over += 1 if chairs and o.tripped > 0 else 0
			if o.doing == Opponent.Do.FIGHT:
				rose += 1
			elif ok(o.ragdoll.hips_speed() < 0.15, "en krop ligger ikke stille efter 14 s (%s, %.2f m/s)" % [Opponent.Do.keys()[o.doing], o.ragdoll.hips_speed()]):
				still += 1
			ok(o.doing == Opponent.Do.FIGHT or o.dead, "en modstander kom ikke op igen: %s" % Opponent.Do.keys()[o.doing])
	if mine(0):
		await _causes()
		await _carries()
		await _spreads()
		await _apart()
		await _gets_up()
		await _rises()
		await _next_one()
	ok(_fastest <= 20.0, "en kropsdel når %.1f m/s (højst 20): %s" % [_fastest, _who])
	ok(_lowest > -0.06, "en kropsdel når %.0f cm under gulvet: %s" % [-_lowest * 100.0, _low])
	ok(rose + still == n or not fails.is_empty(), "%d af %d er gjort rede for" % [rose + still, n])
	ok(_over >= chaired * 0.5, "kun %d af %d snublede over stolen bag dem" % [_over, chaired])
	ok(_onto.size() >= _over * 0.7, "kun %d af %d kom ind over stolen, de faldt over" % [_onto.size(), _over])
	fact("%d rejste sig, %d blev liggende; hurtigste kropsdel %.1f m/s, laveste %.1f cm, %d faldt over stolen, %d ind over den" % [rose, still, _fastest, _lowest * 100.0, _over, _onto.size()])


func _causes() -> void:
	for id: StringName in [&"metal_rod", &"fire_extinguisher", &"potted_plant"]:
		await fresh(Vector3(0, 0, -1.5))
		await give(id)
		var o := room.opponent
		o.passive = true
		var seen := {"above": -1.0, "step": 0.0, "turn": 0.0}
		var from := {}
		var bone := func(n: String) -> Transform3D:
			var pb := o.ragdoll.bones[n] as PhysicalBone3D
			return pb.global_transform * pb.body_offset.affine_inverse()
		watch(func() -> void:
			if o.doing != Opponent.Do.DOWN or seen["above"] >= 0.0:
				return
			var gone := []
			for n: String in ["LeftFoot", "RightFoot"]:
				var at: Vector3 = bone.call(n).origin
				gone.append((at - (from.get_or_add(n, at) as Vector3)).slide(Vector3.UP).length())
			# both feet skating off together is no step
			seen["step"] = maxf(seen["step"], absf(gone[0] - gone[1]))
			var ahead: Vector3 = bone.call("Hips").basis.z.slide(Vector3.UP)
			seen["turn"] = rad_to_deg(ahead.angle_to(from.get_or_add("ahead", ahead)))
			if o.hips().y < 0.45:
				seen["above"] = (bone.call("Head").origin as Vector3).y - o.hips().y)
		if id != &"fire_extinguisher":
			await hard()
		else:
			await tap("attack", 4)
		await frame(80)
		unwatch()
		ok(seen["above"] > 0.25, "%s: hoften er nede, når hovedet er %.2f m over den" % [id, seen["above"]])
		ok(seen["step"] > 0.15 or id == &"potted_plant", "%s: den ene fod kommer kun %.2f m længere end den anden" % [id, seen["step"]])
		ok(seen["turn"] > 45.0 or id != &"metal_rod", "%s drejer ham kun %.0f grader" % [id, seen["turn"]])
		fact("%s: hovedet %.2f m over hoften, når den er nede, den ene fod %.2f m længere end den anden, drejet %.0f grader" % [id, seen["above"], seen["step"], seen["turn"]])


## Under way at once, and neither foot is where it stood when his hips come down.
func _carries() -> void:
	var gone := {}
	for id: StringName in [&"office_chair", &"fire_extinguisher"]:
		for heavy: bool in [false, true]:
			if heavy and id == &"fire_extinguisher":
				continue                      # held down, it sprays
			await fresh(Vector3(0, 0, -1.6))
			await give(id)
			var o := room.opponent
			o.passive = true
			var at := func(n: String) -> Vector3: return (o.ragdoll.bones[n] as Node3D).global_position.slide(Vector3.UP)
			var from := {}
			var seen := {"t": 0, "soon": 0.0, "foot": INF}
			watch(func() -> void:
				if o.taken_ns == 0.0:
					for n: String in ["Hips", "LeftFoot", "RightFoot"]:
						from[n] = at.call(n)
					return
				seen["t"] += 1
				if seen["t"] == 7:
					seen["soon"] = (at.call("Hips") as Vector3).distance_to(from["Hips"])
				if seen["foot"] == INF and o.hips().y < 0.25:
					seen["foot"] = minf((at.call("LeftFoot") as Vector3).distance_to(from["LeftFoot"]), (at.call("RightFoot") as Vector3).distance_to(from["RightFoot"])))
			if heavy:
				await hard()
			else:
				await tap("attack", 4)
			await frame(60 if heavy else 90)
			unwatch()
			var far: float = (at.call("Hips") as Vector3).distance_to(from["Hips"])
			var what := "%s %s" % [id, "hårdt" if heavy else "let"]
			gone[what] = far
			fact("%s: hoften er %.2f m væk efter 7 ticks og ender %.2f m væk" % [what, seen["soon"], far])
			if id == &"office_chair" and not heavy:
				continue                      # it leaves him on his feet
			ok(seen["soon"] > 0.3, "%s: hoften er kun %.2f m væk 7 ticks efter pausen" % [what, seen["soon"]])
			ok(seen["foot"] > 0.5 and seen["foot"] < INF, "%s: en fod er kun %.2f m fra, hvor den stod, når hoften er nede" % [what, seen["foot"]])
			ok(far > 1.6, "%s: han ender kun %.2f m væk" % [what, far])
	ok(gone["office_chair hårdt"] > gone["office_chair let"], "stolens lette slag sender ham lige så langt som det hårde")


## When it lands the head has gone and the hips have not; a rod from the side turns his shoulders, a ram does not.
func _spreads() -> void:
	for id: StringName in [&"metal_rod", &"potted_plant", &"office_chair"]:
		await fresh(Vector3(0, 0, -1.5))
		await give(id)
		var o := room.opponent
		o.passive = true
		var was := {}
		var gone := {}
		watch(func() -> void:
			var now_ := {}
			for n: String in ["Head", "UpperChest", "Hips", "LeftFoot", "RightFoot"]:
				var pb := o.ragdoll.bones[n] as PhysicalBone3D
				now_[n] = pb.global_transform * pb.body_offset.affine_inverse()
			if o.taken_ns == 0.0:
				was.merge(now_, true)
			elif gone.is_empty():
				for n: String in now_:
					gone[n] = ((now_[n] as Transform3D).origin - (was[n] as Transform3D).origin).slide(Vector3.UP).length()
				var a: Vector3 = (was["UpperChest"] as Transform3D).basis.x.slide(Vector3.UP)
				gone["turn"] = rad_to_deg(a.angle_to((now_["UpperChest"] as Transform3D).basis.x.slide(Vector3.UP))))
		await tap("attack")
		await frame(30)
		unwatch()
		if not ok(not gone.is_empty(), "%s: intet træf at måle på" % id):
			continue
		var most := 0.55 if id == &"office_chair" else 0.4
		ok(gone["Hips"] < gone["Head"] * most, "%s: hoften er gået %.0f cm i selve træffet, hovedet %.0f" % [id, gone["Hips"] * 100.0, gone["Head"] * 100.0])
		ok(maxf(gone["LeftFoot"], gone["RightFoot"]) < 0.02, "%s: en fod flytter sig i selve træffet" % id)
		ok(gone["turn"] > 15.0 if id == &"metal_rod" else true, "%s fra siden drejer kun skuldrene %.0f grader" % [id, gone["turn"]])
		fact("%s i træffet: hoved %.0f cm, bryst %.0f, hofte %.0f, skuldre drejet %.0f grader" % [id, gone["Head"] * 100.0, gone["UpperChest"] * 100.0, gone["Hips"] * 100.0, gone["turn"]])


## He gets up from where he lies, in every picture of it.
func _gets_up() -> void:
	for way: Vector3 in [Vector3.FORWARD, Vector3(1, 0, -0.3)]:
		await fresh(Vector3(0, 0, -1.0))
		var o := room.opponent
		room.player.global_position = Vector3(0, 0, 3.4)
		hit(o, room.player, 110.0, way.normalized())
		for i in 200:
			await frame()
			if o.doing == Opponent.Do.DOWN and o.ragdoll.root_velocity().length() < 0.3:
				break
		var at := drawn(o, "Hips")
		for i in 200:
			await frame()
			if o.doing == Opponent.Do.RISING:
				break
		if not ok(o.doing == Opponent.Do.RISING, "han rejser sig ikke"):
			continue
		await frame(6)
		var most := 0.0
		for i in range(1, at.size()):
			most = maxf(most, at[i].distance_to(at[i - 1]))
		fact("rejser sig: tegnet højst %.0f mm fra sig selv fra ét billede til det næste" % (most * 1000.0))
		ok(most < 0.15, "han hopper %.2f m i ét billede, når han rejser sig" % most)


## Between the two trunks when it lands, and between their hips 24 ticks after.
func _apart() -> void:
	for id: StringName in [&"cutlery_tray", &"mug_tray", &"medicine_ball", &"cash_register", &"wine_bottle", &"traffic_cone"]:
		await fresh(Vector3(0, 0, -1.4))
		await give(id)
		var p := room.player
		var o := room.opponent
		p.intent.zone = 1
		var seen := {"near": INF, "t": 0, "far": -1.0}
		var bone := func(n: String) -> Vector3:
			var pb := o.ragdoll.bones[n] as PhysicalBone3D
			return (pb.global_transform * pb.body_offset.affine_inverse()).origin
		watch(func() -> void:
			if o.taken_ns <= 0.0:
				return
			if seen["near"] == INF:
				for a: String in ["Head", "UpperChest", "Hips"]:
					for b: String in ["Head", "UpperChest", "Hips"]:
						seen["near"] = minf(seen["near"], p.body.bone_world(a).origin.distance_to(bone.call(b)))
				return
			seen["t"] += 1
			if seen["t"] == 24:
				seen["far"] = ((bone.call("Hips") as Vector3) - p.body.bone_world(&"Hips").origin).slide(Vector3.UP).length())
		await hard()
		await frame(60)
		unwatch()
		var d := PropRegistry.get_def(id)
		ok(seen["near"] >= 0.7 or d.grip != Defs.Grip.WIDE, "%s: %.2f m mellem kroppene i træffet" % [id, seen["near"]])
		if d.grip == Defs.Grip.OVERHEAD:
			ok(seen["far"] > 0.0 and seen["far"] < 1.5, "%s ovenfra: han går ikke ned, hvor han står, men %.2f m væk" % [id, seen["far"]])
		else:
			ok(seen["far"] >= 1.75, "%s: kun %.2f m mellem dem 24 ticks efter pausen" % [id, seen["far"]])
		fact("%s i hovedet: %.2f m mellem kroppene i træffet, %.2f m mellem hofterne 24 ticks efter" % [id, seen["near"], seen["far"]])


## From when he is on the floor until he stands: something of him moves all the time.
func _rises() -> void:
	await fresh(Vector3(0, 0, -1.25))
	var o := room.opponent
	var was := {}
	var seen := {"down": 0, "still": 0, "most": 0}
	watch(func() -> void:
		var far := 0.0
		for n: String in o.ragdoll.bones:
			var at := (o.ragdoll.bones[n] as Node3D).global_position
			far = maxf(far, at.distance_to(was.get(n, at)))
			was[n] = at
		if o.is_down():
			seen["down"] += 1
			seen["still"] = seen["still"] + 1 if far < 0.006 else 0
			seen["most"] = maxi(seen["most"], seen["still"]))
	hit(o, room.player, 100.0, Vector3.FORWARD)
	await frame(240)
	unwatch()
	ok(seen["most"] <= 6, "han ligger helt stille i %d ticks (højst 6)" % seen["most"])
	ok(o.doing == Opponent.Do.FIGHT and seen["down"] <= 150, "han er %d ticks om at komme op (højst 150)" % seen["down"])
	fact("slået ned er han oppe efter %d ticks og ligger højst stille i %d" % [seen["down"], seen["most"]])


func _next_one() -> void:
	await fresh(Vector3(0, 0, -1.25))
	room.with_opponent = true
	var first := room.opponent
	hit(first, room.player, 300.0, Vector3.FORWARD)
	var t := 0
	while room.opponent == first and t < 300:
		await frame()
		t += 1
	ok(t <= 75, "den næste kommer først efter %d ticks (højst 75)" % t)
	fact("den næste er i døren efter %d ticks" % t)


func _look(foes: Array[Opponent]) -> void:
	for o in foes:
		var chair := _chairs.get(o) as Prop
		if chair and o.tripped > 0 and o.doing == Opponent.Do.DOWN and o.hips().y > 0.4 and (o.hips() - chair.global_position).slide(Vector3.UP).length() < 0.3:
			_onto[o] = true
		for pb: PhysicalBone3D in o.ragdoll.bones.values():
			var at := pb.global_position
			if not ok(at.is_finite() and pb.linear_velocity.is_finite(), "NaN i en krop"):
				return
			if at.y < _lowest:
				_lowest = at.y
				_low = "%s, %s, tick %d, z %.1f" % [pb.bone_name, Opponent.Do.keys()[o.doing], o._tick, at.z]
			if o.is_physical() and pb.linear_velocity.length() > _fastest:
				_fastest = pb.linear_velocity.length()
				_who = "%s, %s, tick %d" % [pb.bone_name, Opponent.Do.keys()[o.doing], o._tick]
			ok(absf(at.x) < TestRoom.SIZE.x * 0.5 + 0.1 and absf(at.z) < TestRoom.SIZE.y * 0.5 + 0.1, "en kropsdel er gået gennem væggen ved %s" % at)
