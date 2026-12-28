extends TestCase
## T12: a blow or a throw that is held back gets harder, most of all when it is let go just as the ring closes. Where on
## him it lands counts, and he aims it. A pole is far worse to be hit with than the back of a chair. The first of every kind
## of thing takes him unprepared.

const WAITS := {"let go at once": 0, "half": 20, "just in time": 40, "too long": 70}
var _got: HitEvent


func run() -> void:
	Events.hit_landed.connect(_note)
	await _harder(&"metal_rod", "attack")
	await _harder(&"", "attack")
	await _harder(&"office_chair", "grab")
	await _zones()
	await _things()
	await _unprepared()
	await _soft()
	await _meanwhile()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and _got == null:
		_got = e


## Holds the button until the blow has been held back for `wait` ticks; 0: lets go as soon as it is a hard one.
func _held(button: String, wait: int, zone := 0) -> HitEvent:
	var p := room.player
	_got = null
	p.intent.zone = zone
	p.intent.set(button, true)
	for i in 120:
		await frame()
		if p.charge >= wait if wait > 0 else p.runner.heavy or p.runner.active() and button == "grab":
			break
	p.intent.set(button, false)
	await frame(60)
	return _got


func _harder(thing: StringName, button: String) -> void:
	var took := {}
	for how: String in WAITS:
		if thing == &"" and WAITS[how] == 0:
			continue
		await fresh(Vector3(0, 0, -2.4 if button == "grab" else -1.3))
		if thing:
			await give(thing)
		var e := await _held(button, WAITS[how])
		if not ok(e != null, "%s %s, %s: rammer ikke" % [thing, button, how]):
			return
		took[how] = e.impulse_ns
	fact("%s %s holdt tilbage: %s" % [thing if thing else &"næve", button, took])
	var least: float = took.get("let go at once", AttackLib.get_attack(&"cross").impulse_ns)
	ok(took["half"] > least * 1.15, "%s %s: halvt opladet er ikke hårdere" % [thing, button])
	ok(took["too long"] > took["half"] * 1.1, "%s %s: helt opladet er ikke hårdere end halvt" % [thing, button])
	ok(took["just in time"] > took["too long"] * 1.05, "%s %s: rigtig timing er intet værd" % [thing, button])


## Aimed at the head it lands on the head, at the legs on the legs, at neither in between; and the head is worst.
func _zones() -> void:
	for id: StringName in [&"metal_rod", &"office_chair", &"shelf_board", &"chair_back"]:
		for button: String in ["attack", "grab"]:
			var harm := {}
			var low := INF
			for zone: int in [1, 0, -1]:
				await fresh(Vector3(0, 0, -2.6 if button == "grab" else -1.3))
				await give(id)
				var e := await _held(button, 0, zone)
				var what := "%s %s mod %s" % [id, button, ["benene", "kroppen", "hovedet"][zone + 1]]
				if not ok(e != null, "%s rammer ikke" % what):
					continue
				harm[zone] = e.hurt
				low = e.seen_at().y
				fact("%s: %.2f m oppe (%s), %.0f N·s, gør %.0f" % [what, e.seen_at().y, e.bone, e.impulse_ns, e.harm_ns()])
			ok(harm.get(1, 0.0) > harm.get(0, INF) * 1.3, "%s %s: hovedet er ikke værre end kroppen (%s)" % [id, button, harm])
			ok(low < 0.95, "%s %s mod benene lander %.2f m oppe" % [id, button, low])


func _things() -> void:
	var harm := {}
	for id: StringName in [&"metal_rod", &"chair_back"]:
		await fresh(Vector3(0, 0, -1.3))
		await give(id)
		var e := await _held("attack", 0)
		harm[id] = e.harm_ns() if e else 0.0
	fact("hårdt slag på kroppen: stang %.0f, ryglæn %.0f" % [harm[&"metal_rod"], harm[&"chair_back"]])
	ok(harm[&"metal_rod"] > harm[&"chair_back"] * 2.0, "stangen er ikke dobbelt så slem som et ryglæn: %s" % harm)
	# held back until the ring closes and aimed at the head, one blow with the pole is enough
	await fresh(Vector3(0, 0, -1.3))
	await give(&"metal_rod")
	var last := await _held("attack", 40, 1)
	if not ok(last != null, "stangen med fuld kraft rammer ikke"):
		return
	fact("stang, fuld kraft, hovedet: %.2f m oppe, %.0f N·s, gør %.0f" % [last.seen_at().y, last.impulse_ns, last.harm_ns()])
	ok(room.opponent.dead, "stangen i hovedet med fuld kraft slår ham ikke ud (%.0f af %.0f)" % [room.opponent.taken_ns, room.opponent.max_ns])


## The first time he is struck with a thing it costs him more than the next time, whatever it is; then it takes another thing.
## A fist never does, and what only rolls against him hardly.
func _unprepared() -> void:
	await fresh(Vector3(0, 0, -1.3))
	var more: Array[float] = []
	for id: StringName in [&"", &"chair_back", &"chair_back", &"pillow"]:
		room.opponent.global_position = START + Vector3(0, 0, -1.3)
		room.player.drop_item()
		if id:
			await give(id)
		_got = null
		await tap("attack")
		await frame(60)
		if not ok(_got != null, "%s rammer ikke" % (id if id else &"næven")):
			return
		more.append(_got.startles)
	fact("første gang oveni: næve %.0f, ryglæn %.0f og så %.0f, pude %.0f N·s" % more)
	ok(more[0] == 0.0 and more[2] == 0.0, "næven eller det samme ryglæn igen overrumpler ham: %s" % [more])
	ok(more[1] > 20.0 and more[3] < 5.0, "en ny ting overrumpler ham ikke: %s" % [more])
	var e := HitEvent.new()
	e.victim = room.opponent
	e.prop = room.put(&"canned_food", START + Vector3(2.0, 0.5, 0.0))
	e.point = START
	e.impulse_ns = e.kg * 1.0
	HitResolver._weigh(e)
	ok(e.startles < HitResolver.NEW_NS * (e.prop as Prop).def.bite * 0.3, "en dåse, der triller mod ham, overrumpler ham (%.0f N·s)" % e.startles)


const SOFT: Array[StringName] = [&"pillow", &"mattress", &"beanbag", &"rug", &"yoga_mat", &"exercise_ball", &"baguette", &"dummy_tv", &"flour_bag", &"duct_tape", &"resistance_band", &"egg_tray", &"anniversary_cake"]
const HARD: Array[StringName] = [&"hammer", &"sledgehammer", &"fire_axe", &"kettlebell"]

## A hard blow, the first one: all of what the soft ones cost him, startle and all, is less than one kick; the hard ones take
## at least half of him. And the soft ones still move him as before.
func _soft() -> void:
	var said := PackedStringArray()
	for id: StringName in SOFT + HARD:
		await fresh(Vector3(0, 0, -1.3))
		var h := await give(id)
		var shove := h.def.shove
		var e := await _held("attack", 0)
		if not ok(e != null, "%s rammer ikke" % id):
			continue
		said.append("%s %.0f" % [id, e.harm_ns()])
		if id in HARD:
			ok(e.harm_ns() > 130.0, "%s er hård og gør kun %.0f" % [id, e.harm_ns()])
			continue
		ok(e.harm_ns() < 30.0, "%s er blød og gør %.0f" % [id, e.harm_ns()])
		ok(shove >= 0.5 and e.blow_ns() >= e.impulse_ns * shove * e.into_him * 0.99, "%s skubber ham ikke mere: %.0f af %.0f" % [id, e.blow_ns(), e.impulse_ns])
	# the same in the hands of one of them, against the player
	await fresh(Vector3(0, 0, -1.3))
	var cost := {}
	var shoves := {}
	for id: StringName in [&"pillow", &"hammer"]:
		var e := HitEvent.new()
		e.attacker = room.opponent
		e.victim = room.player
		e.prop = room.put(id, START + Vector3(2.0, 0.5, 0.0))
		e.impulse_ns = 60.0
		HitResolver._weigh(e)
		cost[id] = e.harm_ns()
		shoves[id] = e.blow_ns()
	ok(shoves[&"hammer"] == 60.0 * HitResolver.FROM_THEM and is_equal_approx(shoves[&"pillow"], shoves[&"hammer"] * PropRegistry.get_def(&"pillow").shove), "hans pude skubber spilleren med %.0f og hans hammer med %.0f" % [shoves[&"pillow"], shoves[&"hammer"]])
	ok(cost[&"pillow"] < 3.0 and cost[&"hammer"] == 60.0 * HitResolver.FROM_THEM, "hans pude koster spilleren %.0f og hans hammer %.0f" % [cost[&"pillow"], cost[&"hammer"]])
	fact("første hårde slag: " + ", ".join(said))


## Holding it back he can walk, roll out of it, and loses it when he is hit or it is stopped.
func _meanwhile() -> void:
	for how: String in ["går", "ruller", "rammes", "stoppes"]:
		await fresh()
		var p := room.player
		await give(&"metal_rod")
		p.intent.attack = true
		await frame(40)
		ok(p.charge > 10, "%s: han holder ikke igen" % how)
		var from := p.global_position
		match how:
			"går":
				p.intent.move = Vector3.LEFT
				await frame(30)
				ok(from.distance_to(p.global_position) > 0.7, "han kan ikke gå, mens han holder igen (%.2f m)" % from.distance_to(p.global_position))
				ok(p.charge > 30, "han mister slaget ved at gå")
			"ruller":
				p.intent.move = Vector3.LEFT
				await tap("dodge")
				await frame(3)
				ok(p.doing == Player.Do.DODGE and p.charge == 0, "han kan ikke rulle ud af det")
			"rammes":
				hit(p, null, 48.0, Vector3.BACK)
				await frame(10)
				ok(p.doing == Player.Do.HURT and p.charge == 0, "et træf tager ikke slaget fra ham")
			"stoppes":
				p.runner.stop()       # as when the thing goes to pieces in his hands; t10 found it
				await frame(5)
				ok(p.doing == Player.Do.FREE and p.charge == 0, "han hænger i et slag, der er stoppet")
		p.intent.attack = false
		p.intent.move = Vector3.ZERO
		await frame(10)
