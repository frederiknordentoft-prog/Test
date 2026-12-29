extends TestCase
## A gas torch: held down it sets fire to robots, cardboard, cloth and wood two metres out. They burn on by themselves, blacken, go to pieces and
## set fire to what is next to them, but never more than Fires.MOST at a time, and it always goes out: by itself, by water and by powder.

const ID := &"weed_burner"


func run() -> void:
	await _him()
	await _things()
	await _goods()
	await _never_too_many()
	await _put_out()
	await _a_bottle()
	await _lets_go()
	await _runs_dry()


func _burning() -> int:
	return Fires.one.all.size() if is_instance_valid(Fires.one) else 0


func _hold(ticks: int) -> void:
	room.player.intent.attack = true
	await frame(ticks)
	room.player.intent.attack = false


## Half a second of it, and he runs about on fire, is worse and worse off without another blow, and sets fire to the one he runs into.
func _him() -> void:
	await fresh(Vector3(0, 0, -2.3))
	var o := room.opponent
	o.max_ns = 1e6
	var pr := await give(ID)
	await _hold(45)
	if not ok(Fires.one != null and Fires.one.burning(o) != null, "robotten på 2,3 m brænder ikke"):
		return
	var had := o.taken_ns
	ok(pr.holder == room.player, "han slap brænderen")
	var went := 0.0
	var at := o.global_position
	var again := 0
	for i in 270:
		await frame()
		went += o.global_position.distance_to(at)
		at = o.global_position
		again += int(o._status() == "burning")
	ok(went > 2.0 and again > 150, "han løb %.1f m rundt i brand i %d ticks" % [went, again])
	ok(o.taken_ns - had > 120.0, "ilden tog kun %.0f af ham" % (o.taken_ns - had))
	ok(o.charred, "han blev ikke sort")
	fact("en robot i brand: %.0f skade bagefter, løb %.1f m" % [o.taken_ns - had, went])
	await frame(60)
	ok(_burning() == 0 and o.burn_s <= 0.0, "han brænder endnu efter 6 s")
	ok(not is_instance_valid(Fires.one), "ilden er slukket, og Fires er der endnu")

	await fresh()
	var two := [add_foe(Vector3(0, 0, -2.0)), add_foe(Vector3(0.45, 0, -2.2))]
	for x: Opponent in two:
		x.max_ns = 1e6
		x.root_for(20.0)
	Fires.of(room).light(two[0], two[0].body_at(), room.player)
	var caught := false
	for i in 270:
		await frame()
		caught = caught or is_instance_valid(Fires.one) and Fires.one.burning(two[1]) != null
	ok(caught, "ilden sprang ikke over på ham ved siden af")


## What burns is blackened and goes to pieces; steel does not burn.
func _things() -> void:
	for x: Array in [[&"pillow", true], [&"ring_binder", true], [&"broom", true], [&"cash_box", false]]:
		await fresh()
		var pr := room.put(x[0], START + Vector3(0, 0, -1.9))
		await frame(20)
		await give(ID)
		room.player.intent.on = pr
		await _hold(40)
		var lit := is_instance_valid(pr) and Fires.one != null and Fires.one.burning(pr) != null
		ok(lit == x[1], "%s: brænder %s" % [x[0], lit])
		if x[1]:
			await frame(40)
			ok(not is_instance_valid(pr) or float(pr.get_meta(&"burnt", 0.0)) > 0.4, "%s bliver ikke sort" % x[0])
			await frame(360)
			ok(not is_instance_valid(pr) or pr.state == Defs.PropState.BROKEN or pr.suffered >= 0.5, "%s er hel efter ilden" % x[0])
			ok(_burning() == 0, "%s brænder endnu" % x[0])


## Boxes of cardboard burn, tins stand. That they are paid for is seen in T31.
func _goods() -> void:
	var went := {}
	for what: StringName in [&"aeske", &"daase"]:
		await fresh()
		var g := Goods.new()
		room.add_child(g)
		Goods.one = g
		g.rows(what, START + Vector3(0, 0.02, -2.0), 6, 2, 3)
		g.show_all()
		await frame(3)
		Fires.of(room).light(null, START + Vector3(0, 0.1, -2.0), room.player)
		var n := 0
		while _burning() > 0 and n < 1080:
			await frame()
			n += 1
		went[what] = 36 - g.left()
		ok(_burning() == 0, "%s brænder endnu efter 18 s" % what)
	ok(went[&"aeske"] >= 18 and went[&"daase"] == 0, "der brændte %d æsker og %d dåser" % [went[&"aeske"], went[&"daase"]])
	fact("ild i 36 æsker: %d væk" % went[&"aeske"])


func _never_too_many() -> void:
	await fresh()
	for i in 24:
		room.put(&"pillow", START + Vector3(-1.75 + 0.5 * (i % 8), 0, -1.0 - 0.5 * (i / 8)))
	await frame(20)
	var most := [0]
	watch(func() -> void: most[0] = maxi(most[0], _burning()))
	for p in tree.get_nodes_in_group("props"):
		Fires.of(room).light(p, (p as Node3D).global_position, room.player)
	var n := 0
	while _burning() > 0 and n < 1500:
		await frame()
		n += 1
	unwatch()
	ok(most[0] == Fires.MOST, "der var %d ildsteder på én gang" % most[0])
	ok(n < 1500, "det brænder endnu efter 25 s")
	fact("24 puder: højst %d i brand, slukket af sig selv efter %.1f s" % [most[0], n / 60.0])


func _put_out() -> void:
	for how: String in ["vand", "pulver"]:
		await fresh(Vector3(0, 0, -2.0))
		room.opponent.root_for(9.0)
		room.opponent.max_ns = 1e6
		Fires.of(room).light(room.opponent, room.opponent.body_at(), room.player)
		await frame(30)
		if how == "vand":
			FloorPatch.lay(room, FloorPatch.Kind.WATER, room.opponent.global_position, 1.2)
		else:
			Cloud.puff(room, room.opponent.body_at() + Vector3.UP * 0.8, 1.5, 3.0)
		await frame(30)
		ok(_burning() == 0 and room.opponent.burn_s <= 0.0, "%s slukker ikke" % how)


## A bottle of gas in the flame goes off, and one beside something that burns.
func _a_bottle() -> void:
	for itself: bool in [true, false]:
		await fresh()
		var went := [0]
		var note := func(_at: Vector3) -> void: went[0] += 1
		Events.blasted.connect(note)
		var b := room.put(&"gas_bottle", START + Vector3(0, 0, -2.1))
		if itself:
			await frame(20)
			await give(ID)
			room.player.intent.on = b
			await _hold(60)
			room.player.global_position += Vector3(0, 0, 6)
		else:
			var p := room.put(&"pillow", START + Vector3(0.42, 0, -2.1))
			await frame(20)
			Fires.of(room).light(p, p.global_position, room.player)
		await frame(200)
		Events.blasted.disconnect(note)
		ok(went[0] >= 1, "flasken %s sprang ikke" % ("i flammen" if itself else "ved siden af ilden"))


## Let go of there is no more flame, with R there is no fire.
func _lets_go() -> void:
	await fresh(Vector3(0, 0, -2.0))
	room.opponent.max_ns = 1e6
	var pr := await give(ID)
	var t := pr.get_trait(&"FIRE")
	await _hold(40)
	var had: float = t.get("left")
	await frame(30)
	ok(is_equal_approx(t.get("left"), had) and room.player.doing == Player.Do.FREE, "flammen går videre, da han slap")
	ok(_burning() > 0, "der er ingen ild at slukke")
	room.player.drop_item()
	await frame(60)
	ok(not pr.get_trait(&"FIRE").motor._runs, "den brænder endnu på gulvet")
	Fires.of(room).light(room.opponent, room.opponent.body_at(), room.player)
	room.restart()
	await frame(3)
	ok(_burning() == 0 and tree.get_nodes_in_group("fires").is_empty(), "genstart: det brænder endnu")


func _runs_dry() -> void:
	await fresh()
	var pr := await give(ID)
	var t := pr.get_trait(&"FIRE")
	t.set("left", 0.5)
	room.player.intent.attack = true
	await frame(80)
	ok(not t.can_hold() and room.player.doing != Player.Do.SPRAY, "flasken er tom, og den brænder endnu")
	room.player.intent.attack = false
