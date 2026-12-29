extends TestCase
## T22: everything answers a blow. Whatever is struck is found, gives, loses something of itself and shows it, and goes to pieces
## after as many blows as its material says. The same goes for what a thing thrown at it does, and for what stands there for good.
##   tools/test t22:0/10    parts 0-7 are the things, eight ways round; 8 and 9 the rest

const PARTS := 8
const AHEAD_M := 0.6                    ## from the middle of him to the nearest of it
const GAP_M := 0.3                      ## what he strikes with is seen to be there: no further from it than this when it lands
## Hard blows until it is in pieces, by Defs.Mat: with a hammer at least and at most, and with a sledgehammer.
const LASTS := {
	Defs.Mat.WOOD: [2, 9, 1, 4], Defs.Mat.METAL: [2, 24, 1, 8], Defs.Mat.GLASS: [1, 5, 1, 3], Defs.Mat.CERAMIC: [1, 2, 1, 1],
	Defs.Mat.PLASTIC: [1, 5, 1, 2], Defs.Mat.PAPER: [1, 2, 1, 1], Defs.Mat.FABRIC: [2, 24, 1, 12], Defs.Mat.SOIL: [1, 1, 1, 1]}
## The five that are not as their material. The box of fireworks has to live through the blow that lights it.
const OWN := {&"frozen_salmon": [3, 7, 2, 4], &"car_tire": [12, 24, 5, 10], &"leg_of_lamb": [5, 9, 2, 5], &"medicine_ball": [10, 18, 4, 8], &"fireworks": [3, 5, 2, 3]}
var _events: Array[HitEvent] = []
var _fixed: Array[HitEvent] = []
var _struck := {}                       ## the ids of all that was struck: what is in pieces is not there to be asked


func run() -> void:
	Events.hit_landed.connect(_note)
	Events.fixed_struck.connect(_note_fixed)
	var ids: Array = Array(FileAccess.get_file_as_string("res://data/objects.csv").strip_edges().split("\n").slice(1)).map(func(l: String) -> StringName: return StringName(l.get_slice(";", 0)))
	for i in ids.size():
		if part.y == 1 or i % PARTS == part.x:
			await _answers(ids[i])
	if part.y == 1 or part.x == 8:
		await _lasts(ids)
		await _shows()
		await _on_the_way()
		await _one_he_means()
		await _under_the_cursor()
		await _built_in()
		await _shivers()
		await _bare_hands()
	if part.y == 1 or part.x == 9:
		await _drags()
		await _thrown()
		await _walls()
		await _heap()
		await _table()
		await _pays()
	Events.hit_landed.disconnect(_note)
	Events.fixed_struck.disconnect(_note_fixed)


func _note(e: HitEvent) -> void:
	_events.append(e)
	_struck[e.victim.get_instance_id()] = true


func _note_fixed(e: HitEvent) -> void:
	_fixed.append(e)


## On the floor in front of him, or fast to nothing there when it hangs on something.
func _before_him(id: StringName, far := AHEAD_M) -> Prop:
	var pr := room.put(id, START + Vector3(0, 0, -3.0))
	var b := pr.bounds()
	var at := START + Vector3(-b.get_center().x, 0.01 - b.position.y, -far - b.end.z)
	pr.position = at
	pr.global_position = at
	if pr.anchor:
		pr.anchor.rest = pr.global_transform
	pr.reset_physics_interpolation()
	return pr


## With a foot, a hammer and a sledgehammer.
func _answers(id: StringName) -> void:
	for with: StringName in [&"", &"hammer", &"sledgehammer"]:
		await fresh()
		if with:
			await give(with)
		var pr := _before_him(id)
		await frame(14)
		room.player.intent.on = pr
		_events.clear()
		var bits := ImpactFx.chips_flown
		var was := pr.global_transform
		var seen := {"moved": 0.0, "turned": 0.0, "suffered": 0.0, "gap": INF, "scars": 0, "gone": false}
		var it: Array = [pr]                # it can be gone before the watching is over
		watch(func() -> void:
			var p := room.player
			if is_instance_valid(it[0]) and p.runner.active() and p.runner.tick <= p.runner.def.contact_tick():
				seen["gap"] = minf(seen["gap"], _gap(p, it[0]))
			if not is_instance_valid(it[0]) or (it[0] as Prop).state == Defs.PropState.BROKEN:
				seen["gone"] = true
				return
			var thing := it[0] as Prop
			seen["moved"] = maxf(seen["moved"], thing.global_position.distance_to(was.origin))
			seen["turned"] = maxf(seen["turned"], rad_to_deg(thing.global_basis.get_rotation_quaternion().angle_to(was.basis.get_rotation_quaternion())))
			seen["suffered"] = maxf(seen["suffered"], thing.suffered)
			seen["scars"] = thing.find_children("Scar*", "MeshInstance3D", false, false).size())
		if with:
			await hard()
		else:
			await tap("kick")
		await frame(45)
		unwatch()
		var name_ := "%s ramt med %s" % [id, with if with else &"foden"]
		if not ok(seen["gone"] or _events.any(func(e: HitEvent) -> bool: return e.victim == it[0]), "%s: intet træf" % name_):
			continue
		ok(ImpactFx.chips_flown > bits, "%s: der flyver intet af den" % name_)
		ok(seen["gap"] < GAP_M, "%s: han slår %.0f cm forbi" % [name_, seen["gap"] * 100.0])
		if seen["gone"]:
			continue
		ok(seen["moved"] > 0.01 or seen["turned"] > 1.0, "%s: den står stille (%.1f cm, %.1f grader)" % [name_, seen["moved"] * 100.0, seen["turned"]])
		ok(seen["suffered"] > 0.0 and (seen["scars"] > 0 or seen["suffered"] >= 1.0), "%s: den tager ingen skade (%.3f, %d mærker)" % [name_, seen["suffered"], seen["scars"]])


## A fist leaves something in whatever it strikes, and what is taller than he is rocks for it and stays where it is.
func _bare_hands() -> void:
	for id: StringName in [&"laptop", &"printer", &"plate_stack", &"stapler", &"microwave", &"coffee_table", &"mattress", &"fridge", &"filing_cabinet"]:
		await fresh()
		var pr := _before_him(id)
		await frame(14)
		room.player.intent.on = pr
		var most := [0.0]
		watch(func() -> void: most[0] = maxf(most[0], rad_to_deg(pr.global_basis.y.angle_to(Vector3.UP))))
		await tap("attack")
		await frame(75)
		unwatch()
		fact("næve mod %s: %.3f slidt, vipper %.1f grader" % [id, pr.suffered, most[0]])
		ok(pr.suffered > 0.0, "%s tager ingen skade af en næve" % id)
		if pr.has_trait(&"TOPPLE"):
			ok(most[0] > 1.5 and pr.global_basis.y.angle_to(Vector3.UP) < 0.1, "%s vipper %.1f grader for en næve og ender på %.0f" % [id, most[0], rad_to_deg(pr.global_basis.y.angle_to(Vector3.UP))])


## From what he strikes with to the outside of it, m.
func _gap(p: Player, pr: Prop) -> float:
	var out := INF
	if p.runner.def.id == &"kick" or p.held == null:
		var at := p.body.bone_world(p._striking_bone()).origin
		return maxf(at.distance_to(pr.nearest(at)) - 0.1, 0.0)
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.PROPS
	for far: float in [0.02, 0.1, 0.2, GAP_M - 0.01, 0.6]:
		q.margin = far
		for c in p.held.shapes:
			q.shape = c.shape
			q.transform = p.held.global_transform * c.transform
			if room.get_world_3d().direct_space_state.intersect_shape(q, 8).any(func(h: Dictionary) -> bool: return h["collider"] == pr):
				out = minf(out, far)
		if out < INF:
			return out
	return out


# --- how long it lasts -----------------------------------------------------------------------------------------------

func _blow(pr: Prop, with: Prop, ns: float) -> void:
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = pr
	e.prop = with
	e.point = pr.global_position
	e.direction = Vector3.FORWARD
	e.impulse_ns = ns
	pr.struck(e)


func _blows(id: StringName, with: Prop, most := 60) -> int:
	var pr := room.put(id, Vector3(3.0, 1.0, 0.0))
	await frame()
	var ns := AttackLib.for_prop(with.def.heavy, with.def).impulse_ns
	var n := 0
	while n < most and pr.suffered < 1.0:
		_blow(pr, with, ns)
		n += 1
	pr.remove_from_group("props")
	pr.queue_free()
	n = n if pr.suffered >= 1.0 else 999
	if pr.def.traits.has(&"ROCKET"):
		await frame(30)              # it goes off where the next one is put
	return n


func _lasts(ids: Array) -> void:
	await fresh()
	room.player.global_position = Vector3(-5, 0, 3)
	var tools: Array[Prop] = []
	for w: StringName in [&"hammer", &"sledgehammer", &"pillow"]:
		tools.append(room.put(w, Vector3(-3.0, 1.0, -3.0)))
	var soon := 0
	var by_mat := {}
	for id: StringName in ids:
		var d := PropRegistry.get_def(id)
		var n: Array[int] = []
		for w in tools:
			n.append(await _blows(id, w))
		var most: Array = OWN.get(id, LASTS[d.material])
		ok(n[0] >= most[0] and n[0] <= most[1], "%s holder til %d slag med en hammer, skal være %d-%d" % [id, n[0], most[0], most[1]])
		ok(n[1] >= most[2] and n[1] <= most[3], "%s holder til %d slag med en forhammer, skal være %d-%d" % [id, n[1], most[2], most[3]])
		ok(n[1] <= n[0], "%s: forhammeren er ikke værre end hammeren" % id)
		ok(n[2] == 999, "en pude slår %s i stykker" % id)
		soon += 1 if n[1] <= 4 else 0
		by_mat.get_or_add(Defs.Mat.keys()[d.material], []).append("%s %d/%d" % [id, n[0], n[1]])
	ok(soon >= ids.size() * 0.85, "kun %d af %d går i stykker på højst fire slag med forhammeren" % [soon, ids.size()])
	fact("højst fire slag med forhammeren: %d af %d" % [soon, ids.size()])
	for m: String in by_mat:
		fact("%s (hammer/forhammer): %s" % [m, ", ".join(PackedStringArray(by_mat[m]))])


## Three steps, each of them plain to see, and its own blows last as long as before until then.
func _shows() -> void:
	await fresh()
	var pr := _before_him(&"bar_stool")
	var with := room.put(&"hammer", Vector3(-3.0, 1.0, -3.0))
	await frame(2)
	var scars := func() -> int: return pr.find_children("Scar*", "MeshInstance3D", false, false).size()
	var wear := pr.get_node("Wear") as Node3D
	var want: Array[int] = []
	for upto: float in [0.05, 0.4, 0.75]:
		while pr.suffered < upto:
			_blow(pr, with, 25.0)
		want.append(scars.call())
		ok(wear.visible == (upto > 0.7), "slidt %.2f: revnerne %s" % [pr.suffered, "mangler" if upto > 0.7 else "er der for tidligt"])
	ok(want[0] >= 1 and want[1] >= want[0] + 3 and want[2] >= want[1], "mærkerne efter let, middel og hårdt medtaget: %s" % [want])
	ok(scars.call() <= Harm.SCARS, "der er %d mærker på den" % scars.call())
	ok(pr.hp >= 1 and pr.hp < pr.def.durability_hits, "medtaget kan den stadig bruge %d af %d slag" % [pr.hp, pr.def.durability_hits])
	ok(Harm.color_of(pr) != Color(ImpactFx.COLOR[pr.def.material], 1.0), "det, der flyver af den, har ikke dens egen farve")


## Kicked, a bottle is on its way before it is in pieces: that happens where it comes down.
func _on_the_way() -> void:
	await fresh()
	var pr := _before_him(&"wine_bottle", 0.8)
	await frame(10)
	room.player.intent.on = pr
	var broke := [Vector3.INF, pr]
	watch(func() -> void:
		if broke[0] == Vector3.INF and is_instance_valid(broke[1]) and (broke[1] as Prop).state == Defs.PropState.BROKEN:
			broke[0] = (broke[1] as Prop).global_position)
	var from := pr.global_position
	await tap("kick")
	await frame(90)
	unwatch()
	ok(broke[0] != Vector3.INF, "en flaske tåler et spark")
	ok(broke[0].distance_to(from) > 0.4, "flasken går i stykker for foden af ham og ikke, hvor den lander (%.2f m)" % broke[0].distance_to(from))


## The cursor says which, also when another one stands nearer. Somebody there comes before both.
func _one_he_means() -> void:
	for foe: bool in [false, true]:
		await fresh(Vector3(0, 0, -1.2) if foe else Vector3.INF)
		await give(&"hammer")
		var near_one := _before_him(&"paint_bucket", 0.65)
		near_one.global_position.x += 0.35
		var meant := _before_him(&"trash_bin", 0.75)
		meant.global_position.x -= 0.4
		await frame(12)
		_events.clear()
		room.player.intent.on = meant
		room.player.intent.aim = (meant.global_position - room.player.global_position).slide(Vector3.UP).normalized() if not foe else Vector3.FORWARD
		await tap("attack")
		await frame(40)
		if foe:
			ok(_events.any(func(e: HitEvent) -> bool: return e.victim == room.opponent), "med en ting under markøren slår han forbi manden foran sig")
			ok(room.player.goal == null, "han bøjer sig efter en ting, mens en mand står foran ham")
		else:
			ok(_events.any(func(e: HitEvent) -> bool: return e.victim == meant), "han rammer ikke den ting, markøren er på")


## With the mouse on something low beside him, whichever side of him, he strikes that and not the air on the other side.
func _under_the_cursor() -> void:
	var missed := PackedStringArray()
	var worst := 0.0
	for id: StringName in [&"trash_bin", &"watermelon", &"kettle"]:
		for i in 8:
			await fresh()
			var mouse := _mouse()
			await give(&"hammer")
			var way := Vector3.FORWARD.rotated(Vector3.UP, i * TAU / 8.0)
			var it := room.put(id, START + way * 0.85 + Vector3.UP * 0.3)
			await frame(30)
			mouse.cursor = it.global_transform * it.center_of_mass
			await frame(2)
			worst = maxf(worst, rad_to_deg(room.player.intent.aim.angle_to((it.global_position - room.player.global_position).slide(Vector3.UP))))
			var one := it.get_instance_id()
			mouse.keys["attack"] = true
			await frame(3)
			mouse.keys["attack"] = false
			await frame(30)
			if not _struck.has(one):
				missed.append("%s %d°" % [id, i * 45])
	fact("sigter højst %.0f grader ved siden af det, markøren er på" % worst)
	ok(worst < 25.0, "han sigter %.0f grader ved siden af det, markøren er på" % worst)
	ok(missed.is_empty(), "han slår forbi det, markøren er på, %d gange af 24: %s" % [missed.size(), ", ".join(missed)])


## In the shop the same goes for the low tables, for a loaded pallet, and for what is shown against the wall towards the camera, which nobody sees.
func _built_in() -> void:
	for c: Array in [["tv-bordet", Vector3(5.5, 0, 5.0), Vector3(5.5, 0.3, 4.45)], ["podiet", Vector3(6.6, 0, 5.15), Vector3(6.6, 0.15, 4.55)],
			["pallen med cement", Vector3(10.2, 0, -3.65), Vector3(10.2, 0.4, -4.15)], ["legetøjet ved forkanten", Vector3(3.15, 0, 6.9), Vector3(2.6, 0.4, 6.9)],
			["tallerkenerne ved forkanten", Vector3(-4.75, 0, 6.9), Vector3(-5.2, 0.4, 6.9)]]:
		var s := await _open()
		var mouse := _mouse()
		s.player.global_position = c[1]
		s.player.reset_physics_interpolation()
		s.camera.jump_to(c[1])
		mouse.cursor = c[2]
		await frame(20)
		var off := rad_to_deg(s.player.intent.aim.angle_to(((c[2] as Vector3) - s.player.global_position).slide(Vector3.UP)))
		_events.clear()
		_fixed.clear()
		var goods := [0]
		var note := func(_e: HitEvent, at: Array[Vector3]) -> void: goods[0] += at.size()
		Events.goods_struck.connect(note)
		for i in 4:
			mouse.keys["attack"] = true
			await frame(3)
			mouse.keys["attack"] = false
			await frame(40)
		Events.goods_struck.disconnect(note)
		var whole: bool = goods[0] > 0 or _fixed.any(func(e: HitEvent) -> bool: return e.victim.has_meta(&"whole"))
		fact("%s: sigter %.0f grader ved siden af, %d svar" % [c[0], off, _fixed.size() + _events.size() + goods[0]])
		ok(off < 60.0 and (whole or not _events.is_empty()), "%s svarer ikke: han sigter %.0f grader ved siden af, og slagene går i %s" % [c[0], off, "væggen" if not _fixed.is_empty() else "luften"])


func _mouse() -> ScriptedInput:
	var mouse := ScriptedInput.new()
	mouse.camera = room.camera
	room.player.source = mouse
	return mouse


## What is screwed fast shivers and is back where it hung.
func _shivers() -> void:
	await fresh()
	var pr := _before_him(&"server_unit")
	await frame(4)
	var was := pr.global_transform
	var hammer := room.put(&"hammer", Vector3(-3.0, 1.0, -3.0))
	await frame()
	_blow(pr, hammer, 60.0)
	var most := 0.0
	for i in 30:
		await frame()
		most = maxf(most, pr.global_position.distance_to(was.origin))
	ok(most > 0.01, "serveren rykker sig kun %.1f mm" % (most * 1000.0))
	ok(pr.global_transform.is_equal_approx(was) and pr.is_anchored(), "serveren hænger ikke, hvor den hang")


## A blow drags through a thing and a wall as it does through a man, for as long as what it met weighs: never still, slower than
## it came, and without a jerk afterwards. INF: the wall.
func _drags() -> void:
	var ticks := {}
	for c: Array in [["hammer", "filing_cabinet"], ["hammer", "server_unit"], ["sledgehammer", "filing_cabinet"], ["sledgehammer", "stapler"], ["office_chair", "bookshelf"], ["", "filing_cabinet"], ["hammer", ""], ["", ""]]:
		await fresh()
		var p := room.player
		if c[0]:
			await give(StringName(c[0]))
		if c[1]:
			p.intent.on = _before_him(StringName(c[1]))
		else:
			p.global_position = Vector3(0, 0, -4.2)
		await frame(12)
		_events.clear()
		_fixed.clear()
		var at := PackedVector3Array()
		var landed := [-1, 0]
		watch(func() -> void:
			at.append(p.body.prop_world * p.held.center_of_mass if p.held else p.body.bone_world(p._striking_bone() if p.runner.active() else &"RightHand").origin)
			landed[1] += int(p.runner.frozen())
			if landed[0] < 0 and not (_events.is_empty() and _fixed.is_empty()):
				landed[0] = at.size() - 1)
		if c[0]:
			await hard()
		else:
			await tap("attack")
		await frame(40)
		unwatch()
		var name_ := "%s mod %s" % [c[0] if c[0] else "næven", c[1] if c[1] else "væggen"]
		if not ok(landed[0] > 0, "%s: intet træf" % name_):
			continue
		ticks[name_] = landed[1]
		var v := PackedFloat32Array()
		for i in range(landed[0], landed[0] + 12):
			v.append(at[i].distance_to(at[i - 1]) * 60.0)
		var swung := maxf(v[0], at[landed[0] - 1].distance_to(at[landed[0] - 2]) * 60.0)
		fact("%s: slæber %d ticks, i svinget %.1f og så %s m/s" % [name_, landed[1], swung, " ".join(Array(v).map(func(x: float) -> String: return "%.1f" % x))])
		ok(landed[1] > 0, "%s: det går igennem, som om der intet var" % name_)
		for t in range(1, 12):
			ok(v[t] > 0.12, "%s: det, han slår med, står stille %d ticks efter træffet" % [name_, t])
			ok(t > landed[1] or v[t] < swung * 0.5, "%s: det går %.1f m/s, %d ticks efter træffet, i svinget %.1f" % [name_, v[t], t, swung])
			ok(t == 1 or v[t] - v[t - 1] < swung * 0.5, "%s: det rykker fra %.1f til %.1f m/s" % [name_, v[t - 1], v[t]])
	ok(ticks["sledgehammer mod filing_cabinet"] > 2 * ticks["sledgehammer mod stapler"], "en hæftemaskine holder igen på forhammeren som et arkivskab: %s" % ticks)


# --- thrown at, and what stands there for good -----------------------------------------------------------------------

func _thrown() -> void:
	for l: Array in [[&"sledgehammer", &"floor_vase", true], [&"dumbbell", &"monitor", true], [&"hammer", &"mirror", true], [&"hammer", &"monitor", true], [&"hammer", &"aquarium", true], [&"hammer", &"wine_bottle", true], [&"office_chair", &"filing_cabinet", false], [&"office_chair", &"kettle", false], [&"pillow", &"wine_bottle", false]]:
		await fresh()
		await give(l[0])
		var pr := _before_him(l[1], 1.8)
		await frame(12)
		room.player.intent.on = pr
		_events.clear()
		var seen := [0.0, false, pr]
		watch(func() -> void:
			if is_instance_valid(seen[2]) and (seen[2] as Prop).state != Defs.PropState.BROKEN:
				seen[0] = (seen[2] as Prop).suffered
			else:
				seen[1] = true)
		await tap("grab")
		await frame(60)
		unwatch()
		var name_ := "%s kastet på %s" % [l[0], l[1]]
		ok(not _events.is_empty(), "%s: intet træf" % name_)
		if l[0] == &"pillow":
			ok(not seen[1] and seen[0] == 0.0, "%s gør skade: %.2f" % [name_, seen[0]])
		else:
			ok(seen[1] or not l[2] and seen[0] > 0.0, "%s: %s" % [name_, "den holder (%.2f)" % seen[0]])


## The wall stands, answers, and is hard on what it was struck with.
func _walls() -> void:
	for id: StringName in [&"", &"hammer", &"wine_bottle"]:
		await fresh()
		if id:
			await give(id)
		var h := room.player.held
		room.player.global_position = Vector3(0, 0, -4.2)
		await frame(4)
		_fixed.clear()
		var bits := ImpactFx.chips_flown
		if id:
			await hard()
		else:
			await tap("attack", 30)
		await frame(50)
		var name_ := String(id) if id else "næven"
		ok(_fixed.size() == 1, "%s mod væggen: %d svar" % [name_, _fixed.size()])
		ok(ImpactFx.chips_flown > bits, "%s mod væggen: der flyver intet af den" % name_)
		if id == &"hammer":
			ok(h.suffered > 0.0 and h.suffered < 0.2 and h.hp >= 7, "væggen koster hammeren %.2f" % h.suffered)
		elif id == &"wine_bottle":
			ok(not is_instance_valid(h), "flasken holder til væggen")


func _open() -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(4)
	return room as Storeroom


func _stands_before(at: Vector3, towards: Vector3) -> void:
	var p := room.player
	p.global_position = at
	p.intent.aim = towards
	p.yaw = atan2(towards.x, towards.z)
	p.rotation.y = p.yaw
	p.body.snap()
	await frame(10)


## What the shop has standing in a heap: every hard blow takes a good many, the ones on top come down with them. All of it is there again
## afterwards.
func _heap() -> void:
	var s := await _open()
	var g := s.goods
	await give(&"hammer")
	await _stands_before(Vector3(-5.35, 0, 2.45), Vector3.FORWARD)
	var here := range(g.count()).filter(func(i: int) -> bool: return StockPlan.PYRAMID.has_point(Vector2(g._at[i].origin.x, g._at[i].origin.z)))
	ok(here.size() > 20, "der er kun %d dåser i pyramiden" % here.size())
	for i in 3:
		await hard()
		await frame(50)
	var gone := here.filter(func(i: int) -> bool: return g._up[i] == 0).size()
	ok(gone >= 15, "tre hårde slag tog %d dåser" % gone)
	ok(DebrisBudget.count() > 5, "der ligger kun %d dåser på gulvet" % DebrisBudget.count())
	for i: int in here:
		if g._up[i] == 0:
			continue
		var q := PhysicsRayQueryParameters3D.create(g._at[i].origin + Vector3.UP * 0.05, g._at[i].origin - Vector3.UP * 0.03, Layers.WORLD)
		var under := here.any(func(o: int) -> bool: return g._up[o] == 1 and o != i and absf(g._at[o].origin.y + (Goods.KINDS[g._what[o]][4] as Vector3).y - g._at[i].origin.y) < 0.02 and (g._at[o].origin - g._at[i].origin).slide(Vector3.UP).length() < 0.16)
		ok(under or not s.get_world_3d().direct_space_state.intersect_ray(q).is_empty(), "en dåse hænger i luften ved %s" % g._at[i].origin)
	s.restart()
	await frame(4)
	ok(s._fallen.is_empty() and g.left() == g.count(), "dåserne er der ikke igen, da det begynder forfra")
	fact("tre hårde slag med hammeren: %d dåser af %d" % [gone, here.size()])


## Hard blows with the sledgehammer, and what stands on it comes down with it.
func _table() -> void:
	var s := await _open()
	var globe: Prop = tree.get_nodes_in_group("props").filter(func(p: Prop) -> bool: return p.def.id == &"globe")[0]
	var table: Node3D = null
	for b in s.find_children("*", "StaticBody3D", true, false):
		if b.has_meta(&"whole") and (b.get_meta(&"stuff") as Array)[0] == Defs.Mat.WOOD and absf((b as Node3D).global_position.x + 4.4) < 0.2:
			table = b.get_meta(&"whole")
	if not ok(table != null, "bordet på kontoret kan ikke slås i stykker"):
		return
	var hammer := room.put(&"sledgehammer", Vector3(0, 1.0, 0.5))
	await frame()
	var n := 0
	var at := globe.global_position.y
	while n < 12 and table.visible:
		var e := HitEvent.new()
		e.attacker = s.player
		e.victim = table.get_children().filter(func(c: Node) -> bool: return c is StaticBody3D)[0]
		e.prop = hammer
		e.point = table.global_position
		e.direction = Vector3.FORWARD
		e.impulse_ns = 155.0
		Events.fixed_struck.emit(e)
		n += 1
	await frame(60)
	ok(n >= 2 and n <= 5, "bordet holder til %d slag med forhammeren" % n)
	ok(not is_instance_valid(globe) or globe.global_position.y < at - 0.3, "globussen svæver, hvor bordet var")
	fact("bord: %d slag med forhammeren" % n)


## The shop itself goes too, piece by piece, and every piece of it is taken off the debt, once. What a shelf or a partition held comes
## down, and all of it stands there again when the room begins afresh.
func _pays() -> void:
	var s := await _open()
	var hammer := room.put(&"sledgehammer", Vector3(0, 1.0, 0.5))
	await frame()
	var blows := {}
	for b in s.find_children("*", "StaticBody3D", true, false):
		var whole: Node3D = b.get_meta(&"whole") if b.has_meta(&"whole") else null
		if whole == null or not whole.visible or blows.has((whole.get_meta(&"kr") as PropDef).display_name):
			continue
		var d := whole.get_meta(&"kr") as PropDef
		var box := AABB(whole.global_position, Vector3.ZERO).grow(0.0)
		for c in s.find_children("*", "StaticBody3D", true, false):
			if c.has_meta(&"whole") and c.get_meta(&"whole") == whole:
				box = box.merge((c as Node3D).global_transform * AABB((((c as Node3D).get_child(0) as CollisionShape3D).shape as BoxShape3D).size * -0.5, ((c.get_child(0) as CollisionShape3D).shape as BoxShape3D).size))
		var on_it: Array = tree.get_nodes_in_group("props").filter(func(p: Prop) -> bool: return p.can_grab() and p != hammer and box.grow(-0.02).abs().has_point(p.global_position) and p.global_position.y > 0.4)
		var high := on_it.map(func(p: Prop) -> float: return p.global_position.y)
		var had := s.ledger.left
		var lines := []
		var note := func(what: PropDef, _who: Actor, kr: int, _twice: bool) -> void: lines.append([what.display_name, kr])
		s.ledger.paid.connect(note)
		var n := 0
		while n < 20 and whole.visible:
			var e := HitEvent.new()
			e.attacker = s.player
			e.victim = b
			e.prop = hammer
			e.point = (b as Node3D).global_position
			e.direction = Vector3.FORWARD
			e.impulse_ns = 155.0
			Events.fixed_struck.emit(e)
			n += 1
		s.ledger.paid.disconnect(note)
		blows[d.display_name] = n
		ok(not whole.visible, "%s står endnu efter %d slag med forhammeren" % [d.display_name, n])
		ok(lines.count([d.display_name, d.price_kr]) == 1 and s.ledger.left <= had - d.price_kr, "%s giver %s kr. på gælden (%d -> %d)" % [d.display_name, lines, had, s.ledger.left])
		await frame(70)
		for i in on_it.size():
			ok(not is_instance_valid(on_it[i]) or (on_it[i] as Prop).global_position.y < high[i] - 0.2, "%s: %s svævede, hvor den stod" % [d.display_name, on_it[i].def.id if is_instance_valid(on_it[i]) else &""])
		fact("%s: %d slag, %d kr., %d ting faldt ned" % [d.display_name, n, d.price_kr, on_it.size()])
	ok(blows.size() == 11 and blows.has_all(["Skillevæg", "Bord", "Skab", "Reol", "Papkasse", "Podie", "Glasmontre", "Flaskereol", "Kassebånd", "Rude", "Lysskilt"]), "inventar, der kan smadres: %s" % [blows.keys()])
	var left := s.ledger.left
	s.again()
	await frame(10)
	ok(s.find_children("*", "StaticBody3D", true, false).all(func(b: Node) -> bool: return not b.has_meta(&"whole") or (b.get_meta(&"whole") as Node3D).visible), "noget af butikken mangler, når rummet begynder forfra")
	ok(s.ledger.left == left or s.ledger.left > left and left == 0, "gælden ændrer sig fra %d til %d, når rummet begynder forfra" % [left, s.ledger.left])
