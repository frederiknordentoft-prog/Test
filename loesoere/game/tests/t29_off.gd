extends TestCase
## T29: what flies breaks an arm by its speed and its weight, and what strikes far harder than it takes to break something takes it
## right off: an arm, a leg or the head. It lies there as a thing, it is gone from him, and he goes on as one who has broken it.

const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
## id -> most throws until the arm breaks, just thrown and held back all the way; 0: never
const THROWN := {
	&"hammer": [2, 1], &"cleaver": [1, 1], &"dumbbell": [1, 1], &"metal_rod": [2, 1], &"kettlebell": [1, 1], &"wine_bottle": [2, 2], &"wrench": [2, 1], &"crowbar": [2, 1],
	&"canned_food": [0, 0], &"stapler": [0, 0], &"pillow": [0, 0], &"baguette": [0, 0], &"sports_bottle": [0, 0],
}
const TRIES := 5
const NO_WAY_DOWN := 20.0        ## s each of them has to show that he can still do something
const IDLE_S := 5.0              ## and no longer than this without

var _landed: Array[HitEvent] = []


func run() -> void:
	var own: Array[Callable] = [_takes_off, _twice, _never, _saws, _bangs, _head, _headless, _gone_from_him, _his_own, _seen_and_heard, _a_thing, _debt,
		_no_end_of_them, _they_too, _in_the_middle, _hops, _mends, _says, _not_the_player, _costs, _keeps_its_colours,
		_at_his_head.bind(&"hammer"), _at_his_head.bind(&"cleaver"), _at_his_head.bind(&"baseball_bat"), _at_his_head.bind(&"golf_club")]
	for i in THROWN.size():
		if mine(i):
			await _throws(THROWN.keys()[i])
	for i in own.size():
		if mine(i + THROWN.size()):
			await own[i].call()
	# whole, broken and off for each of the four: 65 ways with something off. One kind each here, and all four of each with --alle
	var all := "--alle" in OS.get_cmdline_user_args()
	var n := 0
	for m in 81:
		var how := [m % 3, m / 3 % 3, m / 9 % 3, m / 27]
		if not 2 in how:
			continue
		n += 1
		for k in 4 if all else 1:
			if mine(n * 4 + k if all else n):
				await _goes_on(KINDS[(n + k) % 4], how)


func _da(part: StringName) -> String:
	return TestLayer.part(part)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_landed.append(e)


## A blow of that size with that thing, without anybody swinging it.
func _blow(o: Opponent, id: StringName, bone: StringName, ns: float, way := Vector3.FORWARD) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = o
	if id:
		e.prop = room.put(id, START + Vector3(4.0, 0.3, 4.0))
	e.bone = bone
	e.point = o.bone_now(bone).origin
	e.direction = way
	e.impulse_ns = ns
	Events.hit_landed.emit(e)
	return e


func _tear(o: Opponent, part: StringName, bone := &"") -> void:
	var b := bone if bone else StringName(Limbs.below(part))
	_blow(o, &"splitting_axe", b, 420.0)


func _loose() -> Array[LooseLimb]:
	var out: Array[LooseLimb] = []
	for n in tree.get_nodes_in_group("props"):
		if n is LooseLimb:
			out.append(n)
	return out


## Until he stands and fights again.
func _up(o: Opponent, most := 500) -> void:
	for t in most:
		if o.dead or o.doing == Opponent.Do.FIGHT and o.stun_s <= 0.0 and not o.ragdoll.stumbling():
			return
		await frame()


func _before(o: Opponent, m: float) -> void:
	var p := room.player
	p.global_position = o.global_position + Vector3(0, 0, m)
	p.intent.aim = Vector3.FORWARD
	p.face(Vector3.FORWARD, 1.0)
	o.face(Vector3.BACK, 1.0)
	await frame(8)


# --- thrown ----------------------------------------------------------------------------------------------------------

func _throws(id: StringName) -> void:
	var said := []
	for charged: bool in [false, true]:
		await fresh(Vector3(0, 0, -2.4))
		var o := room.opponent
		o.max_ns = 1e6
		var part := limb_on(o, 0, 1)
		var n := 0
		var took := 0.0
		for i in TRIES:
			await give(id)
			await _up(o)
			await _before(o, 2.4)
			room.player.intent.part = part
			var had := o.taken_ns
			room.player.intent.grab = true
			await frame(80 if charged else 3)
			room.player.intent.grab = false
			await frame(50)
			room.player.intent.part = &""
			took = maxf(took, o.taken_ns - had)
			if o.limbs.broken:
				n = i + 1
				break
		var most: int = THROWN[id][int(charged)]
		var how := "opladet" if charged else "let"
		ok(n == 0 if most == 0 else n > 0 and n <= most, "%s kastet %s brækkede armen efter %d kast, højst %d" % [id, how, n, most])
		ok(o.limbs.broken.size() <= 1, "%s kastet %s brækkede %s på én gang" % [id, how, o.limbs.says()])
		ok(id != &"hammer" or took < 100.0, "ét kast med hammeren tog %.0f af hans helbred" % took)
		said.append("%s %d%s" % [how, n, " (af)" if o.limbs.gone else ""])
	fact("%s kastet mod armen: %s" % [id, ", ".join(said)])


## Aimed at his head it gets there, from near and far, just thrown and held back all the way; also when he can hardly stand and hangs
## with it.
func _at_his_head(id: StringName) -> void:
	for worn: float in [0.0, 0.7]:
		for charged: bool in [false, true]:
			for far: float in [1.6, 2.4, 4.0]:
				await fresh(Vector3(0, 0, -3.0))
				var o := room.opponent
				o.taken_ns = o.max_ns * worn
				await give(id)
				await _before(o, far)
				await frame(35)
				room.player.intent.zone = 1
				room.player.intent.who = o
				_landed.clear()
				Events.hit_landed.connect(_note)
				room.player.intent.grab = true
				await frame(80 if charged else 3)
				room.player.intent.grab = false
				await frame(45)
				Events.hit_landed.disconnect(_note)
				ok(not _landed.is_empty() and _landed[0].bone == &"Head" and _landed[0].meant, "%s kastet %s mod hovedet på %.1f m, %s: %s" % [id, "opladet" if charged else "let", far,
					"svækket" if worn > 0.0 else "frisk", "ramte %s" % _landed[0].bone if _landed else "forbi"])


# --- what takes it off -----------------------------------------------------------------------------------------------

func _swings(id: StringName, how: String, zone := 0, most_ns := 1e6) -> Opponent:
	await fresh(Vector3(0, 0, -1.3))
	var o := room.opponent
	o.max_ns = most_ns
	await give(id)
	o.has_met[id] = true
	await _swing(how, zone)
	return o


func _swing(how: String, zone := 0) -> void:
	var i := room.player.intent
	i.zone = zone
	i.part = limb_on(room.opponent, zone, 1) if zone < 1 else &""
	match how:
		"let": await tap("attack")
		"hårdt": await hard()
		_:
			i.attack = true
			await frame(85)
			i.attack = false
	await frame(45)
	i.zone = 0
	i.part = &""


## The big axe takes it at once; a rod, a bat and a hammer break it and no more.
func _takes_off() -> void:
	for id: StringName in [&"splitting_axe", &"fire_axe", &"cleaver", &"wrecking_ball"]:
		for zone: int in [0, -1] if id == &"splitting_axe" else [0]:
			var o := await _swings(id, "hårdt", zone)
			ok(o.limbs.gone.size() == 1, "%s hårdt mod %s tog den ikke af: %s" % [id, "benet" if zone else "armen", o.limbs.says()])
			ok(_loose().size() == 1, "%s: der ligger %d løse dele" % [id, _loose().size()])
	for id: StringName in [&"metal_rod", &"baseball_bat", &"hammer", &"crowbar", &"sledgehammer"]:
		for how: String in ["let", "hårdt"]:
			var o := await _swings(id, how)
			ok(o.limbs.gone.is_empty(), "%s %s tog armen af med det samme" % [id, how])
			ok(how == "let" or not o.limbs.broken.is_empty(), "%s hårdt brækkede den ikke engang" % id)


## Once broken it goes with the next hard blow, not with a light one.
func _twice() -> void:
	for part: StringName in Limbs.ALL:
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		o.max_ns = 1e6
		var bone := StringName(Limbs.below(part))
		_blow(o, &"metal_rod", bone, 135.0)
		ok(not o.limbs.whole(part) and o.limbs.gone.is_empty(), "%s er ikke bare brækket: %s" % [_da(part), o.limbs.says()])
		_blow(o, &"metal_rod", bone, 60.0)
		ok(o.limbs.gone.is_empty(), "%s røg af ved et let slag" % _da(part))
		_blow(o, &"metal_rod", bone, 135.0)
		ok(o.limbs.gone.has(part), "%s blev siddende efter et hårdt slag til" % _da(part))
		_blow(o, &"splitting_axe", bone, 400.0)
		_blow(o, &"splitting_axe", StringName(Limbs.bones_of(part)[0]), 400.0)
		ok(_loose().size() == 1, "%s røg af %d gange" % [_da(part), _loose().size()])


func _never() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	o.max_ns = 1e6
	o._breaks(Limbs.ARM_L, Vector3.LEFT)
	for bone: StringName in [&"LeftLowerArm", &"Head"]:
		for i in 25:
			_blow(o, &"", bone, 300.0)
			_blow(o, &"pillow", bone, 600.0)
			_blow(o, &"exercise_ball", bone, 600.0)
			var thrown := HitEvent.new()               # somebody thrown at him
			thrown.attacker = room.player
			thrown.victim = o
			thrown.bone = bone
			thrown.kg = HeldBody.KG
			thrown.impulse_ns = 600.0
			thrown.direction = Vector3.FORWARD
			Events.hit_landed.emit(thrown)
	ok(o.limbs.gone.is_empty() and _loose().is_empty(), "næver, puder eller en kastet mand rev noget af ham: %s" % o.limbs.says())


## The saw saws it off.
func _saws() -> void:
	for id: StringName in [&"chainsaw", &"angle_grinder"]:
		for zone: int in [0, 1]:
			var took: Array[int] = []
			for kind: StringName in [&"kontormand", &"lagermand"]:
				await fresh()
				var o := room.spawn_opponent(START + Vector3(0, 0, -1.2), kind)
				o.passive = true
				await frame(12)
				if zone == 0:
					o.max_ns = 1e6
				await give(id)
				var p := room.player
				p.intent.zone = zone
				p.intent.part = limb_on(o, 0, 1) if zone == 0 else &""
				_landed.clear()
				Events.hit_landed.connect(_note)
				p.intent.attack = true
				var from := 0
				var n := 0
				while n < 300 and o.limbs.gone.is_empty():
					await frame()
					n += 1
					if from == 0 and not _landed.is_empty():
						from = n
				p.intent.attack = false
				Events.hit_landed.disconnect(_note)
				took.append(n - from)
				ok(not o.limbs.gone.is_empty() and (zone == 0 or o.limbs.gone.has(Limbs.HEAD)), "%s holdt mod %s på %s: %s efter 5 s" % [id, "hovedet" if zone else "armen", kind, o.limbs.says()])
				if zone == 0:
					ok(n - from >= 20 and n - from <= 78, "%s var %.2f s om at save en arm af" % [id, (n - from) / 60.0])
			fact("%s saver %s af på %.2f s (kontormand), %.2f s (lagermand)" % [id, "hovedet" if zone else "armen", took[0] / 60.0, took[1] / 60.0])


## Close to it something comes off him; further away nothing.
func _bangs() -> void:
	for m: float in [0.6, 2.2]:
		await fresh(Vector3(0, 0, -3.0))
		var o := room.opponent
		Blast.off(room, o.global_position + Vector3(m, 0.6, 0), room.player)
		await frame(20)
		ok(not o.limbs.gone.is_empty() if m < 1.0 else o.limbs.gone.is_empty(), "%.1f m fra en eksplosion: %s" % [m, o.limbs.says()])


# --- the head --------------------------------------------------------------------------------------------------------

func _head() -> void:
	for c: Array in [[&"splitting_axe", "hårdt", true], [&"sledgehammer", "fuldt", true], [&"wrecking_ball", "hårdt", true], [&"metal_rod", "hårdt", false], [&"baseball_bat", "let", false], [&"frying_pan", "fuldt", false]]:
		var o := await _swings(c[0], c[1], 1, 390.0)
		ok(o.limbs.gone.has(Limbs.HEAD) == c[2], "%s %s mod hovedet på en på 390: %s" % [c[0], c[1], "af" if o.limbs.gone.has(Limbs.HEAD) else "på"])
		ok(o.dead == c[2], "%s %s: han er %s" % [c[0], c[1], "ude" if o.dead else "ikke ude"])
	# the first blow of all startles him, and that can put him out; but it is no harder for that
	for how: String in ["hårdt", "fuldt"]:
		await fresh(Vector3(0, 0, -1.3))
		var o := room.opponent
		await give(&"metal_rod")
		await _swing(how, 1)
		ok(o.dead and o.limbs.gone.has(Limbs.HEAD) == (how == "fuldt"), "jernstangen %s mod hovedet på en frisk: %s, hoved %s" % [how, "ude" if o.dead else "ikke ude", "af" if o.limbs.gone.has(Limbs.HEAD) else "på"])
	for low: bool in [false, true]:
		# what puts him out takes it, when it is a hard one
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		o.taken_ns = o.max_ns - 20.0
		_blow(o, &"metal_rod", &"Head", 60.0 if low else 200.0)
		await frame(2)
		ok(o.dead, "han blev ikke slået ud")
		ok(o.limbs.gone.has(Limbs.HEAD) == not low, "det sidste slag på %d mod hovedet %s det" % [60 if low else 200, "tog" if low else "tog ikke"])
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	o.taken_ns = o.max_ns - 1.0
	_blow(o, &"", &"Head", 90.0)
	await frame(2)
	ok(o.dead and o.limbs.gone.is_empty(), "en næve tog hovedet af ham")


## He is out at once, so nobody waits for him; the rest of him goes on for a moment and then falls, wherever it happened to him.
func _headless() -> void:
	for k in 4:
		await fresh()
		room.with_opponent = true
		var o := room.spawn_opponent(START + Vector3(0, 0, -2.0), KINDS[k])
		await frame(20)
		var out := room.total_out
		_blow(o, &"splitting_axe", &"Head", 500.0, Vector3(1, 0, -1).normalized())
		await frame(2)
		ok(o.dead and o.is_down() and not o.can_be_seized(), "%s er ikke ude uden hoved" % KINDS[k])
		var stood := 0
		var went := 0.0
		var at := o.global_position
		var fell := 0
		var high := 0
		for i in 300:
			await frame()
			if not is_instance_valid(o):
				break
			if o.ragdoll.is_puppet():
				stood += 1
				went = maxf(went, o.global_position.distance_to(at))
			elif fell == 0:
				fell = i
			if i > 200:
				high += int(o.hips().y > 0.45)
		ok(stood > 20 and stood < 60, "%s vakler %d ticks uden hoved" % [KINDS[k], stood])
		ok(went > 0.1, "%s står stille uden hoved (%.2f m)" % [KINDS[k], went])
		ok(fell > 0 and high == 0, "%s faldt ikke uden hoved" % KINDS[k])
		ok(room.total_out == out + 1, "%s uden hoved blev talt %d gange" % [KINDS[k], room.total_out - out])
		fact("%s vakler %.2f s og %.1f m uden hoved" % [KINDS[k], stood / 60.0, went])


# --- gone from him ---------------------------------------------------------------------------------------------------

## Neither the skin, the clothes nor the bodies that are struck are there any more, and all of the rest is.
func _gone_from_him() -> void:
	for part: StringName in Limbs.ALL + [Limbs.HEAD]:
		for upper: bool in [true, false] if part != Limbs.HEAD else [true]:
			await fresh(Vector3(0, 0, -2.0))
			var o := room.opponent
			o.max_ns = 1e6
			if part == Limbs.HEAD:
				o.kind = o.kind.duplicate() as OpponentKind
				o.kind.dummy = true
			var all: Array = Limbs.bones_of(part)
			var off: Array = all if upper else all.slice(1)
			_tear(o, part, StringName(off[0]))
			await frame(3)
			var name_ := "%s %s" % [_da(part), off[0]]
			var sk := o.body.skeleton
			ok(not RobotParts._whole(o).visible, "%s er røget af, og hele kroppen ses endnu" % name_)
			var seen_ := {}
			for n in sk.get_children():
				if n.has_meta(&"part"):
					seen_[n.get_meta(&"part")] = (n as Node3D).visible
					ok(RobotParts._whole(o).material_overlay == (n as MeshInstance3D).material_overlay, "%s: resten af ham har ikke sin kant" % name_)
				elif n is BoneAttachment3D and (n as Node3D).has_meta(&"clothes"):
					var his := RobotParts.of((n as BoneAttachment3D).bone_name)
					ok((n as Node3D).visible == not his in off, "%s: hans tøj på %s %s" % [name_, (n as BoneAttachment3D).bone_name, "ses" if (n as Node3D).visible else "er væk"])
			ok(seen_.size() == 10, "han er i %d stykker" % seen_.size())
			for bone: String in seen_:
				ok(seen_[bone] == not bone in off, "%s: %s %s" % [name_, bone, "ses" if seen_[bone] else "er væk"])
			await frame(200 if part != Limbs.HEAD else 60)            # the dummy has its head again before long
			for bone: String in o.ragdoll.bones:
				var pb := o.ragdoll.bones[bone] as PhysicalBone3D
				ok((pb.collision_layer == 0) == (bone in off), "%s: kroppen for %s er på lag %d" % [name_, bone, pb.collision_layer])
			ok(not o.bone_at(o.bone_now(StringName(off[0])).origin) in off, "%s kan stadig rammes" % name_)
			# as many triangles in the pieces as in him
	var many := [0, 0]
	for s in RobotParts._whole(room.opponent).mesh.get_surface_count():
		many[0] += (RobotParts._whole(room.opponent).mesh.surface_get_arrays(s)[Mesh.ARRAY_INDEX] as PackedInt32Array).size()
	for m: ArrayMesh in RobotParts.worn.values():
		for s in m.get_surface_count():
			many[1] += (m.surface_get_arrays(s)[Mesh.ARRAY_INDEX] as PackedInt32Array).size()
	ok(many[0] == many[1] and many[0] > 0, "han har %d hjørner, delene %d" % many)


## The one that lies there is dyed as he was, and has on what he had on it.
func _his_own() -> void:
	for k in 4:
		for part: StringName in [Limbs.ARM_L, Limbs.LEG_R, Limbs.HEAD]:
			await fresh()
			var o := room.spawn_opponent(START + Vector3(0, 0, -2.0), KINDS[k])
			o.passive = true
			await frame(20)
			var bone := Limbs.bones_of(part)[0]
			var worn := Clothes._on(o, bone).get_children().filter(func(n: Node) -> bool: return n is MeshInstance3D and not n.has_meta(&"alone")).size()
			var at := o.bone_now(StringName(bone)).origin
			var colours := [o.kind.main, o.kind.joints]
			_tear(o, part, StringName(bone))
			var l := _loose()[0] if _loose() else null
			if not ok(l != null, "%s på %s blev siddende" % [_da(part), KINDS[k]]):
				continue
			ok(l.global_position.distance_to(at) < 0.05, "den løse %s kommer %.2f m fra, hvor den sad" % [_da(part), l.global_position.distance_to(at)])
			var skin := l.get_child(0).get_child(0) as MeshInstance3D
			for s in skin.mesh.get_surface_count():
				var c := (skin.get_active_material(s) as BaseMaterial3D).albedo_color
				ok(colours.any(func(his: Color) -> bool: return his.is_equal_approx(c)), "%s: den løse %s er %s, han er %s" % [KINDS[k], _da(part), c, colours])
			ok(l.get_child(0).get_child_count() == 1 + worn, "%s: han havde %d ting på sin %s, den løse har %d" % [KINDS[k], worn, _da(part), l.get_child(0).get_child_count() - 1])
			await frame(120)
			ok(l.global_position.y > -0.05 and l.global_position.y < 0.5 and l.linear_velocity.length() < 1.5, "den løse %s ligger ikke på gulvet: %s" % [_da(part), l.global_position])


## With the cursor on it, in his hand and thrown away again it still looks as it did, also when it has burnt.
func _keeps_its_colours() -> void:
	for k in 4:
		await fresh()
		var p := room.player
		var mouse := ScriptedInput.new()
		mouse.camera = room.camera
		p.source = mouse
		var it: Prop
		if k == 3:
			it = room.put(&"baseball_bat", START + Vector3(0.6, 0.1, -0.5))
			await frame()
			it.come_loose()
		else:
			var o := room.spawn_opponent(START + Vector3(0.4, 0, -1.0), KINDS[k])
			o.passive = true
			mouse.cursor = START + Vector3(0, 1, 3)
			await frame(20)
			_tear(o, Limbs.ARM_L, &"LeftUpperArm")
			it = _loose()[0]
		await frame(60)
		if k > 1:
			Fires.chars(it, 0.5)
		var was := _colours(it)
		var ink := OpponentKind.of(KINDS[k]).main if k < 2 else Color.WHITE
		ok(k > 1 or was.any(func(c: Color) -> bool: return c.is_equal_approx(ink)), "den løse arm har ikke robottens farve")
		ok(k != 2 or was[0].v < 0.75 * OpponentKind.of(KINDS[2]).main.v, "den brændte arm er ikke mørkere end robotten: %s" % was[0])
		it.global_position = p.global_position + Vector3(0.6, 0.1, -0.5)
		it.linear_velocity = Vector3.ZERO
		mouse.cursor = it
		var marked := false
		for i in 30:
			await frame()
			marked = marked or it.find_children("*", "MeshInstance3D", true, false).any(func(n: Node) -> bool: return (n as MeshInstance3D).material_overlay == AimMark._edge(true))
			ok(_same(_colours(it), was), "%s skifter farve, når musen er på: %s, før %s" % [it.def.id, _colours(it), was])
		ok(marked, "%s blev ikke markeret" % it.def.id)
		mouse.keys["grab"] = true
		await frame(3)
		mouse.keys["grab"] = false
		await frame(25)
		ok(p.held == it and _same(_colours(it), was), "%s har en anden farve i hånden (%s): %s, før %s" % [it.def.id, p.held, _colours(it), was])
		p.drop_item()
		mouse.cursor = START + Vector3(0, 1, 3)
		await frame(60)
		ok(_same(_colours(it), was), "%s har en anden farve bagefter: %s, før %s" % [it.def.id, _colours(it), was])


func _same(a: Array[Color], b: Array[Color]) -> bool:
	return a.size() == b.size() and range(a.size()).all(func(i: int) -> bool: return a[i].is_equal_approx(b[i]))


## Of all that is on it for good; the lamps go out by themselves.
func _colours(it: Prop) -> Array[Color]:
	var out: Array[Color] = []
	for n in it.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		for i in mi.mesh.get_surface_count() if mi.mesh and not mi.name.begins_with("Scar") and not mi.has_meta(&"light") else 0:
			out.append((mi.get_active_material(i) as BaseMaterial3D).albedo_color)
	return out


func _seen_and_heard() -> void:
	var told: Array = []
	var tell := func(a: Node3D, part: StringName, at: Vector3, way: Vector3) -> void: told.append([a, part, at, way])
	Events.limb_torn.connect(tell)
	for part: StringName in Limbs.ALL + [Limbs.HEAD]:
		await fresh(Vector3(0, 0, -2.0))
		var o := room.opponent
		var bone := StringName(Limbs.bones_of(part)[0])
		if part != Limbs.HEAD:
			o.max_ns = 1e6
		told.clear()
		_blow(o, &"splitting_axe", bone, 420.0, Vector3.RIGHT)
		ok(told.size() == 1 and told[0][0] == o and told[0][1] == part and (told[0][3] as Vector3).dot(Vector3.RIGHT) > 0.5, "%s ryger af, og der bliver meldt %s" % [_da(part), told])
		var b := PixelBlood.of(room)
		ok(b.count() >= 80, "%s ryger af, og der kommer kun %d firkanter" % [_da(part), b.count()])
		var audio := room.find_children("*", "ImpactAudio", true, false)[0] as ImpactAudio
		ok(audio._banks.has("rip"), "%s ryger af uden en lyd" % _da(part))
		var l := _loose()[0]
		ok(l.linear_velocity.dot(Vector3.RIGHT) > 2.0 and l.angular_velocity.length() > 5.0, "%s flyver %s og drejer %.0f" % [_da(part), l.linear_velocity, l.angular_velocity.length()])
		var stump := o.body.skeleton.find_child("Stump" + String(bone), true, false) as Node3D
		if not ok(stump != null and stump.get_child_count() >= 8, "der er ingen stump med ledninger efter %s" % _da(part)):
			continue
		await frame(20)
		await frame(40)
		var sent := [0]
		var had := b.count()
		for i in 120:
			await frame()
			sent[0] += maxi(b.count() - had, 0)
			had = b.count()
		# where he lies: on the way there he is drawn a picture behind
		ok(stump.global_position.distance_to(o.limbs.joint(part)) < 0.15, "stumpen sidder %.2f m fra, hvor %s sad" % [stump.global_position.distance_to(o.limbs.joint(part)), _da(part)])
		ok(sent[0] >= 4, "stumpen efter %s drypper ikke: %d" % [_da(part), sent[0]])
	Events.limb_torn.disconnect(tell)


# --- it is a thing ---------------------------------------------------------------------------------------------------

## Picked up with the usual button, struck with and thrown.
func _a_thing() -> void:
	for part: StringName in [Limbs.ARM_R, Limbs.LEG_L, Limbs.HEAD]:
		for upper: bool in [true, false] if part != Limbs.HEAD else [true]:
			await fresh(Vector3(0, 0, -4.0))
			var o := room.opponent
			var p := room.player
			_tear(o, part, StringName(Limbs.bones_of(part)[0 if upper else 1]))
			var l := _loose()[0]
			var name_ := l.def.display_name
			await frame(100)
			o.queue_free()
			l.global_position = START + Vector3(0, 0.2, -0.7)
			l.linear_velocity = Vector3.ZERO
			await frame(40)
			await tap("grab")
			await frame(60)
			if not ok(p.held == l, "%s på gulvet kan ikke samles op" % name_):
				continue
			var foe := add_foe(p.global_position + Vector3(0, 0, -1.3) - START)
			await frame(12)
			foe.max_ns = 1e6
			await _before(foe, 1.3)
			_landed.clear()
			Events.hit_landed.connect(_note)
			await tap("attack")
			await frame(50)
			ok(_landed.any(func(e: HitEvent) -> bool: return e.prop == l and e.victim == foe and e.harm_ns() > 25.0), "et slag med %s gør ingenting" % name_)
			var hurt := _landed[0].harm_ns() if _landed else 0.0
			await _up(foe)
			await _before(foe, 2.4)
			_landed.clear()
			await tap("grab")
			await frame(60)
			ok(p.held == null and _landed.any(func(e: HitEvent) -> bool: return e.prop == l), "%s kan ikke kastes på nogen" % name_)
			Events.hit_landed.disconnect(_note)
			fact("%s: %.1f kg, et let slag gør %.0f, et kast %.0f" % [name_, l.mass, hurt, _landed[0].harm_ns() if _landed else 0.0])


## The shop never sold it.
func _debt() -> void:
	await close()
	var s := (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as Storeroom
	s.human = false
	s.with_opponent = false
	host.add_child(s)
	room = s
	await frame(4)
	var o := s.spawn_opponent(s.player.global_position + Vector3(0, 0, -1.8))
	o.passive = true
	await frame(10)
	var many := tree.get_nodes_in_group("props").size()
	var worth := s.ledger.worth_all
	o.max_ns = 1e6
	for part: StringName in [Limbs.ARM_L, Limbs.LEG_R]:
		var e := HitEvent.new()
		e.attacker = s.player
		e.victim = o
		e.tears = 2.0
		e.bone = StringName(Limbs.below(part))
		e.point = o.bone_now(e.bone).origin
		e.direction = Vector3.FORWARD
		e.impulse_ns = 400.0
		Events.hit_landed.emit(e)
	ok(_loose().size() == 2, "der ligger %d løse dele" % _loose().size())
	await frame(120)
	var left := s.ledger.left
	var gone := s.ledger.smashed
	var blows := s.ledger._blows
	for l in _loose():
		ok(not l.def.id in PropRegistry.ids(), "%s er blandt butikkens ting" % l.def.id)
		ok(l.def.price_kr == 0, "%s koster noget" % l.def.id)
		PropBreaker.shatter_all(l, Vector3.ZERO, s.player)
	await frame(5)
	ok(_loose().is_empty(), "en del, der er slået i stykker, ligger der endnu")
	ok(s.ledger.left == left and s.ledger.smashed == gone and s.ledger._blows == blows and s.ledger.worth_all == worth, "gælden gik fra %d til %d af løse dele" % [left, s.ledger.left])
	_blow(o, &"splitting_axe", &"LeftUpperLeg", 420.0)
	ok(_loose().size() == 1, "det andet ben blev siddende")
	s.restart()
	await frame(6)
	ok(_loose().is_empty(), "der ligger en løs del, da der bliver begyndt forfra")
	ok(tree.get_nodes_in_group("props").size() == many, "der er %d ting, og der var %d" % [tree.get_nodes_in_group("props").size(), many])


## The oldest go when nobody sees them, never one that is held; and there is an end to it.
func _no_end_of_them() -> void:
	await fresh()
	var foes: Array[Opponent] = []
	for i in 5:
		var o := room.spawn_opponent(START + Vector3(-2.0 + i, 0, -2.0))
		o.passive = true
		o.max_ns = 1e6
		foes.append(o)
	await frame(10)
	var first: LooseLimb = null
	for o in foes:
		for part: StringName in Limbs.ALL:
			_tear(o, part, StringName(Limbs.bones_of(part)[0]))
			if first == null:
				first = _loose()[0]
				room.player._hold(first)
	ok(_loose().size() == 20, "der røg %d dele af" % _loose().size())
	await frame(200)
	ok(_loose().size() <= DebrisBudget.LIMBS_MOST, "der ligger stadig %d dele" % _loose().size())
	ok(is_instance_valid(first) and room.player.held == first, "den, han holder, blev ryddet væk")


## One who takes things takes an arm or a leg too.
func _they_too() -> void:
	for leg: bool in [false, true]:
		await fresh(Vector3(3.0, 0, -4.0))
		var part := Limbs.LEG_L if leg else Limbs.ARM_L
		_tear(room.opponent, part, StringName(Limbs.bones_of(part)[0]))
		await frame(90)
		var l := _loose()[0]
		room.opponent.queue_free()
		for n in tree.get_nodes_in_group("props"):
			if n != l:
				n.remove_from_group("props")
				n.queue_free()
		l.global_position = START + Vector3(0, 0.2, -3.4)
		var o := room.spawn_opponent(START + Vector3(0.6, 0, -4.4))
		o.takes_things = true
		room.player.max_ns = 1e7
		var had := false
		var struck := false
		_landed.clear()
		for i in 1200:
			await frame()
			had = had or o.held == l
			struck = struck or o.held == l and o.runner.active()
			if struck:
				break
		ok(had, "kontormanden tog ikke %s op på 20 s" % l.def.display_name)
		ok(struck, "kontormanden slog ikke med %s på 20 s" % l.def.display_name)


# --- what he does without it -----------------------------------------------------------------------------------------

## Off at the worst of times: in his hands, on his way through the air, on his way up, with something held, and with somebody at him.
func _in_the_middle() -> void:
	for part: StringName in Limbs.ALL + [Limbs.HEAD]:
		for when: String in ["holdt", "båret", "kastet", "på vej op", "med noget", "slår"]:
			await fresh(Vector3(0, 0, -1.0))
			var o := room.opponent
			var p := room.player
			var name_ := "%s af, %s" % [_da(part), when]
			o.max_ns = 1e6
			p.max_ns = 1e7
			var ready := false
			match when:
				"holdt", "båret", "kastet":
					o.taken_ns = o.max_ns * 0.9
					await frame(4)
					p.intent.on = o
					p.intent.grab = true
					for i in 200:
						await frame()
						if when == "holdt" and p.doing == Player.Do.SEIZE and p._seize_tick > 20 or p.held is HeldBody:
							ready = true
							break
					p.intent.grab = when == "holdt"
					if when == "kastet" and ready:
						await frame(30)
						await tap("grab")
						for i in 60:
							await frame()
							if o.carrier == null:
								break
						await frame(4)
				"på vej op":
					hit(o, p, 160.0, Vector3.FORWARD)
					for i in 400:
						await frame()
						if o.doing == Opponent.Do.RISING:
							ready = true
							await frame(12)
							break
				"med noget":
					var h := room.put(&"metal_rod", o.global_position + Vector3.UP)
					await frame()
					h.come_loose()
					ScenarioRun.arm(o, h)
					ready = o.held == h
					await frame(10)
				_:
					o.passive = false
					for i in 600:
						await frame()
						if o.runner.active():
							ready = true
							break
			if not ok(ready, "%s: det kom ikke så vidt" % name_):
				continue
			o.taken_ns = 0.0
			_tear(o, part, StringName(Limbs.bones_of(part)[0]))
			ok(o.limbs.gone.has(part), "%s: den blev siddende" % name_)
			o.passive = false
			var still := 0
			var worst := 0
			var was := o.global_position
			for i in 720:
				await frame()
				p.taken_ns = 0.0
				p.intent.grab = i % 40 < 3 and p.held is HeldBody          # and what he has hold of he throws
				if not is_instance_valid(o) or o.dead and i > 200:
					break
				ok(o.global_position.is_finite() and o.hips().y > -0.6 and o.hips().y < 3.5 and (o.dead or o.is_down() or o.carrier or (o.hips() - o.global_position).slide(Vector3.UP).length() < 1.0), "%s: han er kommet %s" % [name_, o.hips()])
				ok(o.held == null or o.limbs.can_hold(o.held.def.grip), "%s: han holder %s endnu" % [name_, o.held.def.id if o.held else &""])
				if o.carrier != null or o.global_position.distance_to(was) > 0.2 or o.runner.active():
					still = 0
					was = o.global_position
				still += 1
				worst = maxi(worst, still)
			if part == Limbs.HEAD:
				ok(not is_instance_valid(o) or o.dead and o.hips().y < 0.6, "%s: han er ikke nede" % name_)
			else:
				ok(is_instance_valid(o) and not o.dead and worst < 420, "%s: han stod stille i %.1f s" % [name_, worst / 60.0])
			ok(p.doing != Player.Do.SEIZE and not p.held is HeldBody, "%s: spilleren har stadig fat" % name_)


## With one leg he hops: the hips go up and down as he goes, and what is left of the other never carries him.
func _hops() -> void:
	for part: StringName in [Limbs.LEG_L, Limbs.LEG_R]:
		var ran: Array[float] = []
		var low := INF
		var high := -INF
		for lame: bool in [false, true]:
			await fresh(Vector3(0, 0, -7.0))
			var o := room.opponent
			o.max_ns = 1e6
			if lame:
				_tear(o, part, StringName(Limbs.bones_of(part)[0]))
				await _up(o)
			o.global_position = START + Vector3(0, 0, -7.0)
			o.ragdoll.start()
			o.passive = false
			await frame(10)
			var from := o.global_position
			var n := 0
			for i in 90:
				await frame()
				n += 1
				if i > 30 and lame:
					low = minf(low, o.hips().y)
					high = maxf(high, o.hips().y)
			ran.append(o.global_position.distance_to(from) / n * 60.0)
		ok(ran[1] < ran[0] * 0.75 and ran[1] > 0.4, "uden %s går han %.2f m/s, hel %.2f" % [_da(part), ran[1], ran[0]])
		ok(high - low > 0.05, "uden %s hopper han ikke: %.3f m" % [_da(part), high - low])
		fact("uden %s: %.2f m/s (hel %.2f), hofterne op og ned %.2f m" % [_da(part), ran[1], ran[0], high - low])


## For 20 s among things to pick up: he goes, strikes or runs, never with what is broken or gone; or he goes out.
func _goes_on(kind: StringName, how: Array) -> void:
	await fresh()
	for i in 3:
		room.put([&"hammer", &"office_chair", &"chair_back"][i], START + Vector3(-1.6 + 1.6 * i, 0.5, -3.6))
	var o := room.spawn_opponent(START + Vector3(0, 0, -2.4), kind)
	var p := room.player
	p.max_ns = 1e6
	await frame(8)
	var full := o.max_ns
	o.max_ns = 1e6
	for i in 4:
		if how[i] == 1:
			o._breaks(Limbs.ALL[i], Vector3.LEFT)
		elif how[i] == 2:
			_tear(o, Limbs.ALL[i], StringName(Limbs.bones_of(Limbs.ALL[i])[i % 2]))
	o.taken_ns = 0.0
	o.max_ns = full
	for l in _loose():
		if l.position.x > 3.0:
			l.queue_free()
	var name_ := "%s med %s" % [kind, ", ".join(o.limbs.says())]
	ok(o.limbs.gone.size() == how.count(2), "%s: der skulle være %d af" % [name_, how.count(2)])
	var idle := 0
	var longest := 0
	var blows := 0
	var was := false
	var at := o.global_position
	# on one leg he may fall over a chair on his way to it, twice, and then he has as long again to get to his three blows
	for i in int(NO_WAY_DOWN * 120):
		if i >= NO_WAY_DOWN * 60 and (blows >= 3 or kind == &"bange" or how[2] + how[3] == 0):
			break
		await frame()
		p.taken_ns = 0.0
		if not is_instance_valid(o) or o.dead:
			break
		if o.runner.active() and not was:
			blows += 1
			var needs := o.held.def.grip if o.held else Defs.Grip.ONE_HAND
			var bone := o._striking_bone()
			ok(not o.limbs.lacks(bone), "%s slår med %s, som han ikke har" % [name_, bone])
			ok(o.runner.def.id == &"kick" and o.limbs.legs() == 2 or o.limbs.can_hold(needs) and (o.held != null or o.limbs.whole(Limbs.part_of(bone))), "%s slår %s med %s" % [name_, o.runner.def.id, bone])
		was = o.runner.active()
		ok(o.held == null or o.limbs.can_hold(o.held.def.grip), "%s holder %s" % [name_, o.held.def.id if o.held else &""])
		idle += 1
		if was or o.global_position.distance_to(at) > 0.3 or o.brain.thing != null or o.brain is TimidBrain and (o.brain as TimidBrain).calling():
			idle = 0
			at = o.global_position
		longest = maxi(longest, idle)
	var out := not is_instance_valid(o) or o.dead
	var over: bool = how[2] and how[3] or how[0] and how[1] and (how[2] or how[3])
	ok(out == over, "%s %s" % [name_, "gik ud" if out else "blev ved"])
	if not over:
		ok(longest < IDLE_S * 60, "%s stod %.1f s uden at gøre noget" % [name_, longest / 60.0])
		ok(blows >= 3 or kind == &"bange", "%s slog kun %d gange på 20 s" % [name_, blows])
	if longest > 150:
		fact("%s: %d slag, højst %.1f s uden noget" % [name_, blows, longest / 60.0])


# --- the dummy, the words, the player --------------------------------------------------------------------------------

func _mends() -> void:
	for part: StringName in Limbs.ALL + [Limbs.HEAD]:
		await fresh()
		var o := room.spawn_opponent(START + Vector3(0, 0, -1.6), &"dukke")
		await frame(10)
		var layers := o.ragdoll.bones.values().map(func(pb: PhysicalBone3D) -> Array: return [pb.collision_layer, pb.collision_mask, pb.gravity_scale])
		_tear(o, part, StringName(Limbs.bones_of(part)[0]))
		ok(o.limbs.gone.has(part), "dukkens %s kan ikke ryge af" % _da(part))
		ok(o.limbs.says().size() == 1 and o.limbs.says()[0].contains("røget af"), "om dukken står der %s" % o.limbs.says())
		for i in 900:
			await frame()
			if o.limbs.broken.is_empty():
				break
		await frame(60)
		ok(o.limbs.broken.is_empty() and o.limbs.gone.is_empty() and o.taken_ns == 0.0 and not o.dead, "dukken fik ikke %s igen" % _da(part))
		ok(RobotParts._whole(o).visible and o.body.skeleton.get_children().all(func(n: Node) -> bool: return not n is Node3D or (n as Node3D).visible), "man ser ikke hele dukken")
		ok(o.body.skeleton.find_children("Stump*", "", true, false).is_empty() and o.body.skeleton.get_children().all(func(n: Node) -> bool: return not n.has_meta(&"part")), "stumpen efter %s sidder der endnu" % _da(part))
		var now_ := o.ragdoll.bones.values().map(func(pb: PhysicalBone3D) -> Array: return [pb.collision_layer, pb.collision_mask, pb.gravity_scale])
		ok(now_ == layers, "dukkens krop er ikke som før efter %s" % _da(part))
		_tear(o, part, StringName(Limbs.bones_of(part)[0]))
		ok(o.limbs.gone.has(part), "og %s kan ikke ryge af én gang til" % _da(part))


func _says() -> void:
	await close()
	var r := (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as Storeroom
	r.human = false
	r.with_opponent = false
	host.add_child(r)
	room = r
	await frame(3)
	var o := r.spawn_opponent(r.player.global_position + Vector3(0, 0, -1.6))
	o.passive = true
	o.max_ns = 1e6
	await frame(10)
	_tear(o, Limbs.ARM_L)
	o._breaks(Limbs.LEG_R, Vector3.LEFT)
	ok(o.limbs.says() == PackedStringArray(["venstre arm røget af", "højre ben brækket"]), "der står %s" % o.limbs.says())
	r.foes_paused = true
	await tree.process_frame
	await tree.process_frame
	ok(r.hud.paused.text.contains("venstre arm røget af") and r.hud.paused.text.contains("højre ben brækket"), "på pausen står der: %s" % r.hud.paused.text)
	r.foes_paused = false


func _not_the_player() -> void:
	await fresh(Vector3(0, 0, -1.6))
	for bone: StringName in [&"LeftLowerArm", &"RightUpperLeg", &"Head"]:
		var e := HitEvent.new()
		e.attacker = room.opponent
		e.victim = room.player
		e.prop = room.put(&"splitting_axe", START + Vector3(4, 0.3, 4))
		e.bone = bone
		e.point = room.player.global_position + Vector3.UP
		e.direction = Vector3.BACK
		e.impulse_ns = 600.0
		room.player.taken_ns = 0.0
		Events.hit_landed.emit(e)
		await frame(3)
	ok(_loose().is_empty(), "spilleren tabte noget")


# --- the price -------------------------------------------------------------------------------------------------------

func _costs() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	o.max_ns = 1e6
	var us: Array[float] = []
	for off: bool in [false, true]:
		if off:
			for part: StringName in [Limbs.ARM_L, Limbs.LEG_R]:
				_tear(o, part, StringName(Limbs.bones_of(part)[0]))
			await frame(60)
		await frame(10)
		var from := Time.get_ticks_usec()
		for i in 2000:
			o.limbs.tick()
			o.limbs.dips(Vector3.FORWARD)
			o.limbs.let_hang()
			o.limbs.bend(o.body.skeleton)
		us.append((Time.get_ticks_usec() - from) / 2000.0)
	ok(us[0] < 15.0, "hele lemmer koster %.0f µs pr. tick" % us[0])
	ok(us[1] < 250.0, "to, der er røget af, koster %.0f µs pr. tick" % us[1])
	var from := Time.get_ticks_usec()
	_tear(o, Limbs.ARM_R, &"RightUpperArm")
	var at_once := (Time.get_ticks_usec() - from) / 1000.0
	ok(at_once < 8.0, "det tog %.1f ms at rive den af" % at_once)
	fact("lemmer pr. mand pr. tick: hele %.1f µs, to af %.0f µs; selve afrivningen %.1f ms" % [us[0], us[1], at_once])
