extends TestCase
## T16: the storeroom. Everything is there and stands still, can be reached and seen; the keys of the room do what they say.

const CELL := 0.25
const MAN := 0.26
const DAYLIGHT := 0.5            ## so much of a thing is seen from the camera, at least
const AISLE_M := 2.0
const NOOK_M := 0.8
const OPEN := 0.85               ## of the middle, with what stands there
const AT_HAND_M := 3.0           ## from anywhere in the middle to the nearest thing
const TICK_MS := 8.0
const SIGN_ROOM_M := 0.18         ## so much is left on both sides of what is painted on the floor; over and under it 0.15 of its box is empty
var _free := {}                  ## cells he can walk to from where he starts


func run() -> void:
	for i in 30:
		if mine(i):
			await [_stands, _reached, _aisles, _knocked_off, _waves, _slow, _named, _held_over, _come_in, _fetches, _underfoot, _lured, _nooks, _in_the_door, _stays_in, _lies_there, _between_the_posts, _rings_beside,
				_slow_blows, _head_out, _gets_over_it, _past_the_counter, _next_ones, _comes_back_unseen,
				_heavy_on_a_rack, _heavy_beside_a_rack, _man_against_a_rack, _relieved, _upsets, _held_in_the_door][i].call()


func _open(foe := false) -> Storeroom:
	await close()
	var from := Time.get_ticks_msec()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = foe
	host.add_child(room)
	await frame(3)
	fact("rummet er klar efter %d ms" % (Time.get_ticks_msec() - from))
	return room as Storeroom


func _props() -> Array[Prop]:
	var out: Array[Prop] = []
	out.assign(tree.get_nodes_in_group("props"))
	return out


# --- what stands there -----------------------------------------------------------------------------------------------

func _stands() -> void:
	await _open()
	var listed := FileAccess.get_file_as_string("res://data/objects.csv").strip_edges().split("\n").size() - 1
	var ids := {}
	var at := {}
	for p in _props():
		ids[p.def.id] = true
		at[p] = p.global_position
	ok(ids.size() == listed and _props().size() == listed + StockPlan.MORE.size(), "der er %d ting af %d slags, listen har %d og %d mere" % [_props().size(), ids.size(), listed, StockPlan.MORE.size()])
	for p in _props():
		var other := _inside(p)
		ok(other == null, "%s står inde i %s" % [p.def.id, other])
	await frame(60)
	ok(DebrisBudget.awake_bodies(tree) == 0, "%d ting sover ikke fra begyndelsen" % DebrisBudget.awake_bodies(tree))
	var from := Time.get_ticks_usec()
	await frame(300)
	var ms := (Time.get_ticks_usec() - from) / 300000.0
	ok(ms < TICK_MS, "%.2f ms pr. tick, mens alt sover (højst %.0f)" % [ms, TICK_MS])
	fact("alt sover: %.2f ms pr. tick" % ms)
	for p in _props():
		ok(p.global_position.distance_to(at[p]) < 0.002, "%s flyttede sig %.1f mm af sig selv" % [p.def.id, p.global_position.distance_to(at[p]) * 1000.0])
		p.sleeping = false
	await frame(240)                    # and nudged awake it stays where it was put
	for p in _props():
		ok(p.global_position.distance_to(at[p]) < 0.12, "%s: vækket flyttede den sig %.0f cm" % [p.def.id, p.global_position.distance_to(at[p]) * 100.0])


## What it stands in, more than touching.
func _inside(p: Prop) -> Object:
	var q := PhysicsShapeQueryParameters3D.new()
	q.exclude = [p.get_rid()]
	q.collision_mask = Layers.WORLD | Layers.PROPS
	for c in p.shapes:
		q.shape = c.shape
		q.transform = c.global_transform.translated(Vector3.UP * 0.012)
		for hit in room.get_world_3d().direct_space_state.intersect_shape(q, 4):
			var pairs := room.get_world_3d().direct_space_state.collide_shape(q, 8)
			for i in range(0, pairs.size(), 2):
				if pairs[i].distance_to(pairs[i + 1]) > 0.012:
					return hit["collider"]
	return null


func _at(c: Vector2i) -> Vector3:
	return Vector3(c.x * CELL, 0.0, c.y * CELL)


func _walk() -> void:
	_free.clear()
	var q := PhysicsShapeQueryParameters3D.new()
	var man := CylinderShape3D.new()
	man.radius = MAN
	man.height = 1.6
	q.shape = man
	q.collision_mask = Layers.WORLD | Layers.PROPS
	var next: Array[Vector2i] = [Vector2i.ZERO]
	while not next.is_empty():
		var c := next.pop_back() as Vector2i
		if _free.has(c):
			continue
		q.transform.origin = _at(c) + Vector3.UP * 0.85
		if not room.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty():
			continue
		_free[c] = true
		for d: Vector2i in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
			next.append(c + d)


## The camera as it is when he stands there.
func _eye(at: Vector3) -> Vector3:
	room.camera._kick_t = 1.0
	room.camera.jump_to(at)
	return room.camera.global_position


## On a screen of 16 by 9.
func _on_screen(at: Vector3) -> bool:
	var to := room.camera.global_transform.affine_inverse() * at
	var up := tan(deg_to_rad(room.camera.fov * 0.5)) * -to.z
	return absf(to.y) < up and absf(to.x) < up * 16.0 / 9.0


func _reached() -> void:
	await _open()
	var half := room.extent() * 0.5
	room.camera.set_process(false)
	room.camera.limit = Vector2(half.x - 5.5, half.y - 3.5)
	_walk()
	var p := room.player
	var mouse := HumanInput.new()
	mouse.camera = room.camera
	var beside := PackedStringArray()
	var not_by_stick := PackedStringArray()
	for t in _props():
		var from := Vector3.INF
		var g := (t.global_transform * t.hold_frame().origin).slide(Vector3.UP)
		var spots := _free.keys().filter(func(c: Vector2i) -> bool: return _at(c).distance_to(g) < Player.GRAB_RANGE + 0.6)
		spots.sort_custom(func(a: Vector2i, b: Vector2i) -> bool: return _at(a).distance_squared_to(g) < _at(b).distance_squared_to(g))
		for c: Vector2i in spots:
			p.global_position = _at(c)
			p.intent.aim = (g - p.global_position).normalized()
			if p._best_prop() == t:
				from = _at(c)
				break
		if not ok(from != Vector3.INF, "%s kan ikke tages nogen steder fra" % t.def.id):
			continue
		var eye := _eye(from)
		p.intent.aim = Vector3.BACK
		p.intent.on = mouse._thing(eye, (t.global_transform * t.center_of_mass - eye).normalized())
		if p._best_prop() != t:
			beside.append(t.def.id)
		var off := t.global_transform * t.center_of_mass - from - Vector3.UP * HumanInput.CHEST_M
		var look := (Vector2(off.dot(room.camera.global_basis.x), -off.dot(room.camera.global_basis.y)) / HumanInput.POINTS_M).limit_length(1.0)
		p.intent.aim = Vector3(look.x, 0.0, look.y).normalized()
		p.intent.on = mouse.points_at(from, look)
		if p._best_prop() != t:
			not_by_stick.append(t.def.id)
		p.intent.on = null
		p.global_position = Vector3(0, 0, 40)
		var seen := 0
		var b := t.bounds()
		for i in 27:
			var at := t.global_transform * (b.position + b.size * Vector3(0.1 + 0.4 * (i % 3), 0.1 + 0.4 * (i / 3 % 3), 0.1 + 0.4 * (i / 9)))
			var over := at + (eye - at) * clampf((half.y - 0.05 - at.z) / (eye.z - at.z), 0.0, 1.0)      # nothing is seen of the wall towards the camera but its kerb
			var q := PhysicsRayQueryParameters3D.create(over, at, Layers.WORLD | Layers.PROPS, [t.get_rid()])
			seen += int(_on_screen(at) and over.y > room.kerb() * float(over.z > half.y - 0.1) and room.get_world_3d().direct_space_state.intersect_ray(q).is_empty())
		ok(seen >= 27 * DAYLIGHT, "%s: kameraet ser kun %d af 27 steder på den" % [t.def.id, seen])
	ok(beside.size() <= 2, "med musen på dem tager han noget andet end %s" % beside)        # the pallet lies under the cement
	ok(not_by_stick.size() <= 4, "med højre pind på dem tager han noget andet end %s" % not_by_stick)
	fact("med pinden tager han noget andet end %s" % not_by_stick)
	var hidden := {}
	for c: Vector2i in _free:
		var eye := _eye(_at(c))
		for y: float in [1.0, 1.6]:
			var at := _at(c) + Vector3.UP * y
			var out := at + (eye - at) * clampf((half.y - 0.05 - at.z) / (eye.z - at.z), 0.0, 1.0)      # the wall towards the camera is not seen above its kerb
			var hit := room.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at, out, Layers.WORLD | Layers.PROPS))
			if not hit.is_empty():
				hidden[_at(c)] = hit["collider"]
	ok(hidden.size() <= _free.size() * 0.002, "fra hoften og op dækkes den, der står %s" % str(hidden).left(200))      # behind the fridge, the dummy, the post of the bag
	fact("%d m2 at gå på" % roundi(_free.size() * CELL * CELL))


## Wherever he can stand he is no more than a step from where it is 2 m wide both ways: no narrow way through, only nooks.
func _aisles() -> void:
	await _open()
	_walk()
	var wide := _free.keys().filter(func(c: Vector2i) -> bool: return _width(c, Vector2i.RIGHT) >= AISLE_M and _width(c, Vector2i.DOWN) >= AISLE_M)
	var narrow := _free.keys().filter(func(c: Vector2i) -> bool: return not wide.any(func(w: Vector2i) -> bool: return (_at(w) - _at(c)).length() <= NOOK_M))
	ok(narrow.is_empty(), "%d steder er der under 2 m, fx %s" % [narrow.size(), narrow.slice(0, 6).map(_at)])
	# an open floor to fight on: nothing there that cannot be moved, and most of it free, but wherever he stands something is at hand
	var man := CylinderShape3D.new()
	man.radius = MAN
	man.height = 1.6
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = man
	q.collision_mask = Layers.WORLD
	var free := 0
	var cells := 0
	var worst := 0.0
	for x in range(-16, 13):
		for z in range(-14, 13):
			var at := _at(Vector2i(x, z))
			q.transform.origin = at + Vector3.UP * 0.85
			ok(room.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty(), "midten er spærret for altid ved %s" % at)
			cells += 1
			free += int(_free.has(Vector2i(x, z)))
			worst = maxf(worst, _props().filter(func(p: Prop) -> bool: return p.can_grab()).map(func(p: Prop) -> float: return (p.global_position - at).slide(Vector3.UP).length()).min())
	ok(free >= cells * OPEN, "kun %d af %d steder på midten er fri" % [free, cells])
	ok(worst < AT_HAND_M, "på midten er der op til %.1f m til den nærmeste ting" % worst)
	fact("midten: %d af %d steder er fri, højst %.2f m til en ting" % [free, cells, worst])


func _width(c: Vector2i, way: Vector2i) -> float:
	var out := CELL + MAN * 2.0
	for s: int in [-1, 1]:
		var n := c + way * s
		while _free.has(n) and out < 3.0:
			out += CELL
			n += way * s
	return out


# --- what happens there ----------------------------------------------------------------------------------------------

func _shelf(id: StringName) -> Prop:
	for p in _props():
		if p.def.id == id:
			return p
	return null


## Thrown at the shelf in the canteen: down come cups and cake, and he gets up beside it, not in it.
func _knocked_off() -> void:
	var r := await _open()
	var cake := _shelf(&"fruit_bowl")
	var at := cake.global_position
	var p := r.player
	p.global_position = Vector3(at.x, 0.0, at.z + 4.8)
	p.intent.aim = Vector3.FORWARD
	var o := r.spawn_opponent(Vector3(at.x, 0.0, at.z + 3.7))
	o.passive = true
	o.taken_ns = o.max_ns * 0.62
	await frame(20)
	p.intent.grab = true
	for i in 60:
		await frame()
		if p.held is HeldBody:
			break
	p.intent.grab = false
	await frame(24)
	ok(p.held is HeldBody, "han fik ikke fat i ham")
	o.max_ns = 9000.0                    # so he can get up again
	var stood := {}
	for t in _props():
		if t.global_position.distance_to(at) < 2.0:
			stood[t] = [t.global_position, t.def.display_name]
	await tap("grab")
	await frame(150)
	var fell: Array[String] = []
	var broke: Array[String] = []
	for t: Variant in stood:
		if not is_instance_valid(t):
			broke.append(stood[t][1])
		elif (t as Prop).global_position.distance_to(stood[t][0]) > 0.25:
			fell.append(stood[t][1])
	ok(fell.size() + broke.size() >= 2, "han blev kastet ind i hylden, og kun %s røg ned" % [fell + broke])
	fact("røg ned: %s; gik i stykker: %s" % [", ".join(fell), ", ".join(broke)])
	for i in 600:
		await frame()
		if not o.is_down():
			break
	ok(not o.is_down(), "han kom ikke op igen")
	o.passive = false
	r.player.global_position = Vector3(at.x, 0.0, at.z - 3.0)      # on the other side of the shelf
	var near := INF
	for i in 420:
		await frame()
		near = minf(near, o.global_position.distance_to(r.player.global_position))
	ok(near < 1.9, "han kom ikke rundt om hylden, nærmest %.1f m" % near)


## They come in one after the other, none of them in the one before him, and nobody falls over by himself among the tools.
func _come_in() -> void:
	for at: Vector3 in [Vector3(7.5, 0, -5.0), Vector3(6.2, 0, -5.0), Vector3(3.3, 0, -3.0)]:
		var r := await _open()
		r.rng_seed = 11
		r.waves = 3
		r.next_wave()
		var struck := {}
		var note := func(e: HitEvent) -> void: struck[e.victim] = true
		Events.hit_landed.connect(note)
		var fell := {}
		var known := {}
		var near := INF
		for i in 480:
			r.player.global_position = at
			r.player.taken_ns = 0.0
			await frame()
			var all: Array[Opponent] = []
			all.assign(tree.get_nodes_in_group("opponents"))
			for o in all:
				if not known.has(o):
					known[o] = true
					for a in all:
						near = minf(near, a.global_position.distance_to(o.global_position) if a != o else INF)
				if o.is_down() and not struck.has(o):
					fell[o] = "%s ved %s" % [o.kind.id, o.global_position.snappedf(0.1)]
		Events.hit_landed.disconnect(note)
		ok(known.size() == 4, "spilleren ved %s: der kom %d af 4" % [at, known.size()])
		ok(fell.is_empty(), "spilleren ved %s: faldt af sig selv: %s" % [at, fell.values()])
		ok(near > 0.7, "en kom ind %.2f m fra den foran" % near)


## What they go for they get, from shelves too, and the frightened one does not stay stuck against a wall.
func _fetches() -> void:
	var r := await _open()
	for spec: Array in [[&"cutlery_tray", Vector3(-6.4, 0, -4.4)], [&"weight_plate", Vector3(-2.2, 0, 2.0)], [&"freezer_lid", Vector3(9.6, 0, 0.6)]]:
		var o := r.spawn_opponent(spec[1], &"vagt")
		r.player.global_position = (spec[1] as Vector3) * Vector3(0.6, 0, 0.2)
		await frame(5)
		var t := _shelf(spec[0])
		o.brain.thing = t
		var n := 0
		while n < 300 and is_instance_valid(t) and o.held != t:
			await frame()
			n += 1
		ok(o.held == t, "vagten fik ikke fat i %s" % spec[0])
		o.free()
	for at: Vector3 in [Vector3(1.8, 0, -7.1), Vector3(10.6, 0, -7.1), Vector3(-10.7, 0, 7.1)]:
		var o := r.spawn_opponent(at, &"bange")
		o.brain._wait = 9999                 # he does not call anybody
		r.player.global_position = Vector3.ZERO
		var still := 0
		var longest := 0
		var from := at
		for i in 900:
			await frame()
			still += 1
			if o.global_position.distance_to(from) > 0.3:
				from = o.global_position
				still = 0
			longest = maxi(longest, still)
		ok(longest < 150, "den bange stod fast ved %s i %d ticks" % [from.snappedf(0.1), longest])
		o.free()


## Running and rolling over what lies on the floor he stays on it.
func _underfoot() -> void:
	var r := await _open()
	var p := r.player
	var rng := RandomNumberGenerator.new()
	for t in _props():
		if not t.is_anchored():
			t.freeze = false
			t.sleeping = false
			t.global_position = Vector3(rng.randf_range(-4, 3.5), 0.6, rng.randf_range(-3.5, 3.0))
	await frame(120)
	var up := 0.0
	var low := 0.0
	var high := 0.0
	for i in 4800:
		if i % 40 == 0:
			p.intent.move = Vector3.FORWARD.rotated(Vector3.UP, rng.randf() * TAU) if p.global_position.length() < 3.5 else -p.global_position.slide(Vector3.UP).normalized()
		p.intent.dodge = i % 200 > 196
		await frame()
		up = maxf(up, p.velocity.y)
		low = minf(low, p.global_position.y)
		high = maxf(high, p.global_position.y)
	ok(up < 1.0 and high < 1.0, "han blev skudt op med %.1f m/s, til %.2f m" % [up, high])
	ok(low > -0.02, "han blev trykket %.2f m ned i gulvet" % -low)


## Every thing on the floor of its own zone, and the name of the zone to be read there, not under the slip with the debt.
func _named() -> void:
	var r := await _open()
	r.camera.set_process(false)
	r.camera.limit = r.extent() * 0.5 - Vector2(5.5, 3.5)
	var from := {}
	for l in FileAccess.get_file_as_string(Storeroom.LIST).strip_edges().split("\n").slice(1):
		from[StringName(l.get_slice(";", 0))] = l.get_slice(";", 2)
	var at_home := {}
	for p in _props():
		var b := p.global_transform * p.bounds()
		var its := Rect2(b.position.x, b.position.z, b.size.x, b.size.z)
		if StockPlan.MORE.any(func(m: Array) -> bool: return m[0] == p.def.id):       # one more of it can be somewhere else, but not between two
			ok(StockPlan.ZONES.values().any(func(z: Array) -> bool: return (z[2] as Rect2).grow(0.15).encloses(its)), "%s står mellem afdelingerne" % p.def.id)
			at_home[p.def.id] = at_home.get(p.def.id, false) or (StockPlan.ZONES[from[p.def.id]][2] as Rect2).grow(0.15).encloses(its)
			continue
		ok((StockPlan.ZONES[from[p.def.id]][2] as Rect2).grow(0.15).encloses(its), "%s står uden for %s" % [p.def.id, from[p.def.id]])
	for id: StringName in at_home:
		ok(at_home[id], "ingen %s står i %s" % [id, from[id]])
	for m: MeshInstance3D in r.get_children().filter(func(n: Node) -> bool: return n is MeshInstance3D and (n as MeshInstance3D).get_aabb().size.y >= 3.0):
		ok(m.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_OFF, "ydervæggen ved %s skygger for sig selv og bliver stribet" % m.position)
	var signs := r.get_children().filter(func(n: Node) -> bool: return n is Label3D)
	ok(signs.size() == StockPlan.ZONES.size(), "der er %d skilte" % signs.size())
	for z: Array in StockPlan.ZONES.values():
		var s := signs.filter(func(l: Label3D) -> bool: return l.text == z[0])[0] as Label3D
		var mid: Vector2 = z[2].get_center()
		_eye(Vector3(mid.x, 0.0, mid.y))
		var ends := s.global_transform * s.get_aabb()
		var paint := Rect2(ends.position.x, ends.position.z, ends.size.x, ends.size.z)
		ok((z[2] as Rect2).grow(-SIGN_ROOM_M).encloses(Rect2(paint.position.x, mid.y, paint.size.x, 0.0)), "%s når ud til kanten af sit gulv" % z[0])
		for p in _props():
			var b := p.global_transform * p.bounds()
			ok(b.position.y > 0.05 or not paint.grow_individual(SIGN_ROOM_M, -0.15, SIGN_ROOM_M, -0.15).intersects(Rect2(b.position.x, b.position.z, b.size.x, b.size.z)), "%s står klemt op ad %s" % [p.def.id, z[0]])
		var top := Vector2(INF, INF)
		for i in 8:
			var at := s.global_transform * s.get_aabb().get_endpoint(i)
			ok(_on_screen(at), "%s kan ikke læses, når han står midt i det" % z[0])
			var v := r.camera.global_transform.affine_inverse() * at
			var up := tan(deg_to_rad(r.camera.fov * 0.5)) * -v.z
			top = Vector2(minf(top.x, 1.0 - v.x / up / 16.0 * 9.0), minf(top.y, 1.0 - v.y / up))
		ok(top.x > 0.42 or top.y > 0.37, "gælden ligger over %s" % z[0])            # 400 x 200 of 1920 x 1080
	r.camera.player = null


## A key or a button that is still down when the room starts again: it does so once, and he does nothing he was not asked
## to. What he has paid is still paid when he was knocked out. And thrown at a wall from close by a thing stays in the room.
func _held_over() -> void:
	var r := await _open()
	var tries := {}
	r.player.source = HumanInput.new()
	var was := r.player
	var e := InputEventKey.new()
	e.physical_keycode = KEY_R
	e.pressed = true
	Input.parse_input_event(e)
	Input.flush_buffered_events()
	for i in 40:
		if r.player != was:
			r.player.source = HumanInput.new()
			was = r.player
			tries[was] = true
		await frame()
	e = e.duplicate() as InputEventKey
	e.pressed = false
	Input.parse_input_event(e)
	Input.flush_buffered_events()
	ok(tries.size() == 1, "R holdt nede begyndte forfra %d gange" % tries.size())
	r.player.source = null
	PropBreaker.shatter(_shelf(&"potted_plant"), Vector3.ZERO, r.player)
	var left := r.ledger.left
	r.player.died.emit()
	await frame(3)
	ok(r.ledger.left == left and left < r.ledger.owed and r.player != was, "slået ud: gælden er %d, den var %d" % [r.ledger.left, left])
	PropBreaker.shatter(_shelf(&"potted_plant"), Vector3.ZERO, r.player)
	ok(r.ledger.left == left - PropRegistry.get_def(&"potted_plant").price_kr, "slået ud, og rummet er helt igen: potteplanten gav kun %d kr." % (left - r.ledger.left))
	for id: StringName in [&"baseball_bat", &"stapler", &"umbrella", &"printer", &"ladder", &"mattress"]:
		var p := r.player
		p.global_position = Vector3(3.3, 0.0, StockPlan.BACK + 0.6)
		p.intent.aim = Vector3.FORWARD
		await give(id)
		var t := p.held
		p.global_position = Vector3(3.3, 0.0, StockPlan.BACK + 0.6)
		await frame(20)
		await tap("grab")
		await frame(90)
		ok(p.held == null and (not is_instance_valid(t) or (t.global_transform * t.center_of_mass).z > StockPlan.BACK), "%s kastet tæt på væggen er røget ud gennem den" % id)


func _press(k: Key, ticks := 2) -> void:
	for down: bool in [true, false]:
		var e := InputEventKey.new()
		e.physical_keycode = k
		e.keycode = k
		e.pressed = down
		Input.parse_input_event(e)
		Input.flush_buffered_events()
		await frame(ticks)


## N: one, two, three and then four of them, never more; and four at it do not cost too much.
func _waves() -> void:
	var r := await _open(true)
	ok(r.standing() == 1 and r.opponent.kind.id == OpponentKind.OFFICE, "det begynder ikke med én kontormand")
	for n: int in [1, 2, 3, 4]:
		for g: Opponent in tree.get_nodes_in_group("opponents"):
			g._knocked_out()
		await _press(KEY_N)
		var kinds := {}
		for i in 400:
			await frame()
			r.player.taken_ns = 0.0
			if r.standing() == n:
				break
		for o: Opponent in tree.get_nodes_in_group("opponents"):
			if not o.dead:
				kinds[o.kind.id] = true
		ok(r.standing() == n and kinds.size() == n, "bølge %d: der kom %d af %d slags" % [n, r.standing(), kinds.size()])
	await _press(KEY_N)
	await frame(200)
	ok(r.standing() <= 4, "der er %d på én gang" % r.standing())
	var bot := Bot.new(r, Bot.Style.FASTEST, 3)
	var from := Time.get_ticks_usec()
	var worst := 0
	var ticks := 1800
	var came := {}
	for i in ticks:
		if r.player.source != bot:
			r.player.source = bot
		if r.standing() + r._coming.size() < 4:
			r.next_wave()
			for o: Opponent in tree.get_nodes_in_group("opponents"):
				came[o] = o.kind.id
		var t := Time.get_ticks_usec()
		await frame()
		worst = maxi(worst, Time.get_ticks_usec() - t)
	var ms := (Time.get_ticks_usec() - from) / 1000.0 / ticks
	for k: StringName in Storeroom.WAVES[-1]:
		ok(came.values().count(k) <= came.size() * 0.6, "%d af %d var %s" % [came.values().count(k), came.size(), k])
	ok(ms < TICK_MS, "fire på én gang: %.1f ms pr. tick (højst %.0f)" % [ms, TICK_MS])
	fact("fire på én gang: %.1f ms pr. tick, den værste %.1f, %d slået ud" % [ms, worst / 1000.0, r.total_out])


## T: a quarter of the speed. A press between two ticks still counts, a blow drags for as many ticks as ever, and it is over
## when the room is left.
func _slow() -> void:
	var r := await _open()
	var p := r.player
	p.source = HumanInput.new()
	await _press(KEY_T)
	ok(is_equal_approx(Engine.time_scale, Storeroom.SLOW), "T gjorde det ikke langsomt")
	await frame(3)
	ok(r.hud.slow.visible, "der står ikke, at det går langsomt")
	for down: bool in [true, false]:                 # down and up again before the next tick
		var e := InputEventKey.new()
		e.physical_keycode = KEY_E
		e.pressed = down
		Input.parse_input_event(e)
	Input.flush_buffered_events()
	await frame(3)
	ok(p.runner.active() and p.runner.def.id == &"kick", "et hurtigt tryk i slowmotion blev ikke hørt")
	await frame(60)
	p.source = null
	p.global_position = START
	p.intent.aim = Vector3.FORWARD
	var audio := r.get_children().filter(func(n: Node) -> bool: return n is ImpactAudio)[0] as ImpactAudio
	var o := add_foe(Vector3(0, 0, -1.0))
	await frame(30)
	var played := audio.played
	var slow := await _struck(o)
	ok(audio.played > played, "slaget kunne ikke høres")
	await _press(KEY_T)
	ok(Engine.time_scale == 1.0, "T igen gjorde det ikke hurtigt")
	await frame(60)
	var usual := await _struck(o)
	ok(slow > 0 and slow == usual, "slaget stod stille i %d ticks i slowmotion og ellers i %d" % [slow, usual])
	await _press(KEY_T)
	await close()
	ok(Engine.time_scale == 1.0, "det går stadig langsomt, efter rummet er forladt")


## Ticks they are held still when a jab lands.
func _struck(o: Opponent) -> int:
	var still := [0]
	o.taken_ns = 0.0
	room.player.combo = 0
	watch(func() -> void: still[0] += int(room.player.runner.active() and room.player.runner.frozen()))
	await tap("attack")
	await frame(40)
	unwatch()
	return still[0] if o.taken_ns > 0.0 else -1


# --- what two judges found -------------------------------------------------------------------------------------------

func _put_down(id: StringName, at: Vector3) -> Prop:
	var p := room.put(id, at)
	await frame()
	p.come_loose()
	p.sleeping = false
	return p


## Something they want lies behind a low wall, on a shelf, where nobody gets to it: they go round to it or leave it, and
## nobody stands there pushing.
func _lured() -> void:
	for spec: Array in [
			["bag den lave mur i tekøkkenet", &"trophy", Vector3(-9.0, 0.1, -3.2), Vector3(-9.0, 0, -0.8), true],
			["på hylden i kontoret", &"trophy", Vector3(-6.7, 1.5, -7.2), Vector3(-7.0, 0, -4.4), true],
			["på den anden side af reolen", &"baguette", Vector3(-1.3, 0.1, 5.2), Vector3(-1.3, 0, 2.6), true],
			["øverst på palleholderen", &"trophy", Vector3(-10.4, 2.6, 1.4), Vector3(-8.4, 0, 1.4), false]]:
		var r := await _open()
		r.player.global_position = Vector3(3.0, 0, 0)
		var on := r.put(&"bookshelf", Vector3(-10.4, 1.4, 1.4)) if not spec[4] else null
		if on:
			on.freeze = true
		var t := await _put_down(spec[1], spec[2])
		t.freeze = not spec[4]
		var o := r.spawn_opponent(spec[3])
		await frame(20)
		var goes := o.tempt(t)
		var there := false
		var after := 0
		while after < 720 and o.bait != null:
			await frame()
			r.player.taken_ns = 0.0
			there = there or o._bait_s < Opponent.BAIT_S
			after += 1
		ok(after < 720, "%s: han var stadig efter den efter 12 s, ved %s" % [spec[0], o.global_position.snappedf(0.1)])
		ok(there == spec[4] and goes == spec[4], "%s: %s" % [spec[0], "han kom ikke hen til den, den er ved %s" % t.global_position.snappedf(0.1) if spec[4] else "han lod sig lokke af noget, han ikke kan nå"])


## Where all of them stood and pushed for as long as it lasted: by the fridge, and behind the low wall among the furniture.
func _nooks() -> void:
	for spec: Array in [[Vector3(-10.6, 0, -3.2), &"fridge_cheese", Vector3(-9.6, 0.1, -2.0)], [Vector3(3.4, 0, 4.6), &"dummy_tv_screen", Vector3(4.6, 0.1, 5.0)]]:
		var r := await _open()
		var p := r.player
		p.global_position = spec[0]
		r.wave([&"vagt", &"kontormand", &"lagermand"] as Array[StringName])
		var hits := [0]
		var note := func(e: HitEvent) -> void: hits[0] += int(e.victim is Player)
		Events.hit_landed.connect(note)
		for i in 1800:
			await frame()
			p.taken_ns = 0.0
			if p.doing == Player.Do.FREE and p.global_position.distance_to(spec[0]) > 0.3:
				p.global_position = spec[0]
			if i == 240:
				var t := await _put_down(spec[1], spec[2])
				await frame(20)
				for o: Opponent in tree.get_nodes_in_group("opponents"):
					o.tempt(t)
		Events.hit_landed.disconnect(note)
		ok(hits[0] >= 5, "ved %s blev han kun ramt %d gange på 30 s" % [spec[0], hits[0]])
		fact("ved %s: ramt %d gange på 30 s" % [spec[0], hits[0]])


## He stands in the doorway, or walks into it just then: the next one does not come in on top of him, but he does come in.
func _in_the_door() -> void:
	for off: Vector3 in [Vector3.ZERO, Vector3(0.25, 0, 0.1), Vector3(0, 0, -0.2)]:
		var r := await _open()
		var p := r.player
		p.global_position = r.door() + off
		await frame(20)
		r.wave([&"vagt"] as Array[StringName])
		var was := p.global_position
		var jumped := 0.0
		var near := INF
		var came := -1
		for i in 240:
			await frame()
			jumped = maxf(jumped, p.global_position.distance_to(was))
			was = p.global_position
			if came < 0 and r.standing() > 0:
				came = i
				near = (tree.get_first_node_in_group("opponents") as Opponent).global_position.distance_to(p.global_position)
			if came >= 0 and i > came + 20:
				break
		ok(came >= 0, "der kom ingen ind, mens han stod i døren")
		ok(came < 0 or near > 0.6, "den næste kom ind %.2f m fra ham" % near)
		ok(jumped < 0.12, "han blev flyttet %.2f m på et øjeblik" % jumped)


## Whatever keeps the doorway from getting empty, the next one is in within a few seconds, and not inside whoever stands there.
func _held_in_the_door() -> void:
	for what: String in ["klemt mod radiatoren", "går hele tiden tilbage i døren", "bag et køleskab", "en modstander bliver stående", "en modstander rejser sig", "både han og en modstander"]:
		var r := await _open()
		var p := r.player
		p.global_position = r.door()
		var there: Opponent = null
		match what:
			"klemt mod radiatoren":           # where it was seen: FISTS, seed 17
				var t := _shelf(&"radiator")
				t.come_loose()
				t.global_transform = Transform3D(Basis.from_euler(Vector3(51.0, -4.1, -2.9) * PI / 180.0), Vector3(1.866, 0.277, -7.096))
				p.global_position = Vector3(2.44, 0.0, -7.09)
			"bag et køleskab":
				await _put_down(&"fridge", r.door() + Vector3(0, 0.05, 0.75))
			"en modstander bliver stående", "en modstander rejser sig":
				p.global_position = Vector3(0, 0, 3)
				there = r.spawn_opponent(r.door(), &"kontormand")
			"både han og en modstander":
				there = r.spawn_opponent(r.door() + Vector3(0.7, 0, 0), &"kontormand")
		if there:
			there.passive = true
			await frame(20)
		if what == "en modstander rejser sig":
			there._go_down()
			there.ragdoll.release("limp")
			for i in 600:
				await frame()
				if there.doing == Opponent.Do.RISING:
					break
			ok(there.doing == Opponent.Do.RISING, "han rejste sig ikke")
		r.wave([&"vagt"] as Array[StringName])
		var had := r.standing()
		var came := -1
		for i in 300:
			if what in ["går hele tiden tilbage i døren", "både han og en modstander"]:
				p.intent.move = (r.door() - p.global_position).slide(Vector3.UP).limit_length(1.0)
			await frame()
			if r.standing() > had:
				came = i
				break
		p.intent.move = Vector3.ZERO
		if not ok(came >= 0, "%s: der kom ingen ind på 5 s" % what):
			continue
		var near: float = (tree.get_nodes_in_group("actors") as Array[Node]).filter(func(a: Actor) -> bool: return a != r.opponent).map(func(a: Actor) -> float:
			return a.global_position.distance_to(r.opponent.global_position)).min()
		ok(near > 0.5, "%s: den næste kom ind %.2f m fra en anden" % [what, near])
		ok(r.opponent.global_position.distance_to(r.door()) < 1.5, "%s: han kom ind %.2f m fra døren" % [what, r.opponent.global_position.distance_to(r.door())])
		fact("%s: den næste kom ind efter %.1f s, %.2f m fra den nærmeste" % [what, came / 60.0, near])


## What is pressed into the floor or a wall in a fight, or thrown up over it, comes back in; and a head too.
func _stays_in() -> void:
	var r := await _open()
	r.player.global_position = Vector3(0, 0, 3)
	var things := {}
	for spec: Array in [[&"crowbar", Vector3(0, -0.26, 0), Vector3.ZERO], [&"frying_pan", Vector3(-1.5, -0.24, 0), Vector3.ZERO],
			[&"chain", Vector3(11.14, 0.5, 2.9), Vector3.ZERO], [&"hand_scanner", Vector3(3.3, 1.2, StockPlan.BACK - 0.14), Vector3.ZERO],
			[&"chain", Vector3(-8.4, 4.6, 0.5), Vector3(-13.5, 1.0, 1.0)]]:
		var t := await _put_down(spec[0], spec[1])
		t.linear_velocity = spec[2]
		things[t] = "%s ved %s" % [spec[0], spec[1]]
	await frame(120)
	for t: Variant in things:
		if not ok(is_instance_valid(t), "%s er væk" % things[t]):
			continue
		var at := (t as Prop).global_transform * (t as Prop).center_of_mass
		ok(at.y > -0.03 and absf(at.x) < 11.02 and absf(at.z) < 7.52, "%s røg ud af rummet, til %s" % [things[t], at.snappedf(0.1)])
	var o := r.spawn_opponent(Vector3(3.0, 0, -6.6), &"vagt")
	o.passive = true
	await frame(20)
	o._knocked_out()
	o._go_down()
	o.ragdoll.release("die")
	await frame(90)
	var head := o.ragdoll.bones["Head"] as PhysicalBone3D
	var back := Vector3(head.global_position.x, 0.4, StockPlan.BACK - 0.25) - head.global_position
	for b: String in ["Head", "UpperChest", "LeftUpperArm", "RightUpperArm"]:
		(o.ragdoll.bones[b] as Node3D).global_position += back
	var out := 0
	for i in 180:
		await frame()
		out += int(head.global_position.z < StockPlan.BACK)
	ok(out < 60, "hovedet sad i bagvæggen i %d ticks" % out)


## Knocked out behind a shelf, a counter or the freezer: the most of him is seen from the camera, and he has no colour left.
func _lies_there() -> void:
	var r := await _open()
	r.player.global_position = Vector3(0, 0, 3)
	var eye := Vector3(0.0, sin(deg_to_rad(CameraRig.PITCH)), cos(deg_to_rad(CameraRig.PITCH)))
	for three: Array in [[[&"vagt", Vector3(7.4, 0, -3.0)], [&"kontormand", Vector3(8.6, 0, -3.0)], [&"lagermand", Vector3(10.0, 0, -3.0)]],
			[[&"bange", Vector3(5.8, 0, -3.0)], [&"kontormand", Vector3(-7.0, 0, -3.8)], [&"vagt", Vector3(-1.4, 0, 3.1)]]]:
		var out: Array[Opponent] = []
		for spec: Array in three:
			var o := r.spawn_opponent(spec[1], spec[0])
			o.passive = true
			out.append(o)
		await frame(20)
		for o in out:
			o.taken_ns = o.max_ns
			hit(o, r.player, 90.0, Vector3.BACK)          # against the back of it
		await frame(240)
		for o in out:
			ok(o.dead, "%s blev ikke slået ud" % o.kind.id)
			for n: String in ["UpperChest", "Hips", "LeftLowerLeg", "RightLowerLeg"]:
				var at := (o.ragdoll.bones[n] as Node3D).global_position
				ok(r.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at, at + eye * 3.0, Layers.WORLD)).is_empty(), "%s er slået ud ved %s, men %s er skjult, så han ligner en, der står" % [o.kind.id, o.hips().snappedf(0.1), n])
			var most := 0.0
			var light := 0.0
			for n in o.body.skeleton.find_children("*", "MeshInstance3D", true, false):
				var m := (n as MeshInstance3D).get_active_material(0) as StandardMaterial3D
				if m and (n as MeshInstance3D).is_visible_in_tree():
					var c := m.albedo_color
					most = maxf(most, maxf(c.r, maxf(c.g, c.b)) - minf(c.r, minf(c.g, c.b)))
					light = maxf(light, c.get_luminance())
			ok(most < 0.12, "%s er slået ud, men har stadig farve (%.2f)" % [o.kind.id, most])
			ok(light < 0.35, "%s er slået ud og lige så lys som en, der kun er svækket (%.2f)" % [o.kind.id, light])


## What is shoved along a shelf comes to stand against its posts, not in them.
func _between_the_posts() -> void:
	var r := await _open()
	var q := PhysicsShapeQueryParameters3D.new()
	var post := BoxShape3D.new()
	post.size = Vector3(0.05, 1.1, 0.04)
	q.shape = post
	q.collision_mask = Layers.PROPS
	for way: float in [-1.0, 1.0]:
		for id: StringName in [&"egg_tray", &"baguette", &"canned_food", &"wine_bottle", &"plate_stack", &"cutlery_tray", &"fruit_bowl", &"soda_maker", &"yoga_mat", &"serving_tray"]:
			var p := _shelf(id)
			for i in 40:
				if is_instance_valid(p):
					p.sleeping = false
					p.apply_central_force(Vector3(way * 12.0, 0, 0) * p.mass)
				await frame()
		await frame(40)
		for rack in r.racks:
			for x: float in [rack.position.x, rack.end.x]:
				for z: float in [rack.position.y + 0.03, rack.end.y - 0.03]:
					q.transform.origin = Vector3(x, 0.6, z)
					for h in r.get_world_3d().direct_space_state.intersect_shape(q, 4):
						ok(false, "%s sidder i reolens stolpe ved %s" % [(h["collider"] as Prop).def.id, q.transform.origin.snappedf(0.1)])


## He rings from beside the stepladder and whatever else stands in the corner, not from inside it.
func _rings_beside() -> void:
	for at: Vector3 in [Vector3(10.4, 0, -6.4), Vector3(-10.4, 0, -6.6)]:
		var r := await _open()
		r.player.global_position = at.lerp(Vector3.ZERO, 0.36)
		var o := r.spawn_opponent(at, &"bange")
		(o.brain as TimidBrain)._wait = 0
		var q := PhysicsShapeQueryParameters3D.new()
		var trunk := CapsuleShape3D.new()
		trunk.radius = 0.22
		trunk.height = 1.4
		q.shape = trunk
		q.collision_mask = Layers.PROPS | Layers.WORLD
		var called := 0
		for i in 600:
			await frame()
			if o.brain.calling():
				called += 1
				q.transform.origin = o.global_position + Vector3.UP * 1.0
				var on := r.get_world_3d().direct_space_state.intersect_shape(q, 1)
				if not ok(on.is_empty(), "den bange ringer, mens han står inde i %s ved %s" % [on[0]["collider"] if on else null, o.global_position.snappedf(0.1)]):
					break
		ok(called > 60, "den bange kom ikke til at ringe fra hjørnet ved %s (%d ticks)" % [at, called])


## In slow motion everything takes four times as long on the clock: a blow, a kick, a roll, a throw and what the other one
## does, and not only what falls. And everything gets just as far. One picture is one sixtieth of a second here.
func _slow_blows() -> void:
	var r := await _open()
	var took := {}
	for speed: String in ["fuld fart", "slowmotion"]:
		for what: String in ["attack", "kick", "dodge", "modstanderens slag", "fald"]:
			var p := r.player
			p.taken_ns = 0.0
			p.combo = 0
			p.global_position = START
			p.intent.aim = Vector3.FORWARD
			var o := add_foe(Vector3(0, 0, -1.0)) if what in ["attack", "kick", "modstanderens slag"] else null
			var t := await _put_down(&"weight_plate", Vector3(2.0, 2.0, 0)) if what == "fald" else null
			if t:
				t.freeze = true
			await frame(30)
			if speed == "slowmotion":
				await _press(KEY_T)
			var at := p.global_position
			var from := Engine.get_process_frames()
			if what == "fald":
				t.freeze = false
				while t.global_position.y > 0.3:
					await frame()
			elif what == "modstanderens slag":
				o._begin(AttackLib.get_attack(&"foe_swing"))
				from = Engine.get_process_frames()
				while o.runner.active():
					await frame()
			else:
				p.intent.set(what, true)
				await frame(3)
				p.intent.set(what, false)
				while p.doing != Player.Do.FREE:
					await frame()
			took.get_or_add(what, []).append(Engine.get_process_frames() - from)
			if what == "dodge":
				took.get_or_add("rul i cm", []).append(roundi(p.global_position.distance_to(at) * 100.0))
			if speed == "slowmotion":
				await _press(KEY_T)
			for n: Node in [o, t]:
				if n:
					n.queue_free()
			await frame(20)
	for what: String in took:
		var times: float = took[what][1] / float(took[what][0])
		var want := 1.0 if what == "rul i cm" else 4.0
		ok(absf(times - want) < want * 0.1, "%s: %.2f gange så meget i slowmotion, skal være %.0f" % [what, times, want])
	fact("billeder ved fuld fart og i slowmotion: %s" % took)


## Whatever he does and whatever is done to him right up against a wall or a rack, his head and his chest stay in front of it.
func _head_out() -> void:
	var r := await _open()
	var in_it := {}
	for spot: Array in [["bagvæggen", Vector3(3.3, 0, -7.2)], ["højre væg", Vector3(10.7, 0, 3.2)], ["reolen i BYGGEMARKED", Vector3(6.4, 0, -6.7)], ["reolen i KONTOR", Vector3(-7.0, 0, -6.7)]]:
		var to := Vector3.RIGHT if spot[0] == "højre væg" else Vector3.FORWARD
		for what: String in ["slag", "hårdt slag", "spark", "rul", "tager", "glider", "snubler", "slås forfra", "slås bagfra", "slås ud forfra", "slås ud bagfra"]:
			var p := r.player
			p.source = null
			p.intent.clear()
			p.taken_ns = 0.0
			for t in _props():             # his own blows bring things down there, and he is not to be put on top of them
				if t.state == Defs.PropState.LOOSE and t.nearest(spot[1]).distance_to(spot[1]) < 0.8 and not r.racks.any(func(k: Rect2) -> bool: return k.has_point(Vector2(t.global_position.x, t.global_position.z))):
					t.queue_free()
			p.global_position = spot[1]
			p.intent.aim = -to if "forfra" in what else to
			p.yaw = atan2(p.intent.aim.x, p.intent.aim.z)
			p.rotation.y = p.yaw
			p.body.snap()
			await frame(12)
			var worst := [0]
			watch(func() -> void:
				if is_instance_valid(p) and (_walled(p.head() * Actor.TEMPLE) or _walled(p.body.bone_world(&"UpperChest").origin)):
					worst[0] += 1)
			match what:
				"slag": await tap("attack")
				"hårdt slag": await tap("attack", 60)
				"spark": await tap("kick")
				"tager": await tap("grab")
				"rul":
					p.intent.move = to
					await tap("dodge")
				"glider": p.slip(to * 4.0)
				"snubler": p.trip(to * 4.0)
				_:
					p.taken_ns = p.max_ns if "ud" in what else 0.0
					hit(p, null, 85.0, to, &"Head")
			await frame(50)
			unwatch()
			if worst[0] > 0:
				in_it["%s ved %s" % [what, spot[0]]] = worst[0]
			if p.dead:
				p.died.emit()
				await frame(4)
			else:
				await frame(30)
				p.drop_item()
	ok(in_it.is_empty(), "hoved eller bryst er inde i det (ticks): %s" % str(in_it).left(400))
	fact("hoved eller bryst inde i en væg eller reol: %s" % in_it)


## Behind an outer wall, or in between the shelves of a rack.
func _walled(at: Vector3) -> bool:
	var half := room.extent() * 0.5
	if absf(at.x) > half.x or absf(at.z) > half.y:
		return true
	for i in StockPlan.RACKS.size():
		if (room as Storeroom).racks[i].has_point(Vector2(at.x, at.z)) and at.y < StockPlan.RACKS[i][2][-1][0]:
			return true
	return false


## How much he has had is seen on him, from picture to picture and from afar; and left in peace he gets over it.
func _gets_over_it() -> void:
	var r := await _open()
	var p := r.player
	p.source = null
	var dull: Array[float] = []
	var bent: Array[float] = []
	var first := _colour(p.body)
	for share: float in [0.0, 0.25, 0.5, 0.75, 0.95]:
		p.taken_ns = p.max_ns * share
		await frame(50)
		var c := _colour(p.body)
		dull.append(Vector3(c.r - first.r, c.g - first.g, c.b - first.b).length())
		bent.append(rad_to_deg((p.bone_now(&"Head").origin - p.bone_now(&"Hips").origin).angle_to(Vector3.UP)))
	fact("farven er flyttet %s og han hænger %s grader ved 0, 25, 50, 75 og 95 %%" % [dull, bent])
	for i in range(1, dull.size()):
		ok(dull[i] > dull[i - 1] + 0.05, "han ser ikke mere medtaget ud efter %d %% end efter %d %%" % [[0, 25, 50, 75, 95][i], [0, 25, 50, 75, 95][i - 1]])
	ok(bent[4] > bent[0] + 8.0, "han står lige så rank et slag fra at gå ned (%.0f grader) som frisk (%.0f)" % [bent[4], bent[0]])
	p.taken_ns = 0.0
	await frame(4)
	hit(p, null, 60.0, Vector3.FORWARD, &"UpperChest")
	await frame(120)
	var had := p.taken_ns
	ok(had > 30.0, "slaget kostede ham ikke noget (%.0f)" % had)
	p.taken_ns = 210.0
	await frame(180)
	ok(p.taken_ns >= 209.0, "han kommer sig, mens han stadig bliver slået på (%.0f)" % p.taken_ns)
	await frame(40 * 60)
	ok(p.taken_ns == 0.0, "efter 40 s i ro har han stadig %.0f af %.0f i kroppen" % [p.taken_ns, p.max_ns])
	var c := _colour(p.body)
	ok(Vector3(c.r - first.r, c.g - first.g, c.b - first.b).length() < 0.02, "han har ikke fået sin farve igen")


## What most of him is painted.
func _colour(b: ActorBody) -> Color:
	for n in b.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		for i in mi.get_surface_override_material_count():
			var m := mi.get_active_material(i) as BaseMaterial3D
			if not m.resource_name.contains("Joint"):
				return m.albedo_color
	return Color.BLACK




## On his way to a thing, or to him, he does not walk into something and stay there: here with the wall and the counter
## between him and it, and out of the corners where two or three got in each other's way.
func _past_the_counter() -> void:
	var r := await _open()
	r.player.source = null
	var walk := {}
	for way: Array in [[&"lagermand", Vector3(5.0, 0, -1.95), &"traffic_cone", Vector3(3.2, 0, 1.1)], [&"lagermand", Vector3(4.6, 0, -2.4), &"traffic_cone", Vector3(3.2, 0, 1.1)],
			[&"vagt", Vector3(-6.6, 0, -6.4), &"", Vector3(1.6, 0, -2.8)], [&"lagermand", Vector3(-5.0, 0, -5.4), &"", Vector3(3.6, 0, -0.4)],
			[&"lagermand", Vector3(3.0, 0, -1.4), &"", Vector3(-6.2, 0, 6.0)], [&"kontormand", Vector3(7.9, 0, -1.3), &"", Vector3(3.0, 0, 1.0)]]:
		r.restart()
		await frame(4)
		var p := r.player
		p.source = null
		p.global_position = way[3]
		var o := r.spawn_opponent(way[1], way[0])
		o._last_seen = p.global_position
		await frame(2)
		if way[2] != &"":
			for t in _props():
				if t.def.id == way[2]:
					o.brain.thing = t
			ok(o.brain.thing != null, "%s findes ikke" % way[2])
		var still := 0
		var worst := 0
		for i in 700:
			await frame()
			p.taken_ns = 0.0
			var pushes: bool = o.doing == Opponent.Do.FIGHT and o._flat.length() > 0.4 and o.get_real_velocity().length() < 0.12
			still = still + 1 if pushes else 0
			worst = maxi(worst, still)
		walk["%s fra %s" % [way[0], (way[1] as Vector3).snappedf(0.1)]] = worst
		ok(worst < 60, "%s ved %s går på stedet i %d ticks" % [way[0], way[1], worst])
	fact("går på stedet (ticks): %s" % walk)




## When all of a wave are out, as many more come on their own. And whoever starts again keeps what he has paid.
func _next_ones() -> void:
	var r := await _open(true)
	r.player.source = null
	for n: int in [1, 2]:
		await _press(KEY_N)
		for i in 400:
			await frame()
			r.player.taken_ns = 0.0
			if r.standing() >= n and r._coming.is_empty():
				break
		var had := Storeroom.WAVES[r.waves - 1].size()
		ok(r.standing() >= had, "bølge %d: der kom %d" % [n, r.standing()])
		for o: Opponent in tree.get_nodes_in_group("opponents"):
			o.passive = true
			o._knocked_out()
		ok(r.standing() == 0, "de blev ikke slået ud")
		var empty := 0
		for i in 900:
			await frame()
			r.player.taken_ns = 0.0
			empty += int(r.standing() == 0)
			if r.standing() == had and r._coming.is_empty():
				break
		ok(r.standing() == had, "en bølge på %d blev slået ud, og 15 s efter er der kommet %d" % [had, r.standing()])
		ok(empty < 360, "rummet var tomt i %.1f s" % (empty / 60.0))
		fact("%d slået ud: rummet tomt i %.1f s" % [had, empty / 60.0])
	PropBreaker.shatter(_shelf(&"potted_plant"), Vector3.ZERO, r.player)
	var left := r.ledger.left
	var was := r.player
	ok(left < r.ledger.owed, "krukken gav ikke noget")
	r.player.source = HumanInput.new()
	await _press(KEY_R, 4)
	ok(r.player != was, "R begyndte ikke forfra")
	ok(r.ledger.left == left, "ét tryk på R, og gælden gik fra %d til %d" % [left, r.ledger.left])


## One at a time, the next one does not wait for a beaten man who lies over there, or hangs in the player's arms; but he does
## for one the player has right in front of him, and they are never more than two.
func _relieved() -> void:
	for how: String in ["foran ham", "langt væk", "i armene"]:
		var r := await _open(true)
		var o := r.opponent
		o.passive = true
		r.player.global_position = Vector3(-2.0, 0.0, 1.0)
		r.player.intent.aim = Vector3.RIGHT
		o.global_position = r.player.global_position + Vector3.RIGHT * (Storeroom.AWAY_M + 0.6 if how == "langt væk" else 1.1)
		await frame(60)
		ok(r.standing() == 1, "han var frisk, og der kom en til")
		o.taken_ns = o.max_ns * (Opponent.WEAK + 0.05)
		r.player.intent.grab = how == "i armene"
		var most := 1
		var came := -1
		for i in 400:
			await frame()
			r.player.taken_ns = 0.0
			most = maxi(most, r.standing())
			if came < 0 and r.standing() > 1:
				came = i
		if how == "foran ham":
			ok(came < 0, "han stod lige ved ham, og den næste kom alligevel efter %d ticks" % came)
		else:
			ok(came >= 0 and came < 90, "%s: den næste kom efter %d ticks" % [how, came])
			ok(most == 2, "%s: der var %d på én gang" % [how, most])
			fact("%s: den næste kom efter %d ticks" % [how, came])


## What has been gone for four minutes is there again when he looks that way next, not before his eyes.
func _comes_back_unseen() -> void:
	var r := await _open()
	var p := r.player
	p.source = null
	var home := Vector3.ZERO
	for t in _props():
		if t.def.id == &"traffic_cone":
			home = (t.get_meta(&"home") as Array)[1]
			t.set_state(Defs.PropState.BROKEN)
			Events.prop_broken.emit(t, null)
			t.queue_free()
	r.camera.limit = r.extent() * 0.5 - Vector2(5.5, 3.5)
	p.global_position = home + Vector3(-1.5, 0, 0.8)
	r.camera.jump_to(p.global_position)
	await frame(3)
	ok(r._refill.size() == 1, "kegle: %d venter på at komme igen" % r._refill.size())
	r._refill[0][0] = 0.1
	await frame(300)
	ok(not _props().any(func(t: Prop) -> bool: return t.def.id == &"traffic_cone"), "keglen kom igen lige for øjnene af ham")
	p.global_position = Vector3(-8, 0, 5)
	r.camera.jump_to(p.global_position)
	await frame(30)
	ok(_props().any(func(t: Prop) -> bool: return t.def.id == &"traffic_cone"), "han er i den anden ende, og keglen er der stadig ikke")


const IN_RACK_M := 0.03

## How deep the thing in his hands is in a rack.
func _in_a_rack() -> float:
	var p := room.player
	if p.held == null:
		return 0.0
	var deep := 0.0
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.CASE
	for c in p.held.shapes:
		q.shape = c.shape
		q.transform = p.body.prop_world * c.transform
		var touch := room.get_world_3d().direct_space_state.collide_shape(q, 8)
		for i in range(0, touch.size(), 2):
			deep = maxf(deep, touch[i].distance_to(touch[i + 1]))
	return deep


func _with_the_bar(at: Vector3, towards: Vector3) -> void:
	var p := room.player
	p.global_position = at
	p.intent.aim = (towards - at).slide(Vector3.UP).normalized()
	p.yaw = atan2(p.intent.aim.x, p.intent.aim.z)
	p.rotation.y = p.yaw
	p.body.snap()
	for q in _props():
		if q.def.id == &"barbell":
			q.come_loose()
			p._hold(q)
	await frame(30)


## The heaviest thing against a rack stops there and is thrown back, the rack gives, and he does not stand with it in the shelves. It
## takes him along: he steps back with both feet, and at no time does he stand and hold it still.
func _heavy_on_a_rack() -> void:
	var s := await _open()
	var r: Rect2 = s.racks.filter(func(b: Rect2) -> bool: return b.has_point(Vector2(8.0, -1.8)))[0]
	var frame_of := s._frames[s.racks.find(r)]
	await _with_the_bar(Vector3(8.0, 0, -0.75), Vector3(8.0, 0, -1.8))
	var p := room.player
	ok(_in_a_rack() < IN_RACK_M, "han står med vægtstangen %.0f cm inde i reolen" % (_in_a_rack() * 100.0))
	var stood := _props().filter(func(t: Prop) -> bool: return t.state == Defs.PropState.LOOSE and r.has_point(Vector2(t.global_position.x, t.global_position.z)))
	var struck := []                      # where the blow was, and which way it went
	Events.rack_struck.connect(func(_who: Node3D, at: Vector3, push: Vector3) -> void: struck.append_array([at, push]), CONNECT_ONE_SHOT)
	var left := {}                        # thing -> [how far along the shelves from the blow it stood, when it went, which way]
	var clock := [0]
	var from := {}
	for t: Prop in stood:
		from[t] = t.global_position
	var seen_at := {"deep": 0.0, "lean": 0.0, "far": 0.0, "was": 0.0, "after": 0.0, "still": 0, "most": 0, "at": Vector3.ZERO, "feet": [Vector3.ZERO, Vector3.ZERO]}
	watch(func() -> void:
		clock[0] += 1
		for t: Variant in from.keys():
			if is_instance_valid(t) and not left.has(t) and not r.has_point(Vector2(t.global_position.x, t.global_position.z)):
				left[t] = [absf(from[t].x - struck[0].x), clock[0], signf(t.global_position.z - r.get_center().y)]
			elif is_instance_valid(t) and not left.has(t) and t.state == Defs.PropState.BROKEN:
				left[t] = [absf(from[t].x - struck[0].x), clock[0], signf(struck[1].z)]      # burst where the bar met it, and its bits go along
		seen_at["deep"] = maxf(seen_at["deep"], _in_a_rack())
		seen_at["lean"] = maxf(seen_at["lean"], rad_to_deg(frame_of.basis.get_rotation_quaternion().get_angle()))
		if p.runner.active() and p.runner.recovery_tick() == 1:
			seen_at["was"] = p.body.action_time
		elif p.runner.active() and p.runner.recovery_tick() > 1:
			seen_at["after"] = p.body.action_time
		if p.runner.active() and p.runner.at_contact():
			seen_at["feet"] = p.body.planter.feet.map(func(f: FootPlanter.Foot) -> Vector3: return f.actual)
		if p.runner.active() and p.runner.recovery_tick() > 0:
			seen_at["still"] = int(seen_at["still"]) + 1 if p.body.prop_world.origin.distance_to(seen_at["at"]) < 0.004 else 0
			seen_at["most"] = maxi(seen_at["most"], seen_at["still"])
		seen_at["at"] = p.body.prop_world.origin)
	await hard()
	await frame(110)
	unwatch()
	fact("vægtstang mod reol: %.1f cm inde i den, den vipper %.1f grader" % [seen_at["deep"] * 100.0, seen_at["lean"]])
	ok(seen_at["deep"] < IN_RACK_M, "vægtstangen går %.0f cm ind i reolen" % (seen_at["deep"] * 100.0))
	ok(seen_at["lean"] > 1.5, "reolen vipper kun %.1f grader af den" % seen_at["lean"])
	ok(seen_at["after"] < seen_at["was"], "vægtstangen svinger videre, som om reolen ikke var der")
	ok(frame_of.basis.is_equal_approx(Basis.IDENTITY), "reolen står skævt bagefter")
	# the rack answers where it was struck: what the bar met goes along with it, the next ones come down in front one after the other,
	# and the far end stays
	var over: Array = left.values().filter(func(l: Array) -> bool: return l[2] == signf(struck[1].z))
	var down: Array = left.values().filter(func(l: Array) -> bool: return l[2] != signf(struck[1].z))
	fact("vægtstang mod reol: %d af %d ting ryger med slaget, %d falder ned foran" % [over.size(), from.size(), down.size()])
	ok(struck[1].x < -1.0, "svinget går mod venstre, men slaget regnes lige frem")
	ok(over.size() >= 2 and over.all(func(l: Array) -> bool: return l[0] < 0.6), "det, stangen rammer, ryger ikke med slaget: %s" % [over])
	ok(over.size() + down.size() < from.size() - 1, "et slag i den ene ende tømmer hele reolen")
	for l: Array in left.values():
		for m: Array in left.values():
			ok(m[0] < l[0] + 0.25 or m[1] > l[1], "det fjerneste falder ikke senere end det nærmeste: %s og %s" % [l, m])
	ok(seen_at["most"] <= 3, "han holder vægtstangen stille i %d ticks efter reolen" % seen_at["most"])
	for i in 2:
		var back := (p.body.planter.feet[i].actual - (seen_at["feet"][i] as Vector3)).z
		ok(back > 0.1, "reolen flytter kun hans %s fod %.0f cm tilbage" % [["venstre", "højre"][i], back * 100.0])


## With a rack beside him he makes room for the swing, and gets the one he was after all the same.
func _heavy_beside_a_rack() -> void:
	await _open()
	var o := room.spawn_opponent(Vector3(0.45, 0, 4.7))
	o.passive = true
	await _with_the_bar(Vector3(-1.0, 0, 5.2), o.global_position)
	var deep := [0.0]
	watch(func() -> void: deep[0] = maxf(deep[0], _in_a_rack()))
	var had := o.taken_ns
	await hard()
	await frame(110)
	unwatch()
	ok(o.taken_ns > had, "med en reol ved siden af rammer vægtstangen ikke")
	ok(deep[0] < IN_RACK_M, "vægtstangen går %.0f cm ind i reolen ved siden af" % (deep[0] * 100.0))


## A man thrown into the full rack in the office: it empties over him and out on the floor, cartons and all, and the debt feels it.
## When it all begins again the cartons stand there as before.
func _man_against_a_rack() -> void:
	var r := await _open()
	var rack: Rect2 = r.racks[0]
	var cartons: Array = r._cartons[0]
	var stood: Array[int] = []
	for t in _props():
		if t.state == Defs.PropState.LOOSE and rack.has_point(Vector2(t.global_position.x, t.global_position.z)):
			stood.append(t.get_instance_id())
	r.player.global_position = Vector3(-7.0, 0.0, -4.3)
	r.player.intent.aim = Vector3.FORWARD
	var o := r.spawn_opponent(Vector3(-7.0, 0.0, -5.4))
	o.passive = true
	o.taken_ns = o.max_ns * 0.65
	await frame(20)
	r.player.intent.grab = true
	for i in 60:
		await frame()
		if r.player.held is HeldBody:
			break
	r.player.intent.grab = false
	await frame(24)
	ok(r.player.held is HeldBody, "han fik ikke fat i ham")
	ok(stood.all(func(id: int) -> bool: return is_instance_id_valid(id) and rack.has_point(Vector2((instance_from_id(id) as Prop).global_position.x, (instance_from_id(id) as Prop).global_position.z))), "tingene falder ned, før han er kastet")
	await tap("grab")
	await frame(150)
	var off := stood.filter(func(id: int) -> bool:
		var t := instance_from_id(id) as Prop
		return t == null or not rack.has_point(Vector2(t.global_position.x, t.global_position.z)))
	fact("mand i reol: %d af %d ting røg ned, gælden faldt %d kr." % [off.size(), stood.size(), r.ledger.owed - r.ledger.left])
	ok(off.size() >= 6, "kun %d af %d ting røg ned af reolen" % [off.size(), stood.size()])
	ok(cartons.all(func(c: Node3D) -> bool: return not c.visible), "papkasserne blev stående")
	var on_it := range(r.goods.count()).filter(func(i: int) -> bool: return rack.has_point(Vector2(r.goods._at[i].origin.x, r.goods._at[i].origin.z)))
	ok(not cartons.is_empty() or on_it.size() >= 10, "der står hverken kasser eller varer på reolen")
	ok(on_it.all(func(i: int) -> bool: return r.goods._up[i] == 0), "%d varer blev stående" % on_it.filter(func(i: int) -> bool: return r.goods._up[i] == 1).size())
	fact("%d af %d varer røg med" % [on_it.filter(func(i: int) -> bool: return r.goods._up[i] == 0).size(), on_it.size()])
	ok(r.ledger.left < r.ledger.owed, "det kostede ingenting")
	ok(r.player.taken_ns == 0.0, "det faldt ned over spilleren")
	r.restart()
	await frame(3)
	ok(cartons.all(func(c: Node3D) -> bool: return c.visible), "papkasserne kom ikke op på reolen igen")


## Knocked down in the middle of the furniture he takes it with him: a chair rolls off, a bin goes over and empties. Beside it
## he does not touch it.
func _upsets() -> void:
	for spec: Array in [[&"trash_bin", 0.75, true], [&"office_chair", 0.8, true], [&"soda_crate", 0.75, true], [&"trash_bin", -0.9, false]]:
		var r := await _open()
		r.player.global_position = Vector3(-1.0, 0, 1.0)
		var o := r.spawn_opponent(Vector3(-1.0, 0, 0.0), &"kontormand")
		o.passive = true
		var t := await _put_down(spec[0], Vector3(-1.0, 0.05, -(spec[1] as float) if spec[2] else 1.9))
		await frame(20)
		var from := t.global_position
		var spilt := [0]
		var note := func(p: Prop, id: StringName, _at: Vector3) -> void: spilt[0] += int(p == t and id == &"SPILL")
		Events.trait_fired.connect(note)
		o._go_down()
		o.ragdoll.knock(&"UpperChest", Vector3(0, 0, -260), "fall", Vector3(0, 0, -4.5))
		var most := 0.0
		for i in 90:
			await frame()
			if is_instance_valid(t):
				most = maxf(most, (t.global_position - from).slide(Vector3.UP).length())
		Events.trait_fired.disconnect(note)
		if spec[2]:
			ok(most > 0.25, "%s flyttede sig kun %.2f m, da han faldt i den" % [spec[0], most])
			ok(spilt[0] > 0 or not &"SPILL" in t.def.traits, "%s blev ikke tømt, da han faldt i den" % spec[0])
		else:
			ok(most < 0.05 and spilt[0] == 0, "%s flyttede sig %.2f m, da han faldt den anden vej" % [spec[0], most])
		fact("%s: %.2f m, tømt %d gange" % [spec[0], most, spilt[0]])
