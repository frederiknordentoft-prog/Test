extends TestCase
## T17: the debt. What it comes to, what is taken off it, and that it can be paid without counting anything twice. And what
## is written down about how he plays: numbers, and nothing about who he is.

const LOG := "user://t17_telemetry.jsonl"
var _paid: Array[Array] = []


func run() -> void:
	for i in 5:
		if mine(i):
			await [_adds_up, _can_be_paid, _smashed, _written_down, _measured][i].call()


func _open() -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(3)
	_paid.clear()
	(room as Storeroom).ledger.paid.connect(func(what: PropDef, who: Actor, kr: int, twice: bool) -> void: _paid.append([what.id, who, kr, twice]))
	return room as Storeroom


func _thing(id: StringName) -> Prop:
	for n in tree.get_nodes_in_group("props"):
		if (n as Prop).def.id == id:
			return n
	return null


# --- the rule --------------------------------------------------------------------------------------------------------

func _adds_up() -> void:
	ok(Ledger.worth(1000, 0, false) == 1000 and Ledger.worth(1000, 1, false) == 500 and Ledger.worth(1000, 2, false) == 250, "gentagelser halverer ikke")
	ok(Ledger.worth(1000, 0, true) == 2000 and Ledger.worth(1000, 2, true) == 500, "ramt tæller ikke dobbelt")
	var price := PropRegistry.get_def(&"office_chair").price_kr
	var three: Array[StringName] = [&"office_chair", &"office_chair", &"stapler"]
	var most := price + roundi(price * 0.5) + PropRegistry.get_def(&"stapler").price_kr
	ok(Ledger.most(three) == most, "tre ting kan give %d kr., ikke %d" % [most, Ledger.most(three)])
	ok(Ledger.debt_for(three, 0) == int(most / 100.0) * 100, "gælden for tre ting er %d" % Ledger.debt_for(three))
	var r := await _open()
	var all := 0
	for l in FileAccess.get_file_as_string("res://data/objects.csv").strip_edges().split("\n").slice(1):
		all += int(l.get_slice(";", 9))
	var again := {}                 # one more of the same is worth half of the one before
	for m: Array in StockPlan.MORE:
		again[m[0]] = int(again.get(m[0], 0)) + 1
		all += roundi(PropRegistry.get_def(m[0]).price_kr * pow(0.5, again[m[0]]))
	var things := all
	for k: StringName in r.goods._what:
		all += int(Goods.KINDS[k][2])
	var shop := {}
	for b in r.find_children("*", "StaticBody3D", true, false):
		if b.has_meta(&"whole"):
			shop[b.get_meta(&"whole")] = true
	for c: Node3D in shop:
		all += (c.get_meta(&"kr") as PropDef).price_kr
	ok(r.ledger.owed == int(all / 100.0) * 100, "gælden er %d kr., men tingene, varerne og inventaret koster %d" % [r.ledger.owed, all])
	ok(r.ledger.left == r.ledger.owed, "der er allerede betalt af")
	ok(r.hud.debt.text == "GÆLD " + RoomHud.kroner(r.ledger.owed) and RoomHud.kroner(41300) == "41.300 kr." and RoomHud.kroner(1041300) == "1.041.300 kr.", "der står %s" % r.hud.debt.text)
	# what is written comes and goes on a slip of its own, over the edge and never pale on the way
	for l: Label in [r.hud.keys, r.hud.note]:
		var slip := l.get_parent() as PanelContainer
		if not ok(slip != null and l.get_theme_color("font_color").get_luminance() < 0.2, "%s står løst oven på gulvet" % l.text.left(12)):
			continue
		r.hud._keys_s = RoomHud.FADE_S * 0.5
		r.hud._note_s = RoomHud.FADE_S * 0.5
		for i in 3:
			await tree.process_frame
		var half := slip.offset_top
		ok(slip.visible and slip.modulate.a == 1.0 and l.modulate.a == 1.0, "sedlen bliver bleg, mens den går væk")
		r.hud._keys_s = RoomHud.FADE_S
		r.hud._note_s = RoomHud.FADE_S
		for i in 2:
			await tree.process_frame
		ok(absf(half - slip.offset_top) > 5.0, "sedlen glider ikke ud over kanten")
		r.hud._keys_s = 0.0
		r.hud._note_s = 0.0
		for i in 2:
			await tree.process_frame
		ok(not slip.visible, "sedlen bliver liggende")
	fact("tingene er %s værd, hele butikken %s, gælden er %s" % [RoomHud.kroner(things), RoomHud.kroner(all), RoomHud.kroner(r.ledger.owed)])


## Everything in the room once, nobody hit, nothing that has come back and no combo: the debt is gone, and it is said.
func _can_be_paid() -> void:
	var r := await _open()
	var after := [-1]
	r.ledger.settled.connect(func() -> void: after[0] = _paid.size())
	var whole: Array[Prop] = []
	whole.assign(tree.get_nodes_in_group("props"))
	for p in whole:
		if is_instance_valid(p) and after[0] < 0:
			p._solid(false)
			p.def = p.def.duplicate() as PropDef
			p.def.breaks_into = []                 # nor what is left of it
			PropBreaker.shatter(p, Vector3.ZERO, null)
	var things := r.ledger.owed - r.ledger.left
	# and the shop itself, all by the same blow, so there is no combo in it
	for i in r.goods.count():
		if r.goods._up[i]:
			r.goods._go([i] as Array[int], [Vector3.ZERO] as Array[Vector3], r.goods._at[i].origin, false)
	for c: Node3D in r._parts + r._frames:
		if after[0] < 0 and not r._fallen.has(c):
			r._stand(c, false)
	for b in r.find_children("*", "StaticBody3D", true, false):
		if after[0] < 0 and b.has_meta(&"whole") and not r._fallen.has(b.get_meta(&"whole")):
			r._stand(b.get_meta(&"whole"), false)
	await frame(3)
	ok(after[0] > 0 and r.ledger.left == 0, "alt er smadret, og der mangler stadig %d kr." % r.ledger.left)
	ok(r.ledger.best_times == 1, "det blev til en kombo på x%d" % r.ledger.best_times)
	ok(things > 0 and things < r.ledger.owed, "tingene alene betalte det hele")
	ok(_paid.all(func(l: Array) -> bool: return not l[3]), "noget talte dobbelt, uden at nogen blev ramt")
	ok(r.hud.note.text == "GÆLDEN ER BETALT" and (r.hud.note.get_parent() as Control).visible and r.hud.note.modulate.a > 0.5, "det bliver ikke sagt, at gælden er betalt")
	fact("betalt efter %d ting og stykker inventar, tingene var %s" % [after[0], RoomHud.kroner(things)])
	r.restart()
	await frame(3)
	ok(r.ledger.left == r.ledger.owed and r.ledger.owed > 0, "forfra er gælden der ikke igen")


# --- in the room -----------------------------------------------------------------------------------------------------

## One on the floor, one over somebody's head; then the first has come back.
func _smashed() -> void:
	var r := await _open()
	var plant := _thing(&"potted_plant")
	var price := plant.def.price_kr
	PropBreaker.shatter(plant, Vector3.ZERO, r.player)
	await frame(2)
	ok(r.ledger.left == r.ledger.owed - price, "potteplanten trak %d kr. fra, ikke %d" % [r.ledger.owed - r.ledger.left, price])
	ok(not r.hud.lines().is_empty() and r.hud.lines()[0] == "Potteplante  %s" % RoomHud.kroner(price), "kvitteringen siger %s" % r.hud.lines())
	var p := r.player
	p.global_position = START
	p.intent.aim = Vector3.FORWARD
	var o := add_foe(Vector3(0, 0, -1.15))
	await frame(20)
	await give(&"wine_bottle")
	_paid.clear()
	for i in 4:
		o.taken_ns = 0.0
		await tap("attack")
		await frame(50)
		if not _paid.is_empty():
			break
	var bottle := PropRegistry.get_def(&"wine_bottle").price_kr
	ok(_paid.size() > 0 and _paid[0] == [&"wine_bottle", o, bottle * 2, true], "flasken i hovedet på ham gav %s" % [_paid])
	ok(not r.hud.lines().is_empty() and r.hud.lines()[-1].ends_with("x2"), "der står ikke x2: %s" % r.hud.lines())
	# struck him once, and gone to pieces long after on its own: that is not on him
	var chair := _thing(&"office_chair")
	var e := HitEvent.new()
	e.attacker = p
	e.victim = o
	e.prop = chair
	e.bone = &"UpperChest"
	e.point = o.body_at()
	e.direction = Vector3.FORWARD
	e.impulse_ns = 20.0
	Events.hit_landed.emit(e)
	await frame(Ledger.ON_HIM + 2)
	_paid.clear()
	PropBreaker.shatter(chair, Vector3.ZERO, p)
	ok(_paid.size() == 1 and not _paid[0][3], "stolen talte dobbelt, længe efter den ramte ham")
	# what lures them leaves something of itself behind just then
	r.add_child(load("res://scripts/traits/bait.gd").Rest.new(Vector3.ZERO, [&"fridge_cheese"] as Array[StringName]))
	# back on its shelf after a while, and worth half
	r.player.global_position = Vector3(8.0, 0.0, 5.0)          # and not while he looks
	r.camera.limit = r.extent() * 0.5 - Vector2(5.5, 3.5)
	r.camera.jump_to(r.player.global_position)
	for w: Array in r._refill:
		w[0] = 0.05
	await frame(20)
	var again := _thing(&"potted_plant")
	if ok(again != null, "potteplanten kom ikke igen"):
		_paid.clear()
		PropBreaker.shatter(again, Vector3.ZERO, r.player)
		ok(not _paid.is_empty() and _paid[0][2] == roundi(price * 0.5), "den, der er kommet igen, gav %s, ikke det halve af %d" % [_paid, price])


func _written_down() -> void:
	if FileAccess.file_exists(LOG):
		DirAccess.remove_absolute(LOG)
	var r := await _open()
	ok(r.get_children().all(func(n: Node) -> bool: return not n is Telemetry), "der skrives ned under en test")
	var t := Telemetry.new()
	t.path = LOG
	r.add_child(t)
	r.player.global_position = START
	r.player.intent.aim = Vector3.FORWARD
	var o := add_foe(Vector3(0, 0, -1.15))
	await frame(20)
	await tap("attack")
	await frame(40)
	await give(&"wine_bottle")
	o.taken_ns = 0.0
	await tap("attack")
	await frame(60)
	t.write()
	var text := FileAccess.get_file_as_string(LOG)
	var got: Variant = JSON.parse_string(text)
	if not ok(got is Dictionary, "der står ikke en linje JSON: %s" % text):
		return
	var line := got as Dictionary
	ok(line.size() == 4 and line.has_all(["sekunder", "spillet", "angreb", "traef_med"]), "der står %s" % [line.keys()])
	ok(line["traef_med"].has("wine_bottle") and line["angreb"].has("jab"), "der står ikke, hvad han brugte: %s" % text)
	for where: String in ["angreb", "traef_med"]:
		for k: String in line[where]:
			ok((PropRegistry.has_def(k) or AttackLib.all_ids().has(k) or k in ["kast", "naever"]) and line[where][k] is float, "%s: %s er ikke et tal om en ting eller et slag" % [where, k])
	ok(line["sekunder"] is float and line["spillet"] is float, "tiden er ikke et tal")
	fact(text.strip_edges())
	t.free()
	DirAccess.remove_absolute(LOG)


## tests/measure.gd, which the bots are judged by: a game that comes to a stop has a long pause, also when nothing ever ends it.
func _measured() -> void:
	var m: Node = (load("res://tests/measure.gd") as GDScript).new()
	m._last = now()
	m._event()
	await frame(300)
	var p: Dictionary = m.pauses()
	ok(p["laengste_pause_s"] == 5.0 and p["sekunder_uden_haendelser"] == 3.0, "5 s uden en hændelse til sidst måles som %s" % p)
	m.free()
