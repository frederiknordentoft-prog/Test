extends TestCase
## T31: the most violent things there are, each in its own way: a blade that goes through all of them and a whole shelf, a box of fireworks, a
## brush cutter that takes the legs, a gas torch, and bottles that set one another off. And all of it stops when it is let go of.
##   tools/test t31:0/4

const AXE := &"fire_axe"
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_blade_harm, _blade_through_all, _blade_through_the_row, _blade_in_ten_seconds]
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
