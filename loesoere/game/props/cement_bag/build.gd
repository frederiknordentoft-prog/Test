extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PAPER
const Cone := preload("res://props/traffic_cone/build.gd")
const PAPER := Color(0.88, 0.8, 0.64)
const RED := Color(0.8, 0.2, 0.1)
const INK := Color(0.13, 0.12, 0.13)
const DUST := Color(0.42, 0.42, 0.43)
const HALF := 0.3                       ## from the middle to the seam
## A full paper sack, flat on its back, the print up.
static func build(k: PropKit) -> void:
	_sack(k, -HALF, -0.265, PAPER)
	_sack(k, -0.265, -0.225, RED)
	_sack(k, -0.225, 0.225, PAPER)
	_sack(k, 0.225, 0.265, RED)
	_sack(k, 0.265, HALF, PAPER)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.014, 0.37), Vector3(s * 0.312, -0.004, 0), PAPER.darkened(0.12), {"rot": Vector3(0, 0, -s * 10), "bevel": 0.004})
		k.box(Vector3(0.02, 0.022, 0.37), Vector3(s * 0.312, -0.004, 0), INK.lightened(0.25), {"rot": Vector3(0, 0, -s * 10), "bevel": 0.004})
	_print(k, "CEMENT", Vector2(0, -0.062), Vector2(0.42, 0.105), INK)
	for i in 12:
		_flat(k, _square(Vector2(-0.18 + 0.03 * i, 0.03), Vector2(0.03, 0.085)), RED, 0.003)
	_print(k, "25 KG", Vector2(0, 0.0725), Vector2(0.2, 0.053), PAPER, 0.0045)
	# folds in from the seams
	for s: float in [1.0, -1.0]:
		for i in 5:
			_flat(k, _run(Vector2(s * 0.298, (TAU * (i - 2) - s) / 78.0), Vector2(s * (0.2 - 0.02 * (i % 2)), (TAU * (i - 2) - s) / 82.0), 0.013, 0.001), INK, 0.003, 0.3)
	k.solid_box(Vector3(0.6, 0.14, 0.38))
	k.grip_a(Vector3(-0.29, -0.045, 0), Vector3(0, 0, -1), Vector3(1, 0.5, 0))
	k.grip_b(Vector3(0.29, -0.045, 0), Vector3(0, 0, -1), Vector3(-1, 0.5, 0))

## The top of the sack: round in the edges, full in the middle, pulled into folds towards the seams.
static func top(x: float, z: float, lift := 0.0) -> Vector3:
	var full := pow(maxf(1.0 - pow(absf(x) / (HALF + 0.004), 5.0), 0.0), 0.45)
	var fold := smoothstep(0.17, 0.27, absf(x)) * 0.3 * pow(0.5 + 0.5 * cos(z * 78.0 + signf(x)), 2.0)
	var over := pow(maxf(1.0 - pow(absf(z) / _wide(x), 3.6), 0.0), 1.0 / 3.6)
	return Vector3(x, (0.012 + 0.062 * full) * over * (1.0 - fold) + 0.002 * sin(x * 19.0 + z * 14.0) * over + lift, z)

static func _wide(x: float) -> float:
	return 0.185 + 0.018 * pow(maxf(1.0 - pow(absf(x) / (HALF + 0.004), 5.0), 0.0), 0.45) - 0.006 * cos(x * 24.0)

## The sack from x to x.
static func _sack(k: PropKit, from: float, to: float, color: Color) -> void:
	var lines := []
	var n := maxi(2, ceili((to - from) / 0.025))
	for i in n + 1:
		var x := lerpf(from, to, float(i) / n)
		var line := PackedVector3Array()
		for j in 40:
			var p := top(x, _wide(x) * sin(PI * (j / 20.0 - 0.5)))
			line.append(p if j >= 20 else p * Vector3(1, -1, 1))
		lines.append(line)
	Cone.skin(k, lines, color, {"rough": 0.95})

## Triangles in (x, z) laid on the top like print.
static func _flat(k: PropKit, tris: PackedVector2Array, color: Color, lift := 0.003, alpha := 1.0) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(0, tris.size(), 3):
		PropKit._tri(st, top(tris[i].x, tris[i].y, lift), top(tris[i + 1].x, tris[i + 1].y, lift), top(tris[i + 2].x, tris[i + 2].y, lift), Vector3.UP)
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.95} if alpha == 1.0 else {"rough": 0.95, "alpha": alpha})

static func _print(k: PropKit, text: String, mid: Vector2, size: Vector2, color: Color, lift := 0.003) -> void:
	var m := TextMesh.new()
	m.font = ThemeDB.fallback_font
	m.text = text
	m.font_size = 64
	m.depth = 0.0
	var box := m.get_aabb()
	var arrays := m.get_mesh_arrays()
	var at: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var tris := PackedVector2Array()
	for bold: float in [-0.05, 0.0, 0.05]:             # printed three times, a little beside itself
		for i: int in arrays[Mesh.ARRAY_INDEX]:
			var p := (at[i] - box.get_center()) / box.size
			tris.append(mid + Vector2(p.x, -p.y) * size + Vector2(bold * size.y, 0))
	_flat(k, tris, color, lift)

static func _square(from: Vector2, size: Vector2) -> PackedVector2Array:
	var out := PackedVector2Array()
	for i in 2:
		var o := from + Vector2(0, size.y * 0.5 * i)
		var e := Vector2(size.x, size.y * 0.5)
		out.append_array([o, o + Vector2(e.x, 0), o + e, o, o + e, o + Vector2(0, e.y)])
	return out

## A strip from a to b, so wide at a and at b.
static func _run(a: Vector2, b: Vector2, wide: float, end_wide: float) -> PackedVector2Array:
	var out := PackedVector2Array()
	var side := (b - a).orthogonal().normalized() * 0.5
	for i in 8:
		var p := a.lerp(b, i / 8.0)
		var q := a.lerp(b, (i + 1) / 8.0)
		var sp := side * lerpf(wide, end_wide, i / 8.0)
		var sq := side * lerpf(wide, end_wide, (i + 1) / 8.0)
		out.append_array([p - sp, p + sp, q + sq, p - sp, q + sq, q - sq])
	return out

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.2, 0.012, 0.17), Vector3(-0.25 + 0.25 * (i % 3), -0.04 - 0.03 * (i % 2), -0.13 if i < 3 else 0.13), RED if i == 2 or i == 3 else PAPER, {"rot": Vector3(14 * (i % 3) - 14, 23 * i, 12 - 8 * (i % 4))})
	for i in 7:
		k.piece(Vector3(0.1 + 0.02 * (i % 3), 0.07, 0.09), Vector3(-0.24 + 0.08 * i, 0.04 * (i % 2), 0.09 * (i % 3) - 0.06), DUST.darkened(0.08 * (i % 3)), {"rot": Vector3(9 * i, 31 * i, 0), "rough": 1.0})
