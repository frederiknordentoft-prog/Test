class_name PatchLook
## What a FloorPatch looks like from above. Flat, a hair over the floor, gone the way it came.

const FADE_S := 0.8
const LITTER_PIECES := 46
const SHEETS := 26
const PAPER := Color(0.9, 0.88, 0.81)              ## a little darker than the signs on the floor
const WATER := Color(0.33, 0.47, 0.58, 0.62)
## Hot is water with a glow round it like a hob: nothing red or brown, or it is blood under whoever lies in it.
const HOT := Color(0.6, 0.68, 0.7, 0.4)
const GLOW := Color(0.95, 0.52, 0.0, 0.95)
const GLOW_FROM := 0.66                            ## of the way out


static func dress(p: FloorPatch) -> void:
	match p.kind:
		FloorPatch.Kind.WATER: _pool(p, WATER, WATER, 0.05)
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
	rng.seed = hash(p.global_position)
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
	var b := BoxMesh.new()
	b.size = Vector3(0.055, 0.03, 0.035)
	b.material = _material(p.color, 0.5)
	_many(p, b, LITTER_PIECES, 0.016, 0.3, true)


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
