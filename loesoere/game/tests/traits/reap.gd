extends TestCase
## A brush cutter: held down it goes from side to side just over the floor and takes the legs of everybody round him and all that is low;
## what is high it leaves alone. Let go of it stops, and with an empty tank it is a pole.

const ID := &"brush_cutter"
var _bones := {}                   ## robot -> the parts of him it was in
var _last := 0


func run() -> void:
	Events.hit_landed.connect(_note)
	await _all_of_them()
	await _low()
	await _lets_go()
	await _runs_dry()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.grinds:
		(_bones.get_or_add(e.victim, []) as Array).append(Limbs.part_of(e.bone))
		_last = now()


## A half circle of four: how many of them are off their feet after `ticks`.
func _down(id: StringName, ticks: int) -> int:
	await fresh()
	var all: Array[Opponent] = []
	for deg: float in [-55.0, -18.0, 18.0, 55.0]:
		all.append(add_foe(Vector3.FORWARD.rotated(Vector3.UP, deg_to_rad(deg)) * 1.6))
	await frame(12)
	await give(id)
	_bones.clear()
	var down := {}
	room.player.intent.attack = true
	for i in ticks:
		await frame()
		for o in all:
			if is_instance_valid(o) and (o.is_down() or o.dead):
				down[o] = true
	room.player.intent.attack = false
	ok(room.player.taken_ns == 0.0, "%s: han skar i sig selv" % id)
	return down.size()


func _all_of_them() -> void:
	var saw := await _down(&"chainsaw", 100)
	var its := await _down(ID, 100)
	var legs := 0
	var all := 0
	for o: Variant in _bones:
		all += (_bones[o] as Array).size()
		legs += (_bones[o] as Array).filter(func(p: StringName) -> bool: return p in [Limbs.LEG_L, Limbs.LEG_R]).size()
	ok(its == 4 and saw <= 2, "på 1,7 s er %d af 4 nede, med motorsaven %d" % [its, saw])
	ok(legs >= all * 0.6, "kun %d af %d bid sad i benene" % [legs, all])
	fact("fire i en halvcirkel, 1,7 s: %d nede, motorsav %d; %d af %d bid i benene" % [its, saw, legs, all])


## Tins on the floor go from side to side of him, and those on a shelf over them stay.
func _low() -> void:
	await fresh()
	var g := Goods.new()
	room.add_child(g)
	Goods.one = g
	for high: float in [0.02, 1.0]:
		for a: float in [-45.0, 0.0, 45.0]:
			g.rows(&"daase", START + Vector3.FORWARD.rotated(Vector3.UP, deg_to_rad(a)) * 1.75 + Vector3.UP * high, 4, 1, 2)
	g.show_all()
	await frame(3)
	await give(ID)
	room.player.intent.attack = true
	await frame(130)
	room.player.intent.attack = false
	var up := func(from: int) -> int:
		var n := 0
		for i in range(from, from + 24):
			n += g._up[i]
		return n
	ok(up.call(0) <= 4 and up.call(24) == 24, "af 24 lave dåser står %d, af 24 høje %d" % [up.call(0), up.call(24)])


func _lets_go() -> void:
	await fresh(Vector3(0, 0, -1.6))
	room.opponent.max_ns = 1e6
	var pr := await give(ID)
	room.player.intent.attack = true
	await frame(70)
	ok(not _bones.is_empty(), "den bider ikke")
	room.player.intent.attack = false
	var at := now()
	await frame(60)
	ok(_last - at <= 3 and room.player.doing == Player.Do.FREE, "han slap, og den bed %d ticks efter" % (_last - at))
	ok(absf(wrapf(room.player.yaw - PI, -PI, PI)) < 0.1, "han blev stående drejet %.0f grader" % rad_to_deg(wrapf(room.player.yaw - PI, -PI, PI)))
	room.player.drop_item()
	await frame(60)
	ok(not pr.get_trait(&"REAP").motor._runs, "den kører endnu på gulvet")


func _runs_dry() -> void:
	await fresh()
	var pr := await give(ID)
	var t := pr.get_trait(&"REAP")
	t.set("left", 0.5)
	room.player.intent.attack = true
	await frame(80)
	ok(not t.can_hold() and room.player.doing != Player.Do.SPRAY, "tanken er tom, og den kører endnu")
	room.player.intent.attack = false
	await frame(40)
	room.restart()
	await frame(20)
	ok(room.player.doing == Player.Do.FREE and room.player.held == null, "genstart")
