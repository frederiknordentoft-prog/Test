extends TestCase
## T4: nobody stands still for a blow. What is hit goes the way of the swing from the tick it lands, fastest then, and the
## thing drags through him: slowed down, never stopped, and on its way again without a jerk. The room goes on meanwhile.

const FASTER := 1.25        ## no tick after it may what was hit go this much faster than on the tick it landed
const DRAG := Vector2(0.1, 0.6)     ## of its speed in the swing the thing has so much left while it drags
const GOES := 0.18          ## and on an average so much over the first GOES_TICKS ticks
const GOES_TICKS := 8
const TURNS := 6            ## so many ticks he and the thing may both all but stand while he turns it round
const JERK := 0.45          ## and gets no more than this of it back from one tick to the next
const HEAD_MS := 18.0       ## his head is thrown, it is not somewhere else all of a sudden
const FAR := 6              ## ticks what was hit goes on for before other things have a hand in it

## Thing, button, how far off (m), zone.
const BLOWS := [
	["", "attack", 1.0, 0], ["", "charged", 1.0, 0], ["", "kick", 1.0, 0],
	["office_chair", "attack", 1.6, 0], ["office_chair", "hard", 1.6, 0], ["office_chair", "charged", 1.6, 0],
	["metal_rod", "attack", 1.6, 0], ["metal_rod", "hard", 1.6, 0], ["metal_rod", "charged", 1.6, 1], ["metal_rod", "hard", 1.6, -1],
	["sledgehammer", "hard", 1.5, 0], ["sledgehammer", "charged", 1.5, 0], ["shovel", "hard", 1.5, 0], ["plank", "hard", 1.6, 0], ["crowbar", "attack", 1.4, 0], ["hammer", "hard", 1.3, 0],
	["wine_bottle", "charged", 1.3, 1], ["baseball_bat", "hard", 1.3, 0], ["barbell", "hard", 1.6, 0],
	["office_chair", "grab", 2.5, 0], ["metal_rod", "grab", 2.5, 0], ["kettlebell", "grab", 3.0, 0], ["mattress", "grab", 2.5, 0],
]

var _ends := 0              ## the row of the tick he has himself again on
var _drags := {}            ## "thing button" -> ticks


func run() -> void:
	for c: Array in BLOWS:
		await _one(c)
	ok(_drags["office_chair charged"] > _drags["office_chair attack"] and _drags["office_chair attack"] > _drags["næve attack"],
		"en opladet stol slæber ikke længere end en let, eller den ikke længere end en næve: %s" % _drags)
	for c: Array in [["sledgehammer", "printer", 1.1], ["metal_rod", "watermelon", 1.3], ["office_chair", "trash_bin", 1.2], ["baseball_bat", "aquarium", 1.1], ["hammer", "printer", 0.9]]:
		await _low(c[0], c[1], c[2])
	for id: StringName in [&"foe_jab", &"foe_swing"]:
		await _on_him(id)
	await _camera()
	await _drawn()


func _one(c: Array) -> void:
	await fresh(Vector3(0, 0, -c[2]))
	var p := room.player
	var o := room.opponent
	if c[0]:
		await give(StringName(c[0]))
	p.intent.zone = c[3]
	var chair := room.put(&"office_chair", Vector3(-3.5, 0.52, 3.5))
	await frame(4)
	chair.launch(Vector3(4.0, 0, 0), null)
	var tr := BlowTrace.new(p, o)
	var rolls := PackedVector3Array()
	_ends = 999
	watch(func() -> void:
		tr.look()
		if tr.hit >= 0 and _ends == 999 and not p.runner.active():
			_ends = tr.rows.size() - 1
		rolls.append(chair.global_position))
	if c[1] == "hard":
		await hard()
	elif c[1] == "charged":
		p.intent.attack = true
		for i in 80:
			await frame()
			if p.charged() >= 1.0:
				break
		p.intent.attack = false
	else:
		await tap(c[1])
	await frame(50)
	unwatch()
	tr.done()
	var thrown: bool = c[1] == "grab"
	var name_ := "%s %s%s" % [c[0] if c[0] else "næve", c[1], {0: "", 1: " i hovedet", -1: " på benet"}[c[3]]]
	if not ok(tr.hit > 0, "%s: rammer ikke" % name_):
		return
	_goes_on(tr, name_)
	if c[0]:
		ok(tr.still("thing", 0, 16) == 0, "%s: tingen står stille i %d ticks efter træffet" % [name_, tr.still("thing", 0, 16)])
	if not thrown:
		_drags["%s %s" % [c[0] if c[0] else "næve", c[1]]] = tr.e.hitstop
		if c[0]:
			_through(tr, name_)
		else:
			ok(tr.still("hand", 0, FAR) == 0, "%s: næven står stille i %d ticks" % [name_, tr.still("hand", 0, FAR)])
	var slowest := INF
	for i in range(tr.hit, tr.hit + 8):
		slowest = minf(slowest, rolls[i].distance_to(rolls[i - 1]))
	ok(slowest > 0.03, "%s: stolen i rummet stod også stille" % name_)


## What was hit: never still, fastest on the tick it lands, and from there on the way the blow went.
func _goes_on(tr: BlowTrace, name_: String) -> void:
	var what: Variant = tr.key()
	fact("%s: %s %s m/s" % [name_, what, tr.line(what)])
	ok(tr.still(what, 1, 12) == 0, "%s: det ramte sted står stille i %d ticks efter træffet" % [name_, tr.still(what, 1, 12)])
	ok(tr.still("head", 1, 12) == 0, "%s: hovedet står stille i %d ticks efter træffet" % [name_, tr.still("head", 1, 12)])
	ok(tr.speed("head", 0) < HEAD_MS, "%s: hovedet springer med %.0f m/s i træffet og går %.0f lige efter" % [name_, tr.speed("head", 0), tr.speed("head", 1)])
	var at_first := tr.speed(what, 0)
	var most := 0.0
	var sum := 0.0
	for t in range(1, FAR + 1):
		most = maxf(most, tr.speed(what, t))
		sum += tr.speed(what, t)
	ok(most < at_first * FASTER, "%s: det ramte sted er hurtigst efter træffet, %.1f m/s mod %.1f i det" % [name_, most, at_first])
	ok(sum / FAR < at_first, "%s: farten falder ikke, %.1f m/s i snit efter %.1f" % [name_, sum / FAR, at_first])
	var way := (tr.e.swing if tr.e.swing else tr.e.direction).slide(Vector3.UP).normalized()
	way = (way + tr.e.direction * 0.4).slide(Vector3.UP).normalized()
	var at := PackedFloat32Array()
	for t: int in [0, 3, 8]:
		at.append(tr.gone(what, t, way))
	ok(at[0] > 0.0 and at[1] > at[0] and at[2] > at[1], "%s: det ramte sted går ikke med slaget: %s m efter 0, 3 og 8 ticks" % [name_, at])


## The thing in his hands drags, and is on its way again little by little.
func _through(tr: BlowTrace, name_: String) -> void:
	var swung := maxf(tr.speed("thing", -1), tr.speed("thing", 0))
	var ends := _ends - tr.hit
	fact("%s: han selv, hoften %s, hovedet %s m/s, %d ticks" % [name_, tr.line("his Hips"), tr.line("his Head"), ends])
	ok(tr.statue(1, tr.e.hitstop) <= 1, "%s: han står som en statue i %d ticks, mens den slæber" % [name_, tr.statue(1, tr.e.hitstop)])
	var dead := tr.statue(1, 16, swung * 0.2)
	fact("%s: han og tingen står næsten i %d ticks i træk" % [name_, dead])
	ok(dead <= TURNS, "%s: han og tingen står næsten stille i %d ticks efter træffet" % [name_, dead])
	var v := PackedFloat32Array()
	for t in range(1, ends):
		v.append(tr.speed("thing", t))
	if v.size() >= GOES_TICKS and v[-1] >= 0.0:
		var sum := 0.0
		for t in GOES_TICKS:
			sum += v[t]
		fact("%s: %.0f %% af svingets fart i snit over %d ticks, går i stå %d gange" % [name_, sum / GOES_TICKS / swung * 100.0, GOES_TICKS, BlowTrace.halts(v)])
		ok(sum / GOES_TICKS > swung * GOES, "%s: tingen har kun %.0f %% af svingets fart de første %d ticks" % [name_, sum / GOES_TICKS / swung * 100.0, GOES_TICKS])
		ok(BlowTrace.halts(v) <= 1, "%s: tingen går i stå og i gang igen %d gange i efterløbet" % [name_, BlowTrace.halts(v)])
	fact("%s: tingen %s m/s, slæber i %d ticks" % [name_, tr.line("thing"), tr.e.hitstop])
	for t in range(1, 13):
		var now := tr.speed("thing", t)
		if now < 0.0:
			return                       # in pieces
		if t <= tr.e.hitstop:
			ok(now > swung * DRAG.x and now < swung * DRAG.y, "%s: %d ticks efter træffet går tingen %.1f m/s, i svinget %.1f" % [name_, t, now, swung])
		if t > 1:
			ok(now - tr.speed("thing", t - 1) < swung * JERK, "%s: tingen rykker fra %.1f til %.1f m/s, %d ticks efter træffet" % [name_, tr.speed("thing", t - 1), now, t])


## Down on something low on the floor it is not nailed to it either, whether that holds or goes to pieces.
func _low(with: StringName, at: StringName, away: float) -> void:
	await fresh()
	var p := room.player
	var h := await give(with)
	room.put(at, START + Vector3(0, 0.6, -away))
	await frame(50)
	var mid := PackedVector3Array()
	var hit := [-1]
	var land := func(e: HitEvent) -> void:
		if e.attacker == p and hit[0] < 0:
			hit[0] = mid.size()
	Events.hit_landed.connect(land)
	watch(func() -> void: mid.append(p.body.prop_world * h.center_of_mass))
	await hard()
	await frame(40)
	unwatch()
	Events.hit_landed.disconnect(land)
	var name_ := "%s mod %s" % [with, at]
	if not ok(hit[0] > 0, "%s: rammer ikke" % name_):
		return
	var v := PackedFloat32Array()
	for t in range(-1, 9):
		v.append(mid[hit[0] + t].distance_to(mid[hit[0] + t - 1]) * 60.0)
	fact("%s: %s m/s" % [name_, v])
	var swung := maxf(v[0], v[1])
	var sum := 0.0
	for t in range(2, 6):
		sum += v[t]
	ok(sum / 4.0 > swung * 0.15, "%s: tingen fryser over den, %.0f %% af svingets fart i 4 ticks" % [name_, sum / 4.0 / swung * 100.0])
	for t in range(2, 9):
		ok(maxf(v[t], v[t + 1]) > 1.0, "%s: tingen står stille, %.1f og %.1f m/s %d ticks efter træffet" % [name_, v[t], v[t + 1], t - 1])


## The same goes for the player.
func _on_him(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.2))
	var p := room.player
	var o := room.opponent
	var tr := BlowTrace.new(o, p)
	watch(tr.look)
	o._last_seen = p.global_position
	o.face(Vector3.BACK, 1.0)
	o._begin(AttackLib.get_attack(id))
	await frame(60)
	unwatch()
	tr.done()
	if not ok(tr.hit > 0, "%s rammer ikke" % id):
		return
	fact("%s på spilleren: hovedet %s m/s" % [id, tr.line("head")])
	ok(tr.still("head", 1, FAR) == 0 and tr.still("hips", 1, FAR) == 0, "%s: spilleren står stille i %d ticks efter træffet" % [id, maxi(tr.still("head", 1, FAR), tr.still("hips", 1, FAR))])
	for t in range(1, FAR + 1):
		ok(tr.speed("head", t) < maxf(tr.speed("head", 0), tr.speed("head", t - 1)) * 1.1, "%s: spillerens hoved får fart på igen, %.1f m/s %d ticks efter træffet" % [id, tr.speed("head", t), t])


## The knock the camera takes comes over a few pictures, never in one, and is over within KICK_S.
func _camera() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var cam := room.camera
	await frame(30)
	cam.kick(Vector3.RIGHT, 0.1)
	var x := PackedFloat32Array([0.0])
	for i in 24:
		await tree.process_frame
		x.append((cam.global_position - cam.focus).x)
	var most := 0.0
	var step := 0.0
	for i in range(1, x.size()):
		most = maxf(most, x[i])
		step = maxf(step, absf(x[i] - x[i - 1]))
	fact("kameraet skubbes %.0f mm, højst %.0f i ét billede" % [most * 1000.0, step * 1000.0])
	ok(step < 0.065, "kameraet springer %.0f mm i ét billede" % (step * 1000.0))
	ok(most > 0.07, "kameraet mærker ikke slaget, kun %.0f mm" % (most * 1000.0))
	ok(absf(x[-1]) < 0.002, "kameraet er ikke tilbage igen")


## Who is struck moves in every picture, also on a screen with more pictures than there are ticks, and evenly.
func _drawn() -> void:
	await fresh(Vector3(0, 0, -2.0))
	var o := room.opponent
	var at := drawn(o, "Head")
	Engine.physics_ticks_per_second = 20
	await frame(2)
	hit(o, room.player, 100.0, Vector3.FORWARD)
	await frame(10)
	Engine.physics_ticks_per_second = 60
	var steps := PackedFloat32Array()
	for i in range(1, at.size()):
		steps.append(at[i].distance_to(at[i - 1]))
	var from := 0
	while from < steps.size() and steps[from] < 0.01:
		from += 1
	steps = steps.slice(from, from + 12)
	fact("tegnet hoved, tre billeder i hvert tick: %s m" % steps)
	var still := 0
	for m in steps:
		still += 1 if m < 0.003 else 0
	ok(steps.size() == 12 and still == 0, "det ramte hoved står stille i %d af %d billeder" % [still, steps.size()])
