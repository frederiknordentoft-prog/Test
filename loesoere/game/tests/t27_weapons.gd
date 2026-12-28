extends TestCase
## T27: the worst there is in the shop. Each of them takes more out of an opponent than a sledgehammer and a fire axe do, and is
## through more of the furniture in ten seconds. A ball on a chain hangs and flies like one.
##   tools/test t27:0/7

const STRUCK: Array[StringName] = [&"splitting_axe", &"cleaver", &"wrecking_ball"]      ## what is only swung
const HELD: Array[StringName] = [&"chainsaw", &"angle_grinder"]      ## and what is held down
const OLD: Array[StringName] = [&"sledgehammer", &"fire_axe"]
const LOT: Array[StringName] = [&"filing_cabinet", &"coffee_table", &"microwave", &"bookshelf", &"office_chair", &"printer", &"fridge", &"partition", &"dummy_tv", &"server_unit"]
const LONG_S := 10.0
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_harder, _crushes.bind(STRUCK), _chain, _crushes.bind(HELD), _held, _bot, _mows]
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
