class_name Rope
## What is long and limp: wound round somebody's legs, or hanging after the thing it belongs to.

const SIDES := 5


## Round both his shins, for as long as his legs are tied.
static func tie(who: Actor, color: Color) -> void:
	if not who.has_node("Coils"):
		who.add_child(Coils.new(who, color))


static func tail(p: Prop, color: Color) -> Tail:
	var t := Tail.new(p, color)
	p.add_child(t)
	return t


## The colour there is most of on a thing: what it is built of first.
static func hue(p: Prop) -> Color:
	var mi := p.get_node_or_null("Mesh") as MeshInstance3D
	var m := mi.mesh.surface_get_material(0) as StandardMaterial3D if mi and mi.mesh else null
	return m.albedo_color if m else ImpactFx.COLOR[p.def.material]


static func _dress(mi: MeshInstance3D, color: Color) -> ImmediateMesh:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.6
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	mi.material_override = m
	mi.mesh = ImmediateMesh.new()
	return mi.mesh


static func _tube(mesh: ImmediateMesh, points: PackedVector3Array, r: float) -> void:
	mesh.clear_surfaces()
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var last := points.size() - 1
	var side := Vector3(0.6, 0.31, 0.74)
	var was: Array[Vector3] = []
	for i in last + 1:
		var along := (points[mini(i + 1, last)] - points[maxi(i - 1, 0)]).normalized()
		if along != Vector3.ZERO:
			side = side.slide(along).normalized()
		var now: Array[Vector3] = []
		for k in SIDES:
			now.append(side.rotated(along, TAU * k / SIDES) if along != Vector3.ZERO else side)
		for k in SIDES if i > 0 else 0:
			var n := (k + 1) % SIDES
			for v: Array in [[was, k], [now, k], [now, n], [was, k], [now, n], [was, n]]:
				var out: Vector3 = v[0][v[1]]
				mesh.surface_set_normal(out)
				mesh.surface_add_vertex(points[i - 1 if v[0] == was else i] + out * r)
		was = now
	mesh.surface_end()


class Coils extends MeshInstance3D:
	const TURNS := 5
	const STEPS := 14                ## to a turn
	const LEG_R := 0.085
	const THICK := 0.02
	const FROM := 0.12               ## of the way from the knee to the ankle
	const TO := 0.92

	var who: Actor
	var _apart := 1.0                ## how far from the middle each leg was when it was wound, m


	func _init(a: Actor, color: Color) -> void:
		name = "Coils"
		who = a
		top_level = true
		process_physics_priority = 50        # after the bodies have moved
		Rope._dress(self, color)


	func _ready() -> void:
		var at := _legs()
		_apart = maxf(at.basis.x.length(), 0.05)
		var points := PackedVector3Array()
		for i in TURNS * STEPS + 1:
			var t := i / float(TURNS * STEPS)
			var a := t * TURNS * TAU
			points.append(Vector3(cos(a) * (_apart + LEG_R), -lerpf(FROM, TO, t) * at.basis.y.length() + sin(a * 0.7) * 0.012, sin(a) * (LEG_R + 0.02)))
		Rope._tube(mesh, points, THICK)
		_physics_process(0.0)
		reset_physics_interpolation()


	## Between the knees, +X over to the right one, as long as half the way there; -Y down to the ankles.
	func _legs() -> Transform3D:
		var l := who.bone_now(&"LeftLowerLeg").origin
		var r := who.bone_now(&"RightLowerLeg").origin
		var down := (who.bone_now(&"LeftFoot").origin + who.bone_now(&"RightFoot").origin - l - r) * 0.5
		var over := (r + who.bone_now(&"RightFoot").origin - l - who.bone_now(&"LeftFoot").origin).slide(down.normalized()) * 0.25
		return Transform3D(Basis(over, -down, over.cross(-down).normalized()), (l + r) * 0.5)


	func _physics_process(_delta: float) -> void:
		if who.root_s <= 0.0:
			queue_free()
			return
		var at := _legs()
		if absf(at.basis.determinant()) > 0.0001:
			global_transform = Transform3D(Basis(at.basis.x / _apart, at.basis.y.normalized(), at.basis.z), at.origin)


class Tail extends MeshInstance3D:
	const MANY := 12
	const LINK := 0.1                ## m
	const STIFF := 0.15              ## no nearer than this to the next but one, m
	const THICK := 0.011
	const KEEPS := 0.97              ## of its speed from tick to tick
	const FLOOR := 0.012
	const JUMP_M := 1.5              ## further than this in a tick it was moved, it did not go there

	var prop: Prop
	var away := false                ## it lies on the floor back there
	var _end: Vector3                ## where it is fast (space of the thing): low on the side that stands against the wall
	var _at := PackedVector3Array()
	var _was := PackedVector3Array()
	var _plug: MeshInstance3D        ## a cord with a colour of its own has something to be plugged in with


	func plug(color: Color) -> void:
		var b := BoxMesh.new()
		b.size = Vector3(0.036, 0.05, 0.03)
		var m := StandardMaterial3D.new()
		m.albedo_color = color
		b.material = m
		_plug = MeshInstance3D.new()
		_plug.mesh = b
		var pins := MeshInstance3D.new()
		var p := BoxMesh.new()
		p.size = Vector3(0.024, 0.024, 0.006)
		var steel := StandardMaterial3D.new()
		steel.albedo_color = Color(0.75, 0.75, 0.78)
		p.material = steel
		pins.mesh = p
		pins.position.y = 0.036
		_plug.add_child(pins)
		add_child(_plug)


	func _init(p: Prop, color: Color) -> void:
		name = "Tail"
		prop = p
		process_physics_priority = 50
		visible = false
		Rope._dress(self, color)


	func _physics_process(_delta: float) -> void:
		var on := not away and not prop.is_anchored() and not prop.has_meta(&"no_tail")
		if on and visible and prop.sleeping:
			return
		visible = on
		if not on:
			_at.clear()
			return
		if _end == Vector3.ZERO:
			var b := prop.bounds()
			_end = Vector3(b.get_center().x, b.get_center().y, b.position.z)
		var root := prop.global_transform * _end
		if _at.is_empty() or _at[0].distance_to(root) > JUMP_M:
			_at.clear()
			var out := (root - prop.global_position).slide(Vector3.UP).normalized()
			if out == Vector3.ZERO:
				out = Vector3.RIGHT
			var at := root
			for i in MANY:           # down to the floor and out along it in bends
				_at.append(at)
				var down := minf(LINK, maxf(at.y - FLOOR, 0.0))
				at += Vector3.DOWN * down + out.rotated(Vector3.UP, sin(i * 1.3) * 1.1) * sqrt(LINK * LINK - down * down)
			_was = _at.duplicate()
		for i in range(1, MANY):
			var v := (_at[i] - _was[i]) * KEEPS + Vector3.DOWN * (9.8 / 3600.0)
			_was[i] = _at[i]
			_at[i] += v
		_at[0] = root
		for k in 5:
			for i in range(1, MANY):
				var d := _at[i] - _at[i - 1]
				var off := d.normalized() * (d.length() - LINK)
				if i > 1:
					_at[i - 1] += off * 0.5
				_at[i] -= off * (0.5 if i > 1 else 1.0)
			for i in range(2, MANY):                       # it does not fold flat
				var d := _at[i] - _at[i - 2]
				if d.length() < STIFF:
					_at[i] += (d.normalized() if d != Vector3.ZERO else Vector3.RIGHT) * (STIFF - d.length()) * 0.3
		var back := prop.global_transform.affine_inverse()
		var here := PackedVector3Array()
		for i in MANY:
			if i > 0 and _at[i].y < FLOOR:
				_at[i].y = FLOOR
				_was[i] = _was[i].lerp(_at[i], 0.5)        # it drags
			here.append(back * _at[i])
		var round := PackedVector3Array()
		for i in MANY - 1:
			for k in 3:
				round.append(here[i].cubic_interpolate(here[i + 1], here[maxi(i - 1, 0)], here[mini(i + 2, MANY - 1)], k / 3.0))
		round.append(here[MANY - 1])
		Rope._tube(mesh, round, THICK)
		if _plug:
			var way := (here[MANY - 1] - here[MANY - 2]).normalized()
			_plug.transform = Transform3D(Basis(Quaternion(Vector3.UP, way)) if way.y > -0.999 else Basis(Vector3.RIGHT, PI), here[MANY - 1])
