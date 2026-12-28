extends TestCase
## T24: the opponents are robots with lights that go out, blue pixels come out of them where they are struck, and what there is for
## trying things out: they can be put on hold, there is a dummy, and a layer that says what a blow did.

const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
const FLYING_MS := 2.0           ## for a room full of pixels in the air, each picture


func run() -> void:
	for i in 14:
		if mine(i):
			await [_lit, _bleeds, _settles, _how_much, _cheap, _on_hold, _dummy, _dummy_and_player, _keys, _in_earnest, _stops_at_the_shop, _flies_into, _hits_again, _dummy_in_the_door][i].call()


func _lights(a: Actor) -> Array[MeshInstance3D]:
	var out: Array[MeshInstance3D] = []
	out.assign(a.body.find_children("*", "MeshInstance3D", true, false).filter(func(n: Node) -> bool: return n.has_meta(&"light")))
	return out


func _shade(mi: MeshInstance3D) -> StandardMaterial3D:
	return mi.get_active_material(0) as StandardMaterial3D


# --- robots ----------------------------------------------------------------------------------------------------------

func _lit() -> void:
	await fresh()
	ok(_lights(room.player).is_empty(), "spilleren er blevet en robot")
	var seen: Array[Color] = []
	for i in KINDS.size():
		var o := room.spawn_opponent(START + Vector3(i * 1.6 - 2.4, 0, -3.0), KINDS[i])
		o.passive = true
		await frame(4)
		var lights := _lights(o)
		ok(lights.size() >= 5, "%s har kun %d lys" % [KINDS[i], lights.size()])
		for mi in lights:
			ok(_shade(mi).albedo_color == o.kind.eyes and _shade(mi).shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED, "%s har et lys i en anden farve eller et, der ikke lyser" % KINDS[i])
		for c in seen:
			ok(Vector3(c.r - o.kind.eyes.r, c.g - o.kind.eyes.g, c.b - o.kind.eyes.b).length() > 0.35, "%s har samme lys som en anden" % KINDS[i])
		seen.append(o.kind.eyes)
		var m := o.kind.main
		ok(maxf(m.r, maxf(m.g, m.b)) > 0.4 and maxf(m.r, maxf(m.g, m.b)) - minf(m.r, minf(m.g, m.b)) > 0.12, "%s er mørk eller grå (%s)" % [KINDS[i], m.to_html(false)])
		o.taken_ns = o.max_ns * 0.7
		await frame(3)
		ok(_lights(o).all(func(l: MeshInstance3D) -> bool: return _shade(l).albedo_color == o.kind.eyes), "%s er kun svækket, og lysene er gået ud" % KINDS[i])
		hit(o, room.player, 9999.0, Vector3.FORWARD)
		await frame(20)
		ok(o.dead and _lights(o).all(func(l: MeshInstance3D) -> bool: return _shade(l).albedo_color.get_luminance() < 0.3), "%s er slået ud og lyser stadig" % KINDS[i])


# --- what is in them -------------------------------------------------------------------------------------------------

func _middle(b: PixelBlood) -> Vector3:
	var sum := Vector3.ZERO
	for i in PixelBlood.MOST:
		if b.left[i] > 0.0:
			sum += b.at[i]
	return sum / maxi(b.count(), 1)


## Out of the place where he was struck, on along the blow, and only out of robots.
func _bleeds() -> void:
	for way: Vector3 in [Vector3.RIGHT, Vector3.LEFT, Vector3.FORWARD]:
		await fresh(Vector3(0, 0, -1.6))
		var b := PixelBlood.of(room)
		var o := room.opponent
		ok(b.count() == 0, "der flyver pixels, før nogen er ramt")
		var head := o.head().origin
		hit(o, room.player, 60.0, way, &"Head")
		await tree.process_frame
		ok(b.count() > 10 and _middle(b).distance_to(head) < 0.4, "%d pixels %.2f m fra hovedet, da det blev ramt" % [b.count(), _middle(b).distance_to(head)])
		await frame(20)
		var gone := (_middle(b) - head).slide(Vector3.UP)
		ok(gone.dot(way) > 0.25 and gone.slide(way).length() < 0.25, "slaget gik mod %s, og pixels fløj mod %s" % [way, gone.snappedf(0.01)])
	await fresh(Vector3(0, 0, -1.6))
	hit(room.player, room.opponent, 60.0, Vector3.BACK, &"Head")
	await frame(3)
	ok(PixelBlood.of(room).count() == 0, "der kom pixels ud af spilleren")


## They come down on the floor and lie there in a grid, stop at a wall, shrink and are gone, and the newest are the ones that are kept.
func _settles() -> void:
	await fresh()
	var b := PixelBlood.of(room)
	PixelBlood.burst(room, START + Vector3(0, 1.4, 0), Vector3.RIGHT, 40, 3)
	ok(b.count() == 43, "der kom %d af 43" % b.count())
	await frame(120)
	var flat := 0
	for i in 43:
		ok(b.lies[i] == 1 and b.at[i].y > 0.0 and b.at[i].y < 0.06, "nr. %d ligger ikke på gulvet (%.2f m)" % [i, b.at[i].y])
		if i < 40:
			var on := b.at[i] / PixelBlood.CELL
			ok(absf(fposmod(on.x, 1.0) - 0.5) < 0.01 and absf(fposmod(on.z, 1.0) - 0.5) < 0.01, "nr. %d ligger ikke i gitteret" % i)
			flat += int(b._size[i].y < 0.02)
	ok(flat > 15 and flat < 40, "%d af 40 ligger flade" % flat)
	b._process(PixelBlood.LIES_S - 6.0)
	ok(b.count() == 43, "de er væk allerede efter %.0f s" % (PixelBlood.LIES_S - 4.0))
	b._process(8.0)
	ok(b.count() == 0 and not b.is_processing(), "der ligger stadig %d efter 22 s, eller der regnes stadig" % b.count())
	# against the back wall, from 0.4 m off it
	var wall := -room.extent().y * 0.5
	PixelBlood.burst(room, Vector3(0, 1.4, wall + 0.4), Vector3.FORWARD, 60)
	await frame(120)
	for i in PixelBlood.MOST:
		if b.left[i] > 0.0:
			ok(b.at[i].z > wall - 0.01, "en pixel gik %.2f m ind i væggen" % (wall - b.at[i].z))
	PixelBlood.burst(room, Vector3(0, 1.4, 0), Vector3.RIGHT, 700)
	ok(b.count() == PixelBlood.MOST, "der er %d på én gang" % b.count())
	room.restart()
	await frame(3)
	ok(b.count() == 0, "de ligger der stadig i et nyt rum")


## In the shop: none of them goes in under a rack, through a cupboard or out through a wall, also along it.
func _stops_at_the_shop() -> void:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(3)
	var s := room as Storeroom
	var b := PixelBlood.of(room)
	var solid: Array = (s.racks + s.blocks).map(func(q: Rect2) -> Rect2: return q.abs())
	var many := 0
	for r: Rect2 in solid:
		for way: Vector3 in [Vector3.FORWARD, Vector3.BACK, Vector3.LEFT, Vector3.RIGHT]:
			var half := Vector3(r.size.x, 0.0, r.size.y) * 0.5
			var from := Vector3(r.get_center().x, 1.0, r.get_center().y) - way * (absf(way.dot(half)) + 0.5)
			if solid.any(func(q: Rect2) -> bool: return q.grow(0.1).has_point(Vector2(from.x, from.z))) or absf(from.z) > room.extent().y * 0.5 - 0.1 or absf(from.x) > room.extent().x * 0.5 - 0.1:
				continue
			b.clear()
			PixelBlood.burst(room, from, way, 40)
			await frame(90)
			for i in PixelBlood.MOST:
				if b.left[i] > PixelBlood.ON_TOP_S:
					many += 1
					ok(minf(r.size.x, r.size.y) < 0.2 or not r.grow(-0.06).has_point(Vector2(b.at[i].x, b.at[i].z)), "en pixel ligger inde under det, der står ved %s (%s, slag mod %s)" % [r.get_center(), b.at[i].snappedf(0.01), way])
	ok(many > 300, "prøven stod forkert: kun %d pixels på gulvet" % many)
	var out := room.extent().y * 0.5
	for z: float in [-out + 0.35, out - 0.35]:
		for x: float in [-6.0, -1.0, 1.6, 6.0]:
			b.clear()
			for k in 4:
				PixelBlood.burst(room, Vector3(x, 1.3, z), Vector3.RIGHT, 54)
			await frame(100)
			for i in PixelBlood.MOST:
				ok(b.left[i] == 0.0 or absf(b.at[i].z) < out, "en pixel endte uden for rummet, %s" % b.at[i].snappedf(0.01))
	await close()


## Thrown at another man he pays for it, and one sees it on him: pixels out of him, and the layer says how much.
func _flies_into() -> void:
	await fresh(Vector3(0, 0, -3.4))
	var layer := TestLayer.new()
	room.add_child(layer)
	layer.visible = true
	var man := room.opponent
	var o := room.spawn_opponent(Vector3(0, 0, -1.0))
	o.passive = true
	await frame(20)
	var b := PixelBlood.of(room)
	var had := o.taken_ns
	var told := []
	Events.crashed.connect(func(e: HitEvent) -> void: told.append(e), CONNECT_ONE_SHOT)
	o.lifted(room.player)
	o.flung(Vector3(0, 2.0, -8.0), Vector3.ZERO, room.player)
	for i in 60:
		await frame()
		if o.taken_ns > had:
			break
	ok(o.taken_ns > had and man.taken_ns > 0.0, "prøven stod forkert: han ramte ikke den anden")
	ok(told.size() == 1 and told[0].victim == o and is_equal_approx(told[0].harm_ns(), o.taken_ns - had), "han tog %.0f af at ramme en anden, og ingen fik det at vide" % (o.taken_ns - had))
	ok(layer.hits.any(func(h: Array) -> bool: return (h[0] as HitEvent).victim == o), "F1 viser ikke, hvad det kostede den kastede")
	var near := range(PixelBlood.MOST).filter(func(i: int) -> bool: return b.left[i] > 0.0).size()
	ok(near > PixelBlood.amount_of(told[0]) if told else false, "kun %d pixels ud af de to" % near)


## Disturbed while he bends down for a thing, by the pause or by a light blow, he is as ready to strike as before.
func _hits_again() -> void:
	for how: String in ["pause", "et let slag"]:
		await fresh()
		var o := room.spawn_opponent(START + Vector3(0, 0, -1.2), &"vagt")
		o.takes_things = false
		await frame(10)
		o.brain._reach = 3                     # his hands are on their way down to it
		o.brain.thing = room.put(&"metal_rod", o.global_position + Vector3(0.6, 0.02, 0))
		o.brain.thing.holder = o
		o.body.prop = o.brain.thing
		o.body.pick = 0.0
		if how == "pause":
			room.foes_paused = true
			await frame(30)
			room.foes_paused = false
		else:
			hit(o, room.player, 15.0, Vector3.FORWARD)
		var struck := false
		for i in 300:
			await frame()
			room.player.taken_ns = 0.0
			struck = struck or o.runner.active()
		ok(o.held == null and not o.brain.reaching(), "prøven stod forkert: han fik tingen alligevel")
		ok(struck, "%s, mens han bukker sig: bagefter slår han ikke i 5 s" % how)


## A dummy in the doorway keeps nobody out: four are in as soon as without it.
func _dummy_in_the_door() -> void:
	var took := []
	for dummy: bool in [false, true]:
		await fresh()
		if dummy:
			room._dummy_at = room.door()
			room._put_dummy()
			await frame(5)
		room.wave(KINDS)
		var t := 0
		while t < 900 and room.standing() < 4:
			await frame()
			room.player.taken_ns = 0.0
			t += 1
		took.append(t)
	fact("fire er inde efter %d ticks, med en dukke i døren %d" % took)
	ok(took[1] <= took[0] + 30, "en dukke i døren: fire er først inde efter %d ticks mod %d" % [took[1], took[0]])


func _amount(ns: float, bone: StringName, id := &"") -> int:
	var e := HitEvent.new()
	e.prop = PropRegistry.spawn(id) if id else null
	e.impulse_ns = ns
	e.bone = bone
	var n := PixelBlood.amount_of(e)
	if e.prop:
		e.prop.free()
	return n


## The more it hurt, the more; most from the head, and next to nothing for a pillow.
func _how_much() -> void:
	var light := _amount(20.0, &"UpperChest")
	var hard := _amount(110.0, &"UpperChest")
	ok(light > 0 and hard >= light * 3, "et let slag giver %d og et hårdt %d" % [light, hard])
	ok(_amount(110.0, &"Head") >= hard * 1.4, "hovedet giver ikke mest")
	ok(_amount(110.0, &"UpperChest", &"pillow") <= 4 and _amount(110.0, &"UpperChest", &"metal_rod") == hard, "en pude giver %d" % _amount(110.0, &"UpperChest", &"pillow"))
	for spec: Array in [[100.0, true], [30.0, false]]:
		await fresh(Vector3(0, 0, -1.6))
		var b := PixelBlood.of(room)
		hit(room.opponent, room.player, spec[0], Vector3.FORWARD)
		var bits := range(PixelBlood.MOST).filter(func(i: int) -> bool: return b.left[i] > 0.0 and not is_equal_approx(b._size[i].x, b._size[i].z) or b.left[i] > 0.0 and not is_equal_approx(b._size[i].x, b._size[i].y)).size()
		ok((bits > 0) == spec[1] and bits <= 3, "et slag på %d Ns gav %d møtrikker og ledninger" % [spec[0], bits])
	# one who holds a plate up before him has not been struck
	var e := HitEvent.new()
	await fresh(Vector3(0, 0, -1.6))
	var plate := await give(&"weight_plate")
	e.attacker = room.player
	e.victim = room.opponent
	e.met = plate
	e.bone = &"UpperChest"
	e.point = room.opponent.global_position + Vector3.UP
	e.direction = Vector3.FORWARD
	e.impulse_ns = 60.0
	Events.hit_landed.emit(e)
	ok(PixelBlood.of(room).count() == 0, "tingen tog slaget, og der kom alligevel pixels")


## Blows of the player's own at one on hold and at the dummy: he goes with it at once, and the pixels go the way he does.
func _in_earnest() -> void:
	for c: Array in [["", "kick", 1.0], ["metal_rod", "hard", 1.6], ["office_chair", "hard", 1.6], ["metal_rod", "grab", 2.5], ["pillow", "hard", 1.3]]:
		for dummy: bool in [false, true]:
			await fresh()
			var o := room.spawn_opponent(START + Vector3(0, 0, -c[2]), &"dukke" if dummy else &"vagt")
			room.foes_paused = true
			if c[0]:
				await give(StringName(c[0]))
			await frame(4)
			var b := PixelBlood.of(room)
			var tr := BlowTrace.new(room.player, o)
			watch(tr.look)
			if c[1] == "hard":
				await hard()
			else:
				await tap(c[1])
			for i in 60:
				if tr.e:
					break
				await frame()
			var name_ := "%s %s på %s" % [c[0] if c[0] else "fod", c[1], "dukken" if dummy else "en på pause"]
			if not ok(tr.e != null, "%s: rammer ikke" % name_):
				tr.done()
				continue
			await frame(2)
			var many := b.count()
			var from := tr.e.seen_at()
			await frame(14)
			unwatch()
			tr.done()
			var way := (_middle(b) - from).slide(Vector3.UP).normalized()
			var his := ((tr.rows[tr.hit + 12]["hips"] as Vector3) - (tr.rows[tr.hit - 1]["hips"] as Vector3)).slide(Vector3.UP)
			fact("%s: %d pixels, gør %.0f, %.0f grader fra den vej, han ryger %.2f m" % [name_, many, tr.e.harm_ns(), rad_to_deg(way.angle_to(his)), his.length()])
			ok(tr.still(tr.key(), 1, 8) == 0, "%s: det ramte sted står stille i %d ticks" % [name_, tr.still(tr.key(), 1, 8)])
			ok(o.taken_ns > 0.0 and not o.runner.active(), "%s: mærker det ikke, eller slår igen" % name_)
			if c[0] == "pillow":
				ok(many <= PixelBlood.SOFT_MOST and his.length() > 0.02, "%s: %d pixels, og han flytter sig %.2f m" % [name_, many, his.length()])
			else:
				ok(many >= 10 and way.angle_to(his) < deg_to_rad(35.0), "%s: %d pixels, %.0f grader ved siden af den vej, han ryger" % [name_, many, rad_to_deg(way.angle_to(his))])


func _cheap() -> void:
	await fresh()
	var b := PixelBlood.of(room)
	PixelBlood.burst(room, Vector3(0, 60.0, 0), Vector3.RIGHT, 480)
	var from := Time.get_ticks_usec()
	for i in 60:
		b._process(1.0 / 60.0)
	var flying := (Time.get_ticks_usec() - from) / 60000.0
	ok(b.lies.count(1) == 0, "de fløj ikke hele tiden, mens der blev målt")
	ok(flying < FLYING_MS, "480 i luften tager %.2f ms pr. billede (højst %.1f)" % [flying, FLYING_MS])
	for i in 160:
		b._process(0.08)
	ok(b.lies.count(1) == 480, "de kom ikke ned")
	from = Time.get_ticks_usec()
	for i in 60:
		b._process(0.001)
	fact("480 pixels: %.2f ms pr. billede i luften, %.3f ms på gulvet" % [flying, (Time.get_ticks_usec() - from) / 60000.0])


# --- for trying things out -------------------------------------------------------------------------------------------

## On hold they stand where they are, the blow on its way never lands and nobody new comes in, but they feel what is done to them.
func _on_hold() -> void:
	await fresh()
	var p := room.player
	var o := room.spawn_opponent(START + Vector3(0, 0, -1.2), &"vagt")
	await frame(20)
	for i in 240:
		if o.runner.active():
			break
		await frame()
	if not ok(o.runner.active(), "prøven stod forkert: han slog aldrig"):
		return
	room.foes_paused = true
	ok(not o.runner.active() and p.taken_ns == 0.0, "slaget, han var i gang med, blev ikke afbrudt")
	await frame(30)
	var at := o.global_position
	room.wave([&"kontormand"] as Array[StringName])
	await frame(180)
	ok(p.taken_ns == 0.0 and o.global_position.distance_to(at) < 0.1, "på pause gik han %.2f m og slog for %.0f" % [o.global_position.distance_to(at), p.taken_ns])
	ok(room.standing() == 1, "der kom en ny ind, mens de holdt pause")
	hit(o, p, 100.0, Vector3.FORWARD)
	var down := false
	for i in 400:
		await frame()
		down = down or o.is_down()
		if down and not o.is_down():
			break
	ok(o.taken_ns >= 100.0 and down and not o.is_down(), "på pause mærkede han ikke et slag, der vælter ham (nede: %s, tog %.0f)" % [down, o.taken_ns])
	room.restart()
	await frame(3)
	room.with_opponent = true
	room.restart()
	await frame(3)
	ok(room.foes_paused and room.opponent.paused, "pausen forsvandt i det nye rum")
	room.wave([&"bange"] as Array[StringName])
	room.foes_paused = false
	await frame(120)
	ok(room.standing() == 2 and not room.opponent.paused, "da pausen var forbi, kom den næste ikke ind")


## Down and up again as often as one likes, as good as new, back to his place, and nobody's opponent.
func _dummy() -> void:
	await fresh()
	var p := room.player
	room.toggle_dummy()
	var o := room.dummy
	var home := o.global_position
	await frame(20)
	ok(o.kind.id == &"dukke" and o.kind.display_name == "Dukke" and home.distance_to(p.global_position) > 1.0 and home.distance_to(p.global_position) < 3.5, "dukken står %.1f m væk" % home.distance_to(p.global_position))
	ok(o.facing().dot((p.global_position - home).normalized()) > 0.95, "den vender sig ikke mod spilleren")
	ok(room.standing() == 0 and room.opponent == null, "den tæller med som modstander")
	room.foes_paused = true
	room.foes_paused = false
	await frame(200)
	ok(p.taken_ns == 0.0 and not o.runner.active() and o.global_position.distance_to(home) < 0.05, "den gjorde noget af sig selv")
	hit(o, p, 50.0, Vector3.FORWARD)
	await frame(20)
	ok(o.taken_ns == 50.0 and not o.is_down(), "et middel slag tog %.0f" % o.taken_ns)
	await frame(DummyBrain.HEALS + 60)
	ok(o.taken_ns == 0.0, "den fik ikke sit helbred igen, da den fik fred")
	for i in 3:
		hit(o, p, 400.0, Vector3.FORWARD)
		var down := false
		var up := false
		for t in 700:
			await frame()
			down = down or o.is_down()
			if down and not o.is_down():
				up = true
				break
		ok(down and up and not o.dead and o.taken_ns == 0.0, "gang %d: nede %s, oppe %s, død %s, tog %.0f" % [i + 1, down, up, o.dead, o.taken_ns])
	for t in 400:
		if o.global_position.distance_to(home) < DummyBrain.NEAR_M and o.velocity.length() < 0.05:
			break
		await frame()
	await frame(40)
	ok(o.global_position.distance_to(home) < 0.2 and o.facing().dot((START - home).normalized()) > 0.95, "den gik ikke hjem: %.2f m fra sin plads" % o.global_position.distance_to(home))
	ok(room.knocked_out == 0 and room.total_out == 0, "den talte som slået ud")
	room.wave(KINDS)
	ok(room._coming.size() == TestRoom.WAVE, "den tager en plads fra de fire")


## In his arms, gone in the middle of it, there again in the next room, and no way to pay the debt twice over.
func _dummy_and_player() -> void:
	await fresh()
	var p := room.player
	for how: String in ["i armene", "mens han tager fat"]:
		room.toggle_dummy()
		var o := room.dummy
		await frame(12)
		o.global_position = p.global_position + p.facing() * 0.7
		o.taken_ns = o.max_ns * 0.7
		await frame(4)
		p.intent.grab = true
		for i in 90:
			await frame()
			if p.held is HeldBody or how != "i armene" and p.doing == Player.Do.SEIZE and p._seize_tick > Player.CAUGHT_TICKS:
				break
		ok(p.held is HeldBody or p.doing == Player.Do.SEIZE, "prøven stod forkert: han fik ikke fat i dukken")
		room.toggle_dummy()
		p.intent.grab = false
		await frame(40)
		ok(not is_instance_valid(o) and p.held == null and p.doing == Player.Do.FREE, "dukken forsvandt %s, og han står stadig med den" % how)
	room.toggle_dummy()
	var at := room._dummy_at
	room.restart()
	await frame(3)
	ok(is_instance_valid(room.dummy) and room.dummy.global_position.distance_to(at) < 0.1 and tree.get_nodes_in_group("opponents").size() == 1, "dukken står der ikke i et nyt rum")
	var l := Ledger.new()
	host.add_child(l)
	var twice := []
	l.paid.connect(func(_w: PropDef, _a: Actor, _k: int, x2: bool) -> void: twice.append(x2))
	for who: Opponent in [room.dummy, room.spawn_opponent(START + Vector3(3, 0, 0))]:
		var e := HitEvent.new()
		e.prop = PropRegistry.spawn(&"wine_bottle")
		e.victim = who
		l._on_hit(e)
		l._on_broken(e.prop, room.player)
		e.prop.free()
	ok(twice == [false, true], "på dukken og på en modstander talte flasken dobbelt: %s" % [twice])
	l.free()


func _press(k: Key, b := JOY_BUTTON_INVALID) -> void:
	var event: InputEvent = InputEventKey.new() if b == JOY_BUTTON_INVALID else InputEventJoypadButton.new()
	if event is InputEventKey:
		(event as InputEventKey).physical_keycode = k
	else:
		(event as InputEventJoypadButton).button_index = b
	event.set(&"pressed", true)
	(room as Storeroom)._input(event)


func _keys() -> void:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(3)
	var r := room as Storeroom
	var slip := r.hud.paused.get_parent() as Control
	for pad in 2:
		_press(KEY_P, JOY_BUTTON_DPAD_LEFT if pad else JOY_BUTTON_INVALID)
		await tree.process_frame
		await tree.process_frame
		ok(r.foes_paused and slip.visible and r.hud.paused.text == "Fjenderne holder pause (P)", "P satte dem ikke på pause, eller det står der ikke")
		_press(KEY_P, JOY_BUTTON_DPAD_LEFT if pad else JOY_BUTTON_INVALID)
		await tree.process_frame
		await tree.process_frame
		ok(not r.foes_paused and not slip.visible, "P igen gjorde det ikke om")
		_press(KEY_M, JOY_BUTTON_DPAD_RIGHT if pad else JOY_BUTTON_INVALID)
		await frame(2)
		ok(is_instance_valid(r.dummy) and r.dummy.is_inside_tree(), "M satte ingen dukke ind")
		_press(KEY_M, JOY_BUTTON_DPAD_RIGHT if pad else JOY_BUTTON_INVALID)
		await frame(3)
		ok(not is_instance_valid(r.dummy) and tree.get_nodes_in_group("opponents").is_empty(), "M igen fjernede den ikke")
	var o := r.spawn_opponent(r.player.global_position + Vector3(0, 0, -1.6))
	o.passive = true
	await frame(10)
	ok(not r.tests.visible, "testlaget er der fra begyndelsen")
	hit(o, r.player, 48.0, Vector3.FORWARD, &"LeftLowerArm")
	ok(r.tests.hits.is_empty(), "der bliver holdt regnskab, uden at nogen har bedt om det")
	_press(KEY_F1)
	ok(r.tests.visible, "F1 viser ikke testlaget")
	hit(o, r.player, 48.0, Vector3.FORWARD, &"LeftLowerArm")
	ok(r.tests.hits.size() == 1 and TestLayer.says(r.tests.hits[0][0]) == "venstre arm 48", "der står ikke, hvor slaget ramte, og hvor meget: %s" % r.tests.hits)
	ok(TestLayer.left_of(o) == roundi(o.max_ns - 96.0), "der står %d tilbage" % TestLayer.left_of(o))
	for b: Array in [[&"Head", "hoved"], [&"UpperChest", "krop"], [&"Hips", "krop"], [&"RightUpperArm", "højre arm"], [&"RightHand", "højre arm"], [&"LeftFoot", "venstre ben"], [&"RightUpperLeg", "højre ben"], [&"", "krop"]]:
		ok(TestLayer.part(b[0]) == b[1], "%s hedder %s" % [b[0], TestLayer.part(b[0])])
	await frame(110)
	ok(r.tests.hits.is_empty(), "det bliver stående")
	_press(KEY_NONE, JOY_BUTTON_BACK)
	ok(not r.tests.visible, "Back skjuler det ikke igen")
	# the keys for it have a small slip of their own that stays clear of the other
	r.hud._keys_s = 5.0
	await tree.process_frame
	await tree.process_frame
	var one := (r.hud.keys.get_parent() as Control).get_global_rect()
	var two := (r.hud.tests.get_parent() as Control).get_global_rect()
	ok((r.hud.tests.get_parent() as Control).visible and not one.intersects(two) and two.get_area() < one.get_area() * 0.5, "testtasterne ligger oven i de andre eller fylder for meget: %s og %s" % [one, two])
	for k: String in ["P ", "M ", "F1 "]:
		ok(RoomHud.TESTS.contains(k), "%s står der ikke" % k)
