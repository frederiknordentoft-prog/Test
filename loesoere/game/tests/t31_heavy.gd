extends TestCase
## T31: the most violent things there are, each in its own way: a blade that goes through all of them and a whole shelf, a box of fireworks, a
## brush cutter that takes the legs, a gas torch, and bottles that set one another off. And all of it stops when it is let go of.
##   tools/test t31:0/16

const AXE := &"fire_axe"
const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
const TICK_MS := 8.0
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_blade_harm, _blade_through_all, _blade_through_the_row, _blade_in_ten_seconds, _box_harm, _box_in_the_shop, _cutter_harm, _cutter_in_the_shop, _torch_harm, _torch_low_down, _fire_in_the_shop, _held_in_ten_seconds, _all_of_it_stops, _bottles, _seen_from_the_start, _one_shot]
	for i in all.size():
		if mine(i):
			await all[i].call()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_got.append(e)


func _open() -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(4)
	return room as Storeroom


func _before(at: Vector3, towards: Vector3, id: StringName) -> void:
	var p := room.player
	for i in 2:
		p.global_position = at
		p.intent.aim = towards
		p.yaw = atan2(towards.x, towards.z)
		p.rotation.y = p.yaw
		p.body.snap()
		if i == 0:
			await give(id)
	await frame(10)


static func _mid(r: Rect2) -> Vector3:
	return Vector3(r.get_center().x, 0.0, r.get_center().y)


## What a light and a hard blow take out of an office worker, and how hard they drive him, N s.
func _blows(id: StringName) -> Array:
	var out := []
	for heavy: bool in [false, true]:
		await fresh(Vector3(0, 0, -1.4))
		await give(id)
		_got.clear()
		if heavy and PropRegistry.get_def(id).can_be_held_down():
			break
		if heavy:
			await hard()
		else:
			await tap("attack")
		await frame(70)
		if not ok(not _got.is_empty(), "%s %s rammer ikke" % [id, "hårdt" if heavy else "let"]):
			return [0.0, 0.0, 0.0, 0.0]
		out.append(_got[0].harm_ns())
		out.append(_got[0].impulse_ns)
	return out


## `ticks` of whatever goes on: ms a tick, and the worst of them.
func _costs(ticks: int) -> Vector2:
	var all := 0.0
	var worst := 0.0
	for i in ticks:
		var from := Time.get_ticks_usec()
		await frame()
		var ms := (Time.get_ticks_usec() - from) / 1000.0
		all += ms
		worst = maxf(worst, ms)
	return Vector2(all / ticks, worst)


# --- the blade ---------------------------------------------------------------------------------------------------------

## It bites like the worst of them and hardly shoves, and there are more blows in it.
func _blade_harm() -> void:
	var axe := await _blows(AXE)
	var its := await _blows(&"katana")
	fact("katana: let %.0f, hårdt %.0f af kontormandens 260 (brandøksen %.0f og %.0f)" % [its[0], its[2], axe[0], axe[2]])
	ok(its[2] >= 260.0, "katanaen hårdt gør %.0f: det slår ikke en kontormand ud" % its[2])
	ok(its[1] < axe[1] * 0.75 and its[3] < axe[3] * 0.75, "katanaen skubber %.0f og %.0f, øksen %.0f og %.0f" % [its[1], its[3], axe[1], axe[3]])
	ok(PropRegistry.get_def(&"katana").tears >= 2.0, "katanaen river ikke mere af end sin vægt")
	var many := {}
	for id: StringName in [AXE, &"katana"]:
		await fresh()
		await give(id)
		many[id] = 0
		var was := false
		for i in 300:
			room.player.intent.attack = i % 6 < 3
			await frame()
			var now_ := room.player.runner.at_contact()
			many[id] += int(now_ and not was)
			was = now_
	fact("lette slag på 5 s: katana %d, brandøkse %d" % [many[&"katana"], many[AXE]])
	ok(many[&"katana"] >= many[AXE] * 1.25, "katanaen slår %d gange på 5 s, øksen %d" % [many[&"katana"], many[AXE]])


## Three of them round him are all cut by one blow, light or heavy; an axe has the one.
func _blade_through_all() -> void:
	for id: StringName in [AXE, &"katana"]:
		for heavy: bool in [false, true]:
			await fresh()
			for x: float in [-0.9, 0.0, 0.9]:
				add_foe(Vector3(x, 0, -1.5 + absf(x) * 0.5)).max_ns = 1e6
			await frame(12)
			await give(id)
			_got.clear()
			var most := [0]
			watch(func() -> void: most[0] = maxi(most[0], room.player.freeze_ticks))
			if heavy:
				await hard()
			else:
				await tap("attack")
			await frame(50)
			unwatch()
			var who := {}
			for e in _got:
				who[e.victim] = true
			var name_ := "%s %s" % [id, "hårdt" if heavy else "let"]
			ok(who.size() == (3 if id == &"katana" else 1) and _got.size() == who.size(), "%s: ramte %d af 3 med %d træf" % [name_, who.size(), _got.size()])
			if id == &"katana":
				ok(most[0] <= 1, "%s: han står stille i %d ticks" % [name_, most[0]])


## One blow along a rack, the tins and the bottles: it is through the row and not only what stands before him.
func _blade_through_the_row() -> void:
	for l: Array in [["flaskerne", StockPlan.BOTTLES], ["dåserne", StockPlan.PYRAMID], ["legetøjet", StockPlan.TOYS]]:
		var took := {}
		for id: StringName in [AXE, &"katana"]:
			var s := await _open()
			var r: Rect2 = l[1]
			var out := -1.0 if r == StockPlan.TOYS else 1.0
			await _before(_mid(r) + Vector3(0, 0, r.size.y * 0.5 + 0.75) * out, Vector3.FORWARD * out, id)
			var had := s.goods.left()
			var paid := [0]
			s.ledger.goods_paid.connect(func(_w: String, _n: int, kr: int) -> void: paid[0] += kr)
			await hard()
			await frame(60)
			took[id] = [had - s.goods.left(), paid[0]]
		fact("ét hårdt slag i %s: katana %d varer og %d kr., brandøkse %d og %d" % [l[0], took[&"katana"][0], took[&"katana"][1], took[AXE][0], took[AXE][1]])
		ok(took[&"katana"][0] >= took[AXE][0] * 1.6 and took[&"katana"][0] >= 12, "katanaen tager %d varer i %s, øksen %d" % [took[&"katana"][0], l[0], took[AXE][0]])


## So much of the shop's goods in ten seconds along the case, the bottles and the tins, by pressing as fast as he can.
func _goods_in_ten_seconds(id: StringName, held := false) -> Array:
	var all := [0, 0, 0.0, 0]          # pieces, kr., the worst tick, ticks until the first forty of each
	for l: Rect2 in [StockPlan.BOTTLES, StockPlan.PYRAMID, StockPlan.SHOWCASE]:
		var s := await _open()
		await _before(_mid(l) + Vector3(0, 0, l.size.y * 0.5 + 0.7), Vector3.FORWARD, id)
		var had := s.goods.left()
		var owed := s.ledger.left
		for i in 200:
			s.player.intent.attack = held or i % 8 < 4
			s.player.intent.move = Vector3.FORWARD * 0.4
			var from := Time.get_ticks_usec()
			await frame()
			all[2] = maxf(all[2], (Time.get_ticks_usec() - from) / 1000.0)
			all[3] += int(had - s.goods.left() < 40)
		s.player.intent.attack = false
		s.player.intent.move = Vector3.ZERO
		await frame(40)
		all[0] += had - s.goods.left()
		all[1] += owed - s.ledger.left
	return all


func _blade_in_ten_seconds() -> void:
	var axe := await _goods_in_ten_seconds(AXE)
	var its := await _goods_in_ten_seconds(&"katana")
	fact("varer på 10 s: katana %d for %d kr. (værste tick %.1f ms), brandøkse %d for %d kr.; de første 3 x 40 på %.1f s, øksen %.1f" % [its[0], its[1], its[2], axe[0], axe[1], its[3] / 60.0, axe[3] / 60.0])
	ok(its[3] < axe[3] * 0.6, "katanaen er %d ticks om 3 x 40 varer, øksen %d" % [its[3], axe[3]])


# --- the box of fireworks ------------------------------------------------------------------------------------------------

## So long until each of them is out who has never met it, `far` off and held down from the press, s; -1: he is not.
func _until_out(id: StringName, far: float) -> Array[float]:
	var out: Array[float] = []
	for kind: StringName in [&"kontormand", &"vagt", &"lagermand"]:
		await fresh()
		room.spawn_opponent(START + Vector3(0, 0, -far), kind).passive = true
		await frame(12)
		await give(id)
		room.player.intent.attack = true
		var n := 0
		while n < 900 and is_instance_valid(room.opponent) and not room.opponent.dead:
			var to := (room.opponent.body_at() - room.player.global_position).slide(Vector3.UP)
			room.player.intent.aim = to.normalized()
			room.player.intent.move = to.normalized() if to.length() > far + 0.2 else Vector3.ZERO       # who burns runs
			await frame()
			n += 1
		room.player.intent.attack = false
		room.player.intent.move = Vector3.ZERO
		out.append(n / 60.0 if n < 900 else -1.0)
	return out


func _box_harm() -> void:
	var its := await _blows(&"fireworks")
	var out := await _until_out(&"fireworks", 2.5)
	fact("fyrværkeri: et slag med kassen %.0f; holdt mod dem på 2,5 m er kontormanden ude på %.1f s, vagten %.1f, lagermanden %.1f" % [its[0], out[0], out[1], out[2]])
	ok(out[0] > 0.8 and out[0] < 3.5, "fyrværkeriet er %.1f s om en kontormand" % out[0])


## Set off among what the shop sells, with four of them round it: the goods are paid for, and no tick is too long. The best of three: the
## machine is not alone with us.
func _box_in_the_shop() -> void:
	var ms := Vector2.INF
	for t in 3:
		var s := await _open()
		var at := _mid(StockPlan.PYRAMID) + Vector3(0, 0.13, 0.95)
		s.player.global_position = at + Vector3(0, 0, 4.0)
		for i in 4:
			s.spawn_opponent(at + Vector3(-1.5 + i, 0, 1.0 - i % 2), KINDS[i]).passive = true
		var pr := s.put(&"fireworks", at)
		await frame(20)
		var had := s.goods.left()
		var owed := s.ledger.left
		pr.get_trait(&"SALVO").call("_light", s.player)
		ms = ms.min(await _costs(300))
		var gone := had - s.goods.left()
		if t == 0:
			fact("fyrværkeri ved dåserne med fire om sig: %d varer, gælden faldt %d kr." % [gone, owed - s.ledger.left])
			ok(gone >= 25 and owed > s.ledger.left, "fyrværkeriet tog %d varer" % gone)
			ok(tree.get_nodes_in_group("blasts").is_empty(), "noget springer endnu")
		if ms.x < TICK_MS * 0.7:
			break
	fact("fyrværkeriet koster %.1f ms pr. tick, værste %.1f" % [ms.x, ms.y])
	ok(ms.x < TICK_MS, "%.1f ms pr. tick" % ms.x)


# --- the brush cutter ------------------------------------------------------------------------------------------------------

func _cutter_harm() -> void:
	var its := await _blows(&"brush_cutter")
	var out := await _until_out(&"brush_cutter", 1.6)
	fact("buskrydder: et slag med stangen %.0f; holdt nede er kontormanden ude på %.1f s, vagten på %.1f, lagermanden på %.1f" % [its[0], out[0], out[1], out[2]])
	ok(out.all(func(s: float) -> bool: return s > 0.4 and s < 5.0), "buskrydderen er %s s om dem" % str(out))


## Along the tins with four round him: more goes than with the chainsaw in the same time, and no tick is too long.
func _cutter_in_the_shop() -> void:
	var took := {}
	for id: StringName in [&"chainsaw", &"brush_cutter"]:
		var ms := Vector2.INF
		for t in 3:
			var s := await _open()
			await _before(_mid(StockPlan.PYRAMID) + Vector3(0, 0, 1.5), Vector3.FORWARD, id)
			_round_him(s)
			await frame(10)
			var had := s.goods.left()
			var owed := s.ledger.left
			s.player.intent.attack = true
			ms = ms.min(await _costs(240))
			s.player.intent.attack = false
			took[id] = [had - s.goods.left(), owed - s.ledger.left]
			if ms.x < TICK_MS * 0.7:
				break
		fact("%s ved dåserne i 4 s med fire om sig: %d varer, %d kr., %.1f ms pr. tick, værste %.1f" % [id, took[id][0], took[id][1], ms.x, ms.y])
		if id == &"brush_cutter":
			ok(ms.x < TICK_MS, "%s: %.1f ms pr. tick" % [id, ms.x])
	ok(took[&"brush_cutter"][0] >= took[&"chainsaw"][0], "buskrydderen tog %d varer, motorsaven %d" % [took[&"brush_cutter"][0], took[&"chainsaw"][0]])


func _round_him(s: Storeroom) -> void:
	for i in 4:
		s.spawn_opponent(s.player.global_position + Vector3([-1.4, 1.4, -1.2, 1.2][i], 0, [-0.4, -0.4, 0.8, 0.8][i]), KINDS[i]).passive = true


# --- the gas torch ---------------------------------------------------------------------------------------------------------

## So long he has to hold it for them to go down by themselves afterwards, and by holding on.
func _torch_harm() -> void:
	var its := await _blows(&"weed_burner")
	var out := await _until_out(&"weed_burner", 2.0)
	fact("ukrudtsbrænder: et slag med stangen %.0f; holdt nede er kontormanden ude på %.1f s, vagten på %.1f, lagermanden på %.1f" % [its[0], out[0], out[1], out[2]])
	ok(out.all(func(s: float) -> bool: return s > 0.8 and s < 6.0), "ukrudtsbrænderen er %s s om dem" % str(out))
	var short: Array[float] = []
	for kind: StringName in [&"kontormand", &"vagt", &"lagermand"]:
		await fresh()
		var o := room.spawn_opponent(START + Vector3(0, 0, -2.0), kind)
		o.passive = true
		await frame(12)
		await give(&"weed_burner")
		room.player.intent.attack = true
		await frame(60)
		room.player.intent.attack = false
		await frame(330)
		short.append(1.0 if o.dead else o.taken_ns / o.max_ns)
	fact("ét sekund med flammen, og så brænder de selv: kontormand %.0f %%, vagt %.0f %%, lagermand %.0f %%" % [short[0] * 100.0, short[1] * 100.0, short[2] * 100.0])
	ok(short[0] >= 0.8, "han har kun mistet %.0f %% af et sekunds flamme" % (short[0] * 100.0))


## With a controller, which points at nothing, the flame goes at what stands before him, also when it is lower than his hands.
func _torch_low_down() -> void:
	for l: Array in [["bænken", Rect2(-3.6, 6.75, 2.0, 0.5), -1.0], ["podiet", StockPlan.GARDEN, 1.0], ["skrivebordet", Rect2(-5.62, -7.5, 2.45, 0.7), 1.0]]:
		var s := await _open()
		var r: Rect2 = l[1]
		var out: Vector3 = Vector3.BACK * l[2]
		await _before(_mid(r) + out * (r.size.y * 0.5 + 0.7), -out, &"weed_burner")
		var bites := [0]
		var note := func(_e: HitEvent) -> void: bites[0] += 1
		Events.fixed_struck.connect(note)
		s.player.intent.attack = true
		await frame(240)
		s.player.intent.attack = false
		Events.fixed_struck.disconnect(note)
		ok(bites[0] >= 5, "flammen fik kun fat i %s %d gange på 4 s" % [l[0], bites[0]])


## Along a full rack of cardboard with four of them round him, all of it alight: the goods are paid for, no more burns than may, and what it
## costs, the best of three.
func _fire_in_the_shop() -> void:
	var rack: Array = StockPlan.RACKS[2]
	var ms := Vector2.INF
	for t in 3:
		var s := await _open()
		await _before(Vector3((rack[0] as Vector2).x + 1.0, 0, (rack[0] as Vector2).y + 1.9), Vector3.FORWARD, &"weed_burner")
		_round_him(s)
		await frame(10)
		for o: Opponent in tree.get_nodes_in_group("opponents"):
			Fires.of(s).light(o, o.body_at(), s.player)
		var had := s.goods.left()
		var owed := s.ledger.left
		var most := [0]
		watch(func() -> void: most[0] = maxi(most[0], Fires.one.all.size() if is_instance_valid(Fires.one) else 0))
		s.player.intent.attack = true
		ms = ms.min(await _costs(300))
		s.player.intent.attack = false
		await frame(600)
		unwatch()
		if t == 0:
			fact("ild i en fyldt reol med fire om sig, 5 s: %d varer, gælden faldt %d kr., højst %d ildsteder" % [had - s.goods.left(), owed - s.ledger.left, most[0]])
			ok(had - s.goods.left() >= 8 and owed > s.ledger.left, "ilden tog %d varer for %d kr." % [had - s.goods.left(), owed - s.ledger.left])
			ok(most[0] <= Fires.MOST, "der var %d ildsteder" % most[0])
			ok(not is_instance_valid(Fires.one), "det brænder endnu 10 s efter")
		if ms.x < TICK_MS * 0.7:
			break
	fact("ilden koster %.1f ms pr. tick, værste %.1f" % [ms.x, ms.y])
	ok(ms.x < TICK_MS, "%.1f ms pr. tick" % ms.x)


# --- all of them -------------------------------------------------------------------------------------------------------------

## What each of them that is held down takes in ten seconds along the case, the bottles and the tins, and the torch along what burns.
func _held_in_ten_seconds() -> void:
	for id: StringName in [&"fireworks", &"brush_cutter", &"weed_burner"]:
		var its := await _goods_in_ten_seconds(id, true)
		fact("%s: %d varer og %d kr. på 10 s, værste tick %.1f ms" % [id, its[0], its[1], its[2]])
		ok(its[0] >= 40 and its[1] > 0, "%s tog %d varer på 10 s" % [id, its[0]])


## Taken from him, or he is knocked out with it in his hands: whatever it was doing it does no more, and its sound is off.
func _all_of_it_stops() -> void:
	for id: StringName in [&"brush_cutter", &"weed_burner", &"fireworks"]:
		for how: String in ["taget fra ham", "slået ud", "genstart"]:
			await fresh(Vector3(0, 0, -1.8))
			room.opponent.max_ns = 1e6
			var pr := await give(id)
			room.player.intent.attack = true
			await frame(70)
			ok(room.player.doing == Player.Do.SPRAY, "%s: han holder den ikke nede" % id)
			match how:
				"taget fra ham": room.player.drop_item()
				"slået ud":
					room.player.taken_ns = room.player.max_ns
					room.player.dead = true
					room.player.interrupt()
					room.player.drop_item()
				"genstart":
					room.player.intent.attack = false
					room.restart()
			var name_ := "%s, %s" % [id, how]
			await frame(40)
			ok(room.player.doing != Player.Do.SPRAY, "%s: han holder den nede endnu" % name_)
			_got.clear()
			await frame(40)
			var motor: Motor = pr.get_trait(&"REAP" if id == &"brush_cutter" else &"FIRE").motor if is_instance_valid(pr) and id != &"fireworks" else null
			ok(motor == null or not motor._runs and not motor._cut.playing, "%s: den kører" % name_)
			ok(_got.all(func(e: HitEvent) -> bool: return e.burns or id == &"fireworks" and how != "genstart"), "%s: den rammer endnu" % name_)
			if how == "genstart":
				ok(tree.get_nodes_in_group("blasts").is_empty() and not is_instance_valid(Fires.one), "%s: det brænder eller springer endnu" % name_)
			else:
				await frame(420)
				ok(tree.get_nodes_in_group("blasts").is_empty() and not is_instance_valid(Fires.one), "%s: det brænder eller springer endnu efter 8 s" % name_)


## There are five bottles of gas. Of those that stand together the one takes the other with it, and all of it comes off the debt.
func _bottles() -> void:
	var s := await _open()
	var all: Array[Prop] = []
	for p: Prop in tree.get_nodes_in_group("props"):
		if p.def.id == &"gas_bottle":
			all.append(p)
	ok(all.size() >= 4 and all.size() <= 5, "der er %d gasflasker" % all.size())
	for l: Array in [["ved haveredskaberne", Vector3(8.2, 0.35, 1.2)], ["i storkøkkenet", Vector3(-10.6, 0.0, 5.0)], ["ved batteriet", Vector3(3.74, 0.35, 1.22)]]:
		s = await _open()
		s.player.global_position = Vector3(0, 0, 0)
		var went := [0]
		var note := func(_at: Vector3) -> void: went[0] += 1
		Events.blasted.connect(note)
		var popped := [0]
		var pops := func(_at: Vector3) -> void: popped[0] += 1
		Events.cracked.connect(pops)
		var first: Prop = null
		for p: Prop in tree.get_nodes_in_group("props"):
			if p.def.id == &"gas_bottle" and (first == null or p.global_position.distance_to(l[1]) < first.global_position.distance_to(l[1])):
				first = p
		if l[0] == "ved batteriet":
			first.global_position = l[1]          # none stands there, but he can put one
		var owed := s.ledger.left
		var e := HitEvent.new()
		e.attacker = s.player
		e.victim = first
		e.point = first.global_position
		e.direction = Vector3.FORWARD
		e.impulse_ns = 80.0
		first.struck(e)
		var ms := await _costs(330)
		Events.blasted.disconnect(note)
		Events.cracked.disconnect(pops)
		fact("en flaske %s: %d sprang, gælden faldt %d kr., %.1f ms pr. tick, værste %.1f" % [l[0], went[0], owed - s.ledger.left, ms.x, ms.y])
		if l[0] == "ved batteriet":
			ok(went[0] >= 1 and popped[0] >= 4, "%s sprang %d, og af batteriet %d" % [l[0], went[0], popped[0]])
		else:
			ok(went[0] >= 2, "%s sprang kun %d" % [l[0], went[0]])


## One shot from where he begins, at what springs, is not the shop: a tenth of the debt at most.
func _one_shot() -> void:
	for id: StringName in [&"gas_bottle", &"fireworks"]:
		for from: Vector3 in [Vector3(1.0, 0, 3.2), Vector3(0, 0, 3.6), Vector3(2.4, 0, 2.2)]:
			var s := await _open()
			var near: Prop = null
			for p: Prop in tree.get_nodes_in_group("props"):
				if p.def.id == id and (near == null or p.global_position.distance_to(from) < near.global_position.distance_to(from)):
					near = p
			var owed := s.ledger.left
			var e := HitEvent.new()
			e.attacker = s.player
			e.victim = near
			e.point = near.global_transform * near.center_of_mass
			e.direction = (e.point - from).slide(Vector3.UP).normalized()
			e.impulse_ns = 80.0
			near.struck(e)
			await frame(480)
			var went := float(owed - s.ledger.left) / owed
			fact("ét skud mod %s fra %v: %.0f %% af gælden" % [id, from, went * 100.0])
			ok(went <= 0.1, "ét skud mod %s fra %v tog %.0f %% af gælden" % [id, from, went * 100.0])


## At least three of the most violent things are on the screen before he has taken a step.
func _seen_from_the_start() -> void:
	var s := await _open()
	await frame(60)
	var cam := s.camera
	var sees := {}
	for p: Prop in tree.get_nodes_in_group("props"):
		if not p.def.id in [&"katana", &"fireworks", &"brush_cutter", &"weed_burner", &"gas_bottle", &"lawn_mower", &"chainsaw"]:
			continue
		var to := cam.global_transform.affine_inverse() * (p.global_transform * p.center_of_mass)
		var up := tan(deg_to_rad(cam.fov * 0.5)) * -to.z
		if absf(to.y) < up * 0.94 and absf(to.x) < up * 16.0 / 9.0 * 0.96:
			sees[p.def.id] = true
	fact("fra start ses %s" % ", ".join(sees.keys()))
	ok(sees.size() >= 3, "fra start ses kun %s" % str(sees.keys()))
