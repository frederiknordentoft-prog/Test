extends TestCase
## T8: the hold time is right to within two ticks, letting go starts it over, and a body thrown at it tears it down.
## A tap does the same as holding, unless he walks away from it.


func run() -> void:
	for id: StringName in [&"fire_extinguisher", &"metal_rod", &"bookshelf"]:
		var need := roundi(PropRegistry.get_def(id).anchor_hold_s * 60.0)
		var t := await _pull(id, 0)
		ok(absi(t - need) <= 2, "%s slipper efter %d ticks, skal være %d" % [id, t, need])
		var again := await _pull(id, roundi(need * 0.7))
		ok(absi(again - need) <= 2, "%s efter et afbrudt forsøg: %d ticks, skal være %d" % [id, again, need])
		var tapped := await _pull(id, 0, 3)
		ok(absi(tapped - need) <= 2, "%s slipper efter %d ticks ved et tryk, skal være %d" % [id, tapped, need])
		await _pull(id, 0, 3, true)
		fact("%s: slipper efter %d ticks, %d efter et afbrudt forsøg og %d ved et tryk" % [id, t, again, tapped])
	await _body(1.5, true)
	await _body(0.6, false)
	await _bookcase()
	for away: float in [0.7, 1.0, 1.35]:
		await _buried(away)
	await _hands_on(1.0)
	await _hands_on(-1.0)
	await _off_the_wall()


## A man thrown into the foot of the bookcase brings it down over himself, and it goes to pieces.
func _bookcase() -> void:
	await fresh(Vector3.INF, true)
	var pr: Prop
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == &"bookshelf":
			pr = n
	var out := pr.pull_dir(Vector3.ZERO)
	var o := add_foe((pr.global_position + out * 0.8).slide(Vector3.UP) - START)
	await frame(14)
	var under: Array[Node3D] = []
	var note := func(e: HitEvent) -> void:
		if e.prop == pr:
			under.append(e.victim)
	Events.hit_landed.connect(note)
	o._go_down()
	o.ragdoll.release("limp")
	for pb: PhysicalBone3D in o.ragdoll.bones.values():
		pb.linear_velocity = -out * 2.5
	await frame(150)
	Events.hit_landed.disconnect(note)
	ok(under.size() == 1 and under[0] == o, "reolen vælter ikke over ham, der ryger ind i den (%d ramt)" % under.size())
	ok(not is_instance_valid(pr) or pr.is_queued_for_deletion(), "den væltede reol går ikke i stykker")


## Pushed over onto somebody `away` m from it: it stays whole until it is down, and he lies under what is left of it.
func _buried(away: float) -> void:
	await fresh()
	var pr := room.put(&"bookshelf", START + Vector3(0, 0.95, -0.95))
	pr.anchor.rest = pr.global_transform
	var o := add_foe(Vector3(0, 0, -0.95 - away))
	room.player.face(Vector3.FORWARD)
	room.player.intent.aim = Vector3.FORWARD
	await frame(14)
	var seen := {"tick": 0, "hit": 0, "down": 0, "tilt": 0.0, "hips": INF}
	var on_hit := func(e: HitEvent) -> void: seen["hit"] = seen["tick"] if e.victim == o else seen["hit"]
	var on_broken := func(p: Prop, _by: Node3D) -> void:
		seen["down"] = seen["tick"]
		seen["tilt"] = rad_to_deg(p.global_basis.y.angle_to(Vector3.UP))
		seen["hips"] = o.hips().y
	Events.hit_landed.connect(on_hit)
	Events.prop_broken.connect(on_broken)
	room.player.intent.grab = true
	for i in 110:
		await frame()
		seen["tick"] += 1
		if i == 4:
			room.player.intent.grab = false
	Events.hit_landed.disconnect(on_hit)
	Events.prop_broken.disconnect(on_broken)
	var on_him := 0
	for b in DebrisBudget._pieces:
		var to := (b.global_position - o.hips()).slide(Vector3.UP)
		on_him += 1 if to.length() < 0.9 else 0
	fact("reolen på en %.2f m væk: rammer efter %d ticks, lander efter %d i %.0f grader med hoften i %.2f m, %d stykker på og om ham" % [away, seen["hit"], seen["down"], seen["tilt"], seen["hips"], on_him])
	ok(seen["hit"] > 0 and seen["hit"] <= 55, "reolen på en %.2f m væk rammer først efter %d ticks (højst 55)" % [away, seen["hit"]])
	ok(seen["tilt"] >= 70.0, "reolen på en %.2f m væk går i stykker i luften, %.0f grader over (mindst 70)" % [away, seen["tilt"]])
	ok(seen["hips"] < 0.35 and on_him >= 8, "reolen på en %.2f m væk begraver ham ikke: hoften i %.2f m, %d stykker (mindst 8)" % [away, seen["hips"], on_him])


## Pushed over from either side: the palms are on it while it holds and follow it down.
func _hands_on(side: float) -> void:
	await fresh(Vector3.INF, true)
	var p := room.player
	var pr: Prop
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == &"bookshelf":
			pr = n
	var out := pr.global_basis.z * side
	p.global_position = (pr.global_position + out * 0.95).slide(Vector3.UP)
	p.face(-out)
	p.intent.aim = -out
	p.body.snap()
	await frame(8)
	var seen := {"strain": 0, "gap": 0.0, "after": 0, "tip": 0.0}
	watch(func() -> void:
		if p.body.prop != pr:
			return
		seen["strain"] += 1
		if pr.is_anchored():
			seen["tip"] = maxf(seen["tip"], rad_to_deg(pr.global_basis.y.angle_to(Vector3.UP)))
		if pr.is_anchored() and seen["strain"] <= 8:
			return
		seen["gap"] = maxf(seen["gap"], maxf(p.body.hand_gap(), p.body.hand_gap(false)))
		seen["after"] += 0 if pr.is_anchored() else 1)
	p.intent.grab = true
	for i in 80:
		if not is_instance_valid(pr):
			break                       # it has landed and gone to pieces
		await frame()
	p.intent.grab = false
	unwatch()
	fact("reolen skubbes %s: hænderne højst %.1f cm fra den og på den i %d ticks, mens den vælter" % ["forfra" if side > 0.0 else "bagfra", seen["gap"] * 100.0, seen["after"]])
	ok(seen["gap"] <= 0.03 and seen["after"] >= 12, "reolen: hænderne er %.1f cm fra den (højst 3) og følger den i %d ticks (mindst 12)" % [seen["gap"] * 100.0, seen["after"]])
	ok(seen["tip"] > 3.0, "reolen giver sig kun %.1f grader, før den vælter" % seen["tip"])


## A rod torn off the wall: its clips stay on the wall while they give, holes are left, and neither end of it goes into the
## wall, not when he stands there with it and not when he walks up to the wall again, along it and into the corner.
func _off_the_wall() -> void:
	await fresh(Vector3.INF, true)
	var p := room.player
	var pr: Prop
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == &"metal_rod":
			pr = n
	p.global_position = (pr.global_position + Vector3.BACK * 0.75).slide(Vector3.UP)
	p.body.snap()
	await frame(8)
	var wall := TestRoom.SIZE * -0.5
	var back := func(m: Node3D) -> float:
		return absf((m.global_transform * (m as MeshInstance3D).mesh.get_aabb()).position.z - wall.y)
	var seen := {"clip": 0.0, "off": INF}
	watch(func() -> void:
		if pr.is_anchored():
			seen["clip"] = maxf(seen["clip"], back.call(pr.anchor.mount))
			return
		for y: float in [0.75, -0.75]:
			var end := pr.global_transform * Vector3(0, y, 0)
			seen["off"] = minf(seen["off"], minf(end.z - wall.y, end.x - wall.x)))
	await tap("grab", 3)
	await frame(80)
	var still := float(seen["off"])
	ok(p.held == pr, "stangen er ikke i hånden")
	var torn := tree.get_nodes_in_group("torn")
	ok(torn.size() == 1 and (torn[0] as Node3D).visible and back.call(torn[0]) < 0.01, "der er intet hul i væggen, hvor stangen sad")
	for way: Vector3 in [Vector3.FORWARD, Vector3.BACK, Vector3(-0.6, 0, -0.8), Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD]:
		p.intent.move = way
		p.intent.aim = way
		await frame(30 if way == Vector3.BACK else 75)
	p.intent.move = Vector3.ZERO
	unwatch()
	fact("stangen revet løs: enderne mindst %.0f cm fra væggen, mens han står, og %.0f cm, når han går mod den; beslagene %.1f cm fra den" % [still * 100.0, seen["off"] * 100.0, seen["clip"] * 100.0])
	ok(still > 0.05, "stangen når %.0f cm fra væggen, når den er revet løs (mindst 5)" % (still * 100.0))
	ok(seen["off"] > 0.0, "stangen går %.0f cm ind i væggen, når han går mod den" % (-seen["off"] * 100.0))
	ok(seen["clip"] < 0.01, "beslaget slipper væggen med %.1f cm, før stangen er løs" % (seen["clip"] * 100.0))


## Ticks of holding before it lets go. With `first` > 0: tries for that long, lets go, and then again. The button is
## down for `ticks`; with `leaves` he walks away after that, and it stays where it is.
func _pull(id: StringName, first: int, ticks := 90, leaves := false) -> int:
	await fresh(Vector3.INF, true)
	var p := room.player
	var pr: Prop
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == id:
			pr = n
	var out := pr.pull_dir(Vector3.ZERO)
	p.global_position = (pr.global_position + out * 0.9).slide(Vector3.UP)
	p.face(-out)
	p.intent.aim = -out
	p.body.snap()
	await frame(8)
	if first > 0:
		await tap("grab", first)
		ok(pr.state == Defs.PropState.STRAINING, "%s spændes ikke" % id)
		await frame(13)
		ok(pr.is_anchored() and pr.global_position.distance_to(pr.anchor.rest.origin) < 0.001, "%s faldt ikke tilbage på plads" % id)
	var n := [0]
	watch(func() -> void: n[0] += 1 if pr.state == Defs.PropState.STRAINING else 0)
	p.intent.grab = true
	# no longer than until it lets go: a bookcase that has come down is gone soon after
	for i in 90:
		await frame()
		if i + 1 == ticks:
			p.intent.grab = false
			p.intent.move = out if leaves else Vector3.ZERO
		if not pr.is_anchored():
			break
	unwatch()
	p.intent.grab = false
	ok(pr.is_anchored() == leaves, "%s %s" % [id, "slipper, selv om han går fra den" if leaves else "slipper aldrig"])
	return n[0]


## 75 kg into the extinguisher at `speed`.
func _body(speed: float, falls: bool) -> void:
	await fresh(Vector3.INF, true)
	var pr: Prop
	for n in tree.get_nodes_in_group("anchored"):
		if (n as Prop).def.id == &"fire_extinguisher":
			pr = n
	var o := add_foe(pr.global_position.slide(Vector3.UP) + Vector3(0, 0, 0.75) - START)
	await frame(14)
	o._go_down()
	o.ragdoll.release("limp")
	for pb: PhysicalBone3D in o.ragdoll.bones.values():
		pb.linear_velocity = Vector3(0, 0, -speed)
	await frame(50)
	ok(pr.is_anchored() != falls, "en krop ved %.1f m/s %s brandslukkeren løs" % [speed, "river ikke" if falls else "river"])
