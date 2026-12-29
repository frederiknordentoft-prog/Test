class_name Clothes
## Simple shapes on the mannequin, so each kind is told from the others from above: what is on his head and shoulders first.
## Under his clothes everyone is a robot: plates, round joints, a visor, cells on the back and an aerial, all lit in the colour of his kind.
## Bone space of a standing body: +Y up, +Z ahead, +X to his left; an arm bone has +Y along the arm.

const BLACK := Color(0.06, 0.06, 0.08)
const SILVER := Color(0.8, 0.82, 0.85)
const SKY := Color(0.55, 0.7, 0.86)
const GREEN := Color(0.12, 0.42, 0.33)
const PALE := Color(0.82, 0.86, 0.84)
const WOOL := Color(0.5, 0.14, 0.17)
const LILAC := Color(0.38, 0.2, 0.5)
const HAIR := Color(0.22, 0.13, 0.09)
const CALL := Color(0.2, 0.62, 1.0)
const LIT := Color(0.02, 0.4, 1.0)
const MARK := Color(1.0, 0.76, 0.05)
const DARK := Color(0.2, 0.22, 0.26)       ## the casing the lights sit in
const OFF := Color(0.16, 0.17, 0.19)      ## a light that is out
const BURNT := Color(0.09, 0.09, 0.1)     ## what is left round a joint that has gone
const CRUST_M := 0.066                    ## and so thick is the crust on what hangs from it
const SOCKETS := {"UpperArm": 1.25, "LowerArm": 0.95, "UpperLeg": 1.55, "LowerLeg": 1.2, "Head": 1.1}      ## how big it is torn open there
const WIRES: Array[Color] = [Color(1.0, 0.42, 0.02), Color(1.0, 0.85, 0.1), Color(0.1, 0.75, 1.0)]
const ALARM := Color(1.0, 0.1, 0.05)
static var _dyes := {}
static var _glows := {}
static var _whole := {}                   ## kind and bone -> all that is worn there as one mesh


static func clear() -> void:
	_dyes.clear()
	_glows.clear()
	_whole.clear()


static func dress(o: Opponent) -> void:
	_robot(o)
	match o.kind.id:
		&"kontormand": _office(o)
		&"dukke": _dummy(o)
		&"vagt": _guard(o)
		&"lagermand": _porter(o)
		&"bange": _clerk(o)
	for at in o.body.skeleton.get_children():
		if at.has_meta(&"clothes"):
			_in_one(at as BoneAttachment3D, o.kind.id)
	RobotParts.ready(o)


## Twenty small parts on a man are twenty things to move and to draw every tick. All on one bone but the lights and the telephone
## become one mesh with a surface for each colour, made once for each kind.
static func _in_one(at: BoneAttachment3D, kind: StringName) -> void:
	var parts: Array[MeshInstance3D] = []
	for n in at.get_children():
		if n is MeshInstance3D and not n.has_meta(&"light") and not n.has_meta(&"alone"):
			parts.append(n)
	if parts.is_empty():
		return
	var key := "%s %s" % [kind, at.bone_name]
	if not _whole.has(key):
		var by := {}
		for p in parts:
			for mi: MeshInstance3D in [p] + p.find_children("*", "MeshInstance3D", true, false):
				var m := mi.mesh.surface_get_material(0)
				if not by.has(m):
					by[m] = SurfaceTool.new()
				(by[m] as SurfaceTool).append_from(mi.mesh, 0, p.transform if mi == p else p.transform * mi.transform)
		var mesh := ArrayMesh.new()
		for m: Material in by:
			(by[m] as SurfaceTool).set_material(m)
			(by[m] as SurfaceTool).commit(mesh)
		_whole[key] = mesh
	for p in parts:
		p.free()
	var one := MeshInstance3D.new()
	one.mesh = _whole[key]
	at.add_child(one)


## Rounded plates on shoulders, forearms and shins with a ball at every joint between them.
static func _robot(o: Opponent) -> void:
	var k := o.kind
	for side: String in ["Left", "Right"]:
		_put(_on(o, side + "UpperArm"), _ball(0.096, 0.17), Vector3(0, 0.03, 0), k.plates)
		_put(_on(o, side + "LowerArm"), _ball(0.056, 0.11), Vector3.ZERO, k.joints)
		_put(_on(o, side + "LowerArm"), _capsule(0.063, 0.2), Vector3(0, 0.13, 0), k.plates)
		_put(_on(o, side + "LowerLeg"), _ball(0.082, 0.16), Vector3(0, 0, 0.012), k.joints)
		_put(_on(o, side + "LowerLeg"), _capsule(0.084, 0.27), Vector3(0, 0.2, 0.012), k.plates)
	if k.dummy:
		return
	var head := _on(o, "Head")
	_put(head, _drum(0.045, 0.045, 0.255), Vector3(0, 0.1, 0.0), k.plates, Vector3(0, 0, 90))         # both ears
	_glow(head, _capsule(0.036, 0.22), Vector3(0, 0.115, 0.093), k.eyes, Vector3(0, 0, 90))
	_put(head, _drum(0.008, 0.008, 0.2), k.aerial, DARK)
	_glow(head, _ball(0.032, 0.064), k.aerial + Vector3.UP * 0.12, k.eyes)
	var chest := _on(o, "UpperChest")
	_put(chest, _box(0.22, 0.24, 0.09), Vector3(0, 0.03, -k.back_m), DARK)
	for i in 3:
		_glow(chest, _box(0.17, 0.045, 0.02), Vector3(0, -0.045 + 0.075 * i, -k.back_m - 0.045), k.eyes)


## One who is out has gone out.
static func lights_out(o: Opponent) -> void:
	for n in o.body.find_children("*", "MeshInstance3D", true, false):
		if n.has_meta(&"light"):
			(n as MeshInstance3D).set_surface_override_material(0, _dye(OFF))


## A limb that has broken over `bone`: black from there out, a plate that hangs by its edge, wires out of the joint and a red lamp in it.
## Gives the lamp.
static func broken(o: Opponent, bone: String) -> Node3D:
	var on := _on(o, bone)
	for n in on.get_children():
		if n is MeshInstance3D:
			(n as MeshInstance3D).material_override = _dye(BURNT)
	var big := 1.35 if "Leg" in bone else 1.0
	var all := Node3D.new()
	all.name = "Broken"
	all.scale = Vector3.ONE * big
	on.add_child(all)
	for i in 6:
		var a := TAU * i / 6.0
		_put(all, _capsule(0.014, 0.17), Vector3(cos(a) * 0.075, 0.03 - 0.03 * (i % 2), sin(a) * 0.075), WIRES[i % 3], Vector3(sin(a) * 55.0, 0, -cos(a) * 55.0))
	_put(all, _box(0.1, 0.17, 0.02), Vector3(0.05, 0.14, 0.11), o.kind.plates, Vector3(42, 25, 18))
	# the arm or the leg itself, burnt all the way round and with one more wire out at the far end: seen from any side
	var long := o.body.skeleton.get_bone_global_rest(o.body.skeleton.find_bone(bone)).origin.distance_to(o.body.skeleton.get_bone_global_rest(o.body.skeleton.find_bone(bone.replace("LowerArm", "Hand").replace("LowerLeg", "Foot"))).origin) / big
	_put(all, _capsule(CRUST_M, long + CRUST_M), Vector3(0, long * 0.55, 0), BURNT)
	for i in 3:
		var a := TAU * i / 3.0
		_put(all, _capsule(0.013, 0.12), Vector3(cos(a) * CRUST_M, long * 0.75, sin(a) * CRUST_M), WIRES[i], Vector3(sin(a) * 40.0, 0, -cos(a) * 40.0))
	_glow(all, _ball(0.067, 0.134), Vector3.ZERO, ALARM)
	return all.get_child(-1) as Node3D


## What is left of him where `bone` came off: a black socket with wires standing out of it and a red lamp. Gives the lamp.
static func stump(o: Opponent, bone: String) -> Node3D:
	var sk := o.body.skeleton
	var i := sk.find_bone(bone)
	var all := _socket(bone, sk.get_bone_rest(i).basis.y)
	all.name = "Stump" + bone
	all.position = sk.get_bone_rest(i).origin
	_on(o, sk.get_bone_name(sk.get_bone_parent(i))).add_child(all)
	_glow(all, _ball(0.05, 0.1), sk.get_bone_rest(i).basis.y * 0.045 * all.scale.x, ALARM)
	return all.get_child(-1) as Node3D


static func unstump(o: Opponent, bone: String) -> void:
	var sk := o.body.skeleton
	_on(o, sk.get_bone_name(sk.get_bone_parent(sk.find_bone(bone)))).get_node("Stump" + bone).free()


## Torn open along `out`: the same on him and on what came off him.
static func _socket(bone: String, out: Vector3) -> Node3D:
	var all := Node3D.new()
	all.scale = Vector3.ONE * (SOCKETS[bone.trim_prefix("Left").trim_prefix("Right")] as float)
	_put(all, _ball(0.058, 0.116), Vector3.ZERO, BURNT)
	var x := out.cross(Vector3.UP if absf(out.y) < 0.9 else Vector3.RIGHT).normalized()
	for i in 7:
		var way := (out + x.rotated(out, TAU * i / 7.0) * (0.45 + 0.35 * (i % 3))).normalized()
		var wire := _put(all, _capsule(0.011, 0.11 + 0.035 * (i % 3)), way * (0.085 + 0.015 * (i % 3)), WIRES[i % 3])
		wire.basis = Basis(Quaternion(Vector3.UP, way))
		wire.set_meta(&"torn", true)
	return all


## The light he sees with.
static func visor(o: Opponent) -> MeshInstance3D:
	for n in _on(o, "Head").get_children():
		if n.has_meta(&"light"):
			return n
	return null


static func mended(o: Opponent, bone: String) -> void:
	var on := _on(o, bone)
	if not on.has_node(^"Broken"):
		return                          # it came off whole
	on.get_node("Broken").free()
	for n in on.get_children():
		if n is MeshInstance3D:
			(n as MeshInstance3D).material_override = null


## Square as a filing cabinet, with a red tie.
static func _office(o: Opponent) -> void:
	_put(_on(o, "Head"), _box(0.215, 0.23, 0.25), Vector3(0, 0.125, -0.02), o.kind.plates)
	var chest := _on(o, "UpperChest")
	_put(chest, _box(0.055, 0.28, 0.02), Vector3(0, -0.02, 0.135), o.kind.joints)
	_belt(o, DARK, 0.165)


## Made to be struck: a crash test dummy with yellow and black marks where one aims.
static func _dummy(o: Opponent) -> void:
	for at: Array in [["Head", Vector3(0, 0.232, -0.02), 0.09, Vector3.ZERO], ["UpperChest", Vector3(0, 0.02, 0.135), 0.105, Vector3(90, 0, 0)], ["UpperChest", Vector3(0, 0.05, -0.165), 0.115, Vector3(90, 0, 0)]]:
		var disc := _put(_on(o, at[0]), _drum(at[2], at[2], 0.03), at[1], BLACK, at[3])
		for way: float in [-1.0, 1.0]:
			_put(disc, _box(at[2] * 0.68, 0.036, at[2] * 0.68), Vector3(way, 0, way) * at[2] * 0.34, MARK)
	for side: String in ["Left", "Right"]:
		_put(_on(o, side + "UpperArm"), _drum(0.066, 0.066, 0.05), Vector3(0, 0.15, 0), MARK)
		_put(_on(o, side + "UpperLeg"), _drum(0.1, 0.1, 0.07), Vector3(0, 0.22, 0), MARK)
	_belt(o, BLACK, 0.17)


## A peaked cap with a badge, epaulettes, a tie and a belt with a torch on it.
static func _guard(o: Opponent) -> void:
	var head := _on(o, "Head")
	_put(head, _drum(0.125, 0.15, 0.07), Vector3(0, 0.235, -0.03), BLACK)
	_put(head, _drum(0.13, 0.13, 0.035), Vector3(0, 0.19, -0.03), SKY)
	_put(head, _box(0.2, 0.015, 0.1), Vector3(0, 0.18, 0.125), BLACK, Vector3(18, 0, 0))
	_put(head, _box(0.05, 0.05, 0.02), Vector3(0, 0.235, 0.105), SILVER)
	var chest := _on(o, "UpperChest")
	for side: float in [-1.0, 1.0]:
		_put(chest, _box(0.13, 0.03, 0.12), Vector3(side * 0.17, 0.185, 0.0), SKY, Vector3(0, 0, side * -12.0))
	_put(chest, _box(0.055, 0.3, 0.02), Vector3(0, -0.02, 0.135), SKY)
	_belt(o, BLACK, 0.17)
	_put(_on(o, "Hips"), _drum(0.025, 0.025, 0.2), Vector3(-0.2, -0.04, 0.02), SILVER)


## Half as broad again: a padded vest with two pale bands over a belly, thick upper arms, and a woollen hat.
static func _porter(o: Opponent) -> void:
	var head := _on(o, "Head")
	_put(head, _ball(0.135, 0.2), Vector3(0, 0.17, -0.03), WOOL)
	_put(head, _drum(0.14, 0.14, 0.05), Vector3(0, 0.13, -0.03), WOOL.darkened(0.25))
	var chest := _on(o, "UpperChest")
	_put(chest, _capsule(0.2, 0.62), Vector3(0, 0.045, -0.012), GREEN, Vector3(0, 0, 90))
	_put(chest, _ball(0.185, 0.3), Vector3(0, 0.14, -0.045), GREEN)
	for side: float in [-1.0, 1.0]:
		_put(chest, _box(0.06, 0.02, 0.4), Vector3(side * 0.15, 0.24, -0.01), PALE)
	_put(_on(o, "Spine"), _capsule(0.215, 0.56), Vector3(0, 0.1, 0.035), GREEN)
	_put(_on(o, "Spine"), _drum(0.222, 0.222, 0.05), Vector3(0, 0.08, 0.035), PALE)
	_put(_on(o, "Chest"), _ball(0.215, 0.44), Vector3(0, 0.07, -0.01), GREEN)          # where his back shows between the two when he bends
	for side: String in ["Left", "Right"]:
		_put(_on(o, side + "UpperArm"), _capsule(0.085, 0.3), Vector3(0, 0.12, 0), o.kind.joints)
	_belt(o, HAIR, 0.19)


## Thin and buttoned up: a mop of hair, big round glasses and a long tie that has blown over his shoulder.
static func _clerk(o: Opponent) -> void:
	var head := _on(o, "Head")
	_put(head, _ball(0.13, 0.17), Vector3(0, 0.17, -0.045), HAIR)
	_put(head, _ball(0.06, 0.1), Vector3(0.05, 0.25, 0.0), HAIR)
	for side: float in [-1.0, 1.0]:
		var ring := TorusMesh.new()
		ring.inner_radius = 0.028
		ring.outer_radius = 0.042
		ring.rings = 16
		ring.ring_segments = 6
		_put(head, ring, Vector3(side * 0.045, 0.1, 0.11), BLACK, Vector3(90, 0, 0))
	var chest := _on(o, "UpperChest")
	_put(chest, _capsule(0.162, 0.4), Vector3(0, 0.035, -0.012), LILAC, Vector3(0, 0, 90))
	_put(_on(o, "Spine"), _capsule(0.15, 0.36), Vector3(0, 0.08, 0.01), LILAC)
	_put(_on(o, "Chest"), _ball(0.18, 0.38), Vector3(0, 0.07, -0.015), LILAC)
	_put(chest, _capsule(0.157, 0.43), Vector3(0, 0.1, -0.06), LILAC, Vector3(0, 0, 90))
	_put(chest, _box(0.06, 0.2, 0.02), Vector3(0.02, 0.04, 0.157), PALE)
	_put(chest, _box(0.07, 0.02, 0.34), Vector3(0.09, 0.2, -0.03), PALE, Vector3(-6, 14, 0))
	_belt(o, HAIR, 0.15)
	var phone := _put(head, _box(0.05, 0.34, 0.12), Vector3(-0.12, 0.09, 0.03), BLACK, Vector3(-28, 0, 0))      # at his ear; the hand is round it
	_put(phone, _box(0.056, 0.28, 0.09), Vector3.ZERO, CALL)
	phone.set_meta(&"alone", true)
	phone.get_parent().add_child(Ringing.new(o, phone))


static func _belt(o: Opponent, c: Color, r: float) -> void:
	var b := _put(_on(o, "Hips"), _drum(r, r, 0.05), Vector3(0, 0.07, 0.0), c)
	b.scale.z = 0.8


static func _on(o: Opponent, bone: String) -> BoneAttachment3D:
	for n in o.body.skeleton.get_children():
		if n is BoneAttachment3D and (n as BoneAttachment3D).bone_name == bone and n.has_meta(&"clothes"):
			return n
	var at := BoneAttachment3D.new()
	at.bone_name = bone
	at.set_meta(&"clothes", true)
	o.body.skeleton.add_child(at)
	return at


static func _put(to: Node3D, mesh: PrimitiveMesh, at: Vector3, c: Color, turn := Vector3.ZERO) -> MeshInstance3D:
	mesh.material = _dye(c)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.position = at
	mi.rotation_degrees = turn
	to.add_child(mi)
	return mi


static func _dye(c: Color) -> StandardMaterial3D:
	if not _dyes.has(c):
		var m := StandardMaterial3D.new()
		m.albedo_color = c
		m.roughness = 0.85
		_dyes[c] = m
	return _dyes[c]


## The same, but a light: it shines in the shade too, and keeps its colour until he is out.
static func _glow(to: Node3D, mesh: PrimitiveMesh, at: Vector3, c: Color, turn := Vector3.ZERO) -> void:
	var mi := _put(to, mesh, at, c, turn)
	if not _glows.has(c):
		_glows[c] = _dye(c).duplicate()
		(_glows[c] as StandardMaterial3D).shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mesh.material = _glows[c]
	mi.set_meta(&"light", true)


static func _box(x: float, y: float, z: float) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = Vector3(x, y, z)
	return b


static func _drum(low: float, high: float, tall: float) -> CylinderMesh:
	var c := CylinderMesh.new()
	c.bottom_radius = low
	c.top_radius = high
	c.height = tall
	c.radial_segments = 20
	c.rings = 1
	return c


static func _ball(r: float, tall: float) -> SphereMesh:
	var s := SphereMesh.new()
	s.radius = r
	s.height = tall
	s.radial_segments = 18
	s.rings = 9
	return s


static func _capsule(r: float, long: float) -> CapsuleMesh:
	var c := CapsuleMesh.new()
	c.radius = r
	c.height = long
	c.radial_segments = 18
	c.rings = 5
	return c


## The telephone, only seen while he calls, rings that run out over his head, and a trail over the floor from him to the
## door that lights up dot by dot: when it has got there, so has somebody.
class Ringing extends Node3D:
	const RINGS := 3
	const OVER := Vector3(0.0, 2.15, 0.0)
	const BIG_M := 0.7
	const ROUND_S := 0.9
	const DOTS := 9
	const FROM_M := 0.55          ## from him to the first
	const DOT_M := Vector2(0.06, 0.13)     ## not lit and lit
	const UP_M := 0.02
	const POPS := 10.0            ## ticks a new one stands out
	var o: Opponent
	var phone: MeshInstance3D
	var _t := 0.0
	var _dots: Array[MeshInstance3D] = []


	func _init(who: Opponent, what: MeshInstance3D) -> void:
		o = who
		phone = what
		top_level = true
		physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		for i in RINGS:
			var ring := TorusMesh.new()
			ring.inner_radius = 0.74
			ring.outer_radius = 1.0
			ring.rings = 28
			ring.ring_segments = 4
			_glowing(ring)
		for i in DOTS:
			_dots.append(_glowing(Clothes._drum(1.0, 1.0, 0.1)))


	func _glowing(mesh: PrimitiveMesh) -> MeshInstance3D:
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mesh.material = m
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		return mi


	static func _colour(mi: MeshInstance3D, a: float) -> void:
		((mi.mesh as PrimitiveMesh).material as StandardMaterial3D).albedo_color = Color(CALL if a < 1.0 else LIT, a)


	func _physics_process(delta: float) -> void:
		var on := o.brain != null and o.brain.calling()
		visible = on
		phone.visible = on
		if not on:
			_t = 0.0
			return
		_t += delta
		global_transform = Transform3D(Basis.IDENTITY, o.global_position + OVER)
		var called := (o.brain as TimidBrain).called * DOTS / float(TimidBrain.CALL_TICKS)
		for i in RINGS:
			var x := fposmod(_t / ROUND_S - i / float(RINGS), 1.0)
			var mi := get_child(i) as MeshInstance3D
			mi.scale = Vector3.ONE * lerpf(0.1, BIG_M, x)
			_colour(mi, 0.95 * (1.0 - x))
		var to := ((o.get_parent() as TestRoom).door() - o.global_position).slide(Vector3.UP)
		for i in DOTS:
			var lit := called >= i + 1
			var fresh := maxf(1.0 - (called - i - 1.0) * TimidBrain.CALL_TICKS / DOTS / POPS, 0.0) if lit else 0.0
			_dots[i].global_position = o.global_position + to.normalized() * lerpf(FROM_M, to.length(), i / float(DOTS - 1)) + Vector3.UP * UP_M
			_dots[i].scale = Vector3(1.0, 0.1, 1.0) * (DOT_M.y * (1.0 + fresh) if lit else DOT_M.x)
			_colour(_dots[i], 1.0 if lit else 0.55)
