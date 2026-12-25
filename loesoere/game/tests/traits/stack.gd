extends TestCase
## Every throw sends one off the pile until the last, which is the thing itself.

const T: Array[StringName] = [&"STACK"]
const PIECE := &"plant_stem"         ## what the pot leaves behind first
var _hit := {}


func run() -> void:
	Events.hit_landed.connect(_note)
	await _all_of_it(T)
	await _all_of_it([&"STACK", &"STUN"])
	await _struck()
	await _breaks()
	await _one_only()
	await _pushed()
	await _piece_can()
	await _restart()
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	if e.victim is Opponent and e.prop:
		_hit[e.prop.get_instance_id()] = true


## A pile of `lasts` with something to see for each.
func _pile(lasts: int, traits := T) -> Prop:
	var pr := await give_with(&"potted_plant", traits, lasts)
	for i in lasts:
		var n := Node3D.new()
		n.name = "Stack%d" % (i + 1)
		pr.add_child(n)
	pr._show_wear()
	from_now()
	_hit.clear()
	return pr


func _shows(pr: Prop) -> int:
	var n := 0
	while pr.has_node("Stack%d" % (n + 1)) and (pr.get_node("Stack%d" % (n + 1)) as Node3D).visible:
		n += 1
	return n


func _pieces() -> int:
	return tree.get_nodes_in_group("props").filter(func(p: Prop) -> bool: return p.def.id == PIECE).size()


func _all_of_it(traits: Array[StringName]) -> void:
	await fresh(Vector3(0, 0, -4.0))
	room.opponent.max_ns = 9999.0
	var pr := await _pile(4, traits)
	var at: Array[int] = []
	var note := func(_p: Node3D, _by: Node3D) -> void: at.append(now())
	Events.prop_thrown.connect(note)
	for i in 3:
		while at.size() == i:
			await tap("grab", 2)
			await frame(2)
		ok(room.player.held == pr and pr.hp == 3 - i and _shows(pr) == 3 - i, "kast %d: der er %d tilbage at se i hånden, skal være %d" % [i + 1, _shows(pr), 3 - i])
	while room.player.held:
		await tap("grab", 2)
		await frame(2)
	Events.prop_thrown.disconnect(note)
	ok(at.size() == 4 and seen(&"STACK") == 3, "%d kast og %d stykker, skal være 4 og 3" % [at.size(), seen(&"STACK")])
	ok(_pieces() == 3, "der ligger %d stykker, skal være 3" % _pieces())
	await frame(40)
	ok(_hit.size() >= 2, "kun %d af 4 ramte" % _hit.size())
	var slowest := 0
	for i in range(1, at.size()):
		slowest = maxi(slowest, at[i] - at[i - 1])
	ok(slowest <= 30, "%d ticks mellem to kast, højst 30" % slowest)
	fact("%d ticks mellem kastene, %d af 4 ramte" % [slowest, _hit.size()])
	if &"STUN" in traits:
		ok(seen(&"STUN") <= 1, "stykkerne har stablens andet træk")


func _struck() -> void:
	await fresh(Vector3(0, 0, -1.2))
	var pr := await _pile(4)
	await tap("attack")
	await frame(40)
	ok(room.player.held == pr and pr.hp == 3 and _shows(pr) == 3 and seen(&"STACK") == 0 and _pieces() == 0, "et slag sendte et stykke afsted")


func _breaks() -> void:
	await fresh(Vector3(0, 0, -1.2))
	await _pile(1)
	await tap("attack")
	await frame(60)
	ok(room.player.held != null and room.player.held.def.id == PIECE and seen(&"STACK") == 0, "det sidste slag efterlod ikke resten i hånden")


## The last one is thrown itself.
func _one_only() -> void:
	await fresh(Vector3(0, 0, -3.5))
	var pr := await _pile(1)
	var id := pr.get_instance_id()
	await tap("grab")
	await frame(60)
	ok(room.player.held == null and _hit.has(id) and seen(&"STACK") == 0, "det sidste kast var ikke resten selv")


func _pushed() -> void:
	await fresh(Vector3(0, 0, -2.4))
	var pr := put_with(&"bookshelf", T, START + Vector3(0, 0.95, -0.95), 3)
	await frame()
	pr.come_loose()
	await frame(15)
	from_now()
	await tap("grab")
	await frame(30)
	ok(seen(&"STACK") == 1 and pr.hp == 2, "kørt ind i ham: %d stykker fløj af, %d tilbage" % [seen(&"STACK"), pr.hp])


func _restart() -> void:
	await fresh(Vector3(0, 0, -5.0))
	await _pile(4)
	await tap("grab")
	await frame(14)
	ok(seen(&"STACK") == 1, "kastet kom ikke af sted")
	room.restart()
	await frame(30)
	ok(room.player.held == null and tree.get_nodes_in_group("props").size() == room.things().size(), "noget af stablen blev tilbage efter genstart")


## What the piece can do itself it does when it is thrown.
func _piece_can() -> void:
	await fresh(Vector3(0, 0, -4.0))
	await _pile(3)
	var d := PropRegistry.get_def(PIECE)
	var own := d.traits
	d.traits = [&"SLIDE"]
	await tap("grab")
	await frame(60)
	d.traits = own
	ok(seen(&"SLIDE") == 1 and room.opponent.is_down(), "et stykke, der kan SLIDE, gled ikke")
