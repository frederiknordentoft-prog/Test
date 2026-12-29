extends TestCase
## T28: limbs, weapons and shop at the same time. What runs, what goes off and what is swung breaks arms and legs and goes through what
## the shop sells, the debt and the combo keep up, whoever has something broken still fights in there, and it costs no more than a tick can bear.
##   tools/test t28:0/8

const HELD: Array[StringName] = [&"chainsaw", &"angle_grinder"]
const SWUNG: Array[StringName] = [&"splitting_axe", &"cleaver", &"wrecking_ball"]
const NEW: Array[StringName] = [&"splitting_axe", &"cleaver", &"wrecking_ball", &"gas_bottle", &"chainsaw", &"angle_grinder", &"lawn_mower"]
const TICK_MS := 8.0
const BLAST_MS := 25.0            ## the one tick it goes off in, among the goods

var _broke: Array[StringName] = []


func run() -> void:
	Events.limb_broken.connect(_note)
	var all: Array[Callable] = [_sawn_off_his_feet, _axes, _saws_the_shop, _goes_off_in_the_shop, _mows_the_shop, _fights_on_in_there, _tried_out, _four_and_a_case]
	for i in all.size():
		if mine(i):
			await all[i].call()
	Events.limb_broken.disconnect(_note)


func _note(_o: Node3D, part: StringName, _at: Vector3, _way: Vector3) -> void:
	_broke.append(part)


func _open(foe := false) -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = foe
	host.add_child(room)
	await frame(4)
	return room as Storeroom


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


# --- limbs and weapons -----------------------------------------------------------------------------------------------

## Put to an arm or a leg it goes into that one until it breaks; an arm leaves him standing, a leg does not. And what the test layer says
## is one number for as long as it is in there.
func _sawn_off_his_feet() -> void:
	for id in HELD:
		for zone: int in [0, -1]:
			for side: int in [-1, 1]:
				await fresh(Vector3(0, 0, -1.3))
				var o := room.opponent
				o.max_ns = 1000.0
				await give(id)
				var tests := TestLayer.new()
				room.add_child(tests)
				tests.visible = true
				var want := limb_on(o, zone, side)
				var others := []
				var count := func(e: HitEvent) -> void: others.append(Limbs.part_of(e.bone) != want)
				Events.hit_landed.connect(count)
				_broke.clear()
				room.player.intent.zone = zone
				room.player.intent.part = want
				room.player.intent.attack = true
				var n := 0
				while n < 150 and _broke.is_empty():
					await frame()
					n += 1
				Events.hit_landed.disconnect(count)
				room.player.intent.attack = false
				var name_ := "%s mod %s" % [id, TestLayer.part(want)]
				if not ok(_broke == [want], "%s: der brak %s på %d ticks" % [name_, _broke, n]):
					continue
				ok(others.count(true) <= others.size() / 5, "%s: %d af %d bid sad et andet sted" % [name_, others.count(true), others.size()])
				ok(tests.hits.size() <= 2, "%s: F1 skriver %d tal oven i hinanden" % [name_, tests.hits.size()])
				await frame(20)
				ok(o.is_down() == (zone < 0) and not o.dead, "%s: han %s bagefter" % [name_, "ligger" if o.is_down() else "står"])
				fact("%s brækker på %d ticks, %d bid" % [name_, n, others.size()])


## One hard blow with any of them on an arm or a leg takes that right off; only a leg is too much for the cleaver, which breaks it.
func _axes() -> void:
	for id in SWUNG:
		for zone: int in [0, -1]:
			await fresh(Vector3(0, 0, -1.4))
			var o := room.opponent
			o.max_ns = 1000.0
			await give(id)
			var want := limb_on(o, zone, 1)
			_broke.clear()
			room.player.intent.zone = zone
			room.player.intent.part = want
			await hard()
			await frame(40)
			if id == &"cleaver" and zone < 0:
				ok(_broke.has(want), "%s hårdt mod %s brækker %s" % [id, TestLayer.part(want), _broke])
			else:
				ok(o.limbs.gone.has(want), "%s hårdt mod %s tager den ikke af: %s" % [id, TestLayer.part(want), o.limbs.says()])


# --- weapons and shop ------------------------------------------------------------------------------------------------

## What has gone off the debt, and that it is what all that went to pieces costs, combo and all.
func _bill(s: Storeroom) -> Array:
	var paid := [0, s.ledger.left]
	s.ledger.goods_paid.connect(func(_w: String, _n: int, kr: int) -> void: paid[0] += kr + s.ledger.bonus)
	s.ledger.paid.connect(func(_d: PropDef, _who: Actor, kr: int, _t: bool) -> void: paid[0] += kr + s.ledger.bonus)
	return paid


## Held to them, the saw goes through glass, goods and the wood under them, and the combo runs up while it does.
func _saws_the_shop() -> void:
	for id in HELD:
		for l: Array in [["montren", StockPlan.SHOWCASE, 30], ["flaskerne", StockPlan.BOTTLES, 30], ["dåserne", StockPlan.PYRAMID, 20], ["reolen", Rect2(StockPlan.RACKS[3][0], Vector2(StockPlan.RACKS[3][1], Storeroom.RACK_D)), 3]]:      # the things on a rack go first
			var s := await _open()
			var r: Rect2 = l[1]
			await _before(_mid(r) + Vector3(0, 0, r.size.y * 0.5 + 0.55), Vector3.FORWARD, id)
			var paid := _bill(s)
			var had := s.goods.left()
			var x := [1]
			watch(func() -> void: x[0] = maxi(x[0], s.ledger.combo()))
			s.player.intent.attack = true
			s.player.intent.move = Vector3.FORWARD
			await frame(150)
			s.player.intent.attack = false
			s.player.intent.move = Vector3.ZERO
			await frame(60)
			unwatch()
			var name_ := "%s mod %s" % [id, l[0]]
			var gone := had - s.goods.left()
			ok(gone >= int(l[2]), "%s i 2,5 s tog %d varer" % [name_, gone])
			ok(paid[0] > 0 and paid[1] - s.ledger.left == paid[0], "%s: gælden faldt %d kr., det kostede %d" % [name_, paid[1] - s.ledger.left, paid[0]])
			ok(x[0] >= 2, "%s: komboen kom aldrig i gang" % name_)
			fact("%s i 2,5 s: %d varer, %d kr., kombo x%d" % [name_, gone, paid[0], x[0]])


## Set off beside the case it takes the glass and what is behind it, and what stands round about, a little every tick.
func _goes_off_in_the_shop() -> void:
	for l: Array in [["montren", StockPlan.SHOWCASE], ["flaskerne", StockPlan.BOTTLES], ["dåserne", StockPlan.PYRAMID]]:
		var least := INF
		for t in 3:                     # the best of three: the machine is not alone with us
			var s := await _open()
			var r: Rect2 = l[1]
			var paid := _bill(s)
			var had := s.goods.left()
			var case_: Node3D = s._parts.filter(func(p: Node3D) -> bool: return (p.get_meta(&"kr") as PropDef).display_name == "Glasmontre")[0]
			Blast.off(s, _mid(r) + Vector3(0, 0.55, r.size.y * 0.5 + 0.5), s.player)
			var worst := 0.0
			for i in 60:
				var from := Time.get_ticks_usec()
				await frame()
				worst = maxf(worst, (Time.get_ticks_usec() - from) / 1000.0)
			least = minf(least, worst)
			await frame(60)
			if t > 0:
				continue
			var gone := had - s.goods.left()
			ok(gone >= 20, "en gasflaske ved %s tog %d varer" % [l[0], gone])
			ok(case_.visible == (l[0] != "montren"), "montren %s" % ("står endnu" if case_.visible else "røg, selv om den stod langt væk"))
			ok(paid[1] - s.ledger.left == paid[0] and s.ledger.combo() >= 1, "en gasflaske ved %s: gælden faldt %d kr., det kostede %d" % [l[0], paid[1] - s.ledger.left, paid[0]])
			ok(tree.get_nodes_in_group("blasts").is_empty(), "eksplosionen er her endnu efter 2 s")
			fact("en gasflaske ved %s: %d varer, %d kr." % [l[0], gone, paid[0]])
		ok(least < BLAST_MS, "en gasflaske ved %s koster %.1f ms i det værste tick" % [l[0], least])
		fact("værste tick ved %s: %.1f ms" % [l[0], least])


## Shoved at the tins and the toys it goes in and through them.
func _mows_the_shop() -> void:
	for l: Array in [["dåserne", StockPlan.PYRAMID, 1.0], ["legetøjet", StockPlan.TOYS, -1.0], ["montren", StockPlan.SHOWCASE, 1.0]]:
		var s := await _open()
		var r: Rect2 = l[1]
		var paid := _bill(s)
		var had := s.goods.left()
		var from := _mid(r) + Vector3(0, 0.5, (r.size.y * 0.5 + 1.0) * float(l[2]))
		var m := s.put(&"lawn_mower", from, Vector3(0, PI if l[2] < 0.0 else 0.0, 0))
		await frame(20)
		m.launch(Vector3.FORWARD * 4.0 * float(l[2]), s.player)
		await frame(260)
		var gone := had - s.goods.left()
		ok(gone >= 20, "en tur med klipperen mod %s tog %d varer" % [l[0], gone])
		ok(paid[1] - s.ledger.left == paid[0], "klipperen mod %s: gælden faldt %d kr., det kostede %d" % [l[0], paid[1] - s.ledger.left, paid[0]])
		fact("en tur med klipperen mod %s: %d varer, %d kr." % [l[0], gone, paid[0]])


# --- limbs and shop --------------------------------------------------------------------------------------------------

## With an arm gone, with a leg gone and with both arms gone they still get to him between the shelves, strike him and are struck; and
## thrown into the tins such a one takes them with him.
func _fights_on_in_there() -> void:
	for mask: Array in [[Limbs.ARM_L], [Limbs.ARM_R], [Limbs.LEG_L], [Limbs.ARM_L, Limbs.ARM_R]]:
		var s := await _open()
		var p := s.player
		p.global_position = _mid(StockPlan.SHOWCASE) + Vector3(0, 0, 1.3)
		var o := s.spawn_opponent(_mid(StockPlan.PYRAMID) + Vector3(0, 0, 1.4))
		o.max_ns = 1e6
		await frame(20)
		for part: StringName in mask:
			o._breaks(part, Vector3.LEFT)
		var his := [0, 0]
		var count := func(e: HitEvent) -> void:
			his[0] += int(e.victim == p)
			his[1] += int(e.victim == o)
		Events.hit_landed.connect(count)
		var name_ := ", ".join(o.limbs.says())
		for i in 1500:
			await frame()
			p.taken_ns = 0.0
			p.intent.aim = (o.body_at() - p.global_position).slide(Vector3.UP).normalized()
			p.intent.attack = i > 900 and i % 50 < 3 and o.global_position.distance_to(p.global_position) < 1.6
			if his[0] >= 2 and his[1] >= 1:
				break
		Events.hit_landed.disconnect(count)
		ok(his[0] >= 2, "med %s rammer han kun %d gange i butikken på 25 s" % [name_, his[0]])
		ok(his[1] >= 1, "med %s kan han ikke rammes i butikken" % name_)
		p.intent.attack = false
		s.goods.stand_again()
		o._go_down()
		var had := s.goods.left()
		o.ragdoll.set_physics_process(true)
		s.goods.fell_in(o, _mid(StockPlan.PYRAMID) + Vector3.UP * 0.5, Vector3.FORWARD * 5.0)
		ok(had - s.goods.left() >= 6, "kastet ind i dåserne med %s tager han %d" % [name_, had - s.goods.left()])


## P, M and F1 with all of it: the dummy is sawn to bits and comes up whole again, nobody else stirs, and a thing that goes to pieces on it pays once.
func _tried_out() -> void:
	var s := await _open(true)
	s.tests.visible = true
	s.foes_paused = true
	var p := s.player
	await _before(Vector3(-0.4, 0, 1.2), Vector3.BACK, &"chainsaw")
	s.toggle_dummy()
	await frame(10)
	var d := s.dummy
	var foe := s.opponent if s.opponent != d else (tree.get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return o != d)[0] as Opponent)
	var at := foe.global_position
	p.intent.aim = (d.body_at() - p.global_position).slide(Vector3.UP).normalized()
	p.global_position = d.body_at() - p.intent.aim * 1.25
	_broke.clear()
	p.intent.zone = -1
	p.intent.part = limb_on(d, -1, 1)
	p.intent.attack = true
	await frame(100)
	p.intent.attack = false
	ok(not _broke.is_empty() and d.is_down() and not d.dead, "saven gør ikke noget ved dukkens ben: %s" % [_broke])
	ok(not s.tests.hits.is_empty(), "F1 viser ingen træf med saven")
	ok(foe.global_position.distance_to(at) < 0.3, "han gik %.1f m på pause" % foe.global_position.distance_to(at))
	for i in 1200:
		await frame()
		if not d.is_down() and d.taken_ns == 0.0:
			break
	ok(d.limbs.broken.is_empty() and d.taken_ns == 0.0 and not d.dead, "dukken blev ikke hel igen: %s" % [d.limbs.says()])
	var owed := s.ledger.left
	var g := s.put(&"wine_bottle", d.global_position + Vector3.UP)
	await frame(2)
	var kr := g.def.price_kr
	var e := HitEvent.new()
	e.attacker = p
	e.victim = d
	e.prop = g
	e.impulse_ns = 60.0
	e.direction = Vector3.FORWARD
	e.point = d.body_at() + Vector3.UP
	e.bone = &"UpperChest"
	Events.hit_landed.emit(e)
	PropBreaker.shatter(g, Vector3.ZERO, p)
	await frame(4)
	ok(owed - s.ledger.left <= kr, "en flaske knust på dukken tager %d af gælden, den koster %d" % [owed - s.ledger.left, kr])
	for id in NEW:
		ok(s.homes.any(func(h: Array) -> bool: return h[0] == id), "%s står ikke i butikken" % id)
	ok(s.ledger.worth_all == Ledger.most(s.homes.map(func(h: Array) -> StringName: return h[0])) + s.goods.worth + s._parts.reduce(func(sum: int, c: Node3D) -> int: return sum + (c.get_meta(&"kr") as PropDef).price_kr, 0), "der står noget i butikken, som ikke er med i gælden")


# --- what it costs ---------------------------------------------------------------------------------------------------

## Four of them round him by the full case, and he goes at it with the sledgehammer: on average no more than a tick can bear, and not either
## in the second after the blow.
func _four_and_a_case() -> void:
	var least := INF
	var after := INF
	for t in 2:                         # the better of two, for the same reason
		var s := await _open()
		await _before(_mid(StockPlan.SHOWCASE) + Vector3(0, 0, 1.3), Vector3.FORWARD, &"sledgehammer")
		for i in 4:
			var o := s.spawn_opponent([Vector3(1.6, 0, 2.8), Vector3(2.2, 0, 1.0), Vector3(7.0, 0, 2.8), Vector3(7.0, 0, 1.2)][i], Storeroom.WAVES[-1][i])
			o.max_ns = 1e6
		await frame(10)
		var all := 0.0
		var had := s.goods.left()
		var struck := -1
		var then := 0.0
		s.player.intent.attack = true
		for i in 360:
			var from := Time.get_ticks_usec()
			await frame()
			var ms := (Time.get_ticks_usec() - from) / 1000.0
			s.player.taken_ns = 0.0
			s.player.intent.attack = i % 60 < 30
			all += ms
			if struck < 0 and s.goods.left() < had:
				struck = i
			if struck >= 0 and i < struck + 60:
				then += ms / 60.0
		ok(struck >= 0 and struck < 290, "montren blev aldrig ramt")
		least = minf(least, all / 360.0)
		after = minf(after, then)
	ok(least < TICK_MS and after < TICK_MS, "fire omkring en fyldt montre: %.1f ms pr. tick, %.1f i sekundet efter slaget" % [least, after])
	fact("fire omkring en fyldt montre: %.1f ms pr. tick, %.1f i sekundet efter slaget" % [least, after])
