extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.FABRIC
const TICK := Color(0.96, 0.94, 0.88)
const STRIPE := Color(0.3, 0.55, 0.82)
const SIDE := Color(0.62, 0.76, 0.9)
const STRAP := Color(0.13, 0.2, 0.42)
const FOAM := Color(0.95, 0.78, 0.36)
const W := 1.6
const H := 0.8
const D := 0.15
const ROUND_M := 0.1                   ## the corners
const TUFT := Vector2(0.32, 0.2)       ## between the buttons

## A child's mattress on its long edge: striped ticking drawn in by buttons, round corners, piping, straps to carry it by.
static func build(k: PropKit) -> void:
	k.box(Vector3(W - ROUND_M * 2.0, H, D), Vector3.ZERO, SIDE, {"bevel": 0.004, "rough": 1.0})
	k.box(Vector3(W, H - ROUND_M * 2.0, D), Vector3.ZERO, SIDE, {"bevel": 0.004, "rough": 1.0})
	for x: float in [1.0, -1.0]:
		for y: float in [1.0, -1.0]:
			k.cyl(ROUND_M, D, Vector3(x * (W * 0.5 - ROUND_M), y * (H * 0.5 - ROUND_M), 0), SIDE, {"rot": Vector3(90, 0, 0), "rough": 0.98})
	for s: float in [1.0, -1.0]:
		k._put(_face(s, false), Transform3D.IDENTITY, TICK, {"rough": 1.0})
		k._put(_face(s, true), Transform3D.IDENTITY, STRIPE, {"rough": 1.0})
		for i in 28:
			k.rod(_edge(i / 28.0) + Vector3(0, 0, s * D * 0.5), _edge((i + 1) / 28.0) + Vector3(0, 0, s * D * 0.5), 0.017, TICK)
		for i in range(-2, 3):
			for j in range(-1, 2):
				if absf(i * TUFT.x) < W * 0.5 - 0.1:
					k.ball(0.021, Vector3(i * TUFT.x, j * TUFT.y, s * (D * 0.5 + 0.012)), STRAP, {"squash": Vector3(1, 1, 0.5)})
	for x: float in [-0.45, 0.45]:
		k.box(Vector3(0.24, 0.018, 0.045), Vector3(x, H * 0.5 + 0.022, 0), STRAP, {"rough": 0.9})
		for e: float in [-0.12, 0.12]:
			k.box(Vector3(0.03, 0.03, 0.06), Vector3(x + e, H * 0.5 + 0.01, 0), STRAP, {"rough": 0.9})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.035, 0.24, 0.022), Vector3(0.33 * s, -0.05, -D * 0.5 - 0.055), STRAP, {"rough": 0.9})
	k.wear()
	# ripped open: the yellow foam, and a spring up through the edge
	for r: Array in [[Vector3(-0.32, 0.06, 0), 34.0], [Vector3(0.42, -0.1, 0), -52.0]]:
		var at := (r[0] as Vector3) + Vector3(0, 0, D * 0.5 + 0.035)
		k.ball(0.06, at, STRAP.darkened(0.4), {"rot": Vector3(0, 0, r[1]), "squash": Vector3(3.2, 1.0, 0.45)})
		k.ball(0.045, at + Vector3(0, 0, 0.012), FOAM, {"rot": Vector3(0, 0, r[1]), "squash": Vector3(3.2, 0.95, 0.6)})
	for i in 4:
		k.ball(0.055, Vector3(0.02 + 0.055 * i, H * 0.5 + 0.005 * (i % 2), 0.02), FOAM, {"squash": Vector3(1, 0.5, 1.1)})
	for i in 5:
		k.ring(0.05, 0.022, Vector3(0.1 - 0.006 * i, H * 0.5 + 0.03 + 0.032 * i, 0.02), Color(0.2, 0.2, 0.22), {"rot": Vector3(9, 0, 9)})
	k.solid_box(Vector3(W, H, D + 0.06))
	k.grip_a(Vector3(-0.33, -0.05, -D * 0.5 - 0.055), Vector3(0, 1, 0), Vector3(0, 0, 1))
	k.grip_b(Vector3(0.33, -0.05, -D * 0.5 - 0.055), Vector3(0, 1, 0), Vector3(0, 0, 1))

## Once round the edge, `t` from 0 to 1: seven pieces to a corner and its side.
static func _edge(t: float) -> Vector3:
	var i := roundi(t * 28.0) % 28
	var a := PI * 0.5 * (i / 7) + PI * 0.5 * (i % 7) / 6.0
	var at := Vector3([1.0, -1.0, -1.0, 1.0][i / 7] * (W * 0.5 - ROUND_M), [1.0, 1.0, -1.0, -1.0][i / 7] * (H * 0.5 - ROUND_M), 0)
	return at + Vector3(cos(a), sin(a), 0) * (ROUND_M - 0.008)

## The ticking on one side, all of it or the stripes only: swells between the buttons and falls off to the piping.
static func _face(side: float, stripes: bool) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(0)
	var rows := 40
	for j in rows:
		if (j % 5 == 2) != stripes:
			continue
		for i in 40:
			var p: Array[Vector3] = []
			for c: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]:
				p.append(_cloth((i + c.x) / 40.0, (j + c.y) / rows, side))
			for n: int in ([0, 2, 1, 0, 3, 2] if side > 0.0 else [0, 1, 2, 0, 2, 3]):
				st.add_vertex(p[n])
	st.index()
	st.generate_normals()
	return st.commit()

static func _cloth(u: float, v: float, side: float) -> Vector3:
	var at := Vector2((u - 0.5) * W, (v - 0.5) * H)
	var inner := Vector2(W, H) * 0.5 - Vector2.ONE * ROUND_M
	var over := at - at.clamp(-inner, inner)
	if over.length() > ROUND_M:
		at += over.normalized() * ROUND_M - over
	var rim := minf(minf(W * 0.5 - absf(at.x), H * 0.5 - absf(at.y)), ROUND_M - minf(over.length(), ROUND_M) if over.x != 0.0 and over.y != 0.0 else 1.0)
	var near := (at / TUFT - (at / TUFT).round()) * TUFT
	var swell := 0.045 * smoothstep(0.0, 0.1, near.length()) * smoothstep(0.0, 0.08, rim)
	return Vector3(at.x, at.y, side * (D * 0.5 + 0.004 + swell))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.38, 0.28, 0.1), Vector3(-0.5 + 0.5 * (i % 3), 0.2 if i < 3 else -0.2, 0.04 * (i % 2)), FOAM if i % 2 else TICK, {"rot": Vector3(9 * i, 0, 14 * (i % 3) - 14), "rough": 1.0})
	for i in 3:
		k.piece(Vector3(0.42, 0.05, 0.03), Vector3(-0.5 + 0.5 * i, 0.02, 0.16), STRIPE, {"rot": Vector3(20, 0, 16 - 14 * i), "rough": 1.0})
	for i in 2:
		k.piece(Vector3(0.5, 0.12, 0.03), Vector3(-0.35 + 0.7 * i, 0.44, 0.1), SIDE, {"rot": Vector3(20, 0, 8 - 16 * i), "rough": 1.0})
