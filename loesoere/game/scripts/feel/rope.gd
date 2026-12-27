class_name Rope
## What is long and limp: wound round somebody's legs, or hanging after the thing it belongs to.

const SIDES := 5


## Round each of his shins and slack between them, for as long as his legs are tied. A chain is made of `links`. `of`: the
## thing it is made of; it lies against him for `wait` ticks more, then all of it goes round, and falls off him at last.
static func tie(who: Actor, color: Color, links := false, of: Prop = null, wait := 0) -> void:
	if not who.has_node("Coils"):
		who.add_child(Coils.new(who, color, links, of, wait))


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


## It is wound tight on each shin and turns with it. Wound once round both of them it stood out from the legs as they came
## apart, and looked like his trousers torn to ribbons.
class Coils extends Node3D:
	const ON := Vector2(0.14, 0.34)          ## from here to here down the shin, m
	const CALF := Vector3(0.062, 0.07, 0.042)   ## how wide and how deep it is up there, and its middle ahead of the bone, m
	const ANKLE := Vector3(0.034, 0.05, 0.045)  ## and down there
	const TURNS := Vector2(4.5, 3.0)         ## of a cord and of a chain
	const LONG := Vector2(0.05, 0.075)       ## one piece of it, m
	const THICK := Vector2(0.015, 0.0125)
	const LINK_M := 0.029                    ## half across a link
	const SLACK := 8                         ## pieces from the one leg to the other
	const HANGS_M := 0.6                     ## and so long are they
	const FLOOR := 0.02
	const ROUND_TICKS := 9.0                 ## from it lets go of the hands until it is round them
	const LAGS := 0.6                        ## the hands' end comes so much of that after the far one
	const SWINGS_M := 0.16                   ## so far out it goes round

	var who: Actor
	var _of: Prop                            ## what it is made of, if it is all of it
	var _by: Node3D                          ## who had it
	var _on: Attached                        ## what holds it to him: for as long as his legs are tied, also when they are tied again
	var _wait := 0
	var _t := ROUND_TICKS
	var _loose: Array[MeshInstance3D] = []   ## the pieces of it on their way round
	var _from: Array[Vector3] = []           ## and where they came from
	var _to: Array[Transform3D] = []         ## where they go, in the space of his shin
	var _legs: Array[BoneAttachment3D] = []
	var _slack: Array[MeshInstance3D] = []


	func _init(a: Actor, color: Color, links: bool, of: Prop, wait: int) -> void:
		name = "Coils"
		who = a
		var piece := _piece(links)
		var dye := StandardMaterial3D.new()
		dye.albedo_color = color.lightened(0.45) if links else color      # dark steel is not seen on dark trousers
		dye.roughness = 0.6
		for side: String in ["Left", "Right"]:
			var leg := BoneAttachment3D.new()
			leg.name = side + "Coil"
			leg.bone_name = side + "LowerLeg"
			who.body.skeleton.add_child(leg)
			var wound := _wound(links, side == "Left")
			leg.add_child(_shown(_joined(piece, wound), dye))
			_legs.append(leg)
		for i in SLACK:
			var mi := _shown(piece, dye)
			mi.top_level = true
			mi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
			_slack.append(mi)
			add_child(mi)
			mi.visible = of == null
		if of == null:
			return
		_of = of
		_by = of.holder
		_wait = maxi(wait, 1)
		_t = 0.0
		for l in _legs:
			l.visible = false
			var wound := _wound(links, l == _legs[0])
			if l == _legs[1]:
				wound.reverse()                  # down the one and up the other
			for at in wound:
				_to.append(at)
				var mi := _shown(piece, dye)
				mi.top_level = true
				mi.visible = false
				mi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
				_loose.append(mi)
				add_child(mi)


	func _exit_tree() -> void:
		for l in _legs:
			if is_instance_valid(l):
				l.queue_free()


	func _physics_process(_delta: float) -> void:
		if is_instance_valid(_on):
			_on.left_s = who.root_s
		if who.root_s <= 0.0:
			queue_free()
		elif _wait > 0:
			_wait -= 1
			if _wait == 0:
				_let_go_of_the_hands()
		elif _t < ROUND_TICKS:
			_t += 1.0
			if _t >= ROUND_TICKS:
				for mi in _loose:
					mi.queue_free()
				_loose.clear()
				for n: Node3D in _legs + _slack:
					n.visible = true


	## The thing itself is not seen until it falls off him. Went it to pieces from the blow, this is what is left of it.
	func _let_go_of_the_hands() -> void:
		if not is_instance_valid(_of) or _of.state == Defs.PropState.BROKEN or _of.hp <= 0:
			_t = ROUND_TICKS - 1.0
			return
		if _of.holder != null and _of.holder != _by:
			queue_free()                         # somebody else has got hold of it
			return
		var way := _of.shapes.map(func(c: CollisionShape3D) -> Vector3: return c.global_position)
		for i in _to.size():
			var x := (way.size() - 1) * (1.0 - i / (_to.size() - 1.0))
			_from.append((way[int(x)] as Vector3).lerp(way[mini(int(x) + 1, way.size() - 1)], x - int(x)))
			_loose[i].visible = true
		_of.visible = false
		_on = Attached.on(_of, who, &"LeftLowerLeg", Transform3D(Basis.IDENTITY, Vector3(0.0, ON.y, 0.0)), who.root_s, _of.set_visible.bind(true))


	## The slack hangs between the insides of the shins, and what reaches the floor lies on it.
	func _process(_delta: float) -> void:
		_goes_round()
		var ends: Array[Vector3] = []
		for l in _legs:
			ends.append(l.get_global_transform_interpolated() * _round(PI if l == _legs[0] else 0.0, 1.0))
		var sag := sqrt(maxf(HANGS_M * HANGS_M - ends[0].distance_squared_to(ends[1]), 0.0) * 0.375)
		var at: Array[Vector3] = []
		for i in SLACK + 1:
			var t := i / float(SLACK)
			var p := ends[0].lerp(ends[1], t) + Vector3.DOWN * sag * 4.0 * t * (1.0 - t)
			at.append(Vector3(p.x, maxf(p.y, who.global_position.y + FLOOR), p.z))
		for i in SLACK:
			var d := at[i + 1] - at[i]
			_slack[i].global_transform = _placed((at[i] + at[i + 1]) * 0.5, d, Vector3.UP, i % 2 == 1).scaled_local(
				Vector3(1.0, 1.0, maxf(d.length() * SLACK / HANGS_M, 1.0)))


	func _goes_round() -> void:
		for i in _from.size() if not _loose.is_empty() else 0:
			var k := smoothstep(0.0, 1.0, (_t + Engine.get_physics_interpolation_fraction()) / ROUND_TICKS * (1.0 + LAGS) - LAGS * i / _from.size())
			var leg := _legs[0 if i < _to.size() / 2 else 1].get_global_transform_interpolated()
			var there := leg * _to[i]
			var out := Vector3.RIGHT.rotated(Vector3.UP, TAU * (k + i / 8.0)) * SWINGS_M * sin(PI * k)
			_loose[i].global_transform = Transform3D(there.basis, _from[i].lerp(there.origin, k) + out)


	## A place on the shin, `a` round it and `t` of the way down what is wound (space of the bone).
	static func _round(a: float, t: float, out := 0.0) -> Vector3:
		var r := CALF.lerp(ANKLE, t)
		return Vector3(cos(a) * (r.x + out), lerpf(ON.x, ON.y, t), sin(a) * (r.y + out) + r.z)


	## Along +Z, its flat side up.
	static func _piece(links: bool) -> ArrayMesh:
		if not links:
			var c := CylinderMesh.new()
			c.top_radius = THICK.x
			c.bottom_radius = THICK.x
			c.height = LONG.x * 1.15
			c.radial_segments = 7
			c.rings = 1
			return _baked(c, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), Vector3.ZERO))
		var ring := TorusMesh.new()
		ring.inner_radius = LINK_M - THICK.y
		ring.outer_radius = LINK_M + THICK.y
		ring.rings = 12
		ring.ring_segments = 6
		return _baked(ring, Transform3D(Basis.from_scale(Vector3(1.0, 1.0, LONG.y * 0.85 / LINK_M / 1.4)), Vector3.ZERO))


	static func _baked(mesh: Mesh, turned: Transform3D) -> ArrayMesh:
		var st := SurfaceTool.new()
		st.append_from(mesh, 0, turned)
		return st.commit()


	## Every other link stands on its edge.
	static func _placed(at: Vector3, along: Vector3, out: Vector3, edge: bool) -> Transform3D:
		var z := along.normalized() if along.length_squared() > 1e-8 else Vector3.BACK
		var x := out.cross(z)
		x = x.normalized() if x.length_squared() > 1e-4 else z.cross(Vector3.RIGHT).normalized()
		var b := Basis(x, z.cross(x), z)
		return Transform3D(b * Basis(Vector3.BACK, PI / 2.0) if edge else b, at)


	## Down the shin and off it on the inside, where the slack begins.
	static func _wound(links: bool, left: bool) -> Array[Transform3D]:
		var turns := TURNS.y if links else TURNS.x
		var step := LONG.y if links else LONG.x
		var out := THICK.y if links else THICK.x * 0.7
		var all: Array[Transform3D] = []
		var t := 0.0
		var a := (PI if left else 0.0) - turns * TAU
		var i := 0
		while t < 1.0:
			var here := _round(a, t, out)
			var on := step / (CALF.lerp(ANKLE, t).x + CALF.lerp(ANKLE, t).y + 2.0 * out) * 2.0
			var next := _round(a + on, minf(t + on / turns / TAU, 1.0), out)
			all.append(_placed((here + next) * 0.5, next - here, Vector3(cos(a), 0.0, sin(a)), links and i % 2 == 1))
			a += on
			t += on / turns / TAU
			i += 1
		return all


	static func _joined(piece: Mesh, all: Array[Transform3D]) -> ArrayMesh:
		var st := SurfaceTool.new()
		for at in all:
			st.append_from(piece, 0, at)
		return st.commit()


	static func _shown(mesh: ArrayMesh, dye: Material) -> MeshInstance3D:
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		mesh.surface_set_material(0, dye)
		mi.material_overlay = Contour._line(Contour.THING_M)
		return mi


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
