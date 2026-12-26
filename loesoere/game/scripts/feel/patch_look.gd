class_name PatchLook
## What a FloorPatch looks like from above. Flat, a hair over the floor, gone the way it came.

const FADE_S := 0.8
const SHEETS := 26
const PAPER := Color(0.9, 0.88, 0.81)              ## a little darker than the signs on the floor
const WATER := Color(0.33, 0.47, 0.58, 0.62)
## What is small and runs out over the floor, by the thing it was in: its mesh, how big it is, how many, and how far it lies tilted.
const LITTER := {&"": ["box", Vector3(0.055, 0.03, 0.035), 46, 0.3],
	&"beanbag": ["ball", Vector3(0.026, 0.026, 0.026), 150, 0.0], &"fruit_bowl": ["ball", Vector3(0.075, 0.075, 0.075), 16, 0.0],
	&"cash_box": ["coin", Vector3(0.04, 0.007, 0.04), 60, 0.2], &"cash_register": ["coin", Vector3(0.04, 0.007, 0.04), 60, 0.2],
	&"cash_register_drawer": ["coin", Vector3(0.04, 0.007, 0.04), 60, 0.2], &"soda_crate": ["coin", Vector3(0.05, 0.014, 0.05), 34, 0.3],
	&"hole_punch": ["coin", Vector3(0.018, 0.004, 0.018), 170, 0.1], &"trash_bin": ["wad", Vector3(0.085, 0.06, 0.07), 22, 1.2],
	&"filing_cabinet": ["box", Vector3(0.012, 0.012, 0.15), 34, 0.0], &"desk_drawer": ["box", Vector3(0.012, 0.012, 0.15), 34, 0.0],
	&"cutlery_tray": ["box", Vector3(0.02, 0.008, 0.19), 30, 0.1], &"nail_box": ["box", Vector3(0.009, 0.009, 0.075), 120, 0.1],
	&"keyboard": ["box", Vector3(0.034, 0.02, 0.034), 60, 0.5], &"toolbox": ["coin", Vector3(0.034, 0.02, 0.034), 46, 0.2],
	&"wheelbarrow": ["wad", Vector3(0.05, 0.036, 0.045), 110, 1.2], &"dish_rack": ["wad", Vector3(0.09, 0.008, 0.06), 34, 0.15],
	&"mug_tray": ["wad", Vector3(0.06, 0.012, 0.045), 44, 0.4], &"food_trolley_dish": ["wad", Vector3(0.06, 0.03, 0.05), 34, 0.3]}
## Hot is water with a glow round it like a hob: nothing red or brown, or it is blood under whoever lies in it.
const HOT := Color(0.6, 0.68, 0.7, 0.4)
const GLOW := Color(0.95, 0.52, 0.0, 0.95)
const GLOW_FROM := 0.66                            ## of the way out


static func dress(p: FloorPatch) -> void:
	match p.kind:
		FloorPatch.Kind.WATER: _pool(p, p.color, p.color, 0.05)
		FloorPatch.Kind.HOT:
			_pool(p, HOT, GLOW, 0.5)
			_steam(p)
		FloorPatch.Kind.LITTER: _litter(p)
		FloorPatch.Kind.SHEETS: _sheets(p)
		FloorPatch.Kind.CORD: _cord(p)


static func _material(c: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	if c.a < 1.0:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m


## It runs out to its size and dries up at the end.
static func _live(p: FloorPatch, what: Node3D, grows: bool) -> void:
	p.add_child(what)
	if grows:
		what.scale = Vector3(0.2, 1.0, 0.2)
		what.create_tween().tween_property(what, "scale", Vector3.ONE, 0.35).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	var t := what.create_tween()
	t.tween_interval(maxf(p.life - FADE_S, 0.05))
	t.tween_property(what, "scale", Vector3(0.05, 1.0, 0.05), FADE_S).set_ease(Tween.EASE_IN)


## `c` in the middle and `rim` along the edge.
static func _pool(p: FloorPatch, c: Color, rim: Color, rough: float) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(p.global_position)
	var a := rng.randf() * TAU
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_normal(Vector3.UP)
	var edge: Array[Vector3] = []
	for i in 40:
		var t := TAU * i / 40.0
		edge.append(Vector3(cos(t), 0.0, sin(t)) * p.radius * (0.93 + 0.07 * sin(t * 3.0 + a) + 0.05 * sin(t * 5.0 - a * 2.0)))
	for i in 40:
		var a0 := edge[i]
		var b0 := edge[(i + 1) % 40]
		for v: Array in [[Vector3.ZERO, c], [a0 * GLOW_FROM, c], [b0 * GLOW_FROM, c], [a0 * GLOW_FROM, c], [a0, rim], [b0, rim], [a0 * GLOW_FROM, c], [b0, rim], [b0 * GLOW_FROM, c]]:
			st.set_normal(Vector3.UP)
			st.set_color(v[1])
			st.add_vertex(v[0])
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	var m := _material(Color(1.0, 1.0, 1.0, 0.99), rough)
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.metallic_specular = 0.9 if rim == c else 0.1        # a shine washes the glow out to pink
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position.y = 0.008 + 0.002 * (hash(p.get_instance_id()) % 5)
	_live(p, mi, true)


static func _steam(p: FloorPatch) -> void:
	var s := ImpactFx.steam(p.radius)
	p.add_child(s)
	s.emitting = true


static func _many(p: FloorPatch, mesh: Mesh, count: int, up: float, tilt: float, from_middle: bool) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash([p.global_position, p.prop_id])
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = count
	for i in count:
		var at := Vector3.RIGHT.rotated(Vector3.UP, rng.randf() * TAU) * p.radius * sqrt(rng.randf()) * (1.0 if from_middle else 1.05)
		var b := Basis(Vector3.UP, rng.randf() * TAU) * Basis(Vector3.RIGHT, rng.randf_range(-tilt, tilt))
		mm.set_instance_transform(i, Transform3D(b.scaled(Vector3.ONE * rng.randf_range(0.8, 1.25)), at + Vector3.UP * up))
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	_live(p, mi, true)


static func _litter(p: FloorPatch) -> void:
	var what: Array = LITTER.get(p.prop_id, LITTER[&""])
	var size: Vector3 = what[1]
	var mesh: PrimitiveMesh
	if what[0] == "box":
		var b := BoxMesh.new()
		b.size = size
		mesh = b
	elif what[0] == "coin":
		var c := CylinderMesh.new()
		c.height = size.y
		c.top_radius = size.x * 0.5
		c.bottom_radius = size.x * 0.5
		c.radial_segments = 8
		c.rings = 0
		mesh = c
	else:
		var s := SphereMesh.new()             # a wad is one with few corners, and longer than it is broad
		s.radius = size.x * 0.5
		s.height = size.y
		s.radial_segments = 8 if what[0] == "ball" else 5
		s.rings = 4 if what[0] == "ball" else 2
		mesh = s
	mesh.material = _material(p.color, 0.5)
	_many(p, mesh, what[2], size.y * 0.5 + 0.001, what[3], true)


static func _sheets(p: FloorPatch) -> void:
	var q := PlaneMesh.new()
	q.size = Vector2(0.21, 0.297)
	q.material = _material(PAPER, 0.9)
	_many(p, q, SHEETS, 0.012, 0.12, true)
	var fly := ImpactFx.sheets(p.radius)
	p.add_child(fly)
	fly.emitting = true


static func _cord(p: FloorPatch) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var end := p.to.slide(Vector3.UP) - p.global_position
	var side := end.cross(Vector3.UP).normalized()
	var many := maxi(int(end.length() / 0.12), 6)
	var was := Vector3.ZERO
	for i in range(1, many + 1):
		var t := i / float(many)
		var now := end * t + side * sin(t * end.length() * 2.1) * 0.05 * sin(t * PI) + Vector3.UP * (0.11 * sin(t * PI))
		var w := side * 0.013
		var u := Vector3.UP * 0.013
		for o: Array in [[w, u], [u, -w], [-w, -u], [-u, w]]:
			for v: Vector3 in [was + o[0], now + o[0], now + o[1], was + o[0], now + o[1], was + o[1]]:
				st.set_normal((o[0] + o[1]).normalized())
				st.add_vertex(v)
		was = now
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = _material(p.color, 0.6)
	p.add_child(mi)
