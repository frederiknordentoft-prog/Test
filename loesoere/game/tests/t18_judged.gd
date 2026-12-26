extends TestCase
## T18: what two judges found when they looked at the opponents and tried to break them.

const THROUGH_M := 0.42            ## from trunk to trunk; 30 throws gave 0.48-0.76, and without them colliding down to 0.28

var _hits: Array[HitEvent] = []
var _when := PackedInt32Array()


func run() -> void:
	for i in 11:
		if mine(i):
			await [_goes_to_pieces, _wall_between, _while_he_reels, _spills, _worn, _hangs, _two_bodies, _takes_hold, _takes_the_blow, _seen_from_above, _under_his_hands][i].call()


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
