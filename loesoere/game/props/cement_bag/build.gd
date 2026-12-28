extends RefCounted
const BITE := 0.55
const SHOVE := 0.8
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
	# under its ends and before its middle: it lies back over his head, clear of his face
	k.grip_a(Vector3(-0.27, -0.06, 0.16), Vector3(0, 0, -1), Vector3(1, 0.5, 0))
	k.grip_b(Vector3(0.27, -0.06, 0.16), Vector3(0, 0, -1), Vector3(-1, 0.5, 0))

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
	var f := -0.07
	for s: float in [-1.0, 1.0]:
		Cone.chunk(k, Vector3(0.23 * s, f, -0.02 * s), Vector3(2, -11 * s, -3 * s), _half.bind(s), Vector3(1, 0.55, 1))
	Cone.chunk(k, Vector3(0.02, f, 0.05), Vector3.ZERO, func(o: PropKit) -> void:                      # what was in it
		var lines := []
		for l: Array in [[0.01, 0.0], [0.24, 0.0], [0.21, 0.018], [0.15, 0.045], [0.09, 0.082], [0.045, 0.1], [0.002, 0.108]]:
			var line := Cone.oval(l[0], l[0] * 0.95, 2.0, Vector3(0.1 * float(l[1]), l[1], 0))
			for i in line.size():
				line[i] += Vector3(line[i].x, 0, line[i].z) * (0.13 * sin(i * 0.98) + 0.07 * sin(i * 2.2 + float(l[1]) * 30.0))
			lines.append(line)
		Cone.skin(o, lines, DUST, {"rough": 1.0}))
	for b: Array in [[-0.05, 0.28, 0.035], [0.2, 0.26, 0.026], [0.06, -0.25, 0.03], [-0.2, 0.3, 0.02], [0.3, 0.3, 0.018]]:
		Cone.chunk(k, Vector3(b[0], f, b[1]), Vector3(10, 200.0 * b[0], 14), func(o: PropKit) -> void: o.ball(b[2], Vector3.ZERO, DUST.lightened(0.08), {"squash": Vector3(1.2, 0.75, 1), "rough": 1.0}))
	for p: Array in [[Vector3(-0.34, f, 0.27), 30.0, PAPER, 0.16], [Vector3(0.38, f, -0.25), 80.0, RED, 0.13]]:            # scraps, curling
		Cone.chunk(k, p[0], Vector3(0, p[1], 0), func(o: PropKit) -> void:
			Cone.spot(o, func(q: Vector2) -> Vector3: return Vector3(q.x, 5.0 * q.x * q.x + 2.0 * q.y * q.y * q.x, q.y), Vector2(0.0, 0.01), Vector2(p[3], p[3] * 0.7), 10, p[2], {"rough": 0.95}))

## One half of the empty sack, torn across the middle, with its half of the print.
static func _half(k: PropKit, s: float) -> void:
	var torn := func(z: float) -> float: return 0.045 + 0.022 * sin(z * 51.0 + s) + 0.016 * sin(z * 127.0)
	for low: float in [1.0, -1.0]:                      # above and below; from the inside it is grey with dust
		for b: Array in [[HALF, 0.265, PAPER], [0.265, 0.225, RED], [0.225, 0.0, PAPER]]:
			for inside: float in [1.0, -1.0]:
				var st := SurfaceTool.new()
				st.begin(Mesh.PRIMITIVE_TRIANGLES)
				var at := func(i: int, j: int) -> Vector3:
					var v := -0.99 + 1.98 * j / 26.0
					var z := 0.19 * v
					var end: float = b[1] if b[1] > 0.0 else torn.call(z) * (1.0 if low > 0.0 else 0.5)
					var x := lerpf(b[0], end, i / 8.0) * s
					var p := top(x, _wide(x) * v)
					return p * Vector3(1, low, 1) + Vector3(0, -0.002 * inside * low, 0)
				for i in 8:
					for j in 26:
						var q: Array[Vector3] = [at.call(i, j), at.call(i + 1, j), at.call(i + 1, j + 1), at.call(i, j + 1)]
						for t: Array in [[0, 1, 2], [0, 2, 3]]:
							var n := (q[t[1]] - q[t[0]]).cross(q[t[2]] - q[t[0]]).normalized()
							PropKit._tri(st, q[t[0]], q[t[1]], q[t[2]], n * signf(n.y * low * -inside) if absf(n.y) > 0.001 else n)
				k._put(st.commit(), Transform3D.IDENTITY, b[2] if inside < 0.0 else DUST.lightened(0.3), {"rough": 0.95})
	k.box(Vector3(0.05, 0.014, 0.37), Vector3(s * 0.312, -0.004, 0), PAPER.darkened(0.12), {"rot": Vector3(0, 0, -s * 10), "bevel": 0.004})
	k.box(Vector3(0.02, 0.022, 0.37), Vector3(s * 0.312, -0.004, 0), INK.lightened(0.25), {"rot": Vector3(0, 0, -s * 10), "bevel": 0.004})
	_print(k, "CEM" if s < 0.0 else "ENT", Vector2(0.133 * s, -0.062), Vector2(0.135, 0.105), INK, 0.006)
	for i in 4:
		_flat(k, _square(Vector2(0.09 + 0.03 * i if s > 0.0 else -0.12 - 0.03 * i, 0.03), Vector2(0.03, 0.085)), RED, 0.006)
	_print(k, "25" if s < 0.0 else "KG", Vector2(0.14 * s, 0.0725), Vector2(0.075, 0.053), PAPER, 0.008)
