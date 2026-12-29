extends TestCase
## T7: things break on the right blow, crack one blow before, leave parts one can pick up, and never too many bodies.

var _broke := 0


func run() -> void:
	Events.prop_broken.connect(_note)
	var ids := PropRegistry.ids()
	for i in ids.size():
		var id := ids[i]
		var d := PropRegistry.get_def(id)
		if mine(i) and d.grip != Defs.Grip.PUSH and d.light:
			await _wear_out(id)
	if part.x == 0:
		await _many()
	Events.prop_broken.disconnect(_note)


func _note(p: Node3D, _by: Node3D) -> void:
	if not p is LooseLimb:               # it is the thing in his hands that is asked about, not the arm it took off somebody
		_broke += 1


func _wear_out(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.1))
	var pr := await give(id)
	unload(pr)
	var need := pr.def.durability_hits
	_broke = 0
	for i in need:
		if i > 0:
			room.opponent.queue_free()
			add_foe(Vector3(0, 0, -1.1))
			room.player.global_position = START
			for f in tree.get_nodes_in_group("patches") + tree.get_nodes_in_group("clouds"):
				f.free()          # what it has left on the floor is not what is asked here
			await frame(8)
		if i == need - 1 and need > 1 and pr.get_node_or_null("Wear"):
			ok((pr.get_node("Wear") as Node3D).visible, "%s viser ikke revner før sidste slag" % id)
		if not ok(_broke == 0, "%s gik i stykker på slag %d, skal være %d" % [id, i, need]):
			return
		await tap("attack")
		await frame(58)
	if pr and is_instance_valid(pr) and pr.has_trait(&"ROCKET"):
		await frame(240)                     # it hisses first, and goes off where it lands
	ok(_broke == 1, "%s holder til mere end %d slag" % [id, need])
	for part in pr.def.breaks_into if is_instance_valid(pr) else PropRegistry.get_def(id).breaks_into:
		var found := tree.get_nodes_in_group("props").filter(func(n: Prop) -> bool: return n.def.id == part)
		ok(not found.is_empty(), "%s efterlod ikke %s" % [id, part])
	if not PropRegistry.get_def(id).breaks_into.is_empty():
		ok(room.player.held != null, "%s: der er ingen rest i hånden" % id)


func _many() -> void:
	await fresh()
	var most := 0
	for i in 14:
		var pr := room.put([&"office_chair", &"potted_plant", &"bookshelf"][i % 3], Vector3(-5.0 + i % 7 * 1.6, 1.0, -2.0 + i / 7 * 3.0))
		await frame()
		pr.come_loose()
		PropBreaker.shatter(pr, Vector3.RIGHT, null)
		for j in 6:
			await frame()
			most = maxi(most, DebrisBudget.awake_bodies(tree))
	ok(most <= 150, "%d vågne kroppe på én gang (højst 150)" % most)
	var pieces := DebrisBudget.count()
	ok(pieces > 20, "der kom kun %d småstykker" % pieces)
	await frame(20 * 60 + 5)
	ok(DebrisBudget.count() == 0, "%d småstykker ligger der endnu efter 20 s" % DebrisBudget.count())
	fact("højst %d vågne kroppe, %d småstykker væk efter 20 s" % [most, pieces])
