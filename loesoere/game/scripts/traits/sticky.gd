extends PropTrait
## Sticks to him and drags at him: half as fast for four seconds. Thrown, the thing itself sits on his chest; struck
## with it, he has a lump of it there.

const ON_S := 4.0
const CHEST_M := 0.12             ## from the joint of the chest to the front of it
const UP_M := 0.06
const LUMPS := 7
const LUMP_M := 0.075


func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	victim.slow_for(ON_S)
	if not thrown or Attached.on(prop, victim, &"UpperChest", _on_chest(victim.facing().dot(e.direction) > 0.0), ON_S, _off) == null:
		_lump(victim)
	fired(e.point)


func _off() -> void:
	if prop.hp <= 0:
		PropBreaker.shatter(prop, Vector3.ZERO, prop.instigator)


## Flat against him, the long way up. From `behind` it sits on his back.
func _on_chest(behind: bool) -> Transform3D:
	var b := prop.bounds()
	var thin := b.size.min_axis_index()
	var tall := (thin + 1) % 3 if b.size[(thin + 1) % 3] > b.size[(thin + 2) % 3] else (thin + 2) % 3
	var turn := Basis.IDENTITY
	turn[thin] = Vector3.BACK
	turn[tall] = Vector3.UP
	turn[3 - thin - tall] = Vector3.RIGHT * (1.0 if (tall - thin + 3) % 3 == 2 else -1.0)
	var at := Transform3D(turn, Vector3(0.0, UP_M, CHEST_M + b.size[thin] * 0.5) - turn * b.get_center())
	return Transform3D(Basis(Vector3.UP, PI if behind else 0.0), Vector3.ZERO) * at


## A smear across the chest and up over the shoulder, gone when it lets go of him. One is enough.
func _lump(victim: Actor) -> void:
	if victim.body.skeleton.has_node("Lump"):
		return
	var at := BoneAttachment3D.new()
	at.name = "Lump"
	at.bone_name = "UpperChest"
	victim.body.skeleton.add_child(at)
	var m := StandardMaterial3D.new()
	m.albedo_color = _color()
	m.roughness = 0.35
	for i in LUMPS:
		var mi := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = LUMP_M * (1.0 + 0.3 * (i % 3))
		s.height = s.radius * 1.2
		s.radial_segments = 12
		s.rings = 6
		s.material = m
		mi.mesh = s
		var x := i / (LUMPS - 1.0)
		mi.position = Vector3(lerpf(-0.1, 0.16, x), lerpf(0.0, 0.2, x) + 0.03 * sin(i * 2.4), lerpf(CHEST_M + 0.02, 0.04, x * x))
		mi.rotation = Vector3(PI * 0.5 * (1.0 - x), 0.0, 0.0)
		at.add_child(mi)
	var t := Timer.new()
	t.wait_time = 0.1
	t.autostart = true
	t.process_callback = Timer.TIMER_PROCESS_PHYSICS
	t.timeout.connect(func() -> void:
		if victim.slow_s <= 0.0:
			at.name = "Gone"
			at.queue_free())
	at.add_child(t)


## Of the thing: what there is most of on it.
func _color() -> Color:
	var mi := prop.get_node_or_null("Mesh") as MeshInstance3D
	var m := mi.mesh.surface_get_material(0) as StandardMaterial3D if mi else null
	return m.albedo_color if m else ImpactFx.COLOR[prop.def.material]
