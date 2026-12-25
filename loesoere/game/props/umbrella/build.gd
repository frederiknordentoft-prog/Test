extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.FABRIC
const BREAKS: Array[StringName] = [&"umbrella_bones"]
const RED := Color(0.75, 0.05, 0.08)
const WHITE := Color(0.85, 0.83, 0.77)
const STEEL := Color(0.62, 0.63, 0.66)
const WOOD := Color(0.42, 0.2, 0.08)
const LEAN := Vector3(0.676, 0.643, 0.36)  ## open on the floor it rests on its rim and the bow of its handle
const LOW := 0.4                           ## along the stick from the origin down to the handle
const DOME: Array[Vector2] = [Vector2(0.0, 0.41), Vector2(0.17, 0.385), Vector2(0.33, 0.31), Vector2(0.47, 0.185)]  ## out from the stick, along it

static func build(k: PropKit) -> void:
	var up := LEAN.normalized()
	var bow := Vector3(-0.077, 0.55, -0.83).slide(up).normalized()      # the bow of the handle flat to the camera
	var b := Basis(bow, up, bow.cross(up))
	for i in 8:
		gore(k, b, i, RED if i % 2 else WHITE)
	stick(k, b)
	k.wear()
	# one gore is slit and a rib has gone through it
	for i: int in [0, 3, 5]:
		rip(k, b, i)
	k.rod(b * rim(2.0, 0.3, 0.0), b * rim(2.15, 0.56, 0.12), 0.011, STEEL, {"metal": 0.7, "rough": 0.35})
	var turn := b.get_euler() * 180.0 / PI
	k.solid_cyl(0.46, 0.06, b * Vector3(0, 0.23, 0), turn)
	k.solid_cyl(0.3, 0.06, b * Vector3(0, 0.33, 0), turn)
	k.solid_cyl(0.02, 0.85, b * Vector3(0, 0.05, 0), turn)
	k.solid_box(Vector3(0.12, 0.09, 0.03), b * Vector3(0.045, -LOW - 0.01, 0), turn)
	k.center_of_mass(b * Vector3(0, 0.1, 0))
	k.grip_a(b * Vector3(0, -0.08, 0), b.y, -b.z)
	k.grip_b(b * Vector3(0, -0.33, 0), b.y, -b.z)
	k.part(1, Vector3.ZERO, turn)

## A point of the dome: `n` gores round, `r` out, `up` above the cloth.
static func rim(n: float, r: float, up: float) -> Vector3:
	var y := DOME[3].y
	for j in 3:
		if r <= DOME[j + 1].x and r >= DOME[j].x:
			y = lerpf(DOME[j].y, DOME[j + 1].y, (r - DOME[j].x) / (DOME[j + 1].x - DOME[j].x))
	return Vector3(sin(TAU * n / 8.0) * r, y + up, cos(TAU * n / 8.0) * r)

## A slit in a gore, wide at the edge of the cloth.
static func rip(k: PropKit, b: Basis, i: int) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var p: Array[Vector3] = []
	for e: Array in [[0.5, 0.14], [0.36, 0.33], [0.24, 0.47], [0.74, 0.47], [0.6, 0.33]]:
		p.append(b * rim(i + float(e[0]), e[1], 0.006))
	for t: Array in [[0, 1, 4], [1, 2, 3], [1, 3, 4]]:
		PropKit._tri(st, p[t[0]], p[t[1]], p[t[2]], b * Vector3(sin(TAU * (i + 0.5) / 8.0) * 0.5, 0.85, cos(TAU * (i + 0.5) / 8.0) * 0.5))
	k._put(st.commit(), Transform3D.IDENTITY, Color(0.1, 0.03, 0.04), {"rough": 0.95})

static func gore(k: PropKit, b: Basis, i: int, c: Color) -> void:
	for side: float in [1.0, -1.0]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in 3:
			var p: Array[Vector3] = []
			for e: Array in [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]:
				p.append(b * rim(e[0], DOME[e[1]].x, -0.004 if side < 0.0 else 0.0))
			var n := (p[2] - p[0]).cross(p[3] - p[1]).normalized() * side
			PropKit._quad(st, p, n if n.dot(b.y) * side > 0.0 else -n)
			if j == 2:             # the edge hangs in a bow between the ribs
				PropKit._tri(st, p[3], p[2], (p[2] + p[3]) * 0.5 - b.y * 0.03, n if n.dot(b.y) * side > 0.0 else -n)
		k._put(st.commit(), Transform3D.IDENTITY, c if side > 0.0 else c.darkened(0.45), {"rough": 0.6})

## The stick with its tip, the bowed handle, and the ribs under the cloth.
static func stick(k: PropKit, b: Basis) -> void:
	k.rod(b * Vector3(0, -0.24, 0), b * Vector3(0, 0.42, 0), 0.011, STEEL, {"metal": 0.7, "rough": 0.35})
	k.rod(b * Vector3(0, 0.4, 0), b * Vector3(0, 0.49, 0), 0.016, WOOD, {"top": 0.006})
	k.cyl(0.03, 0.02, b * Vector3(0, 0.415, 0), WOOD, {"rot": b.get_euler() * 180.0 / PI})
	k.rod(b * Vector3(0, -LOW, 0), b * Vector3(0, -0.22, 0), 0.02, WOOD, {"rough": 0.4})
	var was := Vector3(0, -LOW, 0)
	for i in range(1, 7):
		var a := PI * i / 6.0
		var p := Vector3(0.05 - 0.05 * cos(a), -LOW - 0.05 * sin(a), 0)
		k.rod(b * was, b * p, 0.02, WOOD, {"rough": 0.4})
		was = p
	k.rod(b * was, b * (was + Vector3(0, 0.035, 0)), 0.02, WOOD, {"rough": 0.4})
	k.ball(0.022, b * (was + Vector3(0, 0.035, 0)), WOOD, {"rough": 0.4})
	for i in 8:
		k.rod(b * Vector3(0, 0.12, 0), b * rim(i, 0.28, -0.012), 0.006, STEEL, {"metal": 0.7, "rough": 0.35})
		for j in 3:
			k.rod(b * rim(i, DOME[j].x, 0.0), b * rim(i, DOME[j + 1].x, 0.0), 0.007, STEEL, {"metal": 0.7, "rough": 0.35})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.2, 0.01, 0.26), Vector3(0.24, 0.06 * (i % 3) - 0.05, 0).rotated(Vector3.UP, TAU * i / 6.0), RED if i % 2 else WHITE, {"rot": Vector3(14, 60 * i + 12 * (i % 2), 0)})
	for i in 3:
		k.piece(Vector3(0.02, 0.02, 0.4), Vector3(0.1 * (i - 1), 0.12, 0.05), STEEL, {"rot": Vector3(9, 50 * i, 0), "metal": 0.7})
