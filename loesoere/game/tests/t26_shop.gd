extends TestCase
## T26: the shop that is there to be smashed. What it sells by the row costs nothing until it is struck, goes for whatever strikes it
## and never more of it than one blow is worth; glass is glass; the combo, the share of the shop and the receipt say what they should.
##   tools/test t26:0/20

const REST_MS := 0.35             ## so much more a tick than with none of it, at most
const BLOW_MS := 4.0              ## a tick while he strikes into a full rack, and none of them as long as a picture
const LASTS_MIN := Vector2(5.0, 8.0)       ## for one who goes for it


func run() -> void:
	for i in 20:
		if mine(i):
			await [_sells, _at_rest, _blows, _by_other_means, _all_comes_down, _the_case, _the_window, _signs, _combo, _receipt, _new_shop, _swept, _room_for_more, _how_long, _shaken, _nothing_floats, _thrown_at_goods, _low_ones, _the_row_he_points_at, _a_man_into_it][i].call()


func _open(foe := false) -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = foe
	host.add_child(room)
	await frame(4)
	return room as Storeroom


func _props() -> Array[Prop]:
	var out: Array[Prop] = []
	out.assign(tree.get_nodes_in_group("props"))
	return out


func _before(at: Vector3, towards: Vector3, id := &"") -> void:
	var p := room.player
	p.global_position = at
	p.intent.aim = towards
	p.yaw = atan2(towards.x, towards.z)
	p.rotation.y = p.yaw
	p.body.snap()
	if id:
		await give(id)
	p.global_position = at
	await frame(10)


static func _mid(r: Rect2) -> Vector3:
	return Vector3(r.get_center().x, 0.0, r.get_center().y)


## What of it stood in the way of the blow, each with nothing left to stand on.
func _hang(g: Goods) -> int:
	var n := 0
	for below: int in g._bears:
		if not g._up[below]:
			n += (g._bears[below] as Array).filter(func(i: int) -> bool: return g._up[i] == 1).size()
	return n


# --- as it stands ------------------------------------------------------------------------------------------------------

## Rows of goods on every rack and on what the shop shows them on, none of them in the air or in one another's things, and hardly a carton.
func _sells() -> void:
	var s := await _open()
	var g := s.goods
	ok(g.count() >= 350 and g.left() == g.count(), "butikken har kun %d varer" % g.count())
	ok(s._cartons.reduce(func(n: int, c: Array) -> int: return n + c.size(), 0) <= 6, "der er stadig papkasser på reolerne")
	ok(tree.get_nodes_in_group("props").size() == s.homes.size(), "varerne tæller som ting")
	for i in s.racks.size():
		var r := s.racks[i].grow(0.01)
		ok(g._at.any(func(t: Transform3D) -> bool: return r.has_point(Vector2(t.origin.x, t.origin.z))), "reol %d er uden varer" % i)
	for show: Rect2 in [StockPlan.SHOWCASE, StockPlan.PYRAMID, StockPlan.BOTTLES, StockPlan.PLATES, StockPlan.TOYS, StockPlan.BELT]:
		var n := g._at.filter(func(t: Transform3D) -> bool: return show.grow(0.02).has_point(Vector2(t.origin.x, t.origin.z))).size()
		ok(n >= (8 if show == StockPlan.BELT else 30), "der er kun %d varer ved %s" % [n, show.get_center()])
	var stands := {}
	for on: Array in g._bears.values():
		for i: int in on:
			stands[i] = true
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.PROPS | Layers.WORLD
	var space := s.get_world_3d().direct_space_state
	for i in g.count():
		var size: Vector3 = Goods.KINDS[g._what[i]][4]
		if not stands.has(i) and absf(g._at[i].origin.y - ShopFit.FOOT_M - ShopFit.CASE_M * 0.5) > 0.02:      # that shelf is of glass
			ok(not space.intersect_ray(PhysicsRayQueryParameters3D.create(g._at[i].origin + Vector3.UP * 0.02, g._at[i].origin - Vector3.UP * 0.03, Layers.WORLD)).is_empty(), "%s svæver ved %s" % [g._what[i], g._at[i].origin])
		q.shape = BoxShape3D.new()
		(q.shape as BoxShape3D).size = size * 0.85
		q.transform = g._at[i].translated_local(Vector3.UP * size.y * 0.54)
		var inside := space.intersect_shape(q, 4).filter(func(h: Dictionary) -> bool: return g._in[i]["behind"] == null)
		ok(inside.is_empty(), "%s står inde i noget ved %s" % [g._what[i], g._at[i].origin])
	fact("%d varer til %s i %d kasser" % [g.count(), RoomHud.kroner(g.worth), g._fields.size()])


## Asleep it costs nothing that can be told, and a blow into the fullest rack no more than a tick can bear.
func _at_rest() -> void:
	var s := await _open()
	await frame(120)
	var with := INF
	var without := INF
	for i in 3:                         # one after the other: the machine is not alone with us
		s.goods.process_mode = Node.PROCESS_MODE_INHERIT
		with = minf(with, await _ms(150))
		s.goods.process_mode = Node.PROCESS_MODE_DISABLED
		without = minf(without, await _ms(150))
	s.goods.process_mode = Node.PROCESS_MODE_INHERIT
	ok(s.goods._loose.is_empty() and s.goods._falls.is_empty() and s.goods._flying.is_empty(), "varerne er i gang uden at være rørt")
	ok(with - without < REST_MS, "varerne koster %.2f ms pr. tick i ro" % (with - without))
	var worst := INF
	var usual := INF
	var took := 0
	for t in 3:                         # the best of three, for the same reason
		s = await _open()
		await _before(Vector3(7.4, 0, -0.85), Vector3.FORWARD, &"sledgehammer")
		took = s.goods.left()
		var peak := 0.0
		var sum := 0.0
		s.player.intent.attack = true
		for i in 90:
			var from := Time.get_ticks_usec()
			await frame()
			var ms := (Time.get_ticks_usec() - from) / 1000.0
			if s.player.runner.heavy:
				s.player.intent.attack = false
			peak = maxf(peak, ms)
			sum += ms
		took -= s.goods.left()
		worst = minf(worst, peak)
		usual = minf(usual, sum / 90.0)
		ok(took >= 4, "slaget i reolen tog %d varer" % took)
	ok(worst < 16.7 and usual < BLOW_MS, "et slag i en fyldt reol koster %.1f ms i det værste tick og %.1f i snit" % [worst, usual])
	fact("i ro %.2f ms pr. tick med varer og %.2f uden; slag i fyldt reol: %.2f i snit, værst %.1f, %d varer" % [with, without, usual, worst, took])


func _ms(ticks: int) -> float:
	var from := Time.get_ticks_usec()
	await frame(ticks)
	return (Time.get_ticks_usec() - from) / 1000.0 / ticks


# --- struck --------------------------------------------------------------------------------------------------------------

## With the sledgehammer at each of them: a good many go, no more than one blow may take at once, the harder the more; glass and china are
## in pieces there and then, tins are off and away; and the debt has just what they cost.
func _blows() -> void:
	for l: Array in [[StockPlan.PYRAMID, Defs.Mat.METAL], [StockPlan.BOTTLES, Defs.Mat.GLASS], [StockPlan.PLATES, Defs.Mat.CERAMIC], [StockPlan.TOYS, Defs.Mat.PAPER]]:
		var took := {}
		for how: String in ["næve", "hammer"]:
			var s := await _open()
			var r: Rect2 = l[0]
			var back: bool = r.end.y > 7.0       # the wall is behind it, so he comes from the other side
			var at := _mid(r) + Vector3(0, 0, (r.size.y * 0.5 + 0.6) * (-1.0 if back else 1.0))
			await _before(at, Vector3.BACK if back else Vector3.FORWARD, &"" if how == "næve" else &"sledgehammer")
			var went := []
			var note := func(mat: Defs.Mat, _at: Vector3, many: int, burst: bool) -> void: went.append([now(), mat, many, burst])
			Events.goods_went.connect(note)
			var left := s.ledger.left
			var paid := [0]
			s.ledger.goods_paid.connect(func(_w: String, _n: int, kr: int) -> void: paid[0] += kr + s.ledger.bonus)
			s.ledger.paid.connect(func(_d: PropDef, _who: Actor, kr: int, _t: bool) -> void: paid[0] += kr + s.ledger.bonus)
			if how == "næve":
				await tap("attack")
			else:
				await hard()
			await frame(60)
			Events.goods_went.disconnect(note)
			var name_ := "%s ved %s" % [how, r.get_center()]
			if not ok(not went.is_empty(), "%s: ingen varer røg" % name_):
				continue
			var first: int = went[0][0]
			var at_once: int = went.filter(func(w: Array) -> bool: return w[0] == first).reduce(func(n: int, w: Array) -> int: return n + w[2], 0)
			took[how] = at_once
			ok(at_once <= 15, "%s: %d varer på én gang" % [name_, at_once])
			ok(went.all(func(w: Array) -> bool: return w[0] == first or w[2] <= Goods.A_TICK), "%s: for mange falder i samme tick: %s" % [name_, went])
			ok(went[0][1] == l[1] and went[0][3] == (l[1] in [Defs.Mat.GLASS, Defs.Mat.CERAMIC]), "%s: %s" % [name_, "gik i stykker" if went[0][3] else "gik ikke i stykker"])
			ok(left - s.ledger.left == paid[0] and paid[0] > 0, "%s: gælden faldt %d kr., varerne kostede %d" % [name_, left - s.ledger.left, paid[0]])
			ok(_hang(s.goods) == 0, "%s: %d hænger i luften" % [name_, _hang(s.goods)])
			await s.get_tree().physics_frame
		ok(int(took.get("hammer", 0)) >= 8 and took.get("hammer", 0) > took.get("næve", 99), "ved %s tager forhammeren %s varer og næven %s" % [l[0].get_center(), took.get("hammer"), took.get("næve")])
		fact("%s: næve %s, forhammer %s varer" % [l[0].get_center(), took.get("næve"), took.get("hammer")])


## A kick, a thing thrown and a man thrown take them along too, and nobody is stopped by them.
func _by_other_means() -> void:
	var s := await _open()
	var had := s.goods.left()
	await _before(_mid(StockPlan.PYRAMID) + Vector3(0, 0, 1.0), Vector3.FORWARD)
	await tap("kick")
	await frame(50)
	ok(s.goods.left() < had, "et spark i pyramiden vælter ingen dåser")
	fact("spark: %d varer" % (had - s.goods.left()))
	for l: Array in [[&"hammer", StockPlan.PYRAMID], [&"office_chair", StockPlan.BOTTLES], [&"dumbbell", StockPlan.TOYS]]:
		s = await _open()
		var r: Rect2 = l[1]
		var back: bool = r.end.y > 7.0
		await _before(_mid(r) + Vector3(0, 0, 2.6 * (-1.0 if back else 1.0)), Vector3.BACK if back else Vector3.FORWARD, l[0])
		had = s.goods.left()
		await tap("grab")
		await frame(90)
		var gone := had - s.goods.left()
		ok(gone >= 2, "%s kastet mod %s tog %d varer" % [l[0], r.get_center(), gone])
		fact("%s kastet: %d varer" % [l[0], gone])
	s = await _open()
	var at := _mid(StockPlan.PYRAMID)
	await _before(at + Vector3(0, 0, 2.6), Vector3.FORWARD)
	var o := s.spawn_opponent(at + Vector3(0, 0, 1.5))
	o.passive = true
	o.taken_ns = o.max_ns * 0.65
	await frame(20)
	s.player.intent.grab = true
	for i in 60:
		await frame()
		if s.player.held is HeldBody:
			break
	s.player.intent.grab = false
	await frame(24)
	ok(s.player.held is HeldBody, "han fik ikke fat i ham")
	had = s.goods.left()
	await tap("grab")
	await frame(120)
	ok(had - s.goods.left() >= 6, "en mand kastet i pyramiden tog %d dåser" % (had - s.goods.left()))
	fact("mand kastet: %d varer" % (had - s.goods.left()))


## The rack, the steps, the plinth or the table goes, and all that stood on it is down, a few at a time.
func _all_comes_down() -> void:
	for l: Array in [[&"rack", s_rack()], [&"steps", StockPlan.BOTTLES], [&"table", StockPlan.PLATES], [&"plinth", StockPlan.TOYS]]:
		var s := await _open()
		var r: Rect2 = l[1]
		var c: Node3D = s._parts.filter(func(p: Node3D) -> bool: return r.grow(0.01).has_point(Vector2(p.global_position.x, p.global_position.z)) and (p.get_meta(&"size") as Vector3).x >= r.size.x - 0.01 and not p.has_meta(&"glass"))[0]
		var most := [0, s.goods.left()]
		watch(func() -> void:
			most[0] = maxi(most[0], most[1] - s.goods.left())
			most[1] = s.goods.left())
		s._hurt(c, 100000.0, Defs.Mat.WOOD, Color.BROWN, c.global_position, Vector3.FORWARD)
		await frame(100)
		unwatch()
		var still := range(s.goods.count()).filter(func(i: int) -> bool: return s.goods._up[i] == 1 and r.grow(0.01).has_point(Vector2(s.goods._at[i].origin.x, s.goods._at[i].origin.z)))
		ok(still.is_empty(), "%s: %d varer svæver, hvor den stod" % [l[0], still.size()])
		ok(most[0] <= Goods.A_TICK, "%s: %d varer falder i samme tick" % [l[0], most[0]])


## Hard on the wood of a rack, and what stands near by on its shelves jumps off, out towards him; from a fist it does not.
func _shaken() -> void:
	var s := await _open()
	var took := []
	for i in s.racks.size():
		for ns: float in [10.0, 155.0]:
			var had := s.goods._up.duplicate()
			var e := HitEvent.new()
			e.attacker = s.player
			e.victim = (s._frames[i].get_meta(&"bodies") as Array)[0]
			e.point = Vector3(_goods_by_the_middle(s, s.racks[i]), 0.7, s.racks[i].end.y)
			e.direction = Vector3.FORWARD
			e.impulse_ns = ns
			Events.fixed_struck.emit(e)
			await frame(20)
			var gone := range(had.size()).filter(func(n: int) -> bool: return had[n] == 1 and s.goods._up[n] == 0)
			if ns < 100.0:
				ok(gone.is_empty(), "en næve på træet af reol %d rystede %d varer ned" % [i, gone.size()])
			else:
				var near := range(had.size()).filter(func(n: int) -> bool: return had[n] == 1 and s.racks[i].has_point(Vector2(s.goods._at[n].origin.x, s.goods._at[n].origin.z)) and absf(s.goods._at[n].origin.x - e.point.x) < ns * Storeroom.SHAKES_OUT)
				ok(near.size() >= 1 and gone.size() == mini(near.size(), Storeroom.SHAKEN), "forhammeren på træet af reol %d rystede %d varer ned, %d stod lige ved" % [i, gone.size(), near.size()])
				ok(gone.all(func(n: int) -> bool: return s.racks[i].grow(0.02).has_point(Vector2(s.goods._at[n].origin.x, s.goods._at[n].origin.z))), "varer et andet sted end på reol %d faldt ned" % i)
				took.append(gone.size())
	fact("forhammer på træet af hver reol: %s varer" % [took])


## Where on a rack goods stand, as near the middle as it gets: there are things on it too.
func _goods_by_the_middle(s: Storeroom, r: Rect2) -> float:
	var on := range(s.goods.count()).map(func(n: int) -> Vector3: return s.goods._at[n].origin).filter(func(at: Vector3) -> bool: return r.has_point(Vector2(at.x, at.z)))
	var mid := r.get_center().x
	return on.reduce(func(a: float, at: Vector3) -> float: return at.x if absf(at.x - mid) < absf(a - mid) else a, INF)


func s_rack() -> Rect2:
	return Rect2(StockPlan.RACKS[3][0], Vector2(StockPlan.RACKS[3][1], Storeroom.RACK_D))


# --- glass and light -----------------------------------------------------------------------------------------------------

## The goods in the case are safe until the glass is gone; one fist is enough for that, and the plates come down with the shelf.
func _the_case() -> void:
	var s := await _open()
	var case_: Node3D = s._parts.filter(func(p: Node3D) -> bool: return (p.get_meta(&"kr") as PropDef).display_name == "Glasmontre")[0]
	var at := case_.global_position
	ok(s.goods.strike(at, Vector3.FORWARD, 200.0) == 0, "varerne ryger gennem helt glas")
	await _before(_mid(StockPlan.SHOWCASE) + Vector3(0, 0, 1.05), Vector3.FORWARD)
	var flown := ImpactFx.chips_flown
	await tap("attack")
	await frame(90)
	ok(not case_.visible, "montren holder til en næve")
	ok(ImpactFx.chips_flown > flown + 20 and DebrisBudget.count() >= 8, "der er næsten ingen skår")
	var plates := range(s.goods.count()).filter(func(i: int) -> bool: return s.goods._what[i] == &"tallerken" and StockPlan.SHOWCASE.has_point(Vector2(s.goods._at[i].origin.x, s.goods._at[i].origin.z)))
	ok(plates.size() >= 20 and plates.all(func(i: int) -> bool: return s.goods._up[i] == 0), "tallerkenerne svæver, hvor hylden var")
	ok(DebrisBudget._pieces.all(func(b: RigidBody3D) -> bool: return b.mass < 0.4), "tallerkenerne faldt ned uden at gå i stykker")
	s = await _open()
	await _before(_mid(StockPlan.SHOWCASE) + Vector3(0, 0, 1.3), Vector3.FORWARD, &"sledgehammer")
	await hard()
	await frame(60)
	var glasses := range(s.goods.count()).filter(func(i: int) -> bool: return s.goods._what[i] == &"glas" and s.goods._in[i]["behind"] != null and s.goods._up[i] == 0)
	ok(glasses.size() >= 2, "forhammeren gik gennem montren og tog kun %d glas" % glasses.size())
	fact("forhammer gennem montren: %d glas og alle tallerkener" % glasses.size())


## Panes no higher than what can be seen over, in front of the furniture; a hammer thrown at one goes through it, and so does a man.
func _the_window() -> void:
	var s := await _open()
	var panes := s._parts.filter(func(p: Node3D) -> bool: return (p.get_meta(&"kr") as PropDef).display_name == "Rude")
	ok(panes.size() >= 3 and panes.all(func(p: Node3D) -> bool: return (p.get_meta(&"size") as Vector3).y <= 1.11), "der er %d ruder" % panes.size())
	var mid := (panes[2] as Node3D).global_position
	await _before(Vector3(mid.x, 0, mid.z - 1.7), Vector3.BACK, &"hammer")       # between the plinth and the window
	for p in _props():                  # it is the pane that is asked about, and not the mattress 17 cm behind it
		if p.def.id == &"mattress":
			p.free()
	var h := s.player.held
	var m := _mouse(mid)
	m.keys = {"grab": true}
	await frame(3)
	m.keys = {}
	var far := 0.0
	for i in 70:
		await frame()
		far = maxf(far, h.global_position.z if is_instance_valid(h) else 0.0)
	ok(not (panes[2] as Node3D).visible, "en kastet hammer smadrer ikke ruden")
	ok(far > mid.z + 0.5, "hammeren standser ved ruden (%.2f m efter den)" % (far - mid.z))
	s._through_glass((panes[1] as Node3D).global_position, Vector3.BACK * 4.0)
	ok(not (panes[1] as Node3D).visible, "en mand kastet gennem ruden smadrer den ikke")
	ok((panes[0] as Node3D).visible, "ruden ved siden af røg også")


## Every sign can be put out: the ones he reaches by a blow, the rest with the rack they are on. It is dark after, and lit in the next shop.
func _signs() -> void:
	var s := await _open()
	var lit := s._parts.filter(func(p: Node3D) -> bool: return p.has_meta(&"left"))
	ok(lit.size() == StockPlan.RACKS.size() + 1, "der er %d lysskilte" % lit.size())
	ok(lit.all(func(p: Node3D) -> bool: return p.visible and not (p.get_meta(&"left") as Node3D).visible), "et skilt er slukket fra begyndelsen")
	var wall := StockPlan.OFFER[1] as Vector3
	await _before(Vector3(wall.x - 0.3, 0, StockPlan.BACK + 0.95), Vector3.FORWARD, &"hammer")
	var left := s.ledger.left
	var dark := [0]
	Events.sign_out.connect(func(_at: Vector3) -> void: dark[0] += 1)
	for i in 3:
		await hard()
		await frame(40)
	var its: Node3D = lit[-1]
	ok(dark[0] == 1, "det høres %d gange, at skiltet går ud" % dark[0])
	for bank: String in ["zap", "crash_glass", "crash_ceramic", "crash_wood", "can"]:
		var audio := s.find_children("*", "ImpactAudio", true, false)
		ok(not audio.is_empty() and (audio[0] as ImpactAudio)._bank(bank).size() == ImpactAudio.VARIANTS, "der er ingen lyd %s" % bank)
	ok(not its.visible and (its.get_meta(&"left") as Node3D).visible, "skiltet på væggen lyser endnu efter tre slag med en hammer")
	ok(s.ledger.left < left, "skiltet giver ikke noget")
	for i in s.racks.size():
		s._hurt(s._frames[i], 100000.0, Defs.Mat.WOOD, Color.BROWN, s._frames[i].global_position, Vector3.FORWARD)
	await frame(5)
	ok(lit.all(func(p: Node3D) -> bool: return not p.visible), "et skilt lyser, hvor reolen er væk")
	s.restart()
	await frame(4)
	ok(lit.all(func(p: Node3D) -> bool: return p.visible and not (p.get_meta(&"left") as Node3D).visible), "et skilt lyser ikke i den nye butik")


# --- what it is worth ----------------------------------------------------------------------------------------------------

## One blow after another within 3 s: x2, x3 ... x5 and no further, on no more than COMBO_KR of each; too late, and it begins again. The tenth
## tin is worth what the first was, and what falls down after a blow is part of it.
func _combo() -> void:
	var s := await _open()
	var l := s.ledger
	var part := l.worth_all / 100.0
	ok(l.combo() == 1 and l.percent() == 0, "det begynder med x%d og %d %%" % [l.combo(), l.percent()])
	for i in 7:
		var left := l.left
		l.goods("Dåser", 10, 25)
		var x := mini(i + 1, Ledger.COMBO_MOST)
		ok(l.combo() == x and left - l.left == 250 + 10 * mini(25, Ledger.COMBO_KR) * (x - 1), "slag %d: x%d, og 250 kr. gav %d" % [i + 1, l.combo(), left - l.left])
		await frame(8)
		l.goods("Dåser", 1, 25, true)
		ok(l.combo() == x, "det, der falder ned bagefter, tæller som et slag for sig")
		await frame(20)
	await tree.process_frame
	await tree.process_frame
	ok(s.hud.combo.text == "KOMBO x5" and s.hud._runs_out.custom_minimum_size.x > 50.0, "der står '%s' ved gælden" % s.hud.combo.text)
	ok(l.best_times == 5 and l.best == 77, "bedste kombo er x%d med %d ting" % [l.best_times, l.best])
	var server := PropRegistry.get_def(&"server_unit")
	var left := l.left
	l._pays(server, null, false)
	ok(left - l.left == server.price_kr + Ledger.COMBO_KR * 4, "x5 gjorde %d kr. til %d" % [server.price_kr, left - l.left])
	ok(l.percent() == int((7 * 275 + server.price_kr) / part), "%d %% er smadret" % l.percent())
	await frame(Ledger.COMBO + 2)
	await tree.process_frame
	await tree.process_frame
	ok(l.combo() == 1 and s.hud.combo.text == "", "komboen holder efter 3 s")
	left = l.left
	l.goods("Dåser", 1, 25)
	ok(left - l.left == 25, "den første efter en pause gav %d kr." % (left - l.left))
	ok(s.hud.lines()[-1] == "Dåser  25 kr.", "der står %s" % [s.hud.lines()])


## All paid: the receipt says how it went, the game goes on behind it, and R is a new shop with a new debt.
func _receipt() -> void:
	var s := await _open()
	var bill := s.hud.receipt.get_parent() as Control
	await frame(120)
	ok(not bill.visible, "kvitteringen ligger der fra begyndelsen")
	s.goods.strike(s.goods._at[0].origin, Vector3.FORWARD, 150.0)
	s.ledger.goods("Dåser", 1, s.ledger.left - 10)
	await frame(3)
	ok(not bill.visible, "kvitteringen kommer, før alt er betalt")
	s.goods.strike(_mid(StockPlan.PYRAMID) + Vector3.UP * 0.5, Vector3.FORWARD, 150.0)
	await frame(60)
	var said := s.hud.receipt.text
	ok(s.ledger.left == 0 and bill.visible and bill.offset_left > 0.0, "der er betalt, og der kommer ingen kvittering")
	for w: String in ["Tid   0.0", "Butikken smadret   %d %%" % s.ledger.percent(), "Bedste kombo   x", "Dyreste slag   %s" % RoomHud.kroner(s.ledger.dearest), "R: ny butik"]:
		ok(said.contains(w), "der står ikke '%s' på kvitteringen: %s" % [w, said])
	var screen := bill.get_viewport_rect().size
	ok(bill.size.x < screen.x * 0.3 and bill.get_global_rect().end.x < screen.x * 0.35, "kvitteringen dækker spillet")
	var from := s.player.global_position
	s.player.intent.move = Vector3.RIGHT
	await frame(30)
	s.player.intent.move = Vector3.ZERO
	ok(s.player.global_position.distance_to(from) > 0.5 and not tree.paused, "spillet står stille bag kvitteringen")
	await frame(300)
	ok(bill.visible and s.hud.receipt.text == said, "kvitteringen blev ikke liggende")
	ok(s.hud.keys.text.contains("R ny butik") and not s.hud.keys.text.contains("samme gæld"), "gælden er betalt, og tasterne siger: %s" % s.hud.keys.text)
	await tap("restart")
	await frame(6)
	ok(s.ledger.left == s.ledger.owed and s.ledger.owed > 0 and s.ledger.ticks < 10 and s.ledger.percent() == 0, "R gav ikke en ny butik med ny gæld")
	ok(not bill.visible and s.goods.left() == s.goods.count(), "kvitteringen eller hullerne er der endnu i den nye butik")
	fact(said.replace("\n", " / "))
	# half of it smashed, a whole one put up again, and the rest of the debt paid with one tin
	await frame(3)
	ok(s.hud.keys.text.contains("samme gæld"), "der er ny gæld, og tasterne siger: %s" % s.hud.keys.text)
	s.ledger.goods("Dåser", 1, s.ledger.worth_all / 2)
	s.again()
	await frame(4)
	ok(s.ledger.percent() == 0, "%d %% af den hele butik er smadret" % s.ledger.percent())
	s.ledger.left = 10
	s.ledger.goods("Dåser", 1, 25)
	await frame(3)
	ok(s.hud.receipt.text.contains("Butikken smadret   50 %") or s.hud.receipt.text.contains("Butikken smadret   49 %"), "halvdelen var smadret, før han trykkede R: %s" % s.hud.receipt.text.replace("\n", " / "))


## What is gone stays gone while he is in the shop, also when what it stood on is put up again; with R all of it is back, and struck the same.
func _new_shop() -> void:
	var s := await _open()
	var at := _mid(StockPlan.PYRAMID) + Vector3(0, 0.4, 0.3)
	var n := s.goods.strike(at, Vector3.FORWARD, 150.0)
	await frame(60)
	var left := s.goods.left()
	for c: Node3D in s._fallen:
		s._fallen[c] = 0.0
	await frame(120)
	ok(n > 5 and s.goods.left() == left, "varerne kom igen af sig selv")
	var scars := func() -> int: return s._parts.reduce(func(sum: int, c: Node3D) -> int: return sum + c.find_children("Scar*", "MeshInstance3D", false, false).size(), 0)
	for c: Node3D in [s._frames[0], s._parts.filter(func(p: Node3D) -> bool: return (p.get_meta(&"kr") as PropDef).display_name == "Bord")[0]]:
		s._hurt(c, 100.0, Defs.Mat.WOOD, Color.BROWN, c.global_position, Vector3.FORWARD)
	ok(scars.call() == 2, "der er %d mærker efter to slag" % scars.call())
	var owed := s.ledger.left
	s.again()
	await frame(4)
	ok(scars.call() == 0, "der sidder %d mærker på møblerne i den nye butik" % scars.call())
	ok(s.goods.left() == s.goods.count() and s.ledger.left == owed, "R: %d af %d varer, gæld %d mod %d" % [s.goods.left(), s.goods.count(), s.ledger.left, owed])
	ok(DebrisBudget.count() == 0, "der ligger rester på gulvet i den nye butik")
	await frame(3)
	ok(s.goods.strike(at, Vector3.FORWARD, 150.0) == n and s.goods._through(at, 0.2, Vector3.FORWARD * 5.0, 100.0, 9) >= 0, "de nye varer kan ikke slås ned")


## However much goes, there is a limit to what lies there; what he sees stays, and what is swept up is out of the picture.
func _swept() -> void:
	var s := await _open()
	s.camera.set_process(false)
	s.camera.jump_to(Vector3(-5.5, 0, 3.0))
	for i in s.goods.count():
		if i % 3 == 0:
			s.goods._go([i] as Array[int], [Vector3.UP] as Array[Vector3], s.goods._at[i].origin, false)
	ok(DebrisBudget.count() > 100, "der kom kun %d løse varer" % DebrisBudget.count())
	var seen := {}
	watch(func() -> void:
		for b in DebrisBudget._pieces:
			if is_instance_valid(b):
				seen[b] = b.global_position)
	await frame(3)
	seen.clear()
	await frame(240)
	unwatch()
	ok(DebrisBudget.count() <= DebrisBudget.MAX_PIECES, "der ligger %d løse stykker" % DebrisBudget.count())
	var popped := seen.keys().filter(func(b: Variant) -> bool: return not is_instance_valid(b) and s._in_the_picture(seen[b], -0.1))
	# glass that breaks where it lands is meant to go
	ok(popped.size() <= s.goods._what.filter(func(k: StringName) -> bool: return Goods.breaks(k)).size() / 3, "%d forsvandt midt i billedet" % popped.size())
	fact("%d løse stykker tilbage" % DebrisBudget.count())


## In the builders' market there is room for four more things a metre wide on the floor, and he can still get round them.
func _room_for_more() -> void:
	var s := await _open()
	var q := PhysicsShapeQueryParameters3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(1.0, 1.5, 1.0)
	q.shape = box
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.GOODS
	for at: Vector2 in StockPlan.TO_LET:
		ok((StockPlan.ZONES["byggemarked"][2] as Rect2).grow(0.01).encloses(Rect2(at - Vector2(0.5, 0.5), Vector2.ONE)), "%s er uden for byggemarkedet" % at)
		q.transform.origin = Vector3(at.x, 0.8, at.y)
		var there := s.get_world_3d().direct_space_state.intersect_shape(q, 2)
		ok(there.is_empty(), "pladsen %s er optaget af %s" % [at, there])
	ok(StockPlan.TO_LET.size() >= 4, "der er kun %d ledige pladser" % StockPlan.TO_LET.size())


## One who goes for the shop and nothing else is some minutes about it.
func _how_long() -> void:
	seed(4)
	var s := await _open()
	var bot := SmashBot.new(s)
	s.player.global_position = Vector3(-0.4, 0, 1.2)
	s.camera.limit = s.extent() * 0.5 - Vector2(5.5, 3.5)
	while s.ledger.left > 0 and s.ledger.ticks < LASTS_MIN.y * 3600.0 + 60:
		s.player.source = bot
		await frame()
	var min_ := s.ledger.ticks / 3600.0
	ok(s.ledger.left == 0 and min_ > LASTS_MIN.x and min_ < LASTS_MIN.y, "den, der går målrettet efter butikken, var %.1f min. om det, og der mangler %d kr." % [min_, s.ledger.left])
	fact(RoomHud.said(s.ledger).replace("\n", " / "))


# --- found by those who looked it over -------------------------------------------------------------------------------

func _part(name_: String, i := 0) -> Node3D:
	return (room as Storeroom)._parts.filter(func(p: Node3D) -> bool: return (p.get_meta(&"kr") as PropDef).display_name == name_)[i]


## The mouse on `at`, and him before it.
func _mouse(at: Vector3) -> ScriptedInput:
	var m := ScriptedInput.new()
	m.camera = room.camera
	m.cursor = at
	room.player.source = m
	return m


## What lies still with nothing under it or against it.
func _floating() -> PackedStringArray:
	var out := PackedStringArray()
	for v: Variant in DebrisBudget._pieces + tree.get_nodes_in_group("props"):
		var b := v as RigidBody3D if is_instance_valid(v) else null
		if b == null or b.linear_velocity.length() > 0.05 or b is Prop and ((b as Prop).is_anchored() or (b as Prop).state != Defs.PropState.LOOSE):
			continue
		var rests := false
		for c: CollisionShape3D in b.find_children("*", "CollisionShape3D", true, false):
			var q := PhysicsShapeQueryParameters3D.new()
			q.shape = c.shape
			q.transform = c.global_transform.orthonormalized().translated(Vector3.DOWN * 0.04)
			q.exclude = [b.get_rid()]
			q.collision_mask = 0xFFFFFFFF & ~Layers.GOODS & ~Layers.RACK & ~Layers.CASE
			rests = rests or c.global_position.y < 0.08 or not b.get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()
		if not rests:
			out.append("%s i %.2f m" % [(b as Prop).def.id if b is Prop else &"en vare eller et skår", b.global_position.y])
	return out


## Struck until it is gone; what lay loose on it comes down with it.
func _nothing_floats() -> void:
	for l: Array in [["Reol", 1], ["Podie", 0], ["Bord", 1], ["Reol", 0], ["Bord", 4]]:
		await _open()
		var c := _part(l[0], l[1])
		var size: Vector3 = c.get_meta(&"size")
		var way := Vector3.BACK if c.global_position.z + size.z * 0.5 + 0.75 > 7.0 else Vector3.FORWARD
		var at := Vector3(c.global_position.x, 0, c.global_position.z) - way * (size.z * 0.5 + 0.75)
		await _before(at, way, &"sledgehammer")
		var n := 0
		while not (room as Storeroom)._fallen.has(c) and n < 20:
			if room.player.held == null:
				await give(&"sledgehammer")
			room.player.global_position = at + Vector3((n % 3 - 1) * size.x * 0.25, 0, 0)
			await hard()
			await frame(50)
			n += 1
		await frame(300)
		var hang := _floating()
		ok((room as Storeroom)._fallen.has(c) and hang.is_empty(), "%s væk efter %d slag, og %d hænger i luften: %s" % [l[0], n, hang.size(), ", ".join(hang.slice(0, 5))])


## With the mouse on the goods that is where a throw goes, whatever stands further back.
func _thrown_at_goods() -> void:
	for l: Array in [["flaskerne", StockPlan.BOTTLES, 0.45, 1.0], ["dåserne", StockPlan.PYRAMID, 0.5, 1.0], ["tallerkenerne", StockPlan.PLATES, 0.5, -1.0], ["glassene i montren", StockPlan.SHOWCASE, 0.55, 1.0]]:
		for id: StringName in [&"hammer", &"dumbbell"]:
			var right := 0
			for far: float in [1.5, 2.0, 2.5, 3.0]:
				var s := await _open()
				var r: Rect2 = l[1]
				if l[1] == StockPlan.SHOWCASE:
					s._hurt(_part("Glasmontre"), 99.0, Defs.Mat.GLASS, Color.WHITE, _mid(r), Vector3.FORWARD)
					await frame(40)
				await _before(_mid(r) + Vector3(0, 0, (r.size.y * 0.5 + far) * float(l[3])), Vector3.FORWARD * float(l[3]), id)
				room.camera.jump_to(room.player.global_position)
				var m := _mouse(_mid(r) + Vector3(0, l[2], r.size.y * 0.25 * float(l[3])))
				var had := s.goods.left()
				m.keys = {"grab": true}
				await frame(3)
				m.keys = {}
				await frame(80)
				right += int(s.goods.left() < had)
			ok(right >= 3, "%s kastet efter %s tog noget i %d af 4 kast" % [id, l[0], right])


## The plinths the tins and the toys stood on are no higher than a step, and he gets them too.
func _low_ones() -> void:
	for r: Rect2 in [StockPlan.PYRAMID, StockPlan.TOYS]:
		for id: StringName in [&"sledgehammer", &"splitting_axe" if r == StockPlan.PYRAMID else &"metal_rod", &""]:      # an axe goes on into the wall behind the toys, and has to be wrenched out
			for points: bool in [true, false]:
				if id == &"" and not points:
					continue
				var s := await _open()
				var c: Node3D = s._parts.filter(func(p: Node3D) -> bool: return r.grow(0.01).has_point(Vector2(p.global_position.x, p.global_position.z)))[0]
				s.goods.let_fall(AABB(Vector3(r.position.x, 0, r.position.y), Vector3(r.size.x, 2, r.size.y)))
				await frame(60)
				DebrisBudget.clear()
				var way := Vector3.BACK if r.end.y > 7.0 else Vector3.FORWARD
				var at := _mid(r) - way * (r.size.y * 0.5 + 0.6)
				await _before(at, way, id)
				room.camera.jump_to(at)
				if points:
					_mouse(c.global_position + Vector3.UP * (c.get_meta(&"size") as Vector3).y * 0.5)
				var n := 0
				while n < 6 and not s._fallen.has(c):
					if id and room.player.held == null:
						await give(id)
					room.player.global_position = at
					var m := room.player.source as ScriptedInput
					if m:
						m.keys = {"attack": true}
						for i in 40:
							await frame()
							if room.player.runner.heavy:
								m.keys = {}
						m.keys = {}
					else:
						await hard()
					await frame(45)
					n += 1
				ok(s._fallen.has(c) if id else float(s._harm.get(c, 0.0)) > 0.0, "%s mod det tomme podie i %.2f m%s: brugt %.2f efter %d hårde slag" % [id if id else &"næven", (c.get_meta(&"size") as Vector3).y, " med musen på det" if points else "", s._harm.get(c, 0.0), n])


## Bare fists at a rack: the row he points at has it, high or low.
func _the_row_he_points_at() -> void:
	var right := 0
	var all := 0
	for i in range(0, Goods.one._fields.size() if Goods.one else 45, 3):
		var s := await _open()
		if i >= s.goods._fields.size():
			break
		var f: Dictionary = s.goods._fields[i]
		var mid := (f["box"] as AABB).get_center()
		var on := s.racks.filter(func(r: Rect2) -> bool: return r.grow(0.02).has_point(Vector2(mid.x, mid.z)))
		if on.is_empty() or f["behind"]:
			continue
		await _before(Vector3(mid.x, 0, (on[0] as Rect2).end.y + 0.7), Vector3.FORWARD)
		var m := _mouse(mid)
		m.keys = {"move": Vector3.FORWARD}
		await frame(35)
		m.keys = {"attack": true}
		await frame(4)
		m.keys = {}
		await frame(40)
		all += 1
		if f["left"] < (f["ids"] as Array).size():
			right += 1
		else:
			fact("%s i %.2f m blev ikke rørt" % [s.goods._what[f["ids"][0]], mid.y])
	ok(all >= 6 and right >= all - 1, "næven rørte %d af %d rækker, der blev peget på" % [right, all])
	fact("næven mod reolernes rækker: %d af %d" % [right, all])


## Thrown at a table or a rack he leaves his mark on that too, and in the end it goes.
func _a_man_into_it() -> void:
	for l: Array in [["Podie", 1], ["Flaskereol", 0], ["Reol", 0], ["Reol", 2], ["Bord", 3]]:
		var s := await _open()
		var c := _part(l[0], l[1])
		var size: Vector3 = c.get_meta(&"size")
		var way := Vector3.BACK if c.global_position.z + size.z * 0.5 + 1.7 > 7.0 else Vector3.FORWARD
		var mid := Vector3(c.global_position.x, 0, c.global_position.z)
		var had := 0.0
		var n := 0
		var rack := c in s._frames      # there the first one has cleared the shelves, and the next can lie down on it or go over
		for i in 1 if rack else 9:
			if s._fallen.has(c):
				break
			await _before(mid - way * (size.z * 0.5 + 1.7), way)
			var o := s.spawn_opponent(room.player.global_position + way * 0.85)
			o.passive = true
			o.taken_ns = o.max_ns * 0.65
			await frame(20)
			var m := _mouse(o.hips())
			m.keys = {"grab": true}
			for k in 60:
				await frame()
				if room.player.held is HeldBody:
					break
			m.keys = {}
			m.cursor = c.global_position + Vector3.UP * (size.y * 0.5 if c in s._frames else 0.0)
			await frame(24)
			if room.player.held is HeldBody:
				m.keys = {"grab": true}
				await frame(3)
				m.keys = {}
				await frame(117)
				n += 1
			if i == 0:
				had = float(s._harm.get(c, 0.0))
			o.queue_free()
			await frame(2)
		ok(had > 0.08, "en robot kastet mod %s brugte %.2f af den" % [l[0], had])
		ok(rack or s._fallen.has(c), "%s står endnu efter %d kastede robotter (brugt %.2f)" % [l[0], n, s._harm.get(c, 0.0)])
		fact("%s: den første robot tog %.2f, %s efter %d" % [l[0], had, "væk" if s._fallen.has(c) else "står", n])
