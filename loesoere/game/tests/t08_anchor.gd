extends TestCase
## T8: the hold time is right to within two ticks, letting go starts it over, and a body thrown at it tears it down.


func run() -> void:
	for id: StringName in [&"fire_extinguisher", &"metal_rod", &"bookshelf"]:
		var need := roundi(PropRegistry.get_def(id).anchor_hold_s * 60.0)
		var t := await _pull(id, 0)
		ok(absi(t - need) <= 2, "%s slipper efter %d ticks, skal være %d" % [id, t, need])
		var again := await _pull(id, roundi(need * 0.7))
		ok(absi(again - need) <= 2, "%s efter et afbrudt forsøg: %d ticks, skal være %d" % [id, again, need])
		fact("%s: slipper efter %d ticks, og %d efter et afbrudt forsøg" % [id, t, again])
	await _body(1.5, true)
	await _body(0.6, false)


## Ticks of holding before it lets go. With `first` > 0: tries for that long, lets go, and then again.
func _pull(id: StringName, first: int) -> int:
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
	await frame(90)
	p.intent.grab = false
	ok(not pr.is_anchored(), "%s slipper aldrig" % id)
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
