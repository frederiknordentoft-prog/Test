extends TestCase
## T30: what shoots. The shot is there on the tick he presses and goes where he points; it is a blow like any other, so arms, heads, goods
## and glass go by it; it stops in walls and furniture; empty, it clicks and is a club.
##   tools/test t30:0/24

const LOADED: Array[StringName] = [&"pistol", &"shotgun", &"nail_gun"]
const KINDS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand"]
var _got: Array[HitEvent] = []


func run() -> void:
	Events.hit_landed.connect(_note)
	var all: Array[Callable] = [_at_once, _where_he_points, _takes, _empties, _blocked, _goods, _stick, _shield, _shotgun, _pumps, _into_the_rack, _costs, _near_by, _nails, _nails_in_all, _guard_shoots, _guard_misses, _one_guard, _guard_fetches, _bots, _comes_round, _out_of_guard, _pressed_twice, _seen_in_time]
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


const GUN := preload("res://scripts/traits/gun.gd")
const ALL: int = GUN.GUNS[&"pistol"]["shots"]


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
	ok(_gun().shots() == ALL - 1, "%d skud tilbage efter ét" % _gun().shots())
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


## The mouse is flicked round behind him and pressed on the same tick: he gets the gun round first, and it goes off a moment after.
func _comes_round() -> void:
	for id in LOADED:
		for deg: float in [90.0, 135.0, 180.0, -180.0]:
			await _stage(id, Vector3(0, 0, -8.0))
			var p := room.player
			p.intent.aim = Vector3.FORWARD
			await frame(20)
			var g := _gun()
			var had := g.shots()
			p.intent.aim = Vector3.FORWARD.rotated(Vector3.UP, deg_to_rad(deg))
			p.intent.attack = true
			var ticks := 0
			var off := 0.0
			while g.shots() == had and ticks < 20:
				off = rad_to_deg(p.held.mouth().basis.y.slide(Vector3.UP).angle_to(p.intent.aim))      # as it is seen when it goes off
				await frame()
				ticks += 1
			p.intent.attack = false
			ok(ticks <= 8, "%s, %.0f grader rundt: %d ticks fra tryk til skud" % [id, deg, ticks])
			ok(off < 45.0, "%s, %.0f grader rundt: skuddet kommer ud, mens løbet peger %.0f grader forkert" % [id, deg, off])


## With his guard up he does not shoot into the air beside him: a press takes it down, and then he shoots.
func _out_of_guard() -> void:
	for id in LOADED:
		await _stage(id)
		var p := room.player
		p.intent.aim = Vector3.FORWARD
		p.intent.parry = true
		await frame(20)
		var had := _gun().shots()
		ok(p.body.action == "Punch_Enter", "%s: han har ikke paraden oppe" % id)
		p.intent.attack = true
		var ticks := 0
		while _gun().shots() == had and ticks < 20:
			await frame()
			ticks += 1
		p.intent.attack = false
		ok(ticks <= 9, "%s: %d ticks fra tryk til skud" % [id, ticks])
		ok(p.body.action.begins_with("aim_") and p.body.spraying, "%s: han skyder med våbnet oppe foran ansigtet: %s" % [id, p.body.action])
		p.intent.parry = false


## Pressed twice to have it he keeps it; pressed again when he has it he throws it.
func _pressed_twice() -> void:
	for id in LOADED:
		for later: int in [8, 40]:
			await fresh()
			var g := _put(id, START + Vector3(0, 0.1, -0.8))
			await frame(25)
			room.player.intent.on = g
			for i in 90:
				room.player.intent.grab = i < 3 or i >= later and i < later + 3
				await frame()
			ok((room.player.held == g) == (later == 8), "%s: et klik til efter %d ticks, og han %s" % [id, later, "beholder den" if room.player.held == g else "kaster den"])


## He sees the line stand still, and a quarter of a second later he does something about it: that is in time, to either side.
func _seen_in_time() -> void:
	for how: String in ["skridt til venstre", "skridt til højre", "rul"]:
		await fresh()
		var o := await _armed(&"vagt", Vector3(0, 0, -4.0))
		var p := room.player
		var saw := await _watch_line(o, 400, func() -> void:
			await frame(15)
			_gets_away(p, how))
		ok(saw["shot"], "%s: vagten skød aldrig" % how)
		await frame(3)
		p.intent.move = Vector3.ZERO
		p.intent.dodge = false
		ok(p.taken_ns <= 0.0, "%s et kvart sekund efter at stregen står stille, og han bliver ramt: %.0f" % [how, p.taken_ns])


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
	for i in ALL:
		_point(o, Limbs.BODY)
		await tap("attack")
		await frame(14)
	ok(_gun().shots() == 0 and heard.count("shot_pistol") == ALL, "%d tryk gav %d skud" % [ALL, heard.count("shot_pistol")])
	await frame(2)
	ok(heard.count("click") == 1, "det klikker ikke, når det sidste skud er ude: %d" % heard.count("click"))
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
	ok(clubs[0] == 1, "tom slår det næste tryk ikke med den: %d slag" % clubs[0])
	ok(heard.count("shot_pistol") == ALL, "den skød, efter den var tom")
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
	for id: StringName in LOADED:
		var s := await _shop(id)
		var most := 0
		for i in StockPlan.RACKS.size():
			var row := _row_on(s, s.racks[i])
			if row.is_empty():
				continue
			_gun().set("left", 9)
			var had := s.goods.left()
			var owed := s.ledger.left
			var near := _things_by(s, row[0]["position"])
			var were := near.map(func(n: Prop) -> Vector3: return n.global_position)
			await _at_row(s, row)
			ok(s.goods.left() < had and s.ledger.left < owed, "%s: skuddet på reol %d gav %d varer og %d kr." % [id, i, had - s.goods.left(), owed - s.ledger.left])
			most = maxi(most, had - s.goods.left())
			var stay := near.filter(func(n: Variant) -> bool: return is_instance_valid(n) and (n as Prop).state != Defs.PropState.BROKEN and (n as Prop).global_position.distance_to(were[near.find(n)]) < 0.05).size()
			if id == &"shotgun":           # half a shelf at a time, goods and things
				ok(stay == 0 and near.size() + had - s.goods.left() >= 4, "haglgeværet lod %d af %d ting blive på hylden på reol %d" % [stay, near.size(), i])
			fact("%s, reol %d: %d varer, %d af %d ting og %d kr. på et skud" % [id, i, had - s.goods.left(), near.size() - stay, near.size(), owed - s.ledger.left])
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


## What stands on that shelf, 70 cm to each side, that a man can lift with one hand: a full water jug stays.
func _things_by(s: Storeroom, at: Vector3) -> Array[Node]:
	return s.get_tree().get_nodes_in_group("props").filter(func(n: Node) -> bool:
		var to := (n as Node3D).global_position - at
		return n != s.player.held and (n as Prop).mass <= 15.0 and (n as Prop).state != Defs.PropState.BROKEN and absf(to.x) < 0.7 and absf(to.y) < 0.25 and absf(to.z) < 0.5)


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


# --- the shotgun -----------------------------------------------------------------------------------------------------------

## All of it close by, and next to nothing across the room.
func _shotgun() -> void:
	for kind in KINDS:
		var took := []
		var tears := 0.0
		for far: float in [1.3, 2.5, 4.0, 6.0]:
			for zone: int in [0, 1]:
				var o := await _stage(&"shotgun", Vector3(0, 0, -far), kind)
				o.max_ns = 9999.0
				_point(o, Limbs.BODY if zone == 0 else &"", zone)
				await tap("attack")
				await frame(3)
				took.append(roundi(_got.reduce(func(sum: float, e: HitEvent) -> float: return sum + e.harm_ns(), 0.0)))
				for e in _got:
					tears = maxf(tears, e.tears)
		fact("haglgevær, %s: krop/hoved på 1,3 m %d/%d, 2,5 m %d/%d, 4 m %d/%d, 6 m %d/%d" % ([kind] + took))
		ok(took[0] >= (260 if kind != &"lagermand" else 200) and took[1] >= 280, "%s: tæt på gør det kun %d i kroppen og %d i hovedet" % [kind, took[0], took[1]])
		ok(took[6] < took[0] * 0.25, "%s: på 6 m gør det endnu %d" % [kind, took[6]])
		ok(tears > 1.8, "tæt på river det ikke: %.1f" % tears)
	for part: Array in [[Limbs.ARM_L, 0], [Limbs.LEG_R, -1]]:
		var o := await _stage(&"shotgun", Vector3(0, 0, -1.6))
		_point(o, part[0], part[1])
		await tap("attack")
		await frame(3)
		ok(not o.limbs.whole(part[0]), "et haglskud mod %s på 1,6 m brækker den ikke" % part[0])


## He works it between two shots, and there are five of them.
func _pumps() -> void:
	var o := await _stage(&"shotgun", Vector3(0, 0, -4.0))
	o.max_ns = 9999.0
	var at: Array[int] = []
	var heard := []
	var hear := func(bank: String, _at: Vector3, _db: float, _pitch: float) -> void:
		heard.append(bank)
		if bank == "shot_shotgun":
			at.append(now())
	Events.heard.connect(hear)
	var p := room.player
	var apart := [0.0, 0.0]
	watch(func() -> void:
		if p.held and p.held._grip_b and _gun().call("points"):
			apart[0] = maxf(apart[0], (p.held.get_node("Slide") as Node3D).position.length())
			apart[1] = maxf(apart[1], p.body.hand_gap(false)))
	for i in 330:
		p.intent.attack = i % 6 < 3                 # as fast as he can press
		await frame()
	Events.heard.disconnect(hear)
	unwatch()
	ok(at.size() == 5 and heard.count("click") == 1, "han fik %d skud og %d klik ud af den" % [at.size(), heard.count("click")])
	for i in at.size() - 1:
		ok(at[i + 1] - at[i] in range(40, 50), "der gik %d ticks mellem to skud" % (at[i + 1] - at[i]))
	ok(heard.count("pump") == 5 and apart[0] > 0.08, "han pumper den ikke: %d gange, %.0f cm" % [heard.count("pump"), apart[0] * 100.0])
	ok(apart[1] < 0.06, "hånden er %.0f cm fra pumpen" % (apart[1] * 100.0))


## Off his feet, backwards, and into the shelves behind him.
func _into_the_rack() -> void:
	var o := await _stage(&"shotgun", Vector3(0, 0, -1.6))
	var from := o.hips()
	_point(o, Limbs.BODY)
	await tap("attack")
	await frame(60)
	fact("haglgevær: han lander %.1f m væk" % from.distance_to(o.hips()))
	ok(o.is_down() and from.z - o.hips().z > 1.5, "han flyver %.1f m tilbage" % (from.z - o.hips().z))
	var s := await _shop(&"shotgun")
	var r := s.racks[0]
	s.player.global_position = Vector3(r.get_center().x, 0, r.end.y + 2.4)
	o = s.spawn_opponent(Vector3(r.get_center().x, 0, r.end.y + 0.9))
	o.passive = true
	await frame(20)
	var struck := []
	var rack := func(_who: Node3D, _at: Vector3, _push: Vector3) -> void: struck.append(true)
	Events.rack_struck.connect(rack)
	var had := s.goods.left()
	_point(o, Limbs.BODY)
	await tap("attack")
	await frame(90)
	Events.rack_struck.disconnect(rack)
	ok(not struck.is_empty(), "han ramte ikke reolen bag sig")
	fact("haglgevær: %d varer ned af manden, der ramte reolen" % (had - s.goods.left()))


# --- what it costs -----------------------------------------------------------------------------------------------------------

func _costs() -> void:
	for id in LOADED:
		var s := await _shop(id)
		var row := _row_on(s, s.racks[2])
		var p := s.player
		p.global_position = row[1]
		p.intent.stands = row[0]["collider"]
		p.intent.at = row[0]["position"]
		p.intent.aim = Vector3.FORWARD
		await frame(60)
		var rest := await _ms(60)
		p.intent.attack = true
		var worst := 0.0
		var sum := 0.0
		for i in 60:
			var ms := await _ms(1)
			worst = maxf(worst, ms)
			sum += ms
		p.intent.attack = false
		fact("%s ind i en fyldt reol: %.2f ms pr. tick før, %.2f i sekundet efter skuddet, værste tick %.1f" % [id, rest, sum / 60.0, worst])
		ok(sum / 60.0 < 8.0, "%s: %.1f ms pr. tick i sekundet efter skuddet" % [id, sum / 60.0])


func _ms(ticks: int) -> float:
	var from := Time.get_ticks_usec()
	await frame(ticks)
	return (Time.get_ticks_usec() - from) / 1000.0 / ticks


## Whoever he shot is gone from before him, and he points at the floor right by his feet: the barrel still goes his way.
func _near_by() -> void:
	for id in LOADED:
		await _stage(id, Vector3(0, 0, -6.0))
		var p := room.player
		var worst := 0.0
		for far: float in [0.6, 0.9, 1.3]:
			p.intent.aim = Vector3.FORWARD
			p.intent.spot = p.global_position + Vector3(0.12, 1.0 if far > 1.0 else 0.4, -far)
			for i in 20:
				await frame()
				if i > 12:
					worst = maxf(worst, rad_to_deg(p.held.nozzle.global_basis.y.slide(Vector3.UP).angle_to(Vector3.FORWARD)))
		p.intent.spot = Vector3.INF
		ok(worst < 25.0, "%s: løbet drejer %.0f grader til siden, når han peger tæt på" % [id, worst])


# --- the nail gun ------------------------------------------------------------------------------------------------------------

## Held down it runs by itself, sixty of them, and each is next to nothing: it is the many that do it.
func _nails() -> void:
	for kind in KINDS:
		var o := await _stage(&"nail_gun", Vector3(0, 0, -2.5), kind)
		_point(o, Limbs.BODY)
		var p := room.player
		p.intent.attack = true
		await frame(120)
		var n := _got.size()
		ok(n >= 12 and n <= 16, "%s: %d søm på to sekunder" % [kind, n])
		while not o.is_down() and _got.size() < 60 and now() < 9000:
			await frame()
		p.intent.attack = false
		fact("sømpistol, %s: %d søm i kroppen til han er ude eller nede" % [kind, _got.size()])
		ok(o.is_down() and _got.size() in range(10, 40), "%s: han er %s efter %d søm" % [kind, "nede" if o.is_down() else "oppe", _got.size()])
		o = await _stage(&"nail_gun", Vector3(0, 0, -2.5), kind)
		_point(o, Limbs.ARM_L)
		p = room.player
		p.intent.attack = true
		for i in 240:
			if not o.limbs.whole(Limbs.ARM_L):
				break
			await frame()
		p.intent.attack = false
		fact("sømpistol, %s: %d søm i armen, før den knækker" % [kind, _got.size()])
		ok(not o.limbs.whole(Limbs.ARM_L) and _got.size() >= 4, "%s: armen er %s efter %d søm" % [kind, "hel" if o.limbs.whole(Limbs.ARM_L) else "knækket", _got.size()])


## In him, in wood and in the wall they stay where they went in, go with what they are in, and there are never more than so many.
func _nails_in_all() -> void:
	var o := await _stage(&"nail_gun", Vector3(0, 0, -2.5))
	o.max_ns = 9999.0
	_point(o, Limbs.BODY)
	await tap("attack")
	await frame(3)
	var its := o.body.skeleton.find_children("Nail*", "MeshInstance3D", true, false)
	ok(its.size() == 1, "der sidder %d søm i brystet på ham" % its.size())
	ok(its.is_empty() or (its[0] as Node3D).global_position.distance_to(_got[0].point) < 0.25, "sømmet sidder ikke, hvor det ramte")
	ok(its.is_empty() or String((its[0].get_parent() as BoneAttachment3D).bone_name) == "UpperChest", "sømmet sidder ikke i brystet")
	var p := room.player
	p.intent.who = null
	p.intent.aim = Vector3.RIGHT
	p.intent.spot = p.global_position + Vector3(4.0, 1.25, 0.0)
	await frame(20)
	for i in 3:
		(p.held.get_trait(&"GUN") as Object).set("left", 60)
		p.intent.attack = true
		await frame(400)
		p.intent.attack = false
		await frame(2)
	fact("søm, der sidder: %d" % Nails.count())
	ok(Nails.count() == Nails.MOST, "der sidder %d søm" % Nails.count())
	var s := await _shop(&"nail_gun")
	var row := _row_on(s, s.racks[2])
	var had := s.goods.left()
	s.player.global_position = row[1]
	s.player.intent.aim = Vector3.FORWARD
	s.player.intent.stands = row[0]["collider"]
	s.player.intent.at = row[0]["position"]
	await frame(20)
	s.player.intent.attack = true
	for i in 90:                    # along the shelf
		s.player.intent.at.x += 0.008
		await frame()
	s.player.intent.attack = false
	await frame(40)
	fact("sømpistol: %d varer på halvandet sekund hen ad en hylde" % (had - s.goods.left()))
	ok(had - s.goods.left() >= 6, "hen ad hylden tog den kun %d varer" % (had - s.goods.left()))


# --- the guard with the pistol -------------------------------------------------------------------------------------------------

## He stands there with one in his hand, `far` off, and may do what he likes.
func _armed(kind: StringName, at: Vector3) -> Opponent:
	var o := room.spawn_opponent(START + at, kind)
	o.passive = true
	await frame(12)
	var g: Prop = _put(&"pistol", o.global_position + Vector3(0.3, 0.9, 0.0))
	o.held = g
	g.take(o)
	o.body.pick = 1.0
	o._cool = 0
	o.passive = false
	return o


## Ticks the line was there, how many of the last it did not turn, and how many of them the shot came after.
func _watch_line(o: Opponent, most: int, then := Callable()) -> Dictionary:
	var out := {"seen": 0, "still": 0, "shot": false, "locked_at": -1}
	var g := o.held.get_trait(&"GUN")
	var had: int = g.get("left")
	var last := Vector3.ZERO
	for i in most:
		await frame()
		var m := o.brain.marks
		if m.aiming():
			out["seen"] += 1
			ok(is_instance_valid(m._line) and m._line.is_visible_in_tree(), "han sigter uden nogen streg") if out["seen"] == 2 else true
			out["still"] = int(out["still"]) + 1 if m._dir.is_equal_approx(last) else 0
			last = m._dir
			if m._t == Marksman.AIMS - Marksman.LOCKS and out["locked_at"] < 0:
				out["locked_at"] = now()
				if then.is_valid():
					then.call()
		if int(g.get("left")) < had:
			out["shot"] = true
			await frame(2)
			break
	return out


## The line is up for a good while, stands still for the last of it, and the shot takes no more than a quarter of him.
func _guard_shoots() -> void:
	for far: float in [3.0, 4.5]:
		await fresh()
		var o := await _armed(&"vagt", Vector3(0, 0, -far))
		var p := room.player
		_got.clear()
		var saw := await _watch_line(o, 400, func() -> void: p.intent.move = Vector3.ZERO)
		ok(saw["shot"], "%.1f m: vagten skød aldrig" % far)
		ok(int(saw["seen"]) >= 45, "%.1f m: stregen var der kun i %d ticks" % [far, saw["seen"]])
		ok(int(saw["still"]) >= 12, "%.1f m: stregen stod kun stille i %d ticks" % [far, saw["still"]])
		ok(p.taken_ns > 20.0 and p.taken_ns <= p.max_ns * 0.25, "%.1f m: skuddet tager %.0f af hans %.0f" % [far, p.taken_ns, p.max_ns])
		ok(o.held != null and not o.brain.marks.aiming(), "%.1f m: han sigter endnu, da han har skudt" % far)
		fact("vagtens pistol, %.1f m: streg i %d ticks, stille i %d, %.0f af %.0f" % [far, saw["seen"], saw["still"], p.taken_ns, p.max_ns])
	# who is struck meanwhile does not shoot, and the line goes
	await fresh()
	var o := await _armed(&"vagt", Vector3(0, 0, -3.5))
	while not o.brain.marks.aiming() and now() < 9000:
		await frame()
	await frame(10)
	hit(o, room.player, 60.0, Vector3.FORWARD)
	await frame(4)
	ok(not o.brain.marks.aiming() and o.body.get_parent().find_children("*", "MeshInstance3D", false, false).is_empty(), "han sigter videre med et slag i brystet")


## From the tick it stands still a step to the side is enough, so is a roll, and so is Shift.
func _guard_misses() -> void:
	for how: String in ["skridt til venstre", "skridt til højre", "rul", "parér"]:
		await fresh()
		var o := await _armed(&"vagt", Vector3(0, 0, -4.0))
		var p := room.player
		var saw := await _watch_line(o, 400, _gets_away.bind(p, how))
		ok(saw["shot"], "%s: vagten skød aldrig" % how)
		await frame(3)
		p.intent.move = Vector3.ZERO
		p.intent.dodge = false
		ok(p.taken_ns <= 0.0, "%s fra det tick, stregen står stille, og han bliver alligevel ramt: %.0f" % [how, p.taken_ns])


func _gets_away(p: Player, how: String) -> void:
	match how:
		"skridt til venstre":
			p.intent.move = Vector3.LEFT
		"skridt til højre":
			p.intent.move = Vector3.RIGHT
		"rul":
			p.intent.move = Vector3.RIGHT
			p.intent.dodge = true
		"parér":
			p.intent.aim = Vector3.FORWARD
			_parry_late(p)


func _parry_late(p: Player) -> void:
	await frame(Marksman.LOCKS - 4)
	p.intent.parry = true
	await frame(3)
	p.intent.parry = false


## Two of them, and never two lines; the others have a pistol to strike with and no more.
func _one_guard() -> void:
	await fresh()
	var a := await _armed(&"vagt", Vector3(-1.5, 0, -4.0))
	var b := await _armed(&"vagt", Vector3(1.5, 0, -4.0))
	var both := 0
	var each := [0, 0]
	for i in 900:
		await frame()
		var on := [a.brain.marks.aiming(), b.brain.marks.aiming()]
		both += int(on[0] and on[1])
		each[0] += int(on[0])
		each[1] += int(on[1])
		room.player.taken_ns = 0.0
	ok(both == 0, "der var to streger på én gang i %d ticks" % both)
	ok(each[0] + each[1] >= 100, "de to sigtede kun i %s ticks" % [each])
	fact("to vagter: streg i %d og %d af 900 ticks" % each)
	for kind: StringName in [&"kontormand", &"lagermand"]:
		await fresh()
		var o := await _armed(kind, Vector3(0, 0, -3.0))
		var g := o.held.get_trait(&"GUN")
		_got.clear()
		var struck := 0
		for i in 420:
			await frame()
			struck = maxi(struck, int(o.runner.active()))
			ok(not o.brain.marks.aiming(), "%s sigter" % kind) if i % 60 == 0 else true
		ok(int(g.get("left")) == ALL and struck == 1, "%s har skudt eller slår ikke med den: %s" % [kind, g.get("left")])


## One that lies there is what he wants, and then he uses it; an empty one he strikes with.
func _guard_fetches() -> void:
	await fresh()
	var g: Prop = _put(&"pistol", START + Vector3(1.2, 0.1, -4.5))
	await frame(30)
	var o := room.spawn_opponent(START + Vector3(0, 0, -4.0), &"vagt")
	o.takes_things = true
	for i in 700:
		await frame()
		if o.held == g and o.brain.marks.aiming():
			break
	ok(o.held == g, "vagten tog ikke pistolen op")
	ok(o.brain.marks.aiming(), "vagten tog den op, men sigter ikke med den")
	unload(g)
	o._cool = 0
	var struck := false
	for i in 400:
		await frame()
		struck = struck or o.runner.active()
	ok(struck, "han slår ikke med den tomme")


func _put(id: StringName, at: Vector3) -> Prop:
	var p := PropRegistry.spawn(id)
	p.position = at
	room.add_child(p)
	return p


## Both bots shoot with it, and it gets them somewhere: the one a man on the floor, the other a smaller debt.
func _bots() -> void:
	for id in LOADED:
		var o := await _stage(id, Vector3(0, 0, -4.0))
		room.player.source = Bot.new(room, Bot.Style.FASTEST, 3)
		var from := now()
		while o.taken_ns < o.max_ns and now() - from < 900:
			await frame()
		ok(o.taken_ns >= o.max_ns and not _got.is_empty(), "%s: botten fik ham ikke ned, %.0f af %.0f med %d skud" % [id, o.taken_ns, o.max_ns, _got.size()])
		fact("%s: botten var %.1f s om kontormanden" % [id, (now() - from) / 60.0])
		var s := await _shop(id)
		var g: Object = _gun()
		var had: int = g.get("left")
		var owed := s.ledger.left
		s.player.source = SmashBot.new(s)
		await frame(900)
		var shots: int = had - int(g.get("left")) if is_instance_valid(g) else had
		ok(shots >= 5 and (id == &"nail_gun" or owed - s.ledger.left > 1500), "%s: smadrebotten skød %d gange på 15 s og fik %d kr. af gælden" % [id, shots, owed - s.ledger.left])
		fact("%s: smadrebotten skød %d gange på 15 s og fik %d kr. af gælden" % [id, shots, owed - s.ledger.left])
