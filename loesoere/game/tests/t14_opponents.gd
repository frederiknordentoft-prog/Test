extends TestCase
## T14: the three kinds each do what they are for, no more than two are at it at a time, whoever wants a thing is seen to
## want it, and a beaten man is one more thing to throw.

const LOOKED := 60
const FLOORS_NS := 90.0
const APART := 12
const MOST := 2
const CROWD_TICKS := 3600
const EACH_MIN := [10.0, 10.0, 6.0]      ## blows a minute from a man who is on his feet and himself; the third bot leaves few of them up

var _landed: Array[Vector2] = []      ## when, and who struck: what opponents landed on the player
var _last: HitEvent                   ## the last thing that happened to `_whose`
var _whose: Actor
var _flew: Array[int] = []            ## ids of what they threw


func run() -> void:
	for i in 8:
		if mine(i):
			await [_looks_first, _guard, _porter, _timid, _crowd.bind(1), _crowd.bind(2), _crowd.bind(3), _beaten][i].call()
			await _more(i)


func _more(i: int) -> void:
	match i:
		0: await _windups()
		1: await _player_dazed()
		2: await _drops()
		6: await _any_order()
		7:
			await _man_at_guard()
			await _restart()


func close() -> void:
	for s: Array in [[Events.hit_landed, _note], [Events.prop_thrown, _note_throw]]:
		if (s[0] as Signal).is_connected(s[1] as Callable):
			(s[0] as Signal).disconnect(s[1] as Callable)
	await super()


func _listen(whose: Actor) -> void:
	_whose = whose
	_last = null
	_landed.clear()
	_flew.clear()
	if not Events.hit_landed.is_connected(_note):
		Events.hit_landed.connect(_note)
		Events.prop_thrown.connect(_note_throw)


func _note(e: HitEvent) -> void:
	if e.victim == _whose and not e.jet:
		_last = e
	if e.victim is Player and e.attacker is Opponent and not e.jet:
		_landed.append(Vector2(now(), e.attacker.get_instance_id() % 100000))


func _note_throw(p: Node3D, by: Node3D) -> void:
	if by is Opponent:
		_flew.append(p.get_instance_id())


func _foe(kind: StringName, at: Vector3, awake := false) -> Opponent:
	var o := room.spawn_opponent(START + at, kind)
	o.passive = not awake
	return o


func _arm(o: Opponent, id: StringName) -> Prop:
	var p := room.put(id, o.global_position + Vector3.UP)
	await frame()
	p.come_loose()
	ScenarioRun.arm(o, p)
	await frame(14)
	return p


# --- things ----------------------------------------------------------------------------------------------------------

func _looks_first() -> void:
	for c: Array in [[&"kontormand", &"broom"], [&"kontormand", &"potted_plant"], [&"vagt", &"office_chair"], [&"lagermand", &"water_jug"]]:
		await fresh()
		var o := _foe(c[0], Vector3(0.3, 0, -3.2), true)
		o.takes_things = true
		o._cool = 100000
		var p := room.put(c[1], START + Vector3(1.5, 0.5, -3.4))
		var n: Array[int] = [0, 0]
		watch(func() -> void:
			if not is_instance_valid(p) or p.holder != null or n[1] > 0:
				n[1] = 1
				return
			var to := (p.global_position - o.global_position).slide(Vector3.UP).normalized()
			var eyes := o.bone_now(&"Head").basis.z.slide(Vector3.UP).normalized()
			n[0] = n[0] + 1 if o.facing().dot(to) > 0.9 and eyes.dot(to) > 0.7 else 0)
		for i in 400:
			await frame()
			if o.held:
				break
		unwatch()
		ok(o.held == p, "%s tog aldrig %s" % [c[0], c[1]])
		ok(n[0] >= LOOKED, "%s så kun på %s i %d ticks, før han nåede den (mindst %d)" % [c[0], c[1], n[0], LOOKED])
		fact("%s så på %s i %d ticks" % [c[0], c[1], n[0]])


## Every blow and throw with every thing there is.
func _windups() -> void:
	await fresh()
	var least := 99
	for id in PropRegistry.ids():
		var d := PropRegistry.get_def(id)
		if d.grip == Defs.Grip.PUSH:
			continue
		var o := _foe(&"kontormand", Vector3(0, 0, -2.0))
		var p := room.put(id, START + Vector3(0, 1.0, -2.0))
		await frame()
		p.come_loose()
		ScenarioRun.arm(o, p)
		for a: AttackDef in [d.light, d.heavy, AttackLib.get_attack(p.how_thrown())]:
			if a == null:
				continue
			var r := o._readable(a)
			var ns := r.impulse_ns if r.impulse_ns > 0.0 else d.mass_kg * d.throw_speed_ms
			var need := 24 if ns > FLOORS_NS or p.has_trait(&"PIN") or p.has_trait(&"SHATTER") else 18
			least = mini(least, r.windup)
			ok(r.windup >= need, "%s med %s: kun %d ticks optræk (mindst %d)" % [a.id, id, r.windup, need])
		o.held = null
		p.queue_free()
		o.queue_free()
		await frame()
	for a: StringName in [&"foe_shove", &"foe_flail"]:
		ok(AttackLib.get_attack(a).windup >= 18, "%s har for kort optræk" % a)
	fact("korteste optræk med en ting: %d ticks" % least)


func _drops() -> void:
	# what one throws strikes the other who comes in between, and not himself
	await fresh()
	var a := _foe(&"lagermand", Vector3(0, 0, -4.0))
	await _arm(a, &"water_jug")
	var b := _foe(OpponentKind.OFFICE, Vector3(0, 0, -1.2))
	await frame(10)
	_listen(b)
	a._begin(a.brain.throw_with(a.held))
	await frame(60)
	ok(_last != null and _last.attacker == a and b.taken_ns > 40.0, "hans kast gik ikke ud over den, der stod i vejen")
	ok(a.taken_ns == 0.0, "han ramte sig selv")
	for c: Array in [[30.0, true], [75.0, false], [120.0, false]]:
		await fresh()
		var o := _foe(&"kontormand", Vector3(0, 0, -1.6))
		await _arm(o, &"broom")
		hit(o, room.player, c[0], Vector3.FORWARD)
		await frame(12)
		ok((o.held != null) == bool(c[1]), "et slag på %d N·s: han %s sin kost" % [c[0], "beholdt" if o.held else "tabte"])


# --- the kinds -------------------------------------------------------------------------------------------------------

func _guard() -> void:
	# how, does it get through, from where he looks
	for c: Array in [["let", false, 0.0], ["hårdt", true, 0.0], ["spark", true, 0.0], ["let bagfra", true, PI]]:
		for id: StringName in [&"office_chair", &"whiteboard"]:
			await fresh()
			var o := _foe(&"vagt", Vector3(0, 0, -1.2))
			var p := await _arm(o, id)
			o.yaw = c[2]
			var hp := p.hp
			_listen(o)
			watch(func() -> void: o.yaw = c[2])
			match c[0]:
				"hårdt": await hard()
				"spark": await tap("kick")
				_: await tap("attack")
			await frame(30)
			unwatch()
			if not ok(_last != null, "%s ramte slet ikke vagten med %s" % [c[0], id]):
				continue
			ok(_last.stopped != bool(c[1]), "%s mod %s: %s" % [c[0], id, "standset" if _last.stopped else "gik igennem"])
			if not c[1]:
				ok(o.taken_ns == 0.0, "han tog skade af et slag, han standsede")
				ok(p.hp == hp - 1, "%s slides ikke af at standse" % id)
	await fresh()
	var foe := _foe(&"vagt", Vector3(0, 0, -2.6))
	await _arm(foe, &"office_chair")
	await give(&"potted_plant")
	_listen(foe)
	await tap("grab")
	await frame(50)
	ok(_last != null and not _last.stopped, "et kast blev standset (eller ramte ikke)")
	# and he looks for something wide and comes closer with it
	await fresh()
	foe = _foe(&"vagt", Vector3(0.3, 0, -4.0), true)
	room.put(&"broom", START + Vector3(-0.8, 0.5, -4.0))
	var chair := room.put(&"office_chair", START + Vector3(1.8, 0.5, -3.8))
	for i in 420:
		await frame()
		if foe.held and foe.global_position.distance_to(room.player.global_position) < 1.9:
			break
	ok(foe.held == chair, "vagten gik ikke efter stolen")
	ok(foe.global_position.distance_to(room.player.global_position) < 1.9, "vagten kom ikke nærmere med den")


func _porter() -> void:
	await fresh()
	var o := _foe(&"lagermand", Vector3(0.3, 0, -4.2), true)
	var jug := room.put(&"water_jug", START + Vector3(1.6, 0.4, -4.0))
	var id := jug.get_instance_id()
	_listen(room.player)
	var high := 0.0
	var most := 0
	for i in 600:
		await frame()
		if is_instance_valid(jug) and o.held == jug:
			high = maxf(high, jug.global_position.y)
			if o.runner.active():
				most = o.runner.def.windup
		if _last:
			break
	ok(_flew.has(id), "lagermanden kastede aldrig dunken")
	ok(high > 1.8, "han havde den kun %.2f m oppe" % high)
	ok(most >= 24, "han kaster efter %d ticks optræk (mindst 24)" % most)
	ok(_last != null and _last.attacker == o, "dunken ramte ikke spilleren")
	ok(_last != null and _last.harm_ns() > FLOORS_NS * 0.6, "dunken gjorde ikke rigtig noget")
	fact("lagermanden: dunken %.2f m oppe, %d ticks optræk" % [high, most])
	await fresh()
	o = _foe(&"lagermand", Vector3(0, 0, -1.4), true)
	o._cool = 0
	_listen(room.player)
	var z := room.player.global_position.z
	for i in 200:
		await frame()
		if o.runner.active() and o.runner.def.id != &"foe_shove":
			o.interrupt()
			o._cool = 0
		if _last:
			break
	await frame(30)
	ok(_last != null and _last.impulse_ns > 40.0, "han skubbede aldrig tæt på")
	ok(room.player.global_position.z > z + 0.3, "skubbet flyttede kun spilleren %.2f m" % (room.player.global_position.z - z))
	ok(o.max_ns > 1.3 * Opponent.TOUGHNESS_NS, "han kan ikke tage mere end de andre")


func _timid() -> void:
	# calls, and somebody comes
	await fresh()
	var o := _foe(&"bange", Vector3(0.6, 0, -5.0), true)
	var called := 0
	for i in 420:
		await frame()
		called += int(o.brain.calling())
		if room.standing() > 1:
			break
	ok(called >= 170 and called <= 190, "han ringede i %d ticks (omkring 180)" % called)
	ok(room.standing() == 2, "der kom ingen hjælp")
	fact("opkaldet varede %d ticks" % called)
	# twice, not three times
	for i in 1500:
		await frame()
		for n in tree.get_nodes_in_group("opponents"):
			(n as Opponent).passive = n != o
			if n != o and (n as Opponent).global_position.distance_to(START) < 30.0:
				(n as Opponent).global_position = Vector3(4.5, 0, -1.2) if n.get_index() % 2 else Vector3(4.5, 0, -2.5)          # not in the doorway
	ok(room.standing() == 3, "%d opkald nåede igennem (højst 2)" % (room.standing() - 1))
	# a blow stops it, and so does a noise
	for how: String in ["slag", "larm"]:
		await fresh()
		o = _foe(&"bange", Vector3(0.6, 0, -5.0), true)
		for i in 200:
			await frame()
			if o.brain.calling():
				break
		await frame(60)
		ok(o.brain.calling(), "han var holdt op af sig selv")
		var at := o.global_position
		if how == "slag":
			hit(o, room.player, 30.0, Vector3.FORWARD)
		else:
			o.distract(at + Vector3(0.8, 0, 0.8), 1.0)
		await frame(12)
		ok(not o.brain.calling(), "%s afbrød ham ikke" % how)
		await frame(40)
		ok(room.standing() == 1, "der kom hjælp efter et afbrudt opkald")
		if how == "larm":
			ok(o.global_position.distance_to(at) > 0.8, "han løb kun %.2f m fra larmen" % o.global_position.distance_to(at))
	# keeps away, until there is nowhere to go
	await fresh()
	o = _foe(&"bange", Vector3(0, 0, -2.0), true)
	await frame(80)
	var far := o.global_position.distance_to(room.player.global_position)
	ok(far > 2.8, "han holder kun %.1f m afstand" % far)
	await fresh()
	room.player.global_position = Vector3(-4.9, 0, -3.9)
	o = _foe(&"bange", Vector3(-5.6, 0, -4.7) - START, true)
	_listen(room.player)
	var flailed := false
	for i in 400:
		var to := (o.global_position - room.player.global_position).slide(Vector3.UP)
		room.player.intent.move = to.normalized() if to.length() > 0.9 else Vector3.ZERO
		await frame()
		flailed = flailed or o.runner.active() and o.runner.def.id == &"foe_flail"
		if flailed and _last:
			break
	ok(flailed and _last != null, "i en krog slår han ikke fra sig")
	# nobody to ring for, and nobody after him: he does not stand with his nose in the wall
	for x: float in [-0.5, 0.5]:
		await close()
		room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
		room.human = false
		room.with_opponent = false
		room.rng_seed = 1 if x < 0.0 else 2
		host.add_child(room)
		await frame(3)
		o = room.spawn_opponent(room.player.global_position + Vector3(x, 0, -2.0), &"bange")
		room._calls = 2
		var at := o.global_position
		var still := 0
		var longest := 0
		for i in 1500:
			await frame()
			still += 1
			if o.global_position.distance_to(at) > 0.3:
				still = 0
				at = o.global_position
			longest = maxi(longest, still)
		ok(longest < 300, "den bange står stille i %.1f s" % (longest / 60.0))
		fact("den bange står stille højst %.1f s" % (longest / 60.0))


# --- together --------------------------------------------------------------------------------------------------------

## Four alive for a minute, against whoever presses anything, whoever only boxes, and whoever takes all he can find.
func _crowd(s: int) -> void:
	await close()
	room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	room.rng_seed = s
	host.add_child(room)
	await frame(4)
	_listen(room.player)
	var bot := Bot.new(room, [Bot.Style.RANDOM, Bot.Style.FISTS, Bot.Style.FASTEST][s - 1] as Bot.Style, s)
	var kinds: Array[StringName] = [&"kontormand", &"vagt", &"lagermand", &"bange"]
	room.wave(kinds)
	var most := 0
	var alive := 0
	var begun := 0
	var used := 0
	var waves := 0
	var was := {}
	var up := 0            # ticks they stand and can do as they like
	for i in CROWD_TICKS:
		if room.player.source != bot:
			room.player.source = bot
		if room.standing() + room._coming.size() < TestRoom.WAVE and i % 60 == 0:
			waves += 1
			room.wave(kinds.slice(waves % 4, waves % 4 + 1))
		await frame()
		var at_it := 0
		for n in tree.get_nodes_in_group("opponents"):
			var o := n as Opponent
			at_it += int(o.runner.active() or o.sent_ticks > 0)
			if o.runner.active() and not was.get(o, false):
				begun += 1
				used += int(o.held != null)
			was[o] = o.runner.active()
			if o.enemy and not o.kind.timid and o.doing in [Opponent.Do.FIGHT, Opponent.Do.ATTACK]:
				up += 1
		most = maxi(most, at_it)
		alive += room.standing()
	ok(most <= MOST, "seed %d: %d angreb på én gang (højst %d)" % [s, most, MOST])
	# the third puts them on the floor so fast that two are seldom up together; whether they dawdle shows in `each`
	ok(most == MOST or s == 3, "seed %d: aldrig mere end %d ad gangen, de venter for meget" % [s, most])
	var each := begun * 3600.0 / maxi(up, 1)
	ok(each >= EACH_MIN[s - 1], "seed %d: kun %.1f angreb i minuttet for hver, der er på benene (mindst %.0f)" % [s, each, EACH_MIN[s - 1]])
	ok(alive / float(CROWD_TICKS) > 2.0, "seed %d: kun %.1f i live i snit" % [s, alive / float(CROWD_TICKS)])
	ok(begun >= 12, "seed %d: kun %d angreb på et minut" % [s, begun])
	var close_by := 0
	for i in range(1, _landed.size()):
		close_by += int(_landed[i].x - _landed[i - 1].x < APART and _landed[i].y != _landed[i - 1].y)
	ok(close_by == 0, "seed %d: %d gange ramte to forskellige inden for %d ticks" % [s, close_by, APART])
	fact("seed %d: %.1f angreb i minuttet for hver, der er på benene" % [s, each])
	fact("seed %d: %.1f i live i snit, %d angreb (%d med ting, %d kast), %d ramte, %d slået ud, spilleren nede %d gange" % [s, alive / float(CROWD_TICKS), begun, used, _flew.size(), _landed.size(), room.total_out, room.total_lost])


## What a thing touches in one tick, in whatever order the solver's threads got it listed.
class Touches extends PhysicsDirectBodyState3DExtension:
	var at := Transform3D.IDENTITY
	var what: Array[Node3D] = []

	func _get_step() -> float: return 1.0 / 60.0
	func _get_total_gravity() -> Vector3: return Vector3.ZERO
	func _get_linear_velocity() -> Vector3: return Vector3.ZERO
	func _get_transform() -> Transform3D: return at
	func _get_contact_count() -> int: return what.size()
	func _get_contact_collider_object(i: int) -> Object: return what[i]
	func _get_contact_collider_position(i: int) -> Vector3: return what[i].global_position


## The same fight goes the same way every time: which of all it touches a thing strikes is not up to who came first.
func _any_order() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var other := add_foe(Vector3(0.6, 0, -2.0))
	var p := room.put(&"office_chair", START + Vector3(0.2, 1.2, -1.5))
	await frame()
	p.come_loose()
	ok(p.max_contacts_reported >= 40, "en ting melder kun %d berøringer, og rører den flere, er det tilfældigt hvilke" % p.max_contacts_reported)
	var touches := Touches.new()
	touches.at = p.global_transform
	var floor_body := StaticBody3D.new()
	room.add_child(floor_body)
	floor_body.global_position = p.global_position
	touches.what = [floor_body, room.opponent.ragdoll.bones["Head"], room.opponent.ragdoll.bones["LeftLowerArm"], other.ragdoll.bones["Chest"], other.ragdoll.bones["RightFoot"]]
	var struck := {}
	for i in touches.what.size():
		touches.what.append(touches.what.pop_front())
		p.state = Defs.PropState.THROWN
		p._prev_v = Vector3(0, 0, -6)
		p._pending.clear()
		p._integrate_forces(touches)
		ok(p._pending.size() == 1 and p._pending[0]["actor"] != null, "gulvet gik forud for en mand")
		struck[p._pending[0]["other"]] = true
	touches.free()
	p._pending.clear()
	ok(struck.size() == 1, "de samme berøringer i en anden rækkefølge ramte %d forskellige" % struck.size())


# --- a man as a thing ------------------------------------------------------------------------------------------------

func _weaken(o: Opponent) -> void:
	o.taken_ns = o.max_ns * 0.65


## Holds the button down until he has him. In how many ticks.
func _seize(most := 60) -> int:
	room.player.intent.grab = true
	var n := 0
	for i in most:
		await frame()
		n += 1
		if room.player.held is HeldBody:
			break
	room.player.intent.grab = false
	return n if room.player.held is HeldBody else -1


func _beaten() -> void:
	await fresh(Vector3(0, 0, -1.1))
	ok(await _seize() == -1, "en frisk mand kunne gribes")
	await fresh(Vector3(0, 0, -1.1))
	var o := room.opponent
	_weaken(o)
	await frame(20)
	var n := await _seize()
	ok(n >= 28 and n <= 32, "han var grebet efter %d ticks (30 ± 2)" % n)
	fact("grebet efter %d ticks" % n)
	# he hangs in the hands, whole
	var worst := [0.0, 0.0]
	watch(func() -> void:
		if room.player.held is HeldBody and room.player.body.pick >= 1.0:
			worst[0] = maxf(worst[0], room.player.body.hand_world(true).origin.distance_to(o.bone_now(&"UpperChest").origin))
			worst[1] = maxf(worst[1], room.player.body.hand_world(false).origin.distance_to(o.bone_now(&"Hips").origin)))
	room.player.intent.move = Vector3.RIGHT
	await frame(50)
	var speed := room.player.velocity.length()
	room.player.intent.move = Vector3.ZERO
	unwatch()
	ok(maxf(worst[0], worst[1]) < 0.5, "hænderne var %.2f og %.2f m fra ham" % [worst[0], worst[1]])
	ok(speed < Player.RUN * 0.75, "spilleren går %.1f m/s med en mand i armene" % speed)
	# somebody else's blow is his
	var other := _foe(OpponentKind.OFFICE, Vector3(6, 0, -6))
	var was := o.taken_ns
	hit(room.player, other, 30.0, -room.player.facing())
	await frame(6)
	ok(o.taken_ns > was and room.player.taken_ns == 0.0, "slaget ramte den, der bar, og ikke den, der blev båret")
	# into another
	await fresh(Vector3(0, 0, -1.1))
	o = room.opponent
	_weaken(o)
	other = add_foe(Vector3(0.2, 0, -3.6))
	await frame(20)
	await _seize()
	await frame(20)
	_listen(other)
	await tap("grab")
	for i in 90:
		await frame()
		if other.is_down():
			break
	ok(other.is_down(), "han væltede ikke den, han blev kastet ind i")
	ok(other.taken_ns > 40.0, "det gjorde kun %d N·s" % other.taken_ns)
	var lay := 0
	for i in 400:
		await frame()
		lay += int(o.is_down())
		if not o.is_down():
			break
	ok(lay > 120, "den kastede var oppe igen efter %d ticks" % lay)
	fact("kastet ind i en anden: %d N·s, selv nede i %d ticks" % [other.taken_ns, lay])
	# into the shelves
	await fresh(Vector3(0, 0, -1.1))
	o = room.opponent
	_weaken(o)
	var shelf := room.put(&"bookshelf", START + Vector3(0, 0.95, -3.4))
	await frame(20)
	await _seize()
	await frame(20)
	await tap("grab")
	var tilt := 0.0
	for i in 150:
		await frame()
		if not is_instance_valid(shelf):
			tilt = 90.0
			break
		tilt = maxf(tilt, rad_to_deg(shelf.global_basis.y.angle_to(Vector3.UP)))
	ok(tilt > 60.0, "reolen hældede kun %.0f grader" % tilt)
	# swung once at whoever stands there
	await fresh(Vector3(0, 0, -1.1))
	_weaken(room.opponent)
	other = add_foe(Vector3(0.3, 0, -2.2))
	await frame(20)
	await _seize()
	await frame(20)
	_listen(other)
	await tap("attack")
	await frame(60)
	ok(_last != null and other.is_down(), "svinget væltede ham ikke (%.0f N·s)" % (_last.harm_ns() if _last else 0.0))
	ok(room.player.held == null, "han kan svinges mere end én gang")


## No chair stops a whole man: with or without something up before him the guard goes down with him.
func _man_at_guard() -> void:
	for id: StringName in [&"office_chair", &"whiteboard"]:
		await fresh(Vector3(0, 0, -1.1))
		_weaken(room.opponent)
		var guard := _foe(&"vagt", Vector3(0, 0, -2.6))
		await _arm(guard, id)
		await _seize()
		await frame(20)
		ok(guard.held != null and guard.body.pick >= 1.0, "vagten har ikke %s oppe" % id)
		_listen(guard)
		await tap("grab")
		for i in 60:
			await frame()
			if _last:
				break
		if not ok(_last != null and _last.kg == HeldBody.KG, "%s: den kastede mand ramte ikke vagten" % id):
			continue
		var ns := _last.harm_ns()
		await frame(20)
		ok(not _last.stopped and guard.taken_ns >= ns, "%s standsede en hel mand (%.0f N·s, tog %.0f)" % [id, ns, guard.taken_ns])
		ok(guard.is_down() and guard.held == null, "%s: vagten blev stående, da han fik en mand kastet på sig" % id)


func _restart() -> void:
	for how: String in ["i hænderne", "i luften", "en bølge"]:
		await fresh(Vector3(0, 0, -1.1))
		_weaken(room.opponent)
		await frame(20)
		if how == "en bølge":
			room.wave([&"vagt", &"lagermand", &"bange"])
			await frame(130)
		else:
			await _seize()
			if how == "i luften":
				await frame(20)
				await tap("grab")
				await frame(18)
		room._start_again()
		await frame(4)
		ok(tree.get_nodes_in_group("opponents").is_empty(), "%s: der stod stadig nogen efter genstart" % how)
		ok(room.player.held == null and room.player.doing == Player.Do.FREE, "%s: spilleren havde ham stadig" % how)
		ok(room.find_children("*", "HeldBody", true, false).is_empty(), "%s: der lå et greb tilbage" % how)
		ok(room._coming.is_empty() and room.can_send(), "%s: bølgen kom videre efter genstart" % how)


# --- the player at the wrong end -------------------------------------------------------------------------------------

func _player_dazed() -> void:
	for t: StringName in [&"STUN", &"BLIND", &"PIN", &"HOOD", &"WRAP"]:
		for stopped: bool in [false, true]:
			await fresh(Vector3(0, 0, -3.0))
			var p := room.player
			var thing := put_with(&"trash_bin" if t == &"HOOD" else &"broom", [t], START + Vector3(1.5, 0.5, -3.0))
			await frame(2)
			var e := HitEvent.new()
			e.attacker = room.opponent
			e.victim = p
			e.prop = thing
			e.bone = &"Head"
			e.point = p.global_position + Vector3.UP * 1.6
			e.direction = Vector3.BACK
			e.impulse_ns = 30.0
			if stopped:
				p.intent.parry = true
				await frame(2)
			Events.hit_landed.emit(e)
			for tr in thing.traits:
				if not e.stopped:
					tr.on_hit(e, p, true)
			await frame(2)
			var hurt := p.stun_s > 0.0 or p.blind_s > 0.0 or p.pin_s > 0.0 or p.root_s > 0.0 or is_instance_valid(p.hood)
			ok(hurt != stopped, "%s: %s" % [t, "ramte trods parade" if stopped else "gjorde ikke spilleren noget"])
			p.intent.parry = false
			if stopped:
				continue
			# how long until he can strike and walk again
			var out := 0
			for i in 120:
				await frame()
				if p.dazed() or p.root_s > 0.0 or p.pace() < 0.3:
					out = i + 1
			ok(out <= 40, "%s: spilleren var sat ud af spillet i %d ticks (højst 40)" % [t, out])
			fact("%s: %d ticks" % [t, out])
	# a dive gets him out of it
	await fresh()
	var he := room.player
	var bin := room.put(&"trash_bin", START + Vector3(0, 2.2, 0))
	Attached.on(bin, he, &"Head", Attached.over_head(bin), 4.0)
	he.stun_for(2.0)
	he.pin_for(2.0)
	he.blind_for(4.0)
	await frame(4)
	he.intent.move = Vector3.RIGHT
	await tap("dodge")
	await frame(4)
	ok(not he.dazed() and not he.gropes() and he.global_position.distance_to(START) > 0.2, "et undvig fik ham ikke fri")
