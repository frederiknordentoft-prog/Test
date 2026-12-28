extends TestCase
## T25: an arm or a leg that has had enough breaks, and he fights on without it; a hard thing to the head is the worst there is; and
## the part one sees struck, or has aimed at, is the part that is struck.

const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
const WEAPONS: Array[StringName] = [&"metal_rod", &"office_chair", &"shelf_board", &"chair_back", &"hammer", &"sledgehammer"]
const NO_WAY_DOWN := 20.0        ## s each of them has to show that he can still do something
const IDLE_S := 5.0              ## and no longer than this without

var _landed: Array[HitEvent] = []


func run() -> void:
	var own: Array[Callable] = [_points, _lands_there, _fists_land_there, _lands_where_it_touches, _what_it_takes, _soft, _half, _seen_and_heard,
		_hangs, _drops_it, _other_hand, _limps, _gives, _no_legs, _head, _mends, _says, _not_the_player, _costs]
	for i in own.size():
		if mine(i):
			await own[i].call()
	for i in 64:
		if mine(i + own.size()):
			await _goes_on(KINDS[i / 16], i % 16)


func _listen() -> void:
	_landed.clear()
	if not Events.hit_landed.is_connected(_note):
		Events.hit_landed.connect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_landed.append(e)


func _da(part: StringName) -> String:
	return TestLayer.part(part)


## The arms and legs in the bits of `mask`.
func _parts(mask: int) -> Array[StringName]:
	var out: Array[StringName] = []
	for i in 4:
		if mask & 1 << i:
			out.append(Limbs.ALL[i])
	return out


## Strikes at that part of him once, from where he stands now.
func _strikes(how: String, zone := 0, side := 0, waits := 45) -> void:
	var i := room.player.intent
	i.zone = zone
	i.side = side
	match how:
		"let": await tap("attack")
		"kast": await tap("grab")
		_: await hard()
	await frame(waits)
	i.zone = 0
	i.side = 0


# --- where it lands --------------------------------------------------------------------------------------------------

## The mouse on the side of him is that arm or that leg; the head and the legs begin where they always did.
func _points() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var h := HumanInput.new()
	h.camera = room.camera
	await frame(30)
	var eye := room.camera.global_position
	for yaw: float in [0.0, 0.6, -0.6, PI]:
		o.yaw = yaw
		o.rotation.y = yaw
		await frame(20)
		for y in range(-30, 220, 5):
			for x in range(-44, 45, 4):
				var at := o.global_position + Vector3(x, y, 0) / 100.0
				var i := Intent.new()
				h._point(i, room.player.global_position, eye, (at - eye).normalized())
				var zone := 1 if y > 135 and y < 215 else -1 if y < 60 else 0
				if y in [60, 135, 215]:
					continue
				ok(i.zone == zone, "musen %d cm oppe på ham sigter på %d" % [y, i.zone])
				var side := 0 if zone > 0 or y > 215 or absi(x) < (5 if zone < 0 else 15) else signi(x)
				ok(i.side == side or absi(x) in [5, 15], "musen %d cm oppe og %d cm til siden sigter på side %d" % [y, x, i.side])
		for part: StringName in Limbs.ALL:
			var joint := o.limbs.joint(part)
			var out := joint.x - o.global_position.x
			if absf(out) > 0.2:
				var i := Intent.new()
				h._point(i, room.player.global_position, eye, (Vector3(joint.x, joint.y, o.global_position.z) - eye).normalized())
				ok(i.side != 0 and o.limb_on(i.zone, i.side) == part, "drejet %.1f: musen på hans %s sigter på %s" % [yaw, _da(part), _da(o.limb_on(i.zone, i.side)) if i.side else "ingen af dem"])
	var beside := Intent.new()
	h._point(beside, room.player.global_position, eye, (o.global_position + Vector3(0.7, 1.0, 0) - eye).normalized())
	ok(beside.side == 0 and beside.zone == 0, "musen ved siden af ham sigter på en arm")


## Whatever he has in his hands: aimed at an arm or a leg that is what it lands on, and there it is on the screen.
func _lands_there() -> void:
	_listen()
	var wrong := 0
	var all := 0
	for id in WEAPONS:
		for how: String in ["let", "haardt", "kast"]:
			for k in 4:
				var zone := -(k / 2)
				var side := 1 if k % 2 else -1
				for yaw: float in [0.0, 0.7, -0.7]:
					await fresh(Vector3(0, 0, -2.6 if how == "kast" else -1.3))
					var o := room.opponent
					o.face(Vector3.BACK.rotated(Vector3.UP, yaw), 1.0)
					await give(id)
					var want := o.limb_on(zone, side)
					_landed.clear()
					await _strikes(how, zone, side)
					all += 1
					if not ok(not _landed.is_empty(), "%s %s mod %s rammer slet ikke" % [id, how, _da(want)]):
						continue
					var e := _landed[0]
					if Limbs.part_of(e.bone) != want:
						wrong += 1
						fact("%s %s mod %s, drejet %.1f: %s" % [id, how, _da(want), yaw, e.bone])
						ok(how == "kast", "%s %s mod %s, drejet %.1f, rammer %s" % [id, how, _da(want), yaw, e.bone])
	# what flies at the arm on the far side of him can meet the near one on the way
	ok(wrong <= all / 3 / 7, "%d af %d kast gik i en anden del end den, der blev sigtet på" % [wrong, all / 3])
	fact("slag: ingen, kast: %d af %d i en anden del end den, der blev sigtet på" % [wrong, all / 3])


func _fists_land_there() -> void:
	_listen()
	for how: String in ["let", "haardt"]:
		for k in 4:
			for m: float in [1.2, 1.5]:
				await fresh(Vector3(0, 0, -m))
				var o := room.opponent
				var want := o.limb_on(-(k / 2), 1 if k % 2 else -1)
				_landed.clear()
				await _strikes(how, -(k / 2), 1 if k % 2 else -1)
				if ok(not _landed.is_empty(), "næven mod %s rammer slet ikke" % _da(want)):
					ok(Limbs.part_of(_landed[0].bone) == want, "næven (%s) mod %s rammer %s" % [how, _da(want), _landed[0].bone])


## Not aimed at anything special it is the part it comes nearest, which is where the pixels come out.
func _lands_where_it_touches() -> void:
	for id in WEAPONS:
		for how: String in ["let", "haardt"]:
			for yaw: float in [0.0, 0.7, -0.7]:
				var off := [INF, INF, &""]
				var look := func(e: HitEvent) -> void:
					if e.victim is Opponent and off[0] == INF and e.touch.is_finite():
						var doll := (e.victim as Opponent).ragdoll
						off[2] = e.bone
						for n: String in doll.bones:
							var c := doll._capsule(doll.bones[n])
							var d := Geometry3D.get_closest_point_to_segment(e.touch, c[0], c[1]).distance_to(e.touch) - float(c[2])
							off[0] = minf(off[0], d)
							if n == String(e.bone):
								off[1] = d
				await close()
				Events.hit_landed.connect(look)        # before anybody else hears of it and moves him
				await fresh(Vector3(0, 0, -1.3))
				room.opponent.face(Vector3.BACK.rotated(Vector3.UP, yaw), 1.0)
				await give(id)
				await _strikes(how)
				Events.hit_landed.disconnect(look)
				ok(off[0] < INF and off[1] - off[0] < 0.035, "%s %s, drejet %.1f, siger %s, men er %.0f cm nærmere en anden del" % [id, how, yaw, off[2], (off[1] - off[0]) * 100.0])


# --- what it takes ---------------------------------------------------------------------------------------------------

## So many blows of that kind until it breaks; 0 when it never does.
func _until_it_breaks(id: StringName, how: String, zone: int, most: int) -> int:
	await fresh(Vector3(0, 0, -1.3))
	var o := room.opponent
	var p := room.player
	o.max_ns = 1e6
	o.has_met[id] = true          # it does not startle him any more
	var part := o.limb_on(zone, 1)
	for i in most:
		if id and (p.held == null or p.held.def.id != id):
			await give(id)
		o.taken_ns = 0.0
		for t in 400:
			if o.doing == Opponent.Do.FIGHT and o.stun_s <= 0.0 and not p.is_down():
				break
			await frame()
		p.global_position = o.global_position + Vector3(0, 0, 1.3)
		p.intent.aim = Vector3.FORWARD
		p.face(Vector3.FORWARD, 1.0)
		o.face(Vector3.BACK, 1.0)
		await frame(8)
		var side := 1 if o.limb_on(zone, 1) == part else -1
		await _strikes(how, zone, side)
		if not o.limbs.whole(part):
			return i + 1
	return 0


func _what_it_takes() -> void:
	for zone: int in [0, -1]:
		var what := "et ben" if zone else "en arm"
		var once := await _until_it_breaks(&"metal_rod", "haardt", zone, 3)
		var twice := await _until_it_breaks(&"metal_rod", "let", zone, 5)
		var fists := await _until_it_breaks(&"", "let", zone, 30)
		ok(once == 1, "%s holdt til %d hårde slag med jernstangen" % [what, once])
		ok(twice in [2, 3], "%s brækkede efter %d lette slag med jernstangen" % [what, twice])
		ok(fists == 0 or fists >= 6, "%s brækkede efter %d næveslag" % [what, fists])
		fact("%s: %d hårde eller %d lette slag med jernstangen, %d med næven" % [what, once, twice, fists])


func _soft() -> void:
	for id: StringName in [&"pillow", &"exercise_ball", &"baguette"]:
		var n := await _until_it_breaks(id, "haardt", 0, 12)
		ok(n == 0 and room.opponent.limbs.hurt.values().all(func(ns: float) -> bool: return ns == 0.0), "%s brækkede en arm efter %d slag eller tæller på den: %s" % [id, n, room.opponent.limbs.hurt])


func _half() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var o := room.opponent
	for bone: StringName in [&"LeftLowerArm", &"RightUpperLeg"]:
		o.taken_ns = 0.0
		hit(o, room.player, 30.0, Vector3.FORWARD, bone)
		ok(is_equal_approx(o.taken_ns, 15.0), "30 mod %s tog %.0f af hans helbred" % [bone, o.taken_ns])
		o.taken_ns = 0.0
		hit(o, room.player, 30.0, Vector3.FORWARD, &"UpperChest")
		ok(is_equal_approx(o.taken_ns, 30.0), "30 mod kroppen tog %.0f af hans helbred" % o.taken_ns)


# --- what one sees and hears -----------------------------------------------------------------------------------------

func _seen_and_heard() -> void:
	var told: Array = []
	var tell := func(a: Node3D, part: StringName, at: Vector3, way: Vector3) -> void: told.append([a, part, at, way])
	Events.limb_broken.connect(tell)
	for part: StringName in Limbs.ALL:
		await fresh(Vector3(0, 0, -1.6))
		var o := room.opponent
		o.max_ns = 1e6
		told.clear()
		var joint := o.limbs.joint(part)
		hit(o, room.player, 300.0, Vector3.LEFT, StringName(Limbs.below(part)))
		var b := PixelBlood.of(room)
		ok(told.size() == 1 and told[0][0] == o and told[0][1] == part and (told[0][2] as Vector3).distance_to(joint) < 0.1 and (told[0][3] as Vector3).dot(Vector3.LEFT) > 0.5, "%s brækker, og der bliver meldt %s" % [_da(part), told])
		ok(b.count() >= 50, "%s brækker, og der kommer kun %d pixels" % [_da(part), b.count()])
		var audio := room.find_children("*", "ImpactAudio", true, false)[0] as ImpactAudio
		ok(audio._banks.has("snap"), "%s brækker uden en lyd" % _da(part))
		var mark := Clothes._on(o, Limbs.below(part)).get_node_or_null(^"Broken") as Node3D
		if ok(mark != null, "man kan ikke se på hans %s, at det er brækket" % _da(part)):
			var lit := {}
			for i in 80:
				await frame()
				lit[(o.limbs._lamps[part] as Node3D).visible] = true
			ok(lit.size() == 2, "lampen i hans %s blinker ikke" % _da(part))
			ok(mark.global_position.distance_to(o.limbs.joint(part)) < 0.12, "mærket sidder %.2f m fra hans led" % mark.global_position.distance_to(o.limbs.joint(part)))
		hit(o, room.player, 300.0, Vector3.LEFT, StringName(Limbs.below(part)))
		ok(told.size() == 1, "hans %s brækkede to gange" % _da(part))
	Events.limb_broken.disconnect(tell)


## The angle between the upper and the lower part of an arm, and how far down the hand is under the shoulder.
func _arm(o: Opponent, side: String) -> Vector2:
	var up := o.bone_now(StringName(side + "UpperArm")).origin
	var elbow := o.bone_now(StringName(side + "LowerArm")).origin
	var low := o.ragdoll._capsule(o.ragdoll.bones[side + "LowerArm"])
	var hand: Vector3 = low[0] if (low[0] as Vector3).distance_to(elbow) > (low[1] as Vector3).distance_to(elbow) else low[1]
	return Vector2(rad_to_deg((elbow - up).angle_to(hand - elbow)), up.y - hand.y)


## A broken arm hangs while the other one is up, and swings when he goes; nor does it come up when he gets to his feet again.
func _hangs() -> void:
	for part: StringName in [Limbs.ARM_L, Limbs.ARM_R]:
		var bad := String(part).trim_suffix("Arm")
		var good := "Right" if bad == "Left" else "Left"
		await fresh(Vector3(0, 0, -3.5))
		var o := room.opponent
		o.max_ns = 1e6
		o._breaks(part, Vector3.LEFT)
		for again in 2:
			await frame(80)
			var low := 0.0
			var other := 0.0
			for i in 60:
				await frame()
				low += _arm(o, bad).y / 60.0
				other += _arm(o, good).y / 60.0
			ok(low > 0.42 and low > other + 0.15, "%s er brækket og hænger %.2f m under skulderen, den anden %.2f" % [_da(part), low, other])
			if again == 0:
				fact("%s hænger %.2f m under skulderen, den raske hånd %.2f" % [_da(part), low, other])
				hit(o, room.player, 100.0, Vector3.FORWARD)
				for i in 500:
					await frame()
					if o.doing == Opponent.Do.FIGHT and i > 30:
						break
		o.passive = false
		var most := -INF
		var least := INF
		for i in 60:
			await frame()
			var z := (o.global_transform.affine_inverse() * (o.ragdoll.bones[bad + "LowerArm"] as Node3D).global_position).z
			most = maxf(most, z)
			least = minf(least, z)
		ok(most - least > 0.04, "%s dingler ikke, når han går: %.3f m" % [_da(part), most - least])


# --- what he can do without it ---------------------------------------------------------------------------------------

func _drops_it() -> void:
	for k in 6:
		var id: StringName = [&"hammer", &"hammer", &"office_chair", &"office_chair", &"metal_rod", &"metal_rod"][k]
		var part := Limbs.ARM_R if k % 2 else Limbs.ARM_L
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		var h := room.put(id, o.global_position + Vector3.UP)
		await frame()
		h.come_loose()
		ScenarioRun.arm(o, h)
		await frame(10)
		ok(o.held == h, "han fik den aldrig i hænderne")
		o._breaks(part, Vector3.LEFT)
		await frame(2)
		var keeps := id == &"hammer" and part == Limbs.ARM_L
		ok((o.held == h) == keeps, "%s er brækket, og han %s %s" % [_da(part), "holder stadig på" if o.held else "har tabt", id])


## With one arm he strikes with the other, and takes only what goes in one hand; with none he kicks.
func _other_hand() -> void:
	for mask: int in [1, 2, 3]:
		await fresh(Vector3(0, 0, -1.4))
		var o := room.opponent
		var p := room.player
		p.max_ns = 1e6
		o.max_ns = 1e6
		o.passive = false
		for part in _parts(mask):
			o._breaks(part, Vector3.LEFT)
		var used := {}
		var hurts := [0]
		var count := func(e: HitEvent) -> void:
			if e.victim == p:
				hurts[0] += 1
		Events.hit_landed.connect(count)
		for i in 900:
			await frame()
			p.taken_ns = 0.0
			if o.runner.active() and o.held == null and o.runner.swinging():
				used[o._striking_bone()] = int(used.get(o._striking_bone(), 0)) + 1
		Events.hit_landed.disconnect(count)
		var may: Array = [[&"RightHand"], [&"LeftHand"], [&"RightFoot"]][mask - 1]
		ok(not used.is_empty() and used.keys().all(func(b: StringName) -> bool: return b in may), "med %s slår han med %s" % [", ".join(o.limbs.says()), used.keys()])
		ok(hurts[0] >= 3, "med %s ramte han kun %d gange på 15 s" % [", ".join(o.limbs.says()), hurts[0]])
		ok(o.limbs.can_hold(Defs.Grip.ONE_HAND) == (mask < 3) and not o.limbs.can_hold(Defs.Grip.OVERHEAD) and not o.limbs.can_hold(Defs.Grip.LONG), "han tager, hvad han ikke kan holde")
		fact("%s: %d slag på 15 s med %s" % [", ".join(o.limbs.says()), hurts[0], used.keys()])


## [m/s, how far his hips go up and down, m, how far he tips over to the broken side at most, m]
func _walk(leg: StringName) -> Array[float]:
	await fresh(Vector3(0, 0, -5.5))
	var o := room.opponent
	room.player.global_position.z += 2.5
	o.passive = false
	if leg:
		o._breaks(leg, Vector3.LEFT)
	await frame(30)
	var from := o.global_position
	var high := -INF
	var deep := INF
	var over := 0.0
	for i in 90:
		await frame()
		var y := o.body.bone_world(&"Hips").origin.y
		high = maxf(high, y)
		deep = minf(deep, y)
		var off := o.global_basis.inverse() * (o.body.bone_world(&"Head").origin - o.body.bone_world(&"Hips").origin)
		over = maxf(over, off.x * (1.0 if leg == Limbs.LEG_L else -1.0))
	return [o.global_position.distance_to(from) / 1.5, high - deep, over]


func _limps() -> void:
	var whole := await _walk(&"")
	for leg: StringName in [Limbs.LEG_L, Limbs.LEG_R]:
		var w := await _walk(leg)
		ok(w[0] < whole[0] * 0.65 and w[0] > 0.3, "med %s brækket går han %.2f m/s, ellers %.2f" % [_da(leg), w[0], whole[0]])
		ok(w[1] > 0.12 and w[1] > whole[1] + 0.08, "med %s brækket dykker han kun %.2f m, ellers %.2f" % [_da(leg), w[1], whole[1]])
		ok(w[2] > 0.12, "med %s brækket tipper han kun %.2f m ud over det" % [_da(leg), w[2]])
		fact("%s: %.2f m/s (hel %.2f), dykker %.2f m (hel %.2f), %.2f m ud over det" % [_da(leg), w[0], whole[0], w[1], whole[1], w[2]])


## What only makes another one stagger brings him down.
func _gives() -> void:
	for broken: bool in [false, true]:
		await fresh(Vector3(0, 0, -1.6))
		var o := room.opponent
		if broken:
			o._breaks(Limbs.LEG_L, Vector3.LEFT)
			await frame(40)
		hit(o, room.player, 60.0, Vector3.FORWARD)
		var fell := false
		for i in 30:
			await frame()
			fell = fell or o.is_down()
		ok(fell == broken, "%s og 60 N·s mod kroppen: %s" % ["et brækket ben" if broken else "hele ben", "han faldt" if fell else "han blev stående"])


## Without legs he stays down and goes out by himself, and those who wait at the door come in.
func _no_legs() -> void:
	for mask: int in [12, 7]:
		await close()
		room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
		room.human = false
		room.with_opponent = false
		host.add_child(room)
		await frame(3)
		room.with_opponent = true
		var o := room.spawn_opponent(room.player.global_position + Vector3(0, 0, -1.6))
		o.passive = true
		await frame(10)
		var out := room.total_out
		for part in _parts(mask):
			o.limbs.hurt[part] = float(Limbs.TAKES[part])
			hit(o, room.player, 5.0, Vector3.FORWARD, StringName(Limbs.below(part)))
			await frame(3)
		var down := 0
		var up := 0
		var went := 0
		for i in 420:
			await frame()
			if is_instance_valid(o):
				if o.is_down() or o.dead:
					down += 1
				elif down:
					up += 1
				if o.dead and went == 0:
					went = i
					ok(o.taken_ns < o.max_ns, "han blev slået ud af slagene selv")
		ok(down > 0 and up == 0, "uden ben at stå på rejser han sig igen (%d ticks oppe)" % up)
		ok(went > 120 and went < 300, "uden ben at stå på gik han ud efter %.1f s" % (went / 60.0))
		ok(room.total_out == out + 1, "og blev ikke talt med")
		ok(room.standing() >= 1, "og der kom ingen ny")


# --- the head --------------------------------------------------------------------------------------------------------

func _head() -> void:
	var facts_ := {}
	for id: StringName in [&"metal_rod", &"baseball_bat", &"pillow"]:
		for zone: int in [0, 1]:
			await fresh(Vector3(0, 0, -1.3))
			_listen()
			var o := room.opponent
			o.max_ns = 1e6
			await give(id)
			o.has_met[id] = true
			var r := [Defs.Reaction.FLINCH]
			var pixels := 0
			_landed.clear()
			var i := room.player.intent
			i.zone = zone
			i.attack = true
			var flicker := {}
			var dizzy := 0.0
			for t in 420:
				await frame()
				if t == 3:
					i.attack = false
				r[0] = maxi(r[0], o._reaction)
				if _landed and pixels == 0:
					pixels = PixelBlood.amount_of(_landed[0])
				if o.doing == Opponent.Do.FIGHT:
					dizzy = maxf(dizzy, o.stun_s)
				flicker[Clothes.visor(o).visible] = true
			i.zone = 0
			if not ok(not _landed.is_empty(), "%s ramte ikke" % id):
				continue
			facts_[[id, zone]] = [r[0], dizzy, pixels, flicker.size() == 2]
			ok(Clothes.visor(o).visible, "%s: lyset i hans ansigt kom ikke igen" % id)
	fact("træf (reaktion, svimmel s, pixels, flimrer): %s" % facts_)
	for id: StringName in [&"metal_rod", &"baseball_bat"]:
		var at_head: Array = facts_.get([id, 1], [0, 0.0, 0, false])
		var at_body: Array = facts_.get([id, 0], [0, 0.0, 0, false])
		ok(at_head[0] > at_body[0] or at_head[0] == Defs.Reaction.KNOCKDOWN, "%s mod hovedet er ikke værre end mod kroppen" % id)
		ok(at_head[1] >= 0.55 and at_head[1] <= 1.0, "%s mod hovedet gjorde ham svimmel i %.2f s" % [id, at_head[1]])
		ok(at_body[1] == 0.0, "%s mod kroppen gjorde ham svimmel" % id)
		ok(at_head[2] > at_body[2] * 1.5, "%s mod hovedet gav %d pixels, mod kroppen %d" % [id, at_head[2], at_body[2]])
		ok(at_head[3] and not at_body[3], "%s: lyset i hans ansigt flimrer ikke, når det er hovedet, eller når det ikke er" % id)
	var soft: Array = facts_.get([&"pillow", 1], [0, 1.0, 0, true])
	ok(soft[1] == 0.0 and not soft[3] and soft[2] <= 3, "en pude mod hovedet gjorde ham svimmel")


# --- the dummy, the words, the player --------------------------------------------------------------------------------

func _mends() -> void:
	for part: StringName in Limbs.ALL:
		await fresh()
		var o := room.spawn_opponent(START + Vector3(0, 0, -1.6), &"dukke")
		await frame(10)
		var limits := Vector2(o.ragdoll.bones[Limbs.below(part)].get("joint_constraints/angular_limit_lower"), o.ragdoll.bones[Limbs.below(part)].get("joint_constraints/angular_limit_upper"))
		hit(o, room.player, 300.0, Vector3.FORWARD, StringName(Limbs.below(part)))
		ok(not o.limbs.whole(part), "dukkens %s kan ikke brække" % _da(part))
		for i in 900:
			await frame()
			if o.limbs.broken.is_empty():
				break
		await frame(60)
		var now := Vector2(o.ragdoll.bones[Limbs.below(part)].get("joint_constraints/angular_limit_lower"), o.ragdoll.bones[Limbs.below(part)].get("joint_constraints/angular_limit_upper"))
		ok(o.limbs.broken.is_empty() and o.taken_ns == 0.0 and not o.dead, "dukkens %s blev ikke hel igen" % _da(part))
		ok(now.is_equal_approx(limits), "dukkens led bøjer %s og før %s" % [now, limits])
		ok(Clothes._on(o, Limbs.below(part)).get_node_or_null(^"Broken") == null, "man ser stadig bruddet på dukken")
		ok(o.limbs.hurt.is_empty(), "dukkens %s er ikke som ny" % _da(part))


func _says() -> void:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(3)
	var r := room as Storeroom
	var o := r.spawn_opponent(r.player.global_position + Vector3(0, 0, -1.6))
	o.passive = true
	await frame(10)
	ok(o.limbs.says().is_empty(), "der står noget om en hel mand")
	o._breaks(Limbs.ARM_L, Vector3.LEFT)
	o._breaks(Limbs.LEG_R, Vector3.LEFT)
	ok(o.limbs.says() == PackedStringArray(["venstre arm brækket", "højre ben brækket"]), "der står %s" % o.limbs.says())
	r.foes_paused = true
	await tree.process_frame
	await tree.process_frame
	ok(r.hud.paused.text.contains("venstre arm brækket") and r.hud.paused.text.contains("højre ben brækket"), "på pausen står der: %s" % r.hud.paused.text)
	r.foes_paused = false


func _not_the_player() -> void:
	await fresh(Vector3(0, 0, -1.6))
	var told := [0]
	var tell := func(_a: Node3D, _part: StringName, _at: Vector3, _way: Vector3) -> void: told[0] += 1
	Events.limb_broken.connect(tell)
	for bone: StringName in [&"LeftLowerArm", &"RightUpperLeg"]:
		for i in 6:
			room.player.taken_ns = 0.0
			hit(room.player, room.opponent, 200.0, Vector3.BACK, bone)
			await frame(3)
	Events.limb_broken.disconnect(tell)
	ok(told[0] == 0, "spilleren brækkede noget")


# --- always something he can do --------------------------------------------------------------------------------------

## For 20 s with these broken, among things to pick up: he goes, strikes or runs, never with what is broken; or he goes out.
func _goes_on(kind: StringName, mask: int) -> void:
	await fresh()
	for i in 3:
		room.put([&"hammer", &"office_chair", &"chair_back"][i], START + Vector3(-1.6 + 1.6 * i, 0.5, -3.6))
	var o := room.spawn_opponent(START + Vector3(0, 0, -2.4), kind)
	var p := room.player
	p.max_ns = 1e6
	await frame(8)
	for part in _parts(mask):
		o._breaks(part, Vector3.LEFT)
	hit(o, p, 5.0, Vector3.FORWARD)
	var name_ := "%s med %s" % [kind, ", ".join(o.limbs.says()) if mask else "alt helt"]
	var idle := 0
	var longest := 0
	var blows := 0
	var was := false
	var at := o.global_position
	var secs := int(NO_WAY_DOWN * 60)
	for i in secs:
		await frame()
		p.taken_ns = 0.0
		if not is_instance_valid(o) or o.dead:
			break
		if o.runner.active() and not was:
			blows += 1
			var needs := o.held.def.grip if o.held else Defs.Grip.ONE_HAND
			var bone := o._striking_bone()
			ok(o.runner.def.id == &"kick" and o.limbs.legs() == 2 or o.limbs.can_hold(needs) and (o.held != null or o.limbs.whole(Limbs.part_of(bone))), "%s slår %s med %s" % [name_, o.runner.def.id, bone])
		was = o.runner.active()
		ok(o.held == null or o.limbs.can_hold(o.held.def.grip), "%s holder %s" % [name_, o.held.def.id if o.held else &""])
		idle += 1
		if was or o.global_position.distance_to(at) > 0.3 or o.brain.thing != null or o.brain is TimidBrain and (o.brain as TimidBrain).calling():
			idle = 0
			at = o.global_position
		longest = maxi(longest, idle)
	var out := not is_instance_valid(o) or o.dead
	var over := mask & 12 == 12 or mask & 3 == 3 and mask & 12
	ok(out == over, "%s %s" % [name_, "gik ud" if out else "blev ved"])
	if not over:
		ok(longest < IDLE_S * 60, "%s stod %.1f s uden at gøre noget" % [name_, longest / 60.0])
		ok(blows >= 3 or kind == &"bange", "%s slog kun %d gange på 20 s" % [name_, blows])
	fact("%s: %d slag, højst %.1f s uden noget%s" % [name_, blows, longest / 60.0, ", gik ud" if out else ""])


# --- the price -------------------------------------------------------------------------------------------------------

func _costs() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var us: Array[float] = []
	for broken: bool in [false, true]:
		if broken:
			for part: StringName in [Limbs.ARM_L, Limbs.LEG_R]:
				o._breaks(part, Vector3.LEFT)
		await frame(10)
		var from := Time.get_ticks_usec()
		for i in 2000:
			o.limbs.tick()
			o._flicker()
			o.limbs.dips(Vector3.FORWARD)
			o.limbs.let_hang()
			o.limbs.bend(o.body.skeleton)
		us.append((Time.get_ticks_usec() - from) / 2000.0)
	ok(us[0] < 15.0, "hele lemmer koster %.0f µs pr. tick" % us[0])
	ok(us[1] < 250.0, "to brækkede koster %.0f µs pr. tick" % us[1])
	fact("lemmer pr. mand pr. tick: hele %.1f µs, to brækkede %.0f µs" % us)
