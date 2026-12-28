extends TestCase
## T18: what the judges found when they looked at the fight and tried to break it.

const THROUGH_M := 0.42            ## from trunk to trunk; 30 throws gave 0.48-0.76, and without them colliding down to 0.28

var _hits: Array[HitEvent] = []
var _when := PackedInt32Array()


func run() -> void:
	for i in 26:
		if mine(i):
			await [_goes_to_pieces, _wall_between, _while_he_reels, _spills, _worn, _hangs, _two_bodies, _takes_hold, _takes_the_blow, _seen_from_above, _under_his_hands, _hot_is_no_blood, _paper_clears, _weak_in_his_clothes, _bar_before_him, _told_apart, _seen_past_him, _arms_full, _heaves, _worth_fetching, _it_stays_with_him, _tires_of_him, _bears_the_blow, _chair_goes_over, _trolley_goes_over, _man_on_man][i].call()


func close() -> void:
	if Events.hit_landed.is_connected(_note):
		Events.hit_landed.disconnect(_note)
	await super()


func _note(e: HitEvent) -> void:
	if e.victim is Player and not e.jet:
		_hits.append(e)
		_when.append(now())


func _listen() -> void:
	_hits.clear()
	_when.clear()
	if not Events.hit_landed.is_connected(_note):
		Events.hit_landed.connect(_note)


func _foe(kind: StringName, at: Vector3) -> Opponent:
	var o := room.spawn_opponent(START + at, kind)
	o.passive = true
	o._last_seen = room.player.global_position
	return o


func _arm(o: Opponent, id: StringName) -> Prop:
	var p := room.put(id, o.global_position + Vector3.UP)
	await frame()
	p.come_loose()
	ScenarioRun.arm(o, p)
	return p


## The thing he is after is gone from one tick to the next: he looks round for another.
func _goes_to_pieces() -> void:
	await fresh()
	room.player.global_position = START + Vector3(-5.0, 0, 0)
	var o := _foe(OpponentKind.OFFICE, Vector3.ZERO)
	o.passive = false
	o.takes_things = true
	var pot := room.put(&"potted_plant", START + Vector3(0.3, 0.31, -2.0))
	await frame(20)
	o.brain._next = 0
	for i in 60:
		await frame()
		if o.brain.thing == pot and o.brain.seen > 4:
			break
	ok(o.brain.thing == pot, "han gik ikke efter krukken")
	pot.queue_free()
	await frame(3)
	room.put(&"broom", o.global_position + Vector3(1.0, 0.2, -0.6))
	for i in 600:
		room.player.taken_ns = 0.0
		room.player.global_position = START + Vector3(-5.0, 0, 0)
		await frame()
		if o.held:
			break
	ok(o.held != null, "da tingen gik i stykker, tog han aldrig noget igen")


## A shelf or a wall between him and the one he means to throw at.
func _wall_between() -> void:
	for c: Array in [[Vector3(1.4, 0, -4.5), Vector3(5.5, 0, -4.5)], [Vector3(1.4, 0, -4.5), Vector3(4, 0, -4.4)], [Vector3(2.3, 0, -4.5), Vector3(4, 0, -4.4)]]:
		await fresh(Vector3.INF, true)
		room.player.global_position = c[0]
		var o := _foe(&"lagermand", (c[1] as Vector3) - START)
		o.passive = false
		await _arm(o, &"water_jug")
		var n := 0
		while n < 900 and o.held and not o.runner.active():
			room.player.taken_ns = 0.0
			await frame()
			n += 1
		ok(n < 900, "spiller %.1v, han fra %.1v: kastede ikke på 15 s, han står ved %.1v" % [c[0], c[1], o.global_position])


## Another one's blow holds the player: a throw does not come before he has had his time to answer it.
func _while_he_reels() -> void:
	const FOES := [[&"lagermand", &"office_chair", 4.6, 3], [&"lagermand", &"office_chair", 4.6, 9], [&"lagermand", &"water_jug", 4.6, 15],
		[&"lagermand", &"water_jug", 4.6, 18], [&"kontormand", &"potted_plant", 4.6, 0], [&"kontormand", &"potted_plant", 4.6, 6], [&"lagermand", &"office_chair", 3.4, 0]]
	for c: Array in FOES:
		await fresh()
		var p := room.player
		var a := _foe(c[0], Vector3(0, 0, -(c[2] as float)))
		var b := _foe(OpponentKind.OFFICE, Vector3(1.0, 0, 0.5))
		var thing := await _arm(a, c[1])
		await frame(14)
		_listen()
		a._begin(a.brain.throw_with(thing))
		var free := PackedInt32Array([0])       # ticks he could have answered in before the next one hit him
		var least := [1000]
		watch(func() -> void:
			free[0] = free[0] + 1 if p.helpless() <= 0 else 0)
		for t in 160:
			if t == c[3] and b.may_begin(AttackLib.get_attack(&"foe_swing")):
				b._begin(AttackLib.get_attack(&"foe_swing"))
			var before := free[0]
			var n := _hits.size()
			await frame()
			if _hits.size() > n and n > 0:
				least[0] = mini(least[0], before)
		unwatch()
		ok(not _hits.is_empty(), "%s: ingen af dem ramte" % c[1])
		ok(least[0] >= 10, "%s fra %.1f m og et slag %d ticks senere: kun %d ticks til at svare i" % [c[1], c[2], c[3], least[0]])


## The jug is whole until it breaks, and the water comes then.
func _spills() -> void:
	await fresh()
	var o := _foe(&"lagermand", Vector3(0, 0, -3.4))
	var jug := await _arm(o, &"water_jug")
	await frame(14)
	_listen()
	var wet := [-1]
	var hear := func(p: Node3D, id: StringName, _at: Vector3) -> void:
		if wet[0] < 0 and id == &"WET":
			wet[0] = int((p as Prop).state)
	Events.trait_fired.connect(hear)
	o._begin(o.brain.throw_with(jug))
	await frame(120)
	ok(not _hits.is_empty(), "dunken ramte ikke")
	ok(wet[0] == Defs.PropState.BROKEN, "dunken var hel (%d), da vandet løb ud" % wet[0])
	# past him: on the floor it is the same
	await fresh()
	o = _foe(&"lagermand", Vector3(0, 0, -3.4))
	jug = await _arm(o, &"water_jug")
	await frame(14)
	wet[0] = -1
	room.player.global_position = START + Vector3(0, 0, 4.4)
	o._begin(o.brain.throw_with(jug))
	await frame(150)
	Events.trait_fired.disconnect(hear)
	ok(wet[0] == Defs.PropState.BROKEN, "på gulvet var dunken hel (%d), da vandet løb ud" % wet[0])


# --- what one sees ---------------------------------------------------------------------------------------------------

## The least from the trunk of the one to the trunk of the other, m.
func _between(a: Opponent, b: Opponent) -> float:
	const TRUNK := ["Hips", "Spine", "UpperChest", "Head"]
	var least := INF
	for x: String in TRUNK:
		for y: String in TRUNK:
			least = minf(least, (a.ragdoll.bones[x] as Node3D).global_position.distance_to((b.ragdoll.bones[y] as Node3D).global_position))
	return least


func _colour(o: Opponent) -> Color:
	for n in o.body.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		if mi.get_surface_override_material_count() > 0 and mi.get_surface_override_material(0):
			return (mi.get_surface_override_material(0) as BaseMaterial3D).albedo_color
	return Color.BLACK


## He has lost his colour, there is a ring round him, and he never stands up straight.
func _worn() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var o := room.opponent
	await frame(20)
	var was := _colour(o)
	var tall := o.head().origin.y
	o.taken_ns = o.max_ns * 0.65
	await frame(40)
	ok(_colour(o).get_luminance() > was.get_luminance() + 0.1, "han er lige så mørk som før")
	var mark := o.find_children("*", "WeakMark", true, false)
	ok(mark.size() == 1 and (mark[0] as WeakMark)._ring.visible, "der er ingen ring om ham")
	var up := 0.0
	for i in 140:
		await frame()
		up = maxf(up, o.head().origin.y)
	ok(up < tall - 0.12, "han rettede sig op til %.2f m (%.2f m før)" % [up, tall])
	o.taken_ns = 0.0
	await frame(2)
	ok(_colour(o) == was, "han fik ikke sin farve igen")


func _carry() -> Opponent:
	await fresh(Vector3(0, 0, -1.1))
	var o := room.opponent
	o.taken_ns = o.max_ns * 0.62
	await frame(20)
	room.player.intent.grab = true
	for i in 60:
		await frame()
		if room.player.held is HeldBody:
			break
	room.player.intent.grab = false
	await frame(40)
	return o


## He hangs from the two hands with his feet along the floor, and the one who has him sits back against it.
func _hangs() -> void:
	var o := await _carry()
	var p := room.player
	ok(o.hips().y < 0.95, "hans hofte er %.2f m oppe" % o.hips().y)
	for side: String in ["Left", "Right"]:
		var foot := (o.ragdoll.bones[side + "Foot"] as Node3D).global_position.y
		ok(foot < 0.3, "hans fod er %.2f m oppe" % foot)
	ok(p.body.bone_world(&"Hips").origin.y < 0.78, "spilleren står rank med ham (hoften %.2f m oppe)" % p.body.bone_world(&"Hips").origin.y)
	p.intent.attack = true
	var gap := 0.0
	var back := 0.0
	for i in 20:
		await frame()
		p.intent.attack = i < 2
		if p.runner.active() and p.runner.tick <= p.runner.def.windup:
			gap = maxf(gap, maxf(p.body.hand_gap(), p.body.hand_gap(false)))
			back = maxf(back, (p.global_position - p.body.bone_world(&"Head").origin).dot(p.facing()))
	ok(gap < 0.1, "i optrækket var en hånd %.2f m fra ham" % gap)
	ok(back > 0.33, "han læner sig kun %.2f m tilbage for at få ham med" % back)


## A man is heavy to hold: he sinks under him, heaves him up again and puts a foot back, and never lets go meanwhile.
func _tires_of_him() -> void:
	await _carry()
	var p := room.player
	var hips := Vector2(INF, 0.0)
	var load := Vector2(INF, 0.0)
	var gap := 0.0
	var steps := 0
	var was := [true, true]
	for i in 220:
		await frame()
		var h := p.body.bone_world(&"Hips").origin.y
		var l := p.body.prop_world.origin.y
		hips = Vector2(minf(hips.x, h), maxf(hips.y, h))
		load = Vector2(minf(load.x, l), maxf(load.y, l))
		gap = maxf(gap, maxf(p.body.hand_gap(), p.body.hand_gap(false)))
		for f in 2:
			steps += int(was[f] and not p.body.planter.feet[f].planted)
			was[f] = p.body.planter.feet[f].planted
	ok(p.held is HeldBody, "han slap ham af sig selv")
	ok(hips.y - hips.x > 0.12, "knæene gav sig kun %.2f m under ham" % (hips.y - hips.x))
	ok(load.y - load.x > 0.15, "armene gav sig kun %.2f m" % (load.y - load.x))
	ok(steps >= 2, "han flyttede fødderne %d gange på 220 ticks" % steps)
	ok(gap < 0.1, "en hånd var %.2f m fra ham" % gap)
	fact("holder ham i 220 ticks: hoften %.2f m op og ned, armene %.2f m, %d skridt" % [hips.y - hips.x, load.y - load.x, steps])


## What hits the man in his arms goes on into him, whether it was meant for the one or the other: he is driven back a step.
func _bears_the_blow() -> void:
	for how: String in ["kast", "slag"]:
		var o := await _carry()
		var p := room.player
		var other := _foe(&"lagermand", Vector3(0.3, 0, -3.4))
		var from := p.global_position
		var taken := o.taken_ns
		var out := (p.body.prop_world.origin - p.body.bone_world(&"UpperChest").origin).dot(p.facing())
		var held_out := (p.body.prop_world.origin - from).dot(p.facing())
		var foot := [p.body.bone_world(&"LeftFoot").origin, p.body.bone_world(&"RightFoot").origin]
		if how == "kast":
			var bin := room.put(&"trash_bin", START + Vector3(0.1, 1.2, -2.6))
			await frame()
			bin.let_go(Vector3(0, 1.0, 8.0), Vector3.ZERO, true)
			bin.instigator = other
		else:
			hit(p, other, 45.0, -p.facing())
		for i in 40:
			if o.taken_ns > taken:
				break
			await frame()
		ok(o.taken_ns > taken, "%s: det ramte ham ikke" % how)
		var low := INF
		var least := INF
		var near := INF
		var gives := 0.0
		for i in 18:
			await frame()
			gives = maxf(gives, held_out - (p.body.prop_world.origin - p.global_position).dot(p.facing()))
			for n: StringName in [&"UpperChest", &"Chest", &"Hips"]:
				var at := o.bone_now(n).origin
				near = minf(near, at.distance_to(Geometry3D.get_closest_point_to_segment(at, p.body.bone_world(&"Hips").origin, p.body.bone_world(&"Neck").origin)))
			low = minf(low, p.body.bone_world(&"Hips").origin.y)
			least = minf(least, (p.body.prop_world.origin - p.body.bone_world(&"UpperChest").origin).dot(p.facing()))
		var back := (from - p.global_position).dot(p.facing())
		var step := maxf((foot[0] - p.body.bone_world(&"LeftFoot").origin).dot(p.facing()), (foot[1] - p.body.bone_world(&"RightFoot").origin).dot(p.facing()))
		ok(p.held is HeldBody and p.taken_ns == 0.0, "%s: skjoldet holdt ikke" % how)
		ok(back > 0.07, "%s: han blev kun drevet %.2f m tilbage" % [how, back])
		ok(step > 0.15, "%s: ingen fod kom tilbage under ham (%.2f m)" % [how, step])
		ok(low < 0.56, "%s: hoften gav ikke efter (%.2f m oppe)" % [how, low])
		# his chest stops the man after a hand's breadth; the rest is his hips and his back
		ok(out - least > 0.03, "%s: armene gav ikke efter (%.2f m)" % [how, out - least])
		ok(gives > 0.1, "%s: manden kom kun %.2f m ind mod ham" % [how, gives])
		ok(near > 0.24, "%s: kroppene var %.2f m fra hinanden" % [how, near])
		await frame(30)
		ok(p.doing == Player.Do.FREE, "%s: han fik ikke sig selv igen" % how)
		fact("%s: drevet %.2f m tilbage, foden %.2f m, hoften nede i %.2f m, armene %.2f m ind, manden %.2f m, kroppene mindst %.2f m fra hinanden" % [how, back, step, low, out - least, gives, near])


## Up from the back foot and off over the front one, let go of in front of him by both hands, and no plank in the air.
func _heaves() -> void:
	for at: float in [0.0, 0.4]:
		var o := await _carry()
		var p := room.player
		p.global_position.x += at
		var hips := func() -> Vector3:
			var h := p.body.bone_world(&"Hips").origin
			return Vector3((h - p.body.bone_world(&"LeftFoot").origin).dot(p.facing()), h.y, 0.0)
		await tap("grab", 2)
		var low := Vector3(0.0, INF, 0.0)
		var gap := 0.0
		for i in 60:
			gap = maxf(p.body.hand_gap(), p.body.hand_gap(false))
			await frame()
			if p.held == null:
				break
			low = hips.call() if (hips.call() as Vector3).y < low.y else low
		var off: Vector3 = hips.call()
		ok(p.held == null, "han slap ham aldrig")
		ok(off.y - low.y > 0.12, "han løfter ikke med benene (hoften %.2f -> %.2f m oppe)" % [low.y, off.y])
		ok(off.x - low.x > 0.15, "vægten kom ikke frem på forreste fod (%.2f -> %.2f m)" % [low.x, off.x])
		ok(gap < 0.2, "en hånd var %.2f m fra ham, da han slap" % gap)      # read one tick behind, and they go up 9 cm a tick
		ok((o.hips() - p.global_position).dot(p.facing()) > 0.4, "han slap ham ikke foran sig")
		var apart := 0.0
		var bent := 0.0
		for i in 20:
			await frame()
			apart = maxf(apart, _along(o, "LeftUpperLeg").angle_to(_along(o, "RightUpperLeg")))
			bent = maxf(bent, _along(o, "LeftUpperLeg").angle_to(_along(o, "LeftLowerLeg")))
		ok(apart > deg_to_rad(45.0), "benene fulgtes ad i luften (højst %.0f grader imellem)" % rad_to_deg(apart))
		ok(bent > deg_to_rad(30.0), "han fløj med strakt ben (%.0f grader)" % rad_to_deg(bent))
		fact("kastet: hoften %.2f m op og %.2f frem, benene %.0f grader fra hinanden" % [off.y - low.y, off.x - low.x, rad_to_deg(apart)])


func _along(o: Opponent, bone: String) -> Vector3:
	return o.bone_now(StringName(bone)).basis.y.normalized()


## They meet and part; the one does not go on through the other.
func _two_bodies() -> void:
	for c: Array in [["attack", Vector3(0.2, 0, -2.1)], ["grab", Vector3(-0.2, 0, -3.2)], ["grab", Vector3(-0.2, 0, -4.0)], ["grab", Vector3(0, 0, -3.2)],
			["grab", Vector3(0, 0, -4.0)], ["grab", Vector3(0.3, 0, -3.2)], ["grab", Vector3(0.3, 0, -4.0)]]:
		var o := await _carry()
		var other := add_foe(c[1])
		await frame(20)
		await tap(c[0])
		for i in 90:
			await frame()
			if other.is_down():
				break
		ok(other.is_down(), "%s: den anden faldt ikke" % c[0])
		var least := INF
		for i in 60:
			await frame()
			if i > 4:
				least = minf(least, _between(o, other))
		ok(least > THROUGH_M, "%s: kroppene gik igennem hinanden (%.2f m)" % [c[0], least])
		fact("%s: kroppene mindst %.2f m fra hinanden" % [c[0], least])


## He goes to where he can get hold of the chair, both hands close on it, and nothing of him is in it.
func _takes_hold() -> void:
	for c: Array in [[&"vagt", 30.0], [&"vagt", 200.0], [&"lagermand", 30.0], [&"lagermand", 120.0]]:
		await fresh()
		var o := _foe(c[0], Vector3(0.2, 0, -3.0))
		o.passive = false
		o.takes_things = true
		var chair := room.put(&"office_chair", START + Vector3(2.2, 0.52, -2.8), Vector3(0, c[1], 0))
		o.brain._next = 0
		var probe := MotionProbe.new(o)
		var gap := INF
		var up := 0
		var low := INF
		for i in 400:
			await frame()
			if o.body.prop == chair:
				probe._depth(i)
			if o.held:
				gap = minf(gap, maxf(o.body.hand_gap(), o.body.hand_gap(false)))
				up += 1
				low = minf(low, o.body.bone_world(&"Hips").origin.y)
				if o.body.pick >= 1.0 and o.press < 0:
					break
		if not ok(o.held == chair, "%s %d: fik den aldrig" % c):
			continue
		ok(gap < 0.05, "%s %d: hænderne kom ikke nærmere end %.2f m" % [c[0], c[1], gap])
		ok(probe.deep_cm < 10.0, "%s %d: den var %.0f cm inde i %s" % [c[0], c[1], probe.deep_cm, probe.deep_bone])
		fact("%s %d: %.1f cm inde i %s, oppe på %d ticks" % [c[0], c[1], probe.deep_cm, probe.deep_bone, up])
		if o.kind.lifts:
			ok(up >= 45, "han fik den op over hovedet på %d ticks" % up)
			ok(low < 0.7, "han gik ikke ned under den (hoften %.2f m oppe)" % low)


## Fist and foot land on what the guard holds up, on the flat of it, and it is that which gives.
func _takes_the_blow() -> void:
	for how: String in ["attack", "kick"]:
		await fresh()
		var o := _foe(&"vagt", Vector3(0, 0, -1.35))
		var chair := await _arm(o, &"office_chair")
		await frame(30)
		ok((chair.global_basis * Vector3.FORWARD).dot(o.facing()) > 0.6, "stolen vender ikke ryggen til spilleren")
		var seen: Array[HitEvent] = []
		var note := func(e: HitEvent) -> void: seen.append(e)
		Events.hit_landed.connect(note)
		await tap(how)
		for i in 40:
			await frame()
			if not seen.is_empty():
				break
		Events.hit_landed.disconnect(note)
		if not ok(not seen.is_empty(), "%s ramte ikke" % how):
			continue
		ok(seen[0].met == chair, "%s landede ikke på stolen" % how)
		ok(seen[0].stopped == (how == "attack"), "%s blev %s" % [how, "standset" if seen[0].stopped else "ikke standset"])
		ok(chair.bounds().grow(0.06).has_point(chair.global_transform.affine_inverse() * seen[0].point), "%s ses %.2v, ved siden af stolen" % [how, seen[0].point])
		if how == "kick":
			await frame()
			var foot := INF
			for side: StringName in [&"LeftToes", &"RightToes"]:
				foot = minf(foot, room.player.body.bone_world(side).origin.distance_to(seen[0].point))
			ok(foot < 0.12, "foden var %.2f m fra det sted" % foot)


## What is coming is told by the shape of him: the board edge on beside his head, the jug far back behind it, and the call
## by the dots that reach the door.
func _seen_from_above() -> void:
	await fresh()
	var o := _foe(&"vagt", Vector3(0, 0, -1.6))
	var board := await _arm(o, &"whiteboard")
	await frame(14)
	o._begin(board.def.light)
	var side := 0.0
	var still := 0
	var was := board.global_transform
	while o.runner.active() and o.runner.tick < o.runner.def.windup:
		await frame()
		side = maxf(side, 1.0 - absf(board.global_basis.z.normalized().dot(o.facing())))
		still += int(board.global_position.distance_to(was.origin) < 0.002 and board.global_basis.z.angle_to(was.basis.z) < 0.005)
		was = board.global_transform
	ok(side > 0.7, "tavlen blev ikke vendt på kant (%.2f)" % side)
	ok(still <= 5, "tavlen stod stille i %d ticks af optrækket" % still)
	await fresh()
	o = _foe(&"lagermand", Vector3(0, 0, -3.4))
	var jug := await _arm(o, &"water_jug")
	await frame(20)
	var hips := o.body.bone_world(&"Hips").origin.y
	var ahead := (jug.global_position - o.global_position).dot(o.facing())
	o._begin(o.brain.throw_with(jug))
	var back := 0.0
	var down := 0.0
	while o.runner.active() and o.runner.tick < o.runner.def.windup:
		await frame()
		back = maxf(back, ahead - (jug.global_position - o.global_position).dot(o.facing()))
		down = maxf(down, hips - o.body.bone_world(&"Hips").origin.y)
	ok(back > 0.35 and down > 0.1, "optrækket ligner det at bære: %.2f m bagud og %.2f m ned" % [back, down])
	await fresh()
	o = _foe(&"bange", Vector3(0.6, 0, -4.2))
	o.passive = false
	var ringing := o.find_children("*", "Node3D", true, false).filter(func(n: Node) -> bool: return n is Clothes.Ringing)[0] as Clothes.Ringing
	var lit := PackedInt32Array()
	var hand := AABB()
	for i in 320:
		await frame()
		if o.brain.calling():
			var n := ringing._dots.filter(func(d: MeshInstance3D) -> bool: return d.scale.x >= Clothes.Ringing.DOT_M.y * 0.99).size()
			if lit.is_empty() or n != lit[-1]:
				lit.append(n)
			var at := o.global_transform.affine_inverse() * o.bone_now(&"LeftHand").origin
			hand = AABB(at, Vector3.ZERO) if hand == AABB() else hand.expand(at)
	ok(lit == PackedInt32Array(range(lit.size())) and lit.size() >= Clothes.Ringing.DOTS, "prikkerne til døren tændtes sådan: %s" % lit)
	ok(ringing._dots[-1].global_position.distance_to(TestRoom.DOOR) < 0.3, "de går ikke til døren")
	ok(hand.size.length() > 0.4, "den frie hånd bevægede sig kun %.2f m" % hand.size.length())


## It breaks in the few ticks he bends down for it, or strains to tear it off the wall: his hands are empty the same tick,
## his and theirs, and he takes the next thing as ever.
func _under_his_hands() -> void:
	await fresh()
	var p := room.player
	for on_wall: bool in [false, true]:
		p.global_position = START
		p.intent.aim = Vector3.FORWARD
		var t := room.put(&"metal_rod" if on_wall else &"wine_bottle", START + Vector3(0, 1.3 if on_wall else 0.2, -0.7), Vector3(0, 0, 0))
		if not on_wall:
			t.come_loose()
		await frame(20)
		p.intent.grab = true
		await frame(5)
		if ok(p._grab == t and p.body.prop == t, "han fik ikke fat i %s" % t.def.id):
			PropBreaker.shatter(t, Vector3.ZERO, null)
			ok(p._grab == null and p.body.prop == null and p.doing == Player.Do.FREE and p._grab_tick < 0, "%s gik i stykker, og han har stadig hænderne på den" % t.def.id)
		p.intent.grab = false
		await frame(30)
		for n in tree.get_nodes_in_group("props"):
			n.free()
	var next := room.put(&"hammer", START + Vector3(0, 0.1, -0.6))
	await frame(20)
	await tap("grab")
	await frame(30)
	ok(p.held == next, "bagefter kunne han ikke tage noget nyt")
	p.global_position = START + Vector3(0, 0, 3)
	var o := _foe(OpponentKind.OFFICE, Vector3(0, 0, -1.0))
	var pot := room.put(&"potted_plant", START + Vector3(0, 0.31, -2.2))
	await frame(20)
	o.passive = false
	o.brain.thing = pot
	for i in 300:
		await frame()
		if o.brain._reach > 4:
			break
	if ok(o.body.prop == pot, "han bukkede sig aldrig efter krukken"):
		PropBreaker.shatter(pot, Vector3.ZERO, p)
		ok(o.body.prop == null and o.brain.thing == null and not o.brain.reaching(), "krukken gik i stykker, og han har stadig hænderne på den")
	await frame(30)


## All the colours of what lies on the floor there, as they come out over a floor of the colour `on`.
func _over(p: FloorPatch, on: Color) -> Array[Color]:
	var out: Array[Color] = []
	for n in p.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		var m := mi.material_override as StandardMaterial3D
		var all: Array = [Color.WHITE]
		if m.vertex_color_use_as_albedo:
			all = Array(mi.mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR])
		for c: Color in all:
			var top := c * m.albedo_color
			out.append(on.srgb_to_linear().lerp(Color(top, 1.0).srgb_to_linear(), top.a).linear_to_srgb())
	return out


func _bloody(c: Color) -> bool:
	return c.s > 0.3 and (c.h * 360.0 < 26.0 or c.h * 360.0 > 330.0)


## What it is in pieces: nothing that lies flat and shines is red or brown.
func _no_blood_in(id: StringName) -> void:
	var pieces := PropRegistry.spawn_broken(id)
	if pieces == null:
		return
	for n in pieces.find_children("*", "MeshInstance3D", true, false):
		var mesh := (n as MeshInstance3D).mesh
		for i in mesh.get_surface_count():
			var m := mesh.surface_get_material(i) as StandardMaterial3D
			var all := mesh.surface_get_arrays(i)[Mesh.ARRAY_VERTEX] as PackedVector3Array
			var box := AABB(all[0], Vector3.ZERO)
			for v in all:
				box = box.expand(v)
			var flat := box.size.y < 0.02 and minf(box.size.x, box.size.z) > 0.075 and m.roughness < 0.3
			ok(not (flat and _bloody(m.albedo_color)), "%s i stykker: der ligger noget, der ligner blod (%s)" % [id, m.albedo_color.to_html(false)])
	pieces.free()


## Under one who lies there it is never red or brown, on any floor; it steams, and it is not plain water.
func _hot_is_no_blood() -> void:
	await fresh()
	var hot := FloorPatch.lay(room, FloorPatch.Kind.HOT, Vector3(-3, 0, 0), 0.8, {"life": 9.0})
	var wet := FloorPatch.lay(room, FloorPatch.Kind.WATER, Vector3(3, 0, 0), 0.8, {"life": 9.0})
	var floors := {"gråt gulv": Color(0.52, 0.53, 0.54)}
	for z: Array in StockPlan.ZONES.values():
		floors[z[0]] = z[1] * 0.85
	for id in PropRegistry.ids():
		if PropRegistry.get_def(id).traits.has(&"WET"):
			var out := FloorPatch.lay(room, FloorPatch.Kind.WATER, Vector3(0, 0, 3), 0.8, {"life": 9.0, "color": Wet.INSIDE.get(id, PatchLook.WATER)})
			for f: String in floors:
				for c in _over(out, floors[f]):
					ok(not _bloody(c), "%s: det, der løber ud af %s, ligner blod (%s)" % [f, id, c.to_html(false)])
			out.free()
		if PropRegistry.get_def(id).traits.has(&"SPILL"):
			var p := room.put(id, Vector3(0, 1, -3))
			for t in p.traits:
				if t.has_method(&"_color"):
					var c: Color = t._color()
					ok(not _bloody(c) or c.v > 0.84, "%s: de små ting ud over gulvet ligner blod (%s)" % [id, c.to_html(false)])
			p.free()
		_no_blood_in(id)
	for id: StringName in [&"watermelon", &"egg_tray", &"oil_bottle", &"paint_bucket"]:
		var c: Color = Wet.INSIDE.get(id, PatchLook.WATER)
		ok(Vector3(c.r - PatchLook.WATER.r, c.g - PatchLook.WATER.g, c.b - PatchLook.WATER.b).length() > 0.3, "%s løber ud som vand" % id)
	for f: String in floors:
		var on: Color = floors[f]
		var far := 0.0
		var plain := _over(wet, on)[0]
		for c in _over(hot, on):
			ok(not _bloody(c), "%s: den varme pyt er rødbrun som blod (%s)" % [f, c.to_html(false)])
			far = maxf(far, Vector3(c.r - plain.r, c.g - plain.g, c.b - plain.b).length())
		ok(far > 0.3, "%s: den varme pyt ligner vand (%.2f)" % [f, far])
	ok(hot.find_children("*", "CPUParticles3D", true, false).any(func(s: CPUParticles3D) -> bool: return s.emitting), "den varme pyt damper ikke")


## The sheets in the air, followed one by one: within half a second none is between the camera and the head or the chest of
## whoever stands in the middle of it.
func _paper_clears() -> void:
	await fresh()
	var patch := FloorPatch.lay(room, FloorPatch.Kind.SHEETS, START, 1.2, {"life": 4.0, "spares_player": true})
	var fly := patch.find_children("*", "CPUParticles3D", true, false)[0] as CPUParticles3D
	var eye := Vector3(0.0, sin(deg_to_rad(CameraRig.PITCH)), cos(deg_to_rad(CameraRig.PITCH)))
	var rng := RandomNumberGenerator.new()
	rng.seed = 3
	var last := 0.0
	for i in 400:
		var at := fly.position
		var out := fly.direction
		if fly.emission_shape == CPUParticles3D.EMISSION_SHAPE_DIRECTED_POINTS:
			at += fly.emission_points[i % fly.emission_points.size()]
			out = fly.emission_normals[i % fly.emission_normals.size()]
		var any := out.cross(Vector3(0.3, 0.7, 0.5)).normalized().rotated(out, rng.randf() * TAU)
		var v := out.rotated(any, deg_to_rad(fly.spread) * rng.randf()) * rng.randf_range(fly.initial_velocity_min, fly.initial_velocity_max)
		var damp := rng.randf_range(fly.damping_min, fly.damping_max)
		for k in int(fly.lifetime * 60.0):
			v += fly.gravity / 60.0
			v = v.normalized() * maxf(v.length() - damp / 60.0, 0.0)
			at += v / 60.0
			if at.y < 0.0:
				break
			for y: float in [1.1, 1.35, 1.6]:
				var on := at - Vector3.UP * y
				if on.dot(eye) > 0.0 and on.slide(eye).length() < 0.2:
					last = maxf(last, k / 60.0)
	fact("et ark er sidst foran hans hoved eller bryst efter %.2f s" % last)
	ok(last < 0.5, "papiret dækker spillerens hoved eller bryst i %.1f s" % last)


## Hardly able to stand he has lost his own colour, not what he wears: that is what tells the kinds apart. And her call for
## help stands out as before.
func _weak_in_his_clothes() -> void:
	for kind: StringName in [&"vagt", &"lagermand", &"bange"]:
		await fresh()
		var o := _foe(kind, Vector3(0, 0, -3))
		await frame(4)
		if kind == &"bange":
			(o.brain as TimidBrain).called = 20
			await frame(2)
		var before := _worn_by(o)
		ok(before.size() > 5, "%s har kun %d stykker tøj på" % [kind, before.size()])
		o.taken_ns = o.max_ns * 0.7
		await frame(4)
		ok(o.weak(), "%s er ikke svækket" % kind)
		var after := _worn_by(o)
		for of: Array in before:
			var mi := of[0] as MeshInstance3D
			var a: Color = before[of]
			var b: Color = after[of]
			ok(Vector3(a.r - b.r, a.g - b.g, a.b - b.b).length() < 0.2, "%s er svækket, og noget af det, han kendes på, har skiftet farve fra %s til %s" % [kind, a.to_html(false), b.to_html(false)])
			ok((mi.get_active_material(of[1]) as BaseMaterial3D).transparency == (mi.mesh.surface_get_material(of[1]) as BaseMaterial3D).transparency, "%s: noget af det, der kunne ses igennem, er blevet til en klods" % kind)


func _worn_by(o: Opponent) -> Dictionary:
	var out := {}
	for at in o.body.skeleton.get_children():
		if at.has_meta(&"clothes"):
			for n in at.find_children("*", "MeshInstance3D", true, false):
				for i in (n as MeshInstance3D).get_surface_override_material_count():
					out[[n, i]] = ((n as MeshInstance3D).get_active_material(i) as BaseMaterial3D).albedo_color
	return out


## A barbell sticks out to both sides of him, plates and all: carried, run with and swung it is never inside him.
## A hard blow with it drags him round: the back foot comes up in front of where it stood.
func _bar_before_him() -> void:
	for how: String in ["går", "løber", "slår", "slår hårdt", "rammer hårdt", "kaster"]:
		await fresh(Vector3(0, 0, -1.7) if how == "rammer hårdt" else Vector3.INF)
		var p := room.player
		await give(&"barbell")
		var probe := MotionProbe.new(p)
		var foot := {"from": Vector3.INF, "far": 0.0}
		watch(func() -> void:
			probe.sample(0)
			if p.runner.active() and p.runner.heavy and p.runner.tick >= p.runner.def.contact_tick():
				var at := p.body.planter.feet[1].actual
				if p.runner.at_contact():
					foot["from"] = at
				foot["far"] = maxf(foot["far"], (at - (foot["from"] as Vector3)).dot(p.facing())))
		match how:
			"går", "løber": p.intent.move = Vector3.FORWARD * (0.4 if how == "går" else 1.0)
			"slår": await tap("attack")
			"kaster": await tap("grab")
			_: await hard()
		await frame(70)
		unwatch()
		ok(probe.deep_ticks == 0, "han %s med vægtstangen %.0f cm inde i %s" % [how, probe.deep_cm, probe.deep_bone])
		ok(probe.gap_cm < 3.0, "han %s, og hånden er %.0f cm fra vægtstangen" % [how, probe.gap_cm])
		ok(foot["far"] > 0.3 or how != "rammer hårdt", "han %s, og bagfoden følger kun %.0f cm med rundt" % [how, foot["far"] * 100.0])


## In a crowd there is a line round the one, round the other and round what is swung, but not round what has been thrown, or
## round one who is out.
func _told_apart() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var p := room.player
	var o := room.opponent
	var bar := await give(&"barbell")
	await frame(2)
	ok(_lined(p.body) and _lined(o.body) and _lined(bar), "der er ingen streg om spilleren, modstanderen eller stangen")
	ok(_is_lined(bar, Contour._double()) and not _is_lined(o.body, Contour._double()) and not _is_lined(p.body, Contour._double()), "den lyse streg er ikke kun om det, spilleren slår med")
	p.drop_item()
	await frame(2)
	ok(not _lined(bar), "stangen har stadig en streg om sig på gulvet")
	hit(o, p, 9999.0, Vector3.FORWARD)
	await frame(30)
	ok(o.dead and not _lined(o.body), "den, der er slået ud, har stadig en streg om sig")
	ok(_lined(p.body), "spillerens streg forsvandt")


## What the button would take is drawn in front of his own back, unless it is too big for him to hide; and it is itself again
## when he looks at something else.
func _seen_past_him() -> void:
	await fresh()
	var mark := room.player.get_children().filter(func(n: Node) -> bool: return n is AimMark)[0] as AimMark
	mark.set_process(false)
	for id: StringName in [&"cable_reel", &"laptop", &"golf_club", &"stapler", &"mattress"]:
		var thing := await give(id)
		room.player.drop_item()
		await frame(2)
		var big := id == &"mattress"
		mark._mark(thing)
		ok(_lined(thing), "%s er valgt og har ingen kant" % id)
		ok(_brought_out(thing) != big, "%s er valgt og %s" % [id, "skjuler ham" if big else "bliver bag ryggen på ham"])
		mark._mark(null)
		ok(not _lined(thing) and not _brought_out(thing), "%s er ikke valgt mere og tegnes stadig foran ham" % id)
	await _ring_on_the_struck()


## The ring is round the one he strikes at, also when somebody else is nearer, and gone when it has landed.
func _ring_on_the_struck() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var mark := room.player.get_children().filter(func(n: Node) -> bool: return n is AimMark)[0] as AimMark
	var p := room.player
	var struck := room.opponent
	await give(&"metal_rod")
	p.intent.aim = Vector3.FORWARD
	p.intent.zone = 1
	await tap("attack")
	var other := _foe(&"kontormand", Vector3(0, 0, 0.7))
	for i in 60:
		if not p.runner.active() or p.runner.tick >= p.runner.def.contact_tick():
			break
		mark._process(0.0)
		ok(mark._halo.visible and mark._halo.global_position.distance_to(struck.head().origin) < 0.3, "ringen er ikke om ham, slaget går efter")
		await frame()
	ok(p.nearest_foe(9.0) == other and p.target == struck and p.runner.active(), "prøven stod forkert")
	mark._process(0.0)
	ok(not mark._halo.visible, "ringen ligger stadig over ham, da slaget har ramt")


func _brought_out(what: Node3D) -> bool:
	return what.find_children("*", "MeshInstance3D", true, false).any(func(n: Node) -> bool:
		var mi := n as MeshInstance3D
		return range(mi.get_surface_override_material_count()).any(func(i: int) -> bool:
			var m := mi.get_active_material(i) as BaseMaterial3D
			return m != null and m.use_z_clip_scale))


func _is_lined(what: Node3D, line: Material) -> bool:
	return what.find_children("*", "MeshInstance3D", true, false).any(func(n: Node) -> bool: return (n as MeshInstance3D).material_overlay == line)


func _lined(what: Node3D) -> bool:
	return what.find_children("*", "MeshInstance3D", true, false).any(func(n: Node) -> bool: return (n as MeshInstance3D).material_overlay != null)


## Struck with something big in his arms he always gets something out of it. A light blow does not stop him: he goes down in his
## knees under it, it leans over, and his own blow lands. A hard one knocks it out of his hands, on to the one who struck him.
func _arms_full() -> void:
	for c: Array in [[&"floor_vase", "attack"], [&"printer", "attack"], [&"office_chair", "attack"], [&"mirror", "attack"], [&"water_jug", "grab"], [&"soup_kettle", "grab"]]:
		for blow: StringName in [&"foe_jab", &"foe_swing"]:
			await fresh()
			var p := room.player
			var what := "%s, %s, %s" % [c[0], c[1], blow]
			var o := _foe(OpponentKind.OFFICE, Vector3(1.1, 0, -0.15))
			var thing := await give(c[0])
			p.intent.aim = Vector3.RIGHT
			await frame(20)
			_listen()
			var probe := MotionProbe.new(p)
			o._begin(AttackLib.get_attack(blow))
			var land := o.runner.def.contact_tick()
			var hurt := 0
			for i in land + 70:
				p.intent.set(c[1], i >= land - 10 and i < land + 14)
				await frame()
				hurt += int(p.doing == Player.Do.HURT)
				if p.held and is_instance_valid(thing) and p.held == thing:
					probe.sample(i)
			ok(_hits.size() == 1, "%s: slaget ramte %d gange" % [what, _hits.size()])
			ok(o.taken_ns > 0.0, "%s: der kom intet ud af det" % what)
			if blow == &"foe_jab":
				ok(hurt == 0, "%s: et let slag tog det fra ham" % what)
				ok(probe.gap_cm < 3.0, "%s: hånden er %.1f cm fra tingen" % [what, probe.gap_cm])
				fact("%s: han giver %.0f igen" % [what, o.taken_ns])
			else:
				ok(hurt > 0 and p.held == null, "%s: et hårdt slag tog den ikke fra ham" % what)
				fact("%s: den faldt ned over ham og gjorde %.0f" % [what, o.taken_ns])
	# only carrying it he is seen to take it, and keeps it
	for id: StringName in [&"floor_vase", &"printer", &"office_chair"]:
		await fresh()
		var p := room.player
		var o := _foe(OpponentKind.OFFICE, Vector3(1.1, 0, -0.15))
		var thing := await give(id)
		p.intent.aim = Vector3.RIGHT
		await frame(30)
		var up := thing.global_basis.y
		var hips := p.body.bone_world(&"Hips").origin.y
		var tips := 0.0
		var sinks := 0.0
		hit(p, o, 26.0, Vector3.LEFT)
		for i in 60:
			await frame()
			tips = maxf(tips, rad_to_deg(up.angle_to(thing.global_basis.y)))
			sinks = maxf(sinks, hips - p.body.bone_world(&"Hips").origin.y)
		ok(tips > 15.0 and sinks > 0.08 and p.held == thing, "%s: man ser det ikke, tingen hælder %.0f grader og hoften synker %.0f cm" % [id, tips, sinks * 100.0])
		ok(up.angle_to(thing.global_basis.y) < 0.1, "%s: han får den ikke op at stå igen" % id)
		fact("%s, bæres: tingen hælder %.0f grader, og hoften synker %.0f cm" % [id, tips, sinks * 100.0])
	# getting it up off the floor he is not stopped either; a pole in one hand still is
	for id: StringName in [&"floor_vase", &"soup_kettle", &"metal_rod"]:
		await fresh()
		var p := room.player
		var o := _foe(OpponentKind.OFFICE, Vector3(1.1, 0, 0.8))
		var big := id != &"metal_rod"
		var thing := room.put(id, START + Vector3(0, 0.5, -0.8)) if big else await give(id)
		p.intent.aim = Vector3.FORWARD
		await frame(40)
		await tap("grab" if big else "attack")
		hit(p, o, 26.0, Vector3.LEFT)
		await frame(6)
		ok((p.doing == Player.Do.HURT) != big, "%s: et let slag %s" % [id, "standser ham, mens han løfter" if big else "standser ham ikke"])
		await frame(40)
		ok(p.held == thing, "%s: han fik den ikke op" % id)


## All of what is big puts him on the floor: the charge behind the mattress, and the bottle of compressed air when he stands in it.
func _worth_fetching() -> void:
	for id: StringName in [&"mattress", &"fridge_door", &"partition"]:
		await fresh()
		var o := _foe(&"lagermand", Vector3(0, 0, -1.5))
		o.max_ns = 9999.0
		await give(id)
		await hard()
		var down := false
		for i in 60:
			await frame()
			down = down or o.is_down()
		ok(o.taken_ns > 0.0 and down, "%s: et hårdt stød lod ham blive stående (%.0f N·s)" % [id, o.taken_ns])
		fact("%s, hårdt: %.0f N·s" % [id, o.taken_ns])
	# and he can run with it: his knees knock it out at the bottom
	await fresh()
	await give(&"mattress")
	var probe := MotionProbe.new(room.player)
	room.player.intent.move = Vector3.FORWARD
	for i in 50:
		await frame()
		probe.sample(i)
	room.player.intent.move = Vector3.ZERO
	ok(probe.deep_cm < 2.0 and probe.gap_cm < 3.0, "madrassen er %.1f cm inde i %s, og hånden %.1f cm fra den" % [probe.deep_cm, probe.deep_bone, probe.gap_cm])
	for c: Array in [[&"air_cylinder", true], [&"leaf_blower", false]]:
		await fresh()
		var o := _foe(OpponentKind.OFFICE, Vector3(0, 0, -2.0))
		o.max_ns = 9999.0
		await give(c[0])
		room.player.intent.attack = true
		var when := 0
		for i in 70:
			await frame()
			if when == 0 and o.is_down():
				when = i
		room.player.intent.attack = false
		ok((when > 0) == c[1], "%s: %s" % [c[0], "den lod ham blive stående" if c[1] else "den væltede ham"])
		fact("%s: %s" % [c[0], "nede efter %d ticks" % when if when > 0 else "han bliver på benene"])


## Struck by a thing and still on his feet he is not on guard again at once: it shows where it landed, and he does nothing
## meanwhile. A fist does not do that to him, and a harder one he feels for longer.
func _it_stays_with_him() -> void:
	var lasts := PackedInt32Array()
	for c: Array in [[14.0, 1.2, &"UpperChest", "winded"], [60.0, 6.0, &"UpperChest", "winded"], [14.0, 1.2, &"Head", "clutching"], [14.0, 0.0, &"UpperChest", ""]]:
		await fresh(Vector3(0, 0, -1.6))
		var o := room.opponent
		o.max_ns = 9999.0
		await frame(20)
		var e := HitEvent.new()
		e.attacker = room.player
		e.victim = o
		e.bone = c[2]
		e.point = (o.ragdoll.bones[String(c[2])] as Node3D).global_position
		e.direction = Vector3.FORWARD
		e.impulse_ns = c[0]
		e.hitstop = 4
		e.kg = c[1]
		Events.hit_landed.emit(e)
		var ticks := 0
		var shows := ""
		for i in 150:
			await frame()
			if o.body.guard == 0.0:
				ticks += 1
				shows = o.body.action if o.body.action != "" else shows
		ok(shows == c[3], "%s kg på %s viser sig som '%s', skal være '%s'" % [c[1], c[2], shows, c[3]])
		ok((ticks > 40) == (c[1] > 0.0) and ticks < 110, "%s kg: han er ude af paraden i %d ticks" % [c[1], ticks])
		lasts.append(ticks)
	ok(lasts[1] > lasts[0], "et hårdere træf varer ikke længere (%d og %d ticks)" % [lasts[0], lasts[1]])
	fact("ude af paraden: let ting %d ticks, tung %d, i hovedet %d, næve %d" % [lasts[0], lasts[1], lasts[2], lasts[3]])


## Until the thing has struck `o`; false when it never does.
func _strikes(pr: Prop, o: Opponent) -> bool:
	for i in 90:
		await frame()
		if pr._hits.has(o):
			return true
	return false


## A thrown chair turns over in the air, is away from him soon after it landed, and does not end up standing on its castors.
func _chair_goes_over() -> void:
	for far: float in [2.6, 3.6, 4.4]:
		await fresh(Vector3(0, 0, -far))
		var o := room.opponent
		var pr := await give(&"office_chair")
		await tap("grab")
		while pr.holder:
			await frame()
		var up := pr.global_basis.y
		if not ok(await _strikes(pr, o), "stolen ramte ikke fra %.1f m" % far):
			continue
		var turned := rad_to_deg(up.angle_to(pr.global_basis.y))
		var gap := (pr.global_position - o.hips()).slide(Vector3.UP).length()
		await frame(18)
		var off := (pr.global_position - o.hips()).slide(Vector3.UP).length() - gap
		await frame(150)
		ok(turned > 30.0, "%.1f m: stolen drejede kun %.0f grader i luften" % [far, turned])
		ok(off > 0.65, "%.1f m: 18 ticks efter var stolen kun %.2f m længere fra ham" % [far, off])
		ok(pr.global_basis.y.y < 0.6, "%.1f m: stolen endte på sine hjul" % far)
		fact("stol fra %.1f m: drejer %.0f grader, %.2f m fra ham efter 18 ticks, ender med ryggen %.0f grader fra lodret" % [far, turned, off, rad_to_deg(pr.global_basis.y.angle_to(Vector3.UP))])


## A trolley run into him falls on its side, and what stood on top slides off it.
func _trolley_goes_over() -> void:
	for far: float in [2.2, 3.2]:
		await fresh(Vector3(0, 0, -far))
		var pr := room.put(&"food_trolley", START + Vector3(0, 0, -0.9))
		pr.position.y = pr.height * 0.5 + 0.02
		await frame(8)
		from_now()
		await tap("grab")
		if not ok(await _strikes(pr, room.opponent), "rullebordet ramte ikke fra %.1f m" % far):
			continue
		await frame(70)
		ok(is_instance_valid(pr) and pr.global_basis.y.y < 0.3, "%.1f m: rullebordet står endnu" % far)
		ok(seen(&"STACK") == 4 and pr.hp == 1, "%.1f m: %d tallerkener røg af, %d er tilbage" % [far, seen(&"STACK"), pr.hp])


## A whole man takes the other one along: off his feet and well back, and both end lying.
func _man_on_man() -> void:
	for x: float in [-0.3, 0.0, 0.3]:
		var o := await _carry()
		var other := _foe(&"vagt", Vector3(x, 0, -3.6))
		await frame(20)
		var from := other.hips()
		await tap("grab")
		for i in 90:
			await frame()
			if other.is_down():
				break
		await frame(16)
		var soon := (from - other.hips()).z
		await frame(44)
		var back := (from - other.hips()).z
		var lies := absf((o.bone_now(&"Head").origin - o.hips()).normalized().y)
		ok(soon > 0.85 and back > 1.3, "vagten kom kun %.2f m tilbage på 16 ticks og %.2f i alt" % [soon, back])
		ok(maxf(o.hips().y, other.hips().y) < 0.4 and lies < 0.6, "de ligger ikke ned: hofter %.2f og %.2f m oppe, den kastedes ryg %.2f" % [o.hips().y, other.hips().y, lies])
		fact("mand mod vagt: %.2f m tilbage på 16 ticks, %.2f i alt" % [soon, back])
