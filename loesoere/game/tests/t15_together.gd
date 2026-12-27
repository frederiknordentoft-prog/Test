extends TestCase
## T15: what came out when somebody tried to break the opponents: walls, blows that come at the same time, and what one sees.

const ROOM := Vector2(7.0, 5.0)

var _hits: Array[HitEvent] = []
var _when := PackedInt32Array()


func run() -> void:
	for i in 11:
		if mine(i):
			await [_walls, _seized_and_struck, _cornered, _answers, _thrown_and_struck, _worn_out, _calls, _blocked, _dizzy, _held_clear, _two_not_one][i].call()
			await _more(i)


func _more(i: int) -> void:
	match i:
		1:
			await _nothing_in_the_air()
			await _met_in_his_hands()
		2: await _his_chair()
		5: await _shelf()
		10:
			await _beside_each_other()
			await _clear_of_the_third()
			await _things_apart()


func close() -> void:
	if Events.hit_landed.is_connected(_note):
		Events.hit_landed.disconnect(_note)
	await super()


func _note(e: HitEvent) -> void:
	if e.victim is Player:
		_hits.append(e)
		_when.append(now())


func _listen() -> void:
	_hits.clear()
	_when.clear()
	if not Events.hit_landed.is_connected(_note):
		Events.hit_landed.connect(_note)


func _foe(kind: StringName, at: Vector3, awake := false) -> Opponent:
	var o := room.spawn_opponent(START + at, kind)
	o.passive = not awake
	o._last_seen = room.player.global_position
	return o


## A beaten man in his hands, held up.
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
	await frame(24)
	return o


static func _outside(o: Opponent) -> float:
	var h := o.hips()
	return maxf(maxf(absf(h.x) - ROOM.x, absf(h.z) - ROOM.y), -0.3 - h.y)


# --- a man in the hands ----------------------------------------------------------------------------------------------

func _walls() -> void:
	for c: Array in [[Vector3.LEFT, "grab", 0.35], [Vector3.LEFT, "attack", 0.6], [Vector3.RIGHT, "grab", 0.5], [Vector3.FORWARD, "attack", 0.5], [Vector3.FORWARD, "drop", 0.35], [Vector3.BACK, "grab", 0.35], [Vector3.LEFT, "walk", 0.0], [Vector3.BACK, "walk", 0.0]]:
		var o := await _carry()
		var p := room.player
		var way: Vector3 = c[0]
		p.intent.aim = way
		var worst := [-INF]
		watch(func() -> void: worst[0] = maxf(worst[0], _outside(o)))
		if c[1] == "walk":
			p.intent.move = way
			await frame(200)
			p.intent.move = Vector3.ZERO
			ok(_outside(o) < -0.12, "gik ind i væggen %.0v med ham: hoften %.2f m inde i den" % [way, _outside(o)])
			await tap("grab")
		else:
			p.global_position = way * (Vector3(ROOM.x, 0, ROOM.y) - Vector3(c[2], 0, c[2]))
			await frame(30)
			if c[1] == "drop":
				p.drop_item()
			else:
				await tap(c[1])
		await frame(200)
		unwatch()
		ok(worst[0] < 0.0, "%s mod væggen %.0v fra %.2f m: hoften var %.2f m uden for rummet" % [c[1], way, c[2], worst[0]])


## How near his trunk and thighs come to the trunk of the one who carries him, middle to middle, m.
func _between(o: Opponent) -> float:
	var near := INF
	var b := room.player.body
	var hips := b.bone_world(&"Hips").origin
	var neck := b.bone_world(&"Neck").origin
	for n: String in ["Hips", "Chest", "UpperChest", "LeftUpperLeg", "RightUpperLeg"]:
		var at := (o.ragdoll.bones[n] as Node3D).global_position
		near = minf(near, at.distance_to(Geometry3D.get_closest_point_to_segment(at, hips, neck)))
	return near


## Lifted, walked with, wound up and thrown or swung, he is in front of the other one and not in him; and it costs something.
func _held_clear() -> void:
	for what: String in ["grab", "attack"]:
		await fresh(Vector3(0, 0, -1.1))
		var o := room.opponent
		var p := room.player
		o.taken_ns = o.max_ns * 0.62
		await frame(20)
		var near := [INF]
		var haul := [0]
		var low := [INF]
		watch(func() -> void:
			if p.held is HeldBody:
				near[0] = minf(near[0], _between(o))
				haul[0] = int(haul[0]) + int(p.body.pick < 1.0)
				low[0] = minf(low[0], p.body.bone_world(&"Hips").origin.y))
		p.intent.grab = true
		for i in 60:
			await frame()
			if p.held is HeldBody:
				break
		p.intent.grab = false
		await frame(40)
		ok(haul[0] >= 20, "han var oppe på %d ticks" % haul[0])
		ok(low[0] < 0.68, "løftet kom ikke fra knæene (hoften %.2f m oppe)" % low[0])
		p.intent.move = Vector3.RIGHT
		await frame(40)
		p.intent.move = Vector3.ZERO
		await frame(10)
		await tap(what)
		for i in 60:
			await frame()
			if p.held == null:
				break
		unwatch()
		ok(near[0] > 0.24, "%s: kroppene var %.2f m fra hinanden" % [what, near[0]])
		if what == "grab":
			ok((o.ragdoll.bones["UpperChest"] as Node3D).global_position.y > 1.2, "han slap ham i %.2f m" % (o.ragdoll.bones["UpperChest"] as Node3D).global_position.y)
			await frame(12)
			var out := (p.body.hand_world(true).origin - p.body.bone_world(&"UpperChest").origin).dot(p.facing())
			ok(out > 0.3, "armene var tilbage 12 ticks efter kastet (%.2f m)" % out)
		fact("%s: kroppene mindst %.2f m fra hinanden, op på %d ticks" % [what, near[0], haul[0]])


func _seized_and_struck() -> void:
	for at: int in [22, 25, 27]:
		await fresh(Vector3(0, 0, -1.1))
		var o := room.opponent
		var other := _foe(OpponentKind.OFFICE, Vector3(5, 0, -5))
		o.taken_ns = o.max_ns * 0.62
		await frame(20)
		var p := room.player
		p.intent.grab = true
		for i in 60:
			await frame()
			if p._seize_tick == at and p.doing == Player.Do.SEIZE:
				hit(o, other, 20.0, Vector3.LEFT, &"UpperChest", 8)
			if p.held is HeldBody:
				break
		p.intent.grab = false
		if not ok(p.held is HeldBody, "ramt i tick %d: han fik ham ikke op" % at):
			continue
		await frame(30)
		ok(o.ragdoll.bones.values().all(func(b: PhysicalBone3D) -> bool: return b.gravity_scale > 0.0), "ramt i tick %d: han vejer ikke noget" % at)
		await tap("grab")
		await frame(120)
		ok(o.hips().y < 0.6, "ramt i tick %d: han svæver %.1f m oppe" % [at, o.hips().y])


func _worn_out() -> void:
	var o := await _carry()
	var other := _foe(OpponentKind.OFFICE, Vector3(6, 0, -6))
	var took := 0
	for i in 12:
		hit(room.player, other, 60.0, -room.player.facing())
		await frame(8)
		if room.player.held == null:
			break
		took += 1
	ok(o.dead and room.player.held == null, "han holder stadig en slået mand op foran sig efter %d slag" % (took + 1))
	ok(room.player.taken_ns == 0.0, "det ramte spilleren, mens manden endnu tog fra")
	hit(room.player, other, 30.0, -room.player.facing())
	ok(room.player.taken_ns > 0.0, "der er stadig noget, der tager slaget for ham")
	fact("manden tog %d slag på 60 N·s" % (took + 1))


## What held a thing stays only where there is a wall to stay on.
func _nothing_in_the_air() -> void:
	for wall: bool in [false, true]:
		await fresh()
		var p := room.put(&"whiteboard", Vector3(0, 1.4, -4.9 if wall else -1.0))
		await frame(2)
		p.come_loose()
		await frame(4)
		ok(tree.get_nodes_in_group("torn").size() == int(wall), "beslagene %s" % ["er væk fra væggen" if wall else "hænger i luften"])


## Hanging in somebody's hands he learns what strikes him too: the same thing again does not take him unprepared.
func _met_in_his_hands() -> void:
	var o := await _carry()
	var got: Array[float] = []
	var note := func(e: HitEvent) -> void:
		if e.victim == o:
			got.append(e.startles)
	Events.hit_landed.connect(note)
	for k in 2:
		o.taken_ns = o.max_ns * 0.62
		var w := room.put(&"keyboard", room.player.body.prop_world.origin + Vector3(0, 0.1, -1.8))
		await frame()
		w.come_loose()
		w.let_go(Vector3(0, 0.6, w.def.throw_speed_ms), Vector3.ZERO, true)
		await frame(40)
		if is_instance_valid(w):
			w.queue_free()
	Events.hit_landed.disconnect(note)
	ok(room.player.held is HeldBody and got.size() == 2, "to tastaturer mod en mand i hænderne ramte ham %d gange" % got.size())
	ok(got.size() == 2 and got[0] > 20.0 and got[1] == 0.0, "det samme tastatur igen overrumpler ham i spillerens hænder: %s" % [got])


## Thrown at it he knocks it over away from him, unless there is a wall behind it.
func _shelf() -> void:
	for wall: bool in [false, true]:
		var o := await _carry()
		var p := room.player
		if wall:
			p.global_position = Vector3(0, 0, -2.4)
		var shelf := room.put(&"bookshelf", p.global_position + Vector3(0, 0.95, -2.4))
		await frame(4)
		await tap("grab")
		var top := 0.0
		for i in 150:
			await frame()
			if not is_instance_valid(shelf):
				break
			top = shelf.global_basis.y.z
		ok(top > 0.5 if wall else top < -0.5, "reolen faldt %s (%.2f)" % ["ikke ud fra væggen" if wall else "hen over ham, der blev kastet", top])
		ok(wall or o.is_down(), "han blev stående")


# --- together --------------------------------------------------------------------------------------------------------

func _cornered() -> void:
	for kind: StringName in [&"kontormand", &"vagt", &"lagermand"]:
		await fresh()
		var p := room.player
		p.global_position = Vector3(0, 0, -3.6)
		var o := _foe(kind, Vector3(0, 0, -4.7) - START, true)
		o.takes_things = false
		_listen()
		for i in 600:
			var to := (o.global_position - p.global_position).slide(Vector3.UP)
			p.intent.aim = to.normalized()
			p.intent.move = to.normalized() * 0.6 if to.length() > 0.7 else Vector3.ZERO
			await frame()
		ok(_hits.size() >= 2, "%s med ryggen mod væggen ramte kun %d gange på 10 s" % [kind, _hits.size()])


## A blow that makes him stumble, and the next one's so many ticks later: he can still get out of the way of that one.
func _answers() -> void:
	for how: String in ["dodge", "parry"]:
		for later: int in [12, 15, 18, 21, 24]:
			await fresh()
			var a := _foe(OpponentKind.OFFICE, Vector3(-0.8, 0, -0.75))
			var b := _foe(OpponentKind.OFFICE, Vector3(0.8, 0, -0.75))
			_listen()
			await frame(10)
			a._begin(AttackLib.get_attack(&"foe_swing"))
			for i in 120:
				if i == later:
					b._begin(AttackLib.get_attack(&"foe_swing"))
				if not _hits.is_empty():
					room.player.intent.aim = b.global_position - room.player.global_position
					room.player.intent.set(how, i % 4 < 2)
				await frame()
			ok(not _hits.is_empty() and _hits[0].attacker == a, "%s +%d: det første slag ramte ikke" % [how, later])
			ok(_hits.size() < 2 or _hits[1].stopped, "%s +%d: det andet slag kunne ikke undgås" % [how, later])


## What one throws is on its way until it is there, however long that takes.
func _thrown_and_struck() -> void:
	for id: StringName in [&"water_jug", &"office_chair", &"chair_back"]:
		for far: float in [2.4, 4.6]:
			await fresh()
			var a := _foe(&"lagermand", Vector3(0, 0, -far))
			var p := room.put(id, a.global_position + Vector3.UP)
			await frame()
			p.come_loose()
			ScenarioRun.arm(a, p)
			await frame(14)
			_listen()
			a._begin(a.brain.throw_with(p))
			var early := 0
			for i in 200:
				await frame()
				if is_instance_valid(p) and p.holder == null and _hits.is_empty() and a.sent_ticks == 0:
					early += 1
				if not _hits.is_empty():
					break
			if _hits.is_empty():
				continue
			ok(early == 0, "%s fra %.1f m: han var færdig %d ticks, før den ramte" % [id, far, early])
	# four of them and one who just stands there
	await fresh()
	_listen()
	room.wave([&"kontormand", &"lagermand", &"kontormand", &"vagt"])
	for t: StringName in [&"water_jug", &"potted_plant", &"office_chair"]:
		room.put(t, START + Vector3(2.5 - 2.4 * _when.size(), 0.5, -2.5 - 0.6 * String(t).length() / 10.0))
	for i in 3000:
		room.player.taken_ns = 0.0
		await frame()
	var close_by := 0
	for i in range(1, _hits.size()):
		if _hits[i].attacker != _hits[i - 1].attacker and _when[i] - _when[i - 1] < Turns.APART:
			close_by += 1
	ok(close_by == 0, "%d gange ramte to forskellige inden for %d ticks" % [close_by, Turns.APART])
	ok(_hits.size() >= 10, "kun %d ramte den, der stod stille i 50 s" % _hits.size())
	fact("%d ramte den, der stod stille" % _hits.size())


## He does not kick his chair away from himself, with three others round him.
func _his_chair() -> void:
	await fresh()
	var run := ScenarioRun.new(room, Scenarios.all()["flok"])
	await run.prepare(tree)
	var o := room.opponent
	var chair := tree.get_nodes_in_group("props").filter(func(p: Prop) -> bool: return p.def.id == &"office_chair")[0] as Prop
	var at := chair.global_position
	var far := 0.0
	var took := 0
	while o.held == null and took < 300:
		run.step(took)
		await frame()
		took += 1
		if o.held == null and not o.brain.reaching():
			far = maxf(far, chair.global_position.distance_to(at))
	ok(o.held == chair, "vagten fik aldrig fat i stolen")
	ok(took < 120, "det tog ham %d ticks" % took)
	ok(far < 0.3, "stolen var skubbet %.1f m, før han fik den" % far)
	fact("stolen i hånden efter %d ticks" % took)


# --- what one sees ---------------------------------------------------------------------------------------------------

## The phone is at his ear, on the side the camera is on, and the other hand is not up there too. The door is open for the one who comes.
func _calls() -> void:
	await fresh()
	var o := _foe(&"bange", Vector3(0.6, 0, -5.0), true)
	var worst := 0.0
	var other := -INF
	var n := 0
	var came: Array[Opponent] = []
	var open := []
	watch(func() -> void:
		for a: Opponent in tree.get_nodes_in_group("opponents"):
			if a != o and not came.has(a):
				came.append(a)
				open.append(1.0 - room._door.scale.y))
	for i in 420:
		await frame()
		if o.brain.calling() and (o.brain as TimidBrain).called > 30:
			var ear := o.bone_now(&"Head") * Vector3(-0.09, 0.09, 0.0)
			worst = maxf(worst, o.bone_now(&"RightHand").origin.distance_to(ear))
			other = maxf(other, o.bone_now(&"LeftHand").origin.y - o.bone_now(&"RightHand").origin.y)
			n += int(o.bone_now(&"RightHand").origin.z > o.head().origin.z)
	unwatch()
	ok(worst < 0.2, "hånden med telefonen var %.2f m fra øret" % worst)
	ok(other < -0.2, "den anden hånd var også oppe (%.2f m)" % other)
	ok(n > 100, "telefonen var kun %d ticks på den side, kameraet ser" % n)
	ok(came.size() == 1 and float(open[0]) > 0.9, "døren var ikke åben for den, der kom")
	await frame(90)
	ok(room._door.rotation.y == 0.0, "døren blev ikke lukket")
	fact("hånden højst %.2f m fra øret" % worst)


## A blow at what the guard holds up stops there: the fist is at it and no further in, and it gives.
func _blocked() -> void:
	for id: StringName in [&"office_chair", &"whiteboard"]:
		await fresh()
		var o := _foe(&"vagt", Vector3(0, 0, -1.35))
		var p := room.put(id, o.global_position + Vector3.UP)
		await frame()
		p.come_loose()
		ScenarioRun.arm(o, p)
		await frame(30)
		var seen: Array[HitEvent] = []
		var note := func(e: HitEvent) -> void: seen.append(e)
		Events.hit_landed.connect(note)
		var was := p.global_position
		await tap("attack")
		for i in 40:
			await frame()
			if not seen.is_empty():
				break
		Events.hit_landed.disconnect(note)
		if not ok(not seen.is_empty() and seen[0].stopped, "%s stoppede ikke slaget" % id):
			continue
		var e := seen[0]
		var me := room.player
		var fist := me.body.hand_world(me.body.fist_left) * Vector3(0, 0.1, 0)
		var on := (o.hips() - me.global_position).slide(Vector3.UP).normalized()
		ok((fist - e.point).dot(on) < 0.08 and fist.distance_to(e.point) < 0.2, "%s: knytnæven var %.2f m inde i det" % [id, (fist - e.point).dot(on)])
		ok((o.hips() - e.point).dot(on) > 0.2, "%s: slaget sås %.2f m fra ham" % [id, (o.hips() - e.point).dot(on)])
		var gave := 0.0
		for i in 24:
			await frame()
			gave = maxf(gave, p.global_position.distance_to(was) if is_instance_valid(p) else 1.0)
		ok(gave > 0.12, "%s: det rørte sig kun %.2f m" % [id, gave])
	# and he is seen coming: up over his head with it before the blow
	await fresh()
	var o := _foe(&"vagt", Vector3(0, 0, -1.6))
	var p := room.put(&"whiteboard", o.global_position + Vector3.UP)
	await frame()
	p.come_loose()
	ScenarioRun.arm(o, p)
	await frame(30)
	_listen()
	for heavy: bool in [false, true]:
		_hits.clear()
		o._last_seen = room.player.global_position
		o._begin(p.def.heavy if heavy else p.def.light, heavy)
		var high := 0
		var touched := 0
		for i in 90:
			await frame()
			if not _hits.is_empty():
				break
			high += int(p.global_position.y > o.head().origin.y + 0.1)
			touched += int((p.global_position - room.player.global_position).slide(Vector3.UP).length() < 0.35)
		ok(high >= 10, "tavlen var kun oppe over hans hoved i %d ticks" % high)
		ok(touched <= 5, "tavlen var i spilleren %d ticks før slaget" % touched)
		ok(not _hits.is_empty(), "%s slag med tavlen ramte ikke" % ["hårdt" if heavy else "let"])
		await frame(90)


## Dizzy, he does not turn round from one tick to the next, and his stars are not his own colour.
func _dizzy() -> void:
	await fresh(Vector3(0, 0, -2.4))
	var p := room.player
	p.intent.move = Vector3.RIGHT
	p.stun_for(2.0)
	Dizzy.on(p)
	var star := ((p.get_node("Dizzy").get_child(0) as MeshInstance3D).mesh.surface_get_material(0) as StandardMaterial3D).albedo_color
	ok(star.b > star.r + 0.4, "stjernerne har hans egen farve")
	var was := p.body.bone_world(&"Hips").basis.z.slide(Vector3.UP)
	var worst := 0.0
	for i in 32:
		await frame()
		p.intent.aim = room.opponent.global_position - p.global_position
		var now := p.body.bone_world(&"Hips").basis.z.slide(Vector3.UP)
		worst = maxf(worst, rad_to_deg(was.angle_to(now)))
		was = now
	p.intent.move = Vector3.ZERO
	ok(worst < 30.0, "hofterne sprang %.0f grader på et tick" % worst)
	fact("hofterne drejede højst %.0f grader på et tick" % worst)


# --- two in a fight are seen as two ------------------------------------------------------------------------------------

func _gap(o: Opponent) -> float:
	return (o.global_position - room.player.global_position).slide(Vector3.UP).length()


func _two_not_one() -> void:
	await fresh()
	var o := _foe(&"kontormand", Vector3(1.6, 0, 0))
	await frame(5)
	var p := room.player
	p.intent.aim = Vector3.RIGHT
	p.intent.move = Vector3.RIGHT
	var least := [INF]
	watch(func() -> void: least[0] = minf(least[0], _gap(o)))
	await frame(40)
	ok(least[0] > 0.9, "gik lige på ham og kom helt ind til %.2f m" % least[0])
	for i in 3:
		await tap("attack")
		await frame(12)
	ok(least[0] > 0.85, "slog og gik ind i ham imens: %.2f m" % least[0])
	unwatch()
	p.intent.move = Vector3.ZERO

	# past him, with room between their shoulders, he is not held up
	await fresh()
	o = _foe(&"kontormand", Vector3(1.6, 0, 0.6))
	await frame(5)
	room.player.intent.move = Vector3.RIGHT
	await frame(60)
	ok(room.player.global_position.x > o.global_position.x + 0.5, "kom ikke forbi ham (%.2f m)" % (room.player.global_position.x - o.global_position.x))
	room.player.intent.move = Vector3.ZERO

	# from too near he steps back to strike
	for whose in 2:
		await fresh()
		o = _foe(&"kontormand", Vector3(0.65, 0, 0))
		await frame(3)
		p = room.player
		p.intent.aim = Vector3.RIGHT
		var he: Actor = p if whose == 0 else o as Actor
		var stood := he.global_position
		var most := [0.0]
		watch(func() -> void: most[0] = maxf(most[0], (he.global_position.x - stood.x) * (-1.0 if whose == 0 else 1.0)))
		if whose == 0:
			await tap("attack")
		else:
			o.enemy = p
			o._begin(AttackLib.get_attack(&"foe_shove"))
		await frame(10 if whose == 0 else AttackLib.get_attack(&"foe_shove").contact_tick())
		unwatch()
		ok(most[0] > 0.15, "%s slog fra 0,65 m uden at træde tilbage (%.2f m)" % ["han" if whose == 0 else "modstanderen", most[0]])


## Two who come from straight behind him, as the camera looks, one behind the other: they go out to where all three are seen.
func _beside_each_other() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var first := room.opponent
	first.passive = false
	var second := _foe(&"kontormand", Vector3(0, 0, -2.6), true)
	var from := first.in_the_way(first.global_position, [second])
	await frame(90)
	var sum := [0.0]
	watch(func() -> void: sum[0] += first.in_the_way(first.global_position, [second]) + second._hides(second.global_position, second._last_seen))
	await frame(180)
	unwatch()
	ok(sum[0] / 180.0 < 0.5, "de tre dækker hinanden: %.2f mod %.2f da de kom" % [sum[0] / 180.0, from])
	fact("tre på linje dækker hinanden %.2f" % (sum[0] / 180.0))


## A third one stands where his own blow would put him in front of that one's legs: he goes in on the other from a clear side.
func _clear_of_the_third() -> void:
	for id: StringName in [&"wine_bottle", &"cutlery_tray"]:
		await fresh()
		var p := room.player
		var o := _foe(&"kontormand", Vector3(1.1, 0, 0.6))
		var third := _foe(&"kontormand", Vector3(0.15, 0, -0.95))
		await give(id)
		p.intent.aim = (o.global_position - p.global_position).normalized()
		await frame(4)
		var from := third._hides(p.global_position, third.global_position)
		var was := o.taken_ns
		await tap("attack", 12)
		for i in 60:
			if not p.runner.active() or p.runner.tick >= p.runner.def.contact_tick():
				break
			await frame()
		var at := third._hides(p.global_position, third.global_position)
		await frame(3)
		ok(o.taken_ns > was, "%s: han ramte ikke" % id)
		ok(at < from * 0.6, "%s: han slår oven i den tredje, %.2f mod %.2f før slaget" % [id, at, from])
		fact("%s: dækker den tredje %.2f i træffet, %.2f før slaget" % [id, at, from])


## They do not go for things that lie one behind the other in the picture: whoever comes last finds another or fights.
func _things_apart() -> void:
	await fresh()
	room.put(&"soda_crate", START + Vector3(-1.6, 0.1, -1.6))
	room.put(&"office_chair", START + Vector3(-1.5, 0.1, -2.7))
	var a := _foe(&"lagermand", Vector3(-3.0, 0, -1.6), true)
	var b := _foe(&"vagt", Vector3(-0.2, 0, -2.6), true)
	var went := [0]
	var worst := [0.0]
	watch(func() -> void:
		went[0] += int(a.brain.thing != null or b.brain.thing != null)
		if a.brain.thing and b.brain.thing:
			worst[0] = maxf(worst[0], a._hides(a.brain.thing.global_position, b.brain.thing.global_position)))
	await frame(120)
	unwatch()
	ok(went[0] > 0, "ingen af dem gik efter en ting")
	ok(worst[0] <= Brain.IN_THE_WAY + 0.05, "de går begge efter ting, der ligger bag hinanden: %.2f" % worst[0])
