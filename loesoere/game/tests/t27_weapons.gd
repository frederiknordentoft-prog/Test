extends TestCase
## T27: the worst there is in the shop. Each of them takes more out of an opponent than a sledgehammer and a fire axe do, and is
## through more of the furniture in ten seconds. A ball on a chain hangs and flies like one.
##   tools/test t27:0/12

const STRUCK: Array[StringName] = [&"splitting_axe", &"cleaver", &"wrecking_ball"]      ## what is only swung
const HELD: Array[StringName] = [&"chainsaw", &"angle_grinder"]      ## and what is held down
const OLD: Array[StringName] = [&"sledgehammer", &"fire_axe"]
const LOT: Array[StringName] = [&"filing_cabinet", &"coffee_table", &"microwave", &"bookshelf", &"office_chair", &"printer", &"fridge", &"partition", &"dummy_tv", &"server_unit"]
const LONG_S := 10.0
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_harder, _crushes.bind(STRUCK), _chain, _crushes.bind(HELD), _held, _bot, _mows, _touches, _breaks_off, _stands_still, _says, _bottle, _struck_meanwhile]
	for i in all.size():
		if mine(i):
			await all[i].call()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent:
		_got.append(e)


# --- what it does to somebody ----------------------------------------------------------------------------------------

## A light and a hard blow at an office worker who has met neither, on the body.
func _blow(id: StringName, heavy: bool) -> HitEvent:
	await fresh(Vector3(0, 0, -1.4))
	await give(id)
	_got.clear()
	if heavy:
		await hard()
	else:
		await tap("attack")
	await frame(70)
	return _got[0] if not _got.is_empty() else null


func _harder() -> void:
	var worst := {false: 0.0, true: 0.0}
	for id: StringName in OLD + STRUCK:
		var took := []
		for heavy: bool in [false, true]:
			var e := await _blow(id, heavy)
			if not ok(e != null, "%s %s rammer ikke" % [id, "hårdt" if heavy else "let"]):
				return
			took.append(e.harm_ns())
			if id in OLD:
				worst[heavy] = maxf(worst[heavy], e.harm_ns())
			elif heavy:
				ok(e.harm_ns() > worst[true], "%s hårdt gør %.0f, forhammer eller brandøkse %.0f" % [id, e.harm_ns(), worst[true]])
				ok(room.opponent.dead, "%s hårdt slår ikke kontormanden ud" % id)
		fact("%s: let %.0f, hårdt %.0f af kontormandens 260" % [id, took[0], took[1]])


# --- what it does to the furniture -----------------------------------------------------------------------------------

## One piece after the other is set before him for ten seconds, and he goes at it as fast as he can.
func _in_ten_seconds(id: StringName) -> Array:
	await fresh()
	var p := room.player
	await give(id)
	var gone := [0, 0]
	var it: Prop = null
	var held_down := 0
	var broken := func(t: Node3D, _by: Node3D) -> void:
		if (t as Prop).def.id in LOT:
			gone[0] += 1
			gone[1] += (t as Prop).def.price_kr
	Events.prop_broken.connect(broken)
	for i in int(LONG_S * 60.0):
		if p.held == null:
			break
		var there := is_instance_valid(it) and it.state != Defs.PropState.BROKEN
		if not there or it.nearest(START).distance_to(START) > 1.2:
			var had := it.suffered if there else 0.0          # sent off, it is fetched back as it is
			if there:
				it.queue_free()
			it = _before_him(LOT[gone[0] % LOT.size()])
			it.suffered = had
		p.global_position = START
		p.intent.aim = Vector3.FORWARD
		p.intent.on = it
		held_down = held_down + 1 if not p.runner.heavy or not p.runner.active() and held_down < 6 else 0
		p.intent.attack = p.held.def.can_be_held_down() or held_down > 1 or p.freeze_ticks > 0 and i % 6 < 3          # stuck in the wood, he wrenches
		await frame()
	p.intent.attack = false
	Events.prop_broken.disconnect(broken)
	return gone


func _before_him(id: StringName) -> Prop:
	var pr := room.put(id, START + Vector3(0, 0, -3.0))
	var b := pr.bounds()
	pr.position = START + Vector3(-b.get_center().x, 0.01 - b.position.y, -0.6 - b.end.z)
	if pr.anchor:
		pr.anchor.rest = pr.transform
	pr.reset_physics_interpolation()
	return pr


func _crushes(ids: Array[StringName]) -> void:
	var best := 0
	for id: StringName in OLD + ids:
		var gone := await _in_ten_seconds(id)
		fact("%s: %d stykker inventar på 10 s, %d kr." % [id, gone[0], gone[1]])
		if id in OLD:
			best = maxi(best, gone[0])
		else:
			ok(gone[0] >= best * (2 if id in HELD and PropRegistry.get_def(id).grip == Defs.Grip.LONG else 1), "%s knuser %d stykker på 10 s, forhammer eller brandøkse %d" % [id, gone[0], best])


# --- held down ---------------------------------------------------------------------------------------------------------

## So long until he is out who has never met it, from the press.
func _held() -> void:
	for id in HELD:
		var out := []
		for kind: StringName in [&"kontormand", &"vagt", &"lagermand"]:
			await fresh()
			room.spawn_opponent(START + Vector3(0, 0, -1.35), kind).passive = true
			await frame(12)
			await give(id)
			room.player.intent.attack = true
			var n := 0
			while n < 400 and not room.opponent.dead:
				await frame()
				n += 1
			room.player.intent.attack = false
			out.append(n)
		ok(out[0] < 110 and out[2] < 200, "%s er for længe om at slå dem ud: %s" % [id, out])
		fact("%s holdt nede: kontormanden ude på %.1f s, vagten på %.1f, lagermanden på %.1f" % [id, out[0] / 60.0, out[1] / 60.0, out[2] / 60.0])


## The bot runs it, and does not swing it.
func _bot() -> void:
	for id in HELD:
		await fresh(Vector3(0, 0, -2.5))
		room.opponent.passive = false
		await give(id)
		_got.clear()
		var bot := Bot.new(room, Bot.Style.FASTEST, 5)
		var n := 0
		while n < 500 and not room.opponent.dead:
			bot.read(room.player.intent, room.player.global_position)
			await frame()
			n += 1
		ok(room.opponent.dead and _got.filter(func(e: HitEvent) -> bool: return e.grinds).size() >= 5, "%s: robotspilleren bruger den ikke (%d træf, %d ticks)" % [id, _got.size(), n])
		fact("%s i robotspillerens hænder: %d ticks, %d bid" % [id, n, _got.size()])


# --- a ball on a chain -----------------------------------------------------------------------------------------------

func _chain() -> void:
	await fresh(Vector3(0, 0, -1.7))
	var pr := await give(&"wrecking_ball")
	var p := room.player
	var long := pr.chain._from.distance_to(pr.chain._rest)
	var tip := func() -> Vector3: return pr.global_transform * pr.chain._from
	var ball := func() -> Vector3: return pr.chain._ball.global_transform * pr.chain._rest
	await frame(90)
	var hangs: Vector3 = ball.call() - tip.call()
	ok(hangs.normalized().dot(Vector3.DOWN) > 0.8, "kuglen hænger ikke, når han står stille (%s)" % hangs)
	var seen := {"long": 0.0, "off": INF, "lags": 0.0, "in": INF}
	watch(func() -> void:
		if not is_instance_valid(pr) or p.held != pr:
			return
		seen["long"] = maxf(seen["long"], (ball.call() as Vector3).distance_to(tip.call()))
		seen["in"] = minf(seen["in"], ((ball.call() as Vector3) - p.global_position).slide(Vector3.UP).length())
		var off: float = (ball.call() as Vector3).distance_to(pr.global_transform * pr.chain._rest)
		if p.runner.active() and p.runner.tick == p.runner.def.windup - 4:
			seen["lags"] = off
		if p.runner.active() and p.runner.at_contact():
			seen["off"] = off)
	p.intent.move = Vector3.RIGHT
	await frame(40)
	p.intent.move = Vector3.ZERO
	p.global_position = START
	await frame(20)
	await hard()
	await frame(60)
	ok(seen["long"] < long + 0.01, "kæden strækker sig til %.2f m, den er %.2f" % [seen["long"], long])
	ok(seen["in"] > 0.3, "kuglen går %.2f m fra midten af ham, altså igennem ham" % seen["in"])
	ok(seen["lags"] > 0.15, "kuglen følger skaftet stift i optrækket (%.2f m efter)" % seen["lags"])
	ok(seen["off"] < 0.04, "når det rammer, ses kuglen %.0f cm fra det, der rammer" % (seen["off"] * 100.0))
	fact("slagkugle: %.0f cm efter i optrækket, %.1f cm ved siden af i træffet" % [seen["lags"] * 100.0, seen["off"] * 100.0])
	p.drop_item()
	await frame(90)
	ok((pr.chain._ball.position as Vector3).length() < 0.02, "på gulvet ligger kuglen %.0f cm fra det, man går ind i" % (pr.chain._ball.position.length() * 100.0))


## One shove at each of them in turn, and one down a lane of furniture.
func _mows() -> void:
	for kind: StringName in [&"kontormand", &"vagt", &"lagermand"]:
		await fresh()
		var foe := room.spawn_opponent(START + Vector3(0, 0, -3.6), kind)
		foe.passive = true
		await _shove()
		var out := -1
		for i in 240:
			await frame()
			if foe.dead:
				out = i
				break
		if kind == &"kontormand":
			ok(out >= 0, "én tur med plæneklipperen slår ikke kontormanden ud")
		ok(foe.taken_ns > 150.0, "plæneklipperen tager kun %.0f af %s" % [foe.taken_ns, kind])
		fact("plæneklipper mod %s: %.0f af %.0f, %s" % [kind, foe.taken_ns, foe.max_ns, "ude efter %d ticks" % out if out >= 0 else "ikke ude"])
	await fresh()
	var gone := []
	var note := func(p: Node3D, _by: Node3D) -> void: gone.append(String((p as Prop).def.id))
	Events.prop_broken.connect(note)
	for i in 5:
		var id: StringName = [&"office_chair", &"coffee_table", &"printer", &"microwave", &"bar_stool"][i]
		room.put(id, START + Vector3(0.0, 0.45, -2.6 - 1.1 * i))
	await _shove()
	await frame(240)
	Events.prop_broken.disconnect(note)
	ok(gone.size() >= 4, "én tur gennem fem møbler: kun %s" % [gone])
	fact("én tur gennem fem møbler: %s" % ", ".join(PackedStringArray(gone)))


func _shove() -> void:
	var pr := room.put(&"lawn_mower", START + Vector3(0, 0.5, -1.05))
	await frame(20)
	pr.launch(Vector3.FORWARD * 4.0, room.player)


# --- found by those who looked it over -------------------------------------------------------------------------------

## The bar is in what it saws, whether that lies on the floor or stands on a shelf, high or flat.
func _touches() -> void:
	for id in HELD:
		var off := []
		for on: float in [0.0, 0.85]:
			for what: StringName in [&"hammer", &"stapler", &"printer", &"desk_lamp", &"keyboard", &"microwave", &"filing_cabinet", &"office_chair"]:
				if on > 0.0 and what in [&"filing_cabinet", &"office_chair"]:
					continue
				await fresh()
				var saw := await give(id)
				var pr := _before_him(what)
				if on > 0.0:
					room._block(Vector3(1.6, on, 1.6), START + Vector3(0, on * 0.5, -1.4), null)
					pr.position += Vector3(0, on, -0.05)
					if pr.anchor:
						pr.anchor.rest = pr.transform
				await frame(3)
				var far: Array[float] = []
				var note := func(e: HitEvent) -> void:
					if e.victim != pr or not e.grinds:
						return
					var least := INF
					for i in 11:
						var q := saw.nozzle.global_transform.origin + saw.nozzle.global_basis.y.normalized() * float(saw.nozzle.get_meta(&"long", 0.4)) * i * 0.1
						least = minf(least, pr.nearest(q).distance_to(q))
					far.append(least)
				Events.hit_landed.connect(note)
				room.player.intent.attack = true
				room.player.intent.on = pr
				var n := 0
				while n < 200 and is_instance_valid(pr) and pr.state != Defs.PropState.BROKEN:
					room.player.intent.aim = (pr.global_position - room.player.global_position).slide(Vector3.UP).normalized()
					await frame()
					n += 1
				room.player.intent.attack = false
				Events.hit_landed.disconnect(note)
				if ok(not far.is_empty(), "%s kommer aldrig til %s i %.2f m" % [id, what, on]):
					far.sort()
					off.append(far[far.size() / 2])
					ok(far[-1] < 0.2 and n < 200, "%s saver i %s i %.2f m, %.0f cm fra den, i %d ticks" % [id, what, on, far[-1] * 100.0, n])
		off.sort()
		fact("%s: midterste afstand fra blad til ting %.0f cm, længste %.0f" % [id, off[off.size() / 2] * 100.0, off[-1] * 100.0])


## With the button down and the thing running he rolls, kicks, parries and throws when he wants to, and it goes on when he has.
func _breaks_off() -> void:
	for id: StringName in HELD + ([&"fire_extinguisher"] as Array[StringName]):
		for key: String in ["dodge", "kick", "parry", "grab"]:
			await fresh()
			var pr := await give(id)
			var p := room.player
			p.intent.attack = true
			await frame(40)
			ok(p.doing == Player.Do.SPRAY, "%s kører ikke" % id)
			p.intent.set(key, true)
			var did := false
			for i in 12:
				await frame()
				did = did or (p.doing == Player.Do.DODGE if key == "dodge" else p.body.action == "Punch_Enter" if key == "parry" else p.doing == Player.Do.ATTACK)
				if i == 3:
					p.intent.set(key, false)
			ok(did, "%s kører, og han kan ikke %s" % [id, {"dodge": "rulle", "kick": "sparke", "parry": "parere", "grab": "kaste den"}[key]])
			await frame(80)
			if key == "grab":
				ok(p.held == null and pr.holder == null, "%s sidder fast i hånden" % id)
			else:
				ok(p.doing == Player.Do.SPRAY, "%s går ikke i gang igen, efter at han har brugt %s" % [id, key])


## Struck with the button down, before it runs or while it does, he is thrown out of it, and it goes on when he is himself again. Let go
## of meanwhile it does not.
func _struck_meanwhile() -> void:
	for id: StringName in HELD + ([&"brush_cutter", &"weed_burner", &"fireworks"] as Array[StringName]):
		for c: Array in [[60.0, 40, true], [110.0, 40, true], [60.0, 6, true], [60.0, 40, false]]:
			if id == &"fireworks" and c[1] == 6:
				continue                      # what fills both his arms is knocked out of them on its way back
			await fresh(Vector3(0, 0, -3.0))
			var p := room.player
			p.max_ns = 1e6
			await give(id)
			p.intent.attack = true
			await frame(c[1])
			hit(p, room.opponent, c[0], Vector3.BACK)
			await frame(3)
			ok(p.doing == Player.Do.HURT, "%s: et slag på %.0f stopper ham ikke" % [id, c[0]])
			p.intent.attack = c[2]
			var back := -1
			for i in 90:
				await frame()
				if p.doing == Player.Do.SPRAY:
					back = i
					break
			ok(back >= 0 and back < 60 if c[2] else back < 0, "%s, slået med %.0f efter %d ticks, knappen %s: den går i gang igen efter %d ticks" % [id, c[0], c[1], "nede" if c[2] else "sluppet", back])


## It pulls him in to what it can get to, and nowhere else.
func _stands_still() -> void:
	for id in HELD:
		for lies: bool in [false, true]:
			await fresh(Vector3(0, 0, -1.6) if lies else Vector3.INF)
			await give(id)
			if lies:
				hit(room.opponent, room.player, 4000.0, Vector3.FORWARD)
				await frame(150)
				ok(room.opponent.dead, "han er ikke ude")
			var from := room.player.global_position
			room.player.intent.attack = true
			await frame(180)
			room.player.intent.attack = false
			var way := room.player.global_position.distance_to(from)
			ok(way < 0.25, "%s trækker ham %.2f m på 3 s %s" % [id, way, "hen over en, der er ude" if lies else "ud i den tomme luft"])


## The slip at the bottom says that it is held down and what is left; other things have none.
func _says() -> void:
	await close()
	var s := (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as Storeroom
	s.human = false
	s.with_opponent = false
	host.add_child(s)
	room = s
	await frame(4)
	var slip := s.hud.runs.get_parent() as Control
	ok(not slip.visible, "der står noget om at holde nede, og han har ingenting")
	await give(&"hammer")
	ok(not slip.visible, "der står noget om at holde hammeren nede")
	s.player.drop_item()
	await frame(4)
	var pr := await give(&"chainsaw")
	ok(slip.visible and s.hud.runs.text == "Motorsav: hold venstre nede   ·   14 s tilbage", "med motorsaven står der: %s" % s.hud.runs.text)
	var others: Array[Label] = [s.hud.keys, s.hud.tests]
	for l in others:
		ok(not slip.get_global_rect().intersects((l.get_parent() as Control).get_global_rect()), "sedlen om saven ligger over tasterne")
	pr.get_trait(&"SAW").set("left", 0.0)
	await frame(2)
	ok(s.hud.runs.text.contains("tom"), "den er løbet tør, og der står: %s" % s.hud.runs.text)
	s.player.drop_item()
	await frame(3)
	ok(not slip.visible, "sedlen er der endnu, da han har sluppet saven")


## Swung at him and then gone off beside him it takes half of all he can stand and no more, and one he throws does not come back.
func _bottle() -> void:
	for kind: StringName in [&"vagt", &"lagermand"]:
		await fresh()
		var o := room.spawn_opponent(START + Vector3(0, 0, -4.5), kind)
		o.takes_things = true
		var pr := room.put(&"gas_bottle", START + Vector3(1.0, 0.32, -5.0))
		var took := [0.0, 0.0]                  # by the bottle, and by the blast
		var note := func(e: HitEvent) -> void:
			if e.victim is Player and (e.blast or e.prop and (e.prop as Prop).def.id == &"gas_bottle"):
				took[int(e.blast)] += e.harm_ns()
		Events.hit_landed.connect(note)
		var n := 0
		while is_instance_valid(pr) and n < 700:
			await frame()
			n += 1
		await frame(30)
		Events.hit_landed.disconnect(note)
		ok(took[0] > 40.0 and took[0] + took[1] <= room.player.max_ns * 0.5 + 1.0, "%s: slaget med gasflasken tog %.0f og braget %.0f af %.0f" % [kind, took[0], took[1], room.player.max_ns])
		fact("%s med gasflaske: slaget %.0f, braget %.0f" % [kind, took[0], took[1]])
	for m: float in [3.0, 4.0, 5.0, 7.0]:
		await fresh()
		var p := room.player
		p.global_position = Vector3(0, 0, -room.extent().y * 0.5 + m)
		await give(&"gas_bottle")
		await tap("grab")
		await frame(150)
		ok(p.taken_ns < p.max_ns * 0.2, "kastet mod en væg %.0f m væk tager gasflasken %.0f af ham selv" % [m, p.taken_ns])
