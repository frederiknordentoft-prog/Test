extends TestCase
## T30: what shoots. The shot is there on the tick he presses and goes where he points; it is a blow like any other, so arms, heads, goods
## and glass go by it; it stops in walls and furniture; empty, it clicks once and is a club.
##   tools/test t30:0/8

const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand"]
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_at_once, _where_he_points, _takes, _empties, _blocked, _goods, _stick, _shield]
	for i in all.size():
		if mine(i):
			await all[i].call()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.shot:
		_got.append(e)


## Whoever stands at `at`, seen from him, with `id` in his hands and pointed at `part` of the one there.
func _stage(id: StringName, at := Vector3(0, 0, -3.0), kind := &"kontormand") -> Opponent:
	await fresh()
	var o := room.spawn_opponent(START + at, kind)
	o.passive = true
	await frame(12)
	await give(id)
	await frame(14)
	_got.clear()
	return o


func _point(o: Opponent, part: StringName, zone := 0) -> void:
	var i := room.player.intent
	i.who = o
	i.part = part
	i.zone = zone
	i.aim = (o.body_at() - room.player.global_position).slide(Vector3.UP).normalized()


func _gun() -> PropTrait:
	return room.player.held.get_trait(&"GUN")


# --- when and where -----------------------------------------------------------------------------------------------------

func _at_once() -> void:
	var o := await _stage(&"pistol")
	_point(o, Limbs.BODY)
	await frame(10)
	ok(room.player.body.spraying, "pistolen peger ikke, før han trykker")
	var on := room.player.held.nozzle.global_transform
	var off := rad_to_deg(on.basis.y.normalized().angle_to(_gun().aims_at() - on.origin))
	ok(off < 6.0, "løbet peger %.0f grader ved siden af det, han sigter på" % off)
	ok(room.player.body.hand_gap() < 0.05, "hånden er %.0f cm fra grebet, mens han sigter" % (room.player.body.hand_gap() * 100.0))
	room.player.intent.attack = true
	var ticks := 0
	while _got.is_empty() and ticks < 20:
		await frame()
		ticks += 1
	ok(ticks <= 2, "%d ticks fra tryk til skud" % ticks)
	await frame(40)
	ok(_got.size() == 1, "et tryk gav %d skud" % _got.size())
	room.player.intent.attack = false
	ok(_gun().shots() == 11, "%d skud tilbage efter ét" % _gun().shots())
	ok(not o.is_down() and o.taken_ns > 0.0, "ét skud i kroppen skal få ham til at rykke, ikke lægge ham ned")


func _where_he_points() -> void:
	for part: Array in [[Limbs.ARM_L, 0], [Limbs.ARM_R, 0], [Limbs.LEG_L, -1], [Limbs.LEG_R, -1], [Limbs.BODY, 0], [&"", 1]]:
		var o := await _stage(&"pistol", Vector3(0.6, 0, -4.0))
		_point(o, part[0], part[1])
		await tap("attack")
		await frame(4)
		if not ok(_got.size() == 1, "skuddet efter %s ramte %d" % [part[0], _got.size()]):
			continue
		var at := _got[0].bone
		ok(at == &"Head" if part[1] == 1 else at in Limbs.TRUNK if part[0] == Limbs.BODY else Limbs.part_of(at) == part[0], "sigtede på %s og ramte %s" % [part[0] if part[0] else &"hovedet", at])


# --- what it takes --------------------------------------------------------------------------------------------------------

## So many shots, one after the other at the same place, until `done`.
func _shots(id: StringName, kind: StringName, part: StringName, zone: int, done: Callable) -> int:
	var o := await _stage(id, Vector3(0, 0, -3.0), kind)
	var n := 0
	while n < 12 and not done.call(o):
		var t := 0
		while o.is_down() and not o.dead and t < 400:
			await frame()
			t += 1
		_point(o, part, zone)
		await tap("attack")
		await frame(24)
		n += 1
	return n


func _takes() -> void:
	var dead := func(o: Opponent) -> bool: return o.dead
	for kind in KINDS:
		var body := await _shots(&"pistol", kind, Limbs.BODY, 0, dead)
		var head := await _shots(&"pistol", kind, &"", 1, dead)
		var arm := await _shots(&"pistol", kind, Limbs.ARM_R, 0, func(o: Opponent) -> bool: return not o.limbs.whole(Limbs.ARM_R))
		var leg := await _shots(&"pistol", kind, Limbs.LEG_R, -1, func(o: Opponent) -> bool: return not o.limbs.whole(Limbs.LEG_R))
		fact("pistol, %s: ude efter %d i kroppen eller %d i hovedet; arm brækket efter %d, ben efter %d" % [kind, body, head, arm, leg])
		ok(arm in [1, 2] and leg in [1, 2], "%s: arm efter %d og ben efter %d skud" % [kind, arm, leg])
		ok(body in [2, 3] or kind == &"lagermand", "%s: %d skud i kroppen" % [kind, body])
		ok(head == 1 if kind == &"kontormand" else head <= 2, "%s: %d skud i hovedet" % [kind, head])


# --- empty -----------------------------------------------------------------------------------------------------------------

func _empties() -> void:
	var o := await _stage(&"pistol", Vector3(0, 0, -1.15))
	o.max_ns = 99999.0
	var heard: Array[String] = []
	var hear := func(bank: String, _at: Vector3, _db: float, _pitch: float) -> void: heard.append(bank)
	Events.heard.connect(hear)
	for i in 12:
		_point(o, Limbs.BODY)
		await tap("attack")
		await frame(14)
	ok(_gun().shots() == 0 and heard.count("shot_pistol") == 12, "12 tryk gav %d skud" % heard.count("shot_pistol"))
	await frame(30)
	await tap("attack")
	await frame(40)
	ok(heard.count("click") == 1 and heard.count("shot_pistol") == 12, "det trettende tryk klikker ikke")
	ok(not room.player.body.spraying, "han sigter stadig med en tom pistol")
	var clubs := [0]
	var club := func(e: HitEvent) -> void: clubs[0] += int(e.prop == room.player.held and not e.shot and e.victim is Opponent)
	Events.hit_landed.connect(club)
	o.queue_free()
	o = add_foe(Vector3(0, 0, -1.15))
	room.player.global_position = START
	await frame(12)
	_point(o, Limbs.BODY)
	await tap("attack")
	await frame(50)
	ok(clubs[0] == 1, "tom slår han ikke med den: %d slag" % clubs[0])
	Events.hit_landed.disconnect(club)
	Events.heard.disconnect(hear)
	var p := room.player.held
	await tap("grab")
	await frame(30)
	ok(p.state != Defs.PropState.HELD, "højre kaster den ikke")


# --- what is in between ---------------------------------------------------------------------------------------------------

## A cabinet between them takes the shot, and the line says so before he fires.
func _blocked() -> void:
	var o := await _stage(&"pistol", Vector3(0, 0, -4.0))
	var c := room.put(&"filing_cabinet", START + Vector3(0, 0.7, -2.0))
	await frame(20)
	_point(o, Limbs.LEG_L, -1)
	await frame(3)
	var gun := _gun()
	ok(not gun.open and (gun.ends as Vector3).z > o.global_position.z + 1.0, "stregen viser ikke, at skabet står i vejen")
	await tap("attack")
	await frame(4)
	ok(_got.size() == 1 and _got[0].victim == c and o.taken_ns == 0.0, "skuddet gik gennem skabet")
	ok(c.suffered > 0.0, "skabet tog ikke skade")
	c.queue_free()
	await frame(12)
	_point(o, Limbs.LEG_L, -1)
	await frame(3)
	ok(gun.open, "stregen er grå uden noget i vejen")


## In the shop: through the goods of one shelf, on the bill, and through a pane of glass.
func _goods() -> void:
	for id: StringName in [&"pistol"]:
		var s := await _shop(id)
		var most := 0
		for i in StockPlan.RACKS.size():
			var row := _row_on(s, s.racks[i])
			if row.is_empty():
				continue
			var had := s.goods.left()
			var owed := s.ledger.left
			await _at_row(s, row)
			ok(s.goods.left() < had and s.ledger.left < owed, "%s: skuddet på reol %d gav %d varer og %d kr." % [id, i, had - s.goods.left(), owed - s.ledger.left])
			most = maxi(most, had - s.goods.left())
			fact("%s, reol %d: %d varer og %d kr. på et skud" % [id, i, had - s.goods.left(), owed - s.ledger.left])
	await _glass()


func _shop(id: StringName) -> Storeroom:
	await close()
	room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame(3)
	await give(id)
	return room as Storeroom


## A row of goods on that rack that can be seen from the floor before it: where on it, and where he stands.
func _row_on(s: Storeroom, r: Rect2) -> Array:
	for y: float in [0.82, 1.24, 0.24, 1.42]:
		for k in 9:
			var x := lerpf(r.position.x + 0.15, r.end.x - 0.15, k / 8.0)
			var from := Vector3(x, 1.25, r.end.y + 1.6)
			var hit := s.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, Vector3(x, y, r.get_center().y), Layers.WORLD | Layers.PROPS | Layers.GOODS))
			if hit and (hit["collider"] as CollisionObject3D).collision_layer == Layers.GOODS:
				return [hit, Vector3(x, 0, r.end.y + 1.6)]
	return []


func _at_row(s: Storeroom, row: Array) -> void:
	var p := s.player
	p.global_position = row[1]
	p.intent.stands = row[0]["collider"]
	p.intent.at = row[0]["position"]
	p.intent.aim = (p.intent.at - p.global_position).slide(Vector3.UP).normalized()
	await frame(20)
	await tap("attack")
	await frame(60)


## The pane goes, and what stands behind it with it, by one and the same shot.
func _glass() -> void:
	var s := await _shop(&"pistol")
	var c := StockPlan.SHOWCASE
	var p := s.player
	p.global_position = Vector3(c.get_center().x, 0, c.end.y + 1.2)
	var from := p.global_position + Vector3.UP * 1.25
	var hit := s.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, Vector3(c.get_center().x, 0.6, c.get_center().y), Layers.WORLD))
	if not ok(hit and (hit["collider"] as Node).has_meta(&"glass"), "der er ingen rude foran ham"):
		return
	p.intent.aim = Vector3.FORWARD
	p.intent.stands = hit["collider"]
	p.intent.at = hit["position"]
	await frame(20)
	var had := s.goods.left()
	_got.clear()
	var struck := []
	var goods := func(_e: HitEvent, _at: Array[Vector3]) -> void: struck.append(true)
	Events.goods_struck.connect(goods)
	await tap("attack")
	Events.goods_struck.disconnect(goods)
	await frame(40)
	ok(not is_instance_valid(hit["collider"]) or not ((hit["collider"] as Node).get_meta(&"whole") as Node3D).visible, "ruden holdt til et skud")
	ok(struck.size() > 0 and s.goods.left() < had, "skuddet gik ikke videre gennem glasset: %d varer" % (had - s.goods.left()))
	fact("pistol gennem glasmontren: %d varer" % (had - s.goods.left()))


## A stick only points a way: the one who stands there is hit, in the head with the shoulder button.
func _stick() -> void:
	for zone: int in [0, 1]:
		var o := await _stage(&"pistol", Vector3(0.5, 0, -4.0))
		room.player.intent.aim = Vector3(0.05, 0, -1).normalized()
		room.player.intent.zone = zone
		await frame(6)
		await tap("attack")
		await frame(3)
		ok(_got.size() == 1 and _got[0].victim == o and (_got[0].bone == &"Head") == (zone == 1), "med controlleren rammer han ikke %s" % ("hovedet" if zone else "kroppen"))
	var alone := await _stage(&"pistol", Vector3(3.0, 0, -2.0))
	room.player.intent.aim = Vector3.FORWARD
	await tap("attack")
	await frame(3)
	ok(alone.taken_ns == 0.0, "skuddet drejede langt ud til siden efter en, han ikke peger på")


## What a guard holds up before him takes a bullet for his body, and not one for his head.
func _shield() -> void:
	for zone: int in [0, 1]:
		var o := await _stage(&"pistol", Vector3(0, 0, -3.0), &"vagt")
		var p := room.put(&"fridge_door", START + Vector3(0, 0.9, -2.2))
		await frame()
		ScenarioRun.arm(o, p)
		await frame(30)
		ok(o.held == p, "vagten har ikke køleskabsdøren")
		o.face(START - o.global_position, 1.0)
		_point(o, Limbs.BODY if zone == 0 else &"", zone)
		await frame(3)
		await tap("attack")
		await frame(6)
		ok((o.taken_ns > 0.0) == (zone == 1), "skud mod %s bag skjoldet tog %.0f" % ["hovedet" if zone else "kroppen", o.taken_ns])
