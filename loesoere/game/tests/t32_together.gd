extends TestCase
## T32: limbs that come off, guns, fire, fireworks and blades at the same time. One rule says what comes off, whoever is on fire or has no
## head never stands idle and is counted once, an arm that lies there burns and is shot like any thing, all of it is paid for, and begun
## again nothing of it is left.
##   tools/test t32:0/16

const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
const TICK_MS := 7.0
const WORST_MS := 20.0             ## and no single one is seen as a jerk
const IDLE_S := 6.0
## What one blow does to an arm. id -> [light, hard]: 0 it stays, 1 it breaks at most, 2 it comes off, -1 it is not asked
const BLOWS := {
	&"metal_rod": [1, 1], &"baseball_bat": [1, 1], &"hammer": [1, 1], &"sledgehammer": [1, 1], &"shotgun": [1, 1], &"pistol": [1, 1], &"nail_gun": [1, 1], &"weed_burner": [1, -1],
	&"brush_cutter": [1, -1], &"fire_axe": [1, 2], &"splitting_axe": [-1, 2], &"wrecking_ball": [-1, 2], &"cleaver": [1, 2], &"katana": [1, 2],
}
## One shot from so far off, m, at that part: what is left of it. 0 whole, 1 broken, 2 gone
const SHOTS := [
	[&"pistol", 3.0, &"RightArm", 1, 1], [&"pistol", 3.0, &"RightArm", 2, 2], [&"pistol", 3.0, &"Head", 1, 2], [&"shotgun", 1.5, &"RightArm", 1, 2], [&"shotgun", 1.5, &"RightLeg", 1, 2],
	[&"shotgun", 1.5, &"Head", 1, 2], [&"shotgun", 6.0, &"RightArm", 1, 0], [&"nail_gun", 2.5, &"RightArm", 30, 1],
]
## What the bot takes first, until each is dry or in pieces: the most violent there is, and what is seen from where he begins.
const NEW: Array[StringName] = [&"chainsaw", &"katana", &"brush_cutter", &"shotgun", &"angle_grinder", &"weed_burner", &"sledgehammer"]
const SEEN: Array[StringName] = [&"fireworks", &"katana", &"brush_cutter", &"weed_burner", &"splitting_axe"]
const NAMES := ["hel", "brækket", "af"]

var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var here := Vector3(-0.4, 0, 1.2)
	var all: Array[Callable] = [_one_rule, _shots, _what_runs, _small_bangs, _loose_arm, _never_idle, _a_burning_wave, _paid_for, _how_long.bind(NEW, here), _how_long.bind(SEEN, here),
		_how_long.bind(SEEN, Vector3(2.4, 0, 2.4)), _how_long.bind(SEEN, Vector3(-2.0, 0, 1.2)), _again_in_the_middle, _tried_out, _four_on_fire, _shotgun_among_four]
	for i in all.size():
		if mine(i):
			await all[i].call()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_got.append(e)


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
	for i in 2:
		p.global_position = at
		p.intent.aim = towards
		p.yaw = atan2(towards.x, towards.z)
		p.rotation.y = p.yaw
		p.body.snap()
		if i == 0 and id:
			await give(id)
	await frame(10)


static func _mid(r: Rect2) -> Vector3:
	return Vector3(r.get_center().x, 0.0, r.get_center().y)


func _stage(id: StringName, far: float, kind := &"kontormand") -> Opponent:
	await fresh()
	var o := room.spawn_opponent(START + Vector3(0, 0, -far), kind)
	o.passive = true
	await frame(12)
	await give(id)
	await frame(14)
	_got.clear()
	return o


func _point(o: Opponent, part: StringName) -> void:
	var i := room.player.intent
	i.who = o
	i.part = part
	i.zone = 1 if part == Limbs.HEAD else -1 if part in [Limbs.LEG_L, Limbs.LEG_R] else 0
	i.aim = (o.body_at() - room.player.global_position).slide(Vector3.UP).normalized()


static func _is(o: Opponent, part: StringName) -> int:
	return 2 if o.limbs.gone.has(part) else 0 if o.limbs.whole(part) else 1


func _loose() -> Array[LooseLimb]:
	var out: Array[LooseLimb] = []
	for n in tree.get_nodes_in_group("props"):
		if n is LooseLimb and not n.is_queued_for_deletion():
			out.append(n)
	return out


## Off with it, by the big axe and nobody swinging it.
func _tear(o: Opponent, bone: StringName, ns := 420.0) -> void:
	var axe := room.put(&"splitting_axe", o.global_position + Vector3(3.0, 0.3, 3.0))
	var e := HitEvent.new()
	e.attacker = room.player
	e.victim = o
	e.prop = axe
	e.bone = bone
	e.point = o.bone_now(bone).origin
	e.direction = Vector3.FORWARD
	e.impulse_ns = ns
	Events.hit_landed.emit(e)
	axe.queue_free()
	axe.remove_from_group("props")


# --- one rule --------------------------------------------------------------------------------------------------------

## The iron bar and the bat break an arm and leave it on him, as everything that is not sharp, and a gun as a club too. What is sharp or
## heavy enough takes it off when it strikes hard, and not with a light blow.
func _one_rule() -> void:
	var said := []
	for id: StringName in BLOWS:
		for heavy: bool in [false, true]:
			var most: int = BLOWS[id][int(heavy)]
			if most < 0:
				continue
			await fresh(Vector3(0, 0, -1.35))
			var o := room.opponent
			o.max_ns = 1e6
			var pr := await give(id)
			unload(pr)
			o.has_met[id] = true
			_got.clear()
			var part := limb_on(o, 0, 1)
			room.player.intent.part = part
			if heavy:
				await hard()
			else:
				await tap("attack")
			await frame(45)
			var ns := 0.0
			for e in _got:
				ns = maxf(ns, Limbs.worth(e) * e.tears)
			var how := "hårdt" if heavy else "let"
			said.append("%s %s %.0f %s" % [id, how, ns, NAMES[_is(o, part)]])
			ok(_is(o, part) == 2 if most == 2 else _is(o, part) <= most, "%s %s mod armen: %s (%.0f N·s)" % [id, how, NAMES[_is(o, part)], ns])
			if id in [&"metal_rod", &"baseball_bat"] and heavy:
				ok(_is(o, part) == 1, "%s hårdt skal brække armen: %s" % [id, NAMES[_is(o, part)]])
	fact("ét slag mod armen, N·s gange tears: " + ", ".join(said))


func _shots() -> void:
	for l: Array in SHOTS:
		var o := await _stage(l[0], l[1])
		if l[2] != Limbs.HEAD:
			o.max_ns = 1e6
		_point(o, l[2])
		await frame(4)
		for n: int in l[3]:
			await tap("attack")
			for i in 700:
				await frame()
				if not is_instance_valid(o) or o.dead or o.doing == Opponent.Do.FIGHT and o.stun_s <= 0.0 and i > (12 if l[0] == &"nail_gun" else 45):
					break
			_point(o, l[2])
			if l[0] == &"nail_gun" and room.player.held:
				room.player.held.get_trait(&"GUN").set("left", 20)
		var name_ := "%d skud med %s mod %s på %.1f m" % [l[3], l[0], l[2], l[1]]
		ok(_is(o, l[2]) == l[4], "%s: %s, ventede %s" % [name_, NAMES[_is(o, l[2])], NAMES[l[4]]])
		ok(o.limbs.gone.size() == int(l[4] == 2), "%s tog %d dele" % [name_, o.limbs.gone.size()])
		if l[2] == Limbs.HEAD:
			ok(o.dead, "%s: han er ikke ude" % name_)
	# nothing goes round a head that has come off
	await fresh(Vector3(0, 0, -2.0))
	Dizzy.on(room.opponent)
	room.opponent.stun_for(3.0)
	await frame(20)
	ok((room.opponent.get_node("Dizzy") as Node3D).visible, "stjernerne ses ikke om hovedet på ham")
	_tear(room.opponent, &"Head", 500.0)
	room.opponent.stun_for(3.0)
	await frame(3)
	ok(not room.opponent.has_node("Dizzy") or not (room.opponent.get_node("Dizzy") as Node3D).visible, "der er stjerner om et hoved, der er røget af")
	# what is no longer there cannot be pointed at: the shot goes where there still is something of him
	var o := await _stage(&"pistol", 3.0)
	o.max_ns = 1e6
	_tear(o, &"RightLowerArm")
	for i in 600:
		await frame()
		if i > 20 and o.doing == Opponent.Do.FIGHT:
			break
	_got.clear()
	_point(o, Limbs.ARM_R)
	await frame(10)
	await tap("attack")
	await frame(4)
	ok(_got.size() == 1 and not o.limbs.lacks(_got[0].bone), "skuddet ramte %s" % ("ham ikke" if _got.is_empty() else "en underarm, der er røget af"))


## What is held down: the cutter and the saw take off what they are in, and the torch and the nails nothing at all.
func _what_runs() -> void:
	for id: StringName in [&"brush_cutter", &"chainsaw", &"weed_burner"]:
		await fresh(Vector3(0, 0, -1.4))
		var o := room.opponent
		o.max_ns = 1e6
		await give(id)
		_got.clear()
		var i := room.player.intent
		if id == &"chainsaw":
			i.part = limb_on(o, 0, 1)
		i.attack = true
		var n := 0
		while n < 240 and (o.limbs.gone.is_empty() or id == &"weed_burner"):
			var to := (o.body_at() - room.player.global_position).slide(Vector3.UP)
			i.aim = to.normalized()
			i.move = to.normalized() if to.length() > 1.5 else Vector3.ZERO
			await frame()
			n += 1
		i.attack = false
		i.move = Vector3.ZERO
		fact("%s holdt mod ham: %s efter %.1f s" % [id, ", ".join(o.limbs.says()) if o.limbs.says() else "alt sidder", n / 60.0])
		ok(o.limbs.gone.is_empty() == (id == &"weed_burner"), "%s i %.1f s: %s" % [id, n / 60.0, o.limbs.says()])


## A bottle of gas takes something off who stands by it. The small ones out of the box of fireworks never do, however many.
func _small_bangs() -> void:
	await fresh(Vector3(0, 0, -3.0))
	var o := room.opponent
	o.max_ns = 1e6
	for i in 20:
		Blast.off(room, o.body_at() + Vector3(0.4, 0.9, 0.2), room.player, Cracker.SIZE)
		await frame(12)
	ok(o.limbs.gone.is_empty(), "fyrværkeriets kugler rev noget af: %s" % ", ".join(o.limbs.says()))
	await fresh(Vector3(0, 0, -3.0))
	Blast.off(room, room.opponent.global_position + Vector3(0.5, 0.6, 0.2), room.player)
	await frame(20)
	ok(not room.opponent.limbs.gone.is_empty(), "en gasflaske lige ved ham tog ingenting")


# --- what lies there ---------------------------------------------------------------------------------------------------

## An arm on the floor catches fire, is shot at and shot to pieces, is struck with and thrown while it burns, and costs nobody anything.
func _loose_arm() -> void:
	for how: String in ["ild", "pistol", "shotgun", "nail_gun", "katana", "brændende", "gasflaske"]:
		var s := await _open()
		await _before(Vector3(0.0, 0, 0.9), Vector3.BACK)
		var o := s.spawn_opponent(Vector3(0.0, 0, 3.0))
		o.passive = true
		o.max_ns = 1e6
		await frame(10)
		_tear(o, &"RightUpperArm")
		await frame(60)
		if not ok(_loose().size() == 1, "%s: der ligger %d løse dele" % [how, _loose().size()]):
			continue
		var arm := _loose()[0]
		var owed := s.ledger.left
		o.remove_from_group("actors")
		o.remove_from_group("opponents")
		o.queue_free()
		await frame(2)
		var p := s.player
		if how in ["pistol", "shotgun", "nail_gun", "katana"]:
			await _before(arm.global_position + Vector3(0, -arm.global_position.y, -1.6 if how != "katana" else -1.0), Vector3.BACK, StringName(how))
			owed = s.ledger.left
			var at := arm.global_position
			var hp := arm.hp
			for i in 60 if how == "nail_gun" else 12:
				if not is_instance_valid(arm) or arm.state == Defs.PropState.BROKEN:
					break
				p.intent.on = arm
				p.intent.aim = (arm.global_position - p.global_position).slide(Vector3.UP).normalized()
				if p.held and p.held.has_trait(&"GUN"):
					p.held.get_trait(&"GUN").set("left", 5)
				await tap("attack")
				await frame(6 if how == "nail_gun" else 50)
			ok(not is_instance_valid(arm) or arm.state == Defs.PropState.BROKEN or arm.global_position.distance_to(at) > 0.1 or arm.hp < hp, "%s rører ikke armen på gulvet" % how)
			p.intent.on = null
		elif how == "gasflaske":
			Blast.off(s, arm.global_position + Vector3(0.4, 0.3, 0.0), p)
			await frame(60)
		else:
			await _before(arm.global_position + Vector3(0, -arm.global_position.y, -1.4), Vector3.BACK, &"weed_burner")
			owed = s.ledger.left
			for i in 120:
				if not is_instance_valid(arm) or is_instance_valid(Fires.one) and Fires.one.burning(arm):
					break
				p.intent.on = arm
				p.intent.aim = (arm.global_position - p.global_position).slide(Vector3.UP).normalized()
				p.intent.attack = true
				await frame()
			p.intent.attack = false
			p.intent.on = null
			if not ok(is_instance_valid(arm) and is_instance_valid(Fires.one) and Fires.one.burning(arm) != null, "ukrudtsbrænderen tænder ikke en løs arm"):
				continue
			await frame(2)
			p.drop_item()
			await frame(60)
			ok(is_instance_valid(arm) and float(arm.get_meta(&"burnt", 0.0)) > 0.0, "en brændende arm bliver ikke sort")
			if how == "brændende" and is_instance_valid(arm):
				p._hold(arm)
				await frame(20)
				ok(p.held == arm, "han kan ikke holde en brændende arm")
				await tap("attack")
				await frame(40)
				await tap("grab")
				await frame(40)
				ok(p.held == null, "en brændende arm slipper ham ikke")
			await frame(600)
			ok(not is_instance_valid(Fires.one), "en løs arm brænder endnu efter 10 s")
		await frame(60)
		var fell := owed - s.ledger.left
		if how in ["ild", "brændende"]:
			ok(fell == 0 or how == "brændende", "armen tog %d kr. af gælden" % fell)


# --- on fire, without a head, and full of nails ------------------------------------------------------------------------

## Whatever is off him and whatever burns, each of them does something or is out: he never stands or lies there for long.
func _never_idle() -> void:
	var ways: Array[Array] = [[], [&"RightUpperArm"], [&"LeftLowerArm", &"RightUpperArm"], [&"LeftLowerLeg"], [&"RightUpperLeg", &"LeftUpperArm"], [&"LeftLowerLeg", &"RightLowerLeg"], [&"Head"]]
	for w in ways.size():
		for fire_first: bool in [false, true]:
			await fresh()
			var o := room.spawn_opponent(START + Vector3(0, 0, -2.6), KINDS[(w + int(fire_first)) % 4])
			o.max_ns = 1e6
			await frame(20)
			if fire_first:
				Fires.of(room).light(o, o.body_at(), room.player)
				await frame(30)
			for b: StringName in ways[w]:
				_tear(o, b)
				await frame(3)
			if not fire_first and not o.dead:
				Fires.of(room).light(o, o.body_at(), room.player)
			for i in 5:
				Nails.stick_in(o, &"UpperChest", o.bone_now(&"UpperChest").origin, Vector3.FORWARD)
			var idle := 0
			var worst := 0
			var was := o.global_position
			var name_ := "%s, %s af, %s" % [o.kind.id, ", ".join(ways[w]) if ways[w] else "intet", "ild først" if fire_first else "ild bagefter"]
			var his := [0]
			var count := func(e: HitEvent) -> void: his[0] += int(e.attacker == o)
			Events.hit_landed.connect(count)
			for i in 1200:
				await frame()
				room.player.taken_ns = 0.0
				if o.dead:
					break
				if i % 30 == 0:
					idle = 0 if o.global_position.distance_to(was) > 0.08 or his[0] > 0 or o.runner.active() else idle + 30
					his[0] = 0
					was = o.global_position
					worst = maxi(worst, idle)
			Events.hit_landed.disconnect(count)
			ok(worst <= IDLE_S * 60.0, "%s: han gør ingenting i %.1f s" % [name_, worst / 60.0])
			for i in 700 if o.dead else 0:             # what came off him may have caught it
				if not is_instance_valid(Fires.one):
					break
				await frame()
			ok((o.dead or o.burn_s <= 0.0) and not is_instance_valid(Fires.one), "%s: det brænder endnu efter 20 s" % name_)
			if o.limbs.done_for() or o.limbs.gone.has(Limbs.HEAD):
				ok(o.dead, "%s: han er ikke ude" % name_)
			else:
				ok(not o.dead and o.charred, "%s: %s" % [name_, "han gik ud" if o.dead else "han er ikke sort"])


## A whole wave of four, one shot in the head, one burnt, one blown up and one cut down: each is counted once, and the next four come.
func _a_burning_wave() -> void:
	var s := await _open(true)
	s.player.max_ns = 1e6
	s.waves = Storeroom.WAVES.size() - 1
	s.next_wave()
	var most := 0
	for i in 3000:
		await frame()
		s.player.taken_ns = 0.0
		most = maxi(most, s.standing())
		if most == 4:
			break
	if not ok(most == 4, "der kom kun %d på én gang" % most):
		return
	var out := s.total_out
	var four := tree.get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return not o.dead)
	for i in 4:
		var o := four[i] as Opponent
		match i:
			0: _tear(o, &"Head", 500.0)
			1: Fires.of(s).light(o, o.body_at(), s.player)
			2: Blast.off(s, o.global_position + Vector3(0.4, 0.6, 0.0), s.player)
			3: _tear(o, &"LeftUpperLeg")
		await frame(5)
	for i in 1500:
		await frame()
		s.player.taken_ns = 0.0
		for o: Opponent in four:
			if is_instance_valid(o) and not o.dead and i % 60 == 59:
				Fires.of(s).light(o, o.body_at(), s.player)
		if four.all(func(o: Variant) -> bool: return not is_instance_valid(o) or (o as Opponent).dead):
			break
	ok(four.all(func(o: Variant) -> bool: return not is_instance_valid(o) or (o as Opponent).dead), "bølgen blev aldrig slået ud")
	ok(s.total_out - out == 4, "fire ude blev talt som %d" % (s.total_out - out))
	var next := 0
	for i in 2400:
		await frame()
		s.player.taken_ns = 0.0
		next = maxi(next, s.standing())
		if next == 4:
			break
	ok(next == 4, "efter bølgen kom der kun %d" % next)


# --- paid for ----------------------------------------------------------------------------------------------------------

## Every one of them on the case, the tins and a rack: what goes is what comes off the debt, neither more nor less, and it runs up a combo.
func _paid_for() -> void:
	for id: StringName in [&"pistol", &"shotgun", &"nail_gun", &"katana", &"brush_cutter", &"weed_burner", &"fireworks"]:
		for l: Array in [["montren", StockPlan.SHOWCASE], ["dåserne", StockPlan.PYRAMID], ["flaskerne", StockPlan.BOTTLES]]:
			var s := await _open()
			var r: Rect2 = l[1]
			await _before(_mid(r) + Vector3(0, 0, r.size.y * 0.5 + (0.9 if id != &"fireworks" else 2.0)), Vector3.FORWARD, id)
			var paid := [0]
			s.ledger.goods_paid.connect(func(_w: String, _n: int, kr: int) -> void: paid[0] += kr + s.ledger.bonus)
			s.ledger.paid.connect(func(_d: PropDef, _who: Actor, kr: int, _t: bool) -> void: paid[0] += kr + s.ledger.bonus)
			var owed := s.ledger.left
			var had := s.goods.left()
			var x := [1]
			watch(func() -> void: x[0] = maxi(x[0], s.ledger.combo()))
			if s.player.held.has_trait(&"GUN") or id == &"fireworks":          # the mouse is on what stands there
				var from := s.player.global_position + Vector3.UP * 1.25
				var hit := s.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, _mid(r) + Vector3.UP * (0.7 if r != StockPlan.PYRAMID else 0.4), Layers.WORLD | Layers.GOODS))
				s.player.intent.stands = hit["collider"]
				s.player.intent.at = hit["position"]
			var held_down: bool = s.player.held.def.can_be_held_down() or id == &"nail_gun"
			for i in 300:
				s.player.intent.attack = held_down or i % 40 < 4
				await frame()
			s.player.intent.attack = false
			await frame(240)
			unwatch()
			var name_ := "%s mod %s" % [id, l[0]]
			ok(owed - s.ledger.left == paid[0] and paid[0] > 0, "%s: gælden faldt %d kr., det kostede %d" % [name_, owed - s.ledger.left, paid[0]])
			ok(had > s.goods.left(), "%s tog ingen varer" % name_)
			ok(x[0] >= 2 or l[0] != "dåserne", "%s: komboen kom aldrig i gang" % name_)
			fact("%s i 5 s: %d varer, %d kr., kombo x%d" % [name_, had - s.goods.left(), paid[0], x[0]])


## One who takes the most violent things there are, each until it is dry or in pieces, is still not done with the shop in five minutes, wherever
## he begins.
func _how_long(firsts: Array[StringName], from: Vector3) -> void:
	seed(4)
	var s := await _open()
	var bot := SmashBot.new(s)
	bot.firsts = firsts
	s.player.global_position = from
	s.camera.limit = s.extent() * 0.5 - Vector2(5.5, 3.5)
	while s.ledger.left > 0 and s.ledger.ticks < 12 * 3600:
		s.player.source = bot
		await frame()
	var min_ := s.ledger.ticks / 3600.0
	fact("med %s først, fra %v, er gælden betalt på %.1f min." % [firsts[0], from, min_])
	ok(s.ledger.left == 0 and min_ > 5.0, "med %s først, fra %v, var gælden %d kr. efter %.1f min." % [firsts[0], from, s.ledger.left, min_])


# --- begun again -------------------------------------------------------------------------------------------------------

## R in the middle of fire, shots, fireworks and a headless one: nothing of it is there afterwards, and the shop stands as it was, less what is paid.
func _again_in_the_middle() -> void:
	var s := await _open(true)
	s.player.max_ns = 1e6
	await frame(30)
	var things := tree.get_nodes_in_group("props").size()
	var row := s.goods.left()
	for how: StringName in [&"weed_burner", &"shotgun", &"nail_gun", &"fireworks", &"brush_cutter", &"katana"]:
		await _before(_mid(StockPlan.PYRAMID) + Vector3(0.2, 0, 2.2), Vector3.FORWARD, how)
		for k in 3:
			var o := s.spawn_opponent(s.player.global_position + Vector3(k - 1.0, 0, -1.3), KINDS[k])
			o.max_ns = 1e6
			if k == 0:
				_tear(o, &"Head", 500.0)
			elif k == 1:
				Fires.of(s).light(o, o.body_at(), s.player)
				_tear(o, &"RightUpperArm")
		s.player.intent.attack = true
		await frame(52)
		Blast.off(s, _mid(StockPlan.BOTTLES) + Vector3(0, 0.5, 1.0), s.player)
		await frame(2)
		var owed := s.ledger.left
		s.player.intent.attack = false
		await tap("restart")
		await frame(2)
		var name_ := "R med %s" % how
		ok(tree.get_nodes_in_group("blasts").is_empty() and tree.get_nodes_in_group("fires").is_empty() and not is_instance_valid(Fires.one), "%s: det brænder eller springer endnu" % name_)
		ok(_loose().is_empty(), "%s: der ligger %d løse dele" % [name_, _loose().size()])
		ok(Nails.count() == 0, "%s: der sidder %d søm" % [name_, Nails.count()])
		ok(tree.get_nodes_in_group("props").size() == things and s.goods.left() == row, "%s: %d ting af %d, %d varer af %d" % [name_, tree.get_nodes_in_group("props").size(), things, s.goods.left(), row])
		ok(s.ledger.left <= owed and s.ledger.left > 0, "%s: gælden gik fra %d til %d" % [name_, owed, s.ledger.left])
		ok(not s.player.body.spraying and s.player.held == null, "%s: han har stadig noget i hånden" % name_)
		await frame(200)
		ok(not is_instance_valid(Fires.one) and s.goods.left() == row, "%s: der sker stadig noget 3 s efter" % name_)
		s.player.max_ns = 1e6


## P, M and F1 with all of it: the dummy burns, loses his arms and his head, is full of nails and black, and comes up as new; he who has
## a pause stirs only while he burns.
func _tried_out() -> void:
	var s := await _open(true)
	s.tests.visible = true
	await frame(30)
	s.foes_paused = true
	await _before(Vector3(-0.4, 0, 1.2), Vector3.BACK)
	s.toggle_dummy()
	await frame(10)
	var d := s.dummy
	for l: Array in [[&"Head", "hovedet"], [&"RightUpperArm", "armen"], [&"LeftUpperLeg", "benet"]]:
		_tear(d, l[0], 500.0)
		Fires.of(s).light(d, d.body_at(), s.player)
		for i in 6:
			Nails.stick_in(d, &"UpperChest", d.bone_now(&"UpperChest").origin, Vector3.FORWARD)
		await frame(90)
		ok(not d.dead and d.charred and not d.limbs.gone.is_empty(), "dukken uden %s: ude %s, sort %s, %s" % [l[1], d.dead, d.charred, d.limbs.says()])
		ok(not s.tests.hits.is_empty(), "F1 viser intet")
		var n := 0
		while n < 1500 and (d.is_down() or d.taken_ns > 0.0 or d.charred or not d.limbs.broken.is_empty()):
			await frame()
			n += 1
		ok(n < 1500, "dukken blev ikke som ny uden %s: sort %s, %s, %.0f" % [l[1], d.charred, d.limbs.says(), d.taken_ns])
		ok(Nails.count() == 0, "dukken har stadig %d søm i sig" % Nails.count())
	# he with a pause who gets a pistol does not point it
	var o := tree.get_nodes_in_group("opponents").filter(func(x: Opponent) -> bool: return x != d and not x.dead)[0] as Opponent
	Fires.of(s).light(o, o.body_at(), s.player)
	await frame(400)
	var at := o.global_position
	await frame(120)
	ok(o.dead or o.global_position.distance_to(at) < 0.3 or o.is_down(), "på pause går han %.1f m, når ilden er slukket" % o.global_position.distance_to(at))


# --- what it costs -----------------------------------------------------------------------------------------------------

func _four_awake(s: Storeroom) -> void:
	for i in 4:
		var o := s.spawn_opponent(s.player.global_position + Vector3([-1.6, 1.6, -1.2, 1.2][i], 0, [0.2, 0.2, 1.4, 1.4][i]), Storeroom.WAVES[-1][i])
		o.max_ns = 1e6


## `each`: every tick. ms a tick on average, and the worst.
func _ms(ticks: int, each: Callable) -> Vector2:
	var all := 0.0
	var worst := 0.0
	for i in ticks:
		each.call(i)
		var from := Time.get_ticks_usec()
		await frame()
		var ms := (Time.get_ticks_usec() - from) / 1000.0
		all += ms
		worst = maxf(worst, ms)
	return Vector2(all / ticks, worst)


## Four that fight, all of them on fire and two without an arm, by a full rack that burns. The best of three: the machine is not alone with us.
func _four_on_fire() -> void:
	var rack: Array = StockPlan.RACKS[2]
	var least := Vector2.INF
	for t in 3:
		var s := await _open()
		await _before(Vector3((rack[0] as Vector2).x + 1.0, 0, (rack[0] as Vector2).y + 1.9), Vector3.FORWARD, &"weed_burner")
		_four_awake(s)
		await frame(10)
		var them := tree.get_nodes_in_group("opponents")
		_tear(them[0], &"RightUpperArm")
		_tear(them[1], &"LeftLowerArm")
		await frame(5)
		least = least.min(await _ms(300, func(i: int) -> void:
			s.player.taken_ns = 0.0
			s.player.intent.attack = true
			if i % 100 == 0:
				for o: Opponent in them:
					Fires.of(s).light(o, o.body_at(), s.player)))
		s.player.intent.attack = false
		if least.x < TICK_MS * 0.8 and least.y < WORST_MS:
			break
	fact("fire i brand ved en brændende reol: %.1f ms pr. tick, værste %.1f" % [least.x, least.y])
	ok(least.x <= TICK_MS and least.y < WORST_MS, "fire i brand: %.1f ms pr. tick, værste %.1f" % [least.x, least.y])


## The shotgun into full racks with four of them awake round him.
func _shotgun_among_four() -> void:
	var least := Vector2.INF
	for t in 3:
		var s := await _open()
		var rack: Array = StockPlan.RACKS[3]
		await _before(Vector3((rack[0] as Vector2).x + 1.0, 0, (rack[0] as Vector2).y + 1.9), Vector3.FORWARD, &"shotgun")
		for thing: Prop in tree.get_nodes_in_group("props"):
			var path := PropRegistry.BROKEN % [thing.def.id, thing.def.id]
			ok(not ResourceLoader.exists(path) or ResourceLoader.has_cached(path), "stykkerne af %s læses først fra disken, når den går i stykker" % thing.def.id)
		_four_awake(s)
		await frame(10)
		var had := s.goods.left()
		least = least.min(await _ms(300, func(i: int) -> void:
			s.player.taken_ns = 0.0
			if s.player.held and s.player.held.has_trait(&"GUN"):
				s.player.held.get_trait(&"GUN").set("left", 5)
			s.player.intent.attack = i % 50 < 4))
		s.player.intent.attack = false
		if t == 0:
			fact("haglgeværet i en fyldt reol med fire om sig: %d varer på 5 s" % (had - s.goods.left()))
		if least.x < TICK_MS * 0.8 and least.y < WORST_MS:
			break
	fact("haglgeværet i en fyldt reol med fire om sig: %.1f ms pr. tick, værste %.1f" % [least.x, least.y])
	ok(least.x <= TICK_MS and least.y < WORST_MS, "haglgeværet: %.1f ms pr. tick, værste %.1f" % [least.x, least.y])
