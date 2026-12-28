extends RefCounted
const BITE := 0.08
const SHOVE := 1.05
const MAT := Defs.Mat.FABRIC
const Bits := preload("res://props/stand_mixer/build.gd")
const TICK := Color(0.96, 0.94, 0.88)
const STRIPE := Color(0.3, 0.55, 0.82)
const SIDE := Color(0.62, 0.76, 0.9)
const STRAP := Color(0.13, 0.2, 0.42)
const FOAM := Color(0.95, 0.78, 0.36)
const SPRING := Color(0.2, 0.2, 0.22)
const W := 1.6
const H := 0.8
const D := 0.15
const HOLD := 0.36                     ## from the middle to each handle on its upper edge
const ROUND_M := 0.1                   ## the corners
const ALL := Rect2i(0, 0, 40, 40)
const TUFT := Vector2(0.32, 0.2)       ## between the buttons

## A child's mattress on its long edge: striped ticking drawn in by buttons, round corners, piping, straps to carry it by.
static func build(k: PropKit) -> void:
	k.box(Vector3(W - ROUND_M * 2.0, H, D), Vector3.ZERO, SIDE, {"bevel": 0.004, "rough": 1.0})
	k.box(Vector3(W, H - ROUND_M * 2.0, D), Vector3.ZERO, SIDE, {"bevel": 0.004, "rough": 1.0})
	for x: float in [1.0, -1.0]:
		for y: float in [1.0, -1.0]:
			k.cyl(ROUND_M, D, Vector3(x * (W * 0.5 - ROUND_M), y * (H * 0.5 - ROUND_M), 0), SIDE, {"rot": Vector3(90, 0, 0), "rough": 0.98})
	for s: float in [1.0, -1.0]:
		k._put(_face(s, false, ALL), Transform3D.IDENTITY, TICK, {"rough": 1.0})
		k._put(_face(s, true, ALL), Transform3D.IDENTITY, STRIPE, {"rough": 1.0})
		for i in 28:
			k.rod(_edge(i / 28.0) + Vector3(0, 0, s * D * 0.5), _edge((i + 1) / 28.0) + Vector3(0, 0, s * D * 0.5), 0.017, TICK)
		for i in range(-2, 3):
			for j in range(-1, 2):
				if absf(i * TUFT.x) < W * 0.5 - 0.1:
					k.ball(0.021, Vector3(i * TUFT.x, j * TUFT.y, s * (D * 0.5 + 0.012)), STRAP, {"squash": Vector3(1, 1, 0.5)})
	for x: float in [-HOLD, HOLD]:
		k.box(Vector3(0.24, 0.018, 0.045), Vector3(x, H * 0.5 + 0.022, 0), STRAP, {"rough": 0.9})
		for e: float in [-0.12, 0.12]:
			k.box(Vector3(0.03, 0.03, 0.06), Vector3(x + e, H * 0.5 + 0.01, 0), STRAP, {"rough": 0.9})
	k.wear()
	# ripped open: the yellow foam, and a spring up through the edge
	for r: Array in [[Vector3(-0.32, 0.06, 0), 34.0], [Vector3(0.42, -0.1, 0), -52.0]]:
		var at := (r[0] as Vector3) + Vector3(0, 0, D * 0.5 + 0.035)
		k.ball(0.06, at, STRAP.darkened(0.4), {"rot": Vector3(0, 0, r[1]), "squash": Vector3(3.2, 1.0, 0.45)})
		k.ball(0.045, at + Vector3(0, 0, 0.012), FOAM, {"rot": Vector3(0, 0, r[1]), "squash": Vector3(3.2, 0.95, 0.6)})
	for i in 4:
		k.ball(0.055, Vector3(0.02 + 0.055 * i, H * 0.5 + 0.005 * (i % 2), 0.02), FOAM, {"squash": Vector3(1, 0.5, 1.1)})
	for i in 5:
		k.ring(0.05, 0.022, Vector3(0.1 - 0.006 * i, H * 0.5 + 0.03 + 0.032 * i, 0.02), SPRING, {"rot": Vector3(9, 0, 9)})
	k.solid_box(Vector3(W, H, D + 0.06))
	# by the two handles, knuckles forward: it hangs before him from his hands
	k.grip_a(Vector3(-HOLD, H * 0.5 + 0.022, 0), Vector3(1, 0.35, 0), Vector3(0.35, -1, 0))
	k.grip_b(Vector3(HOLD, H * 0.5 + 0.022, 0), Vector3(-1, 0.35, 0), Vector3(-0.35, -1, 0))

## Once round the edge, `t` from 0 to 1: seven pieces to a corner and its side.
static func _edge(t: float) -> Vector3:
	var i := roundi(t * 28.0) % 28
	var a := PI * 0.5 * (i / 7) + PI * 0.5 * (i % 7) / 6.0
	var at := Vector3([1.0, -1.0, -1.0, 1.0][i / 7] * (W * 0.5 - ROUND_M), [1.0, 1.0, -1.0, -1.0][i / 7] * (H * 0.5 - ROUND_M), 0)
	return at + Vector3(cos(a), sin(a), 0) * (ROUND_M - 0.008)

## The ticking on one side, the stripes or what is between them, of these forty by forty squares: swells between the buttons and falls off to the piping.
static func _face(side: float, stripes: bool, part: Rect2i) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(0)
	var rows := 40
	for j in range(part.position.y, part.end.y):
		if (j % 5 == 2) != stripes:
			continue
		for i in range(part.position.x, part.end.x):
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
	# ripped into four, each with its ticking, buttons and piping, and foam in the rips; springs, and tufts of foam
	for i in 4:
		var left := i % 2 == 0
		var low := i < 2
		var part := Rect2i(1 if left else 28, 1 if low else 21, 11, 18)
		var mid := Vector3((part.get_center().x / 40.0 - 0.5) * W + (0.02 if left else 0.06), (part.position.y + part.size.y * 0.5) / 40.0 * H - H * 0.5, 0)
		Bits.chunk(k, Vector3(0.44, 0.36, 0.17), Vector3(0.27 * (-1 if left else 1), 0.02, 0.24 * (1 if low else -1)), Vector3(-90, [10, -14, -12, 9][i], 0), func(c: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, -mid)
			c.box(Vector3(0.43, 0.35, D), Vector3(0, 0, 0), SIDE, {"rough": 1.0, "bevel": 0.03})
			for s: float in [1.0, -1.0]:
				c._put(_face(s, false, part), xf, TICK, {"rough": 1.0})
				c._put(_face(s, true, part), xf, STRIPE, {"rough": 1.0})
			for x in range(-2, 3):
				for y in range(-1, 2):
					var at := Vector3(x * TUFT.x, y * TUFT.y, D * 0.5 + 0.012) - mid
					if absf(at.x) < 0.2 and absf(at.y) < 0.17:
						c.ball(0.021, at, STRAP, {"squash": Vector3(1, 1, 0.5)})
			var y := -0.175 if low else 0.175
			c.rod(Vector3(-0.21, y, 0.075), Vector3(0.21, y, 0.075), 0.017, TICK)
			# the rip: foam bulging out of it
			for j in 6:
				c.ball(0.055, Vector3(0.21 if left else -0.21, -0.14 + 0.056 * j, 0.01 * (j % 2)), FOAM, {"squash": Vector3(0.8 + 0.3 * (j % 2), 0.9, 1.35), "rough": 1.0})
				c.ball(0.055, Vector3(-0.16 + 0.065 * j, 0.17 if low else -0.17, 0.01 * (j % 2)), FOAM, {"squash": Vector3(0.9, 0.7 + 0.3 * (j % 2), 1.3), "rough": 1.0}))
	for i in 4:
		Bits.chunk(k, Vector3(0.1, 0.18, 0.1), Vector3([0.02, -0.6, 0.6, 0.0][i], 0.1, [0.05, 0.0, 0.12, -0.42][i]), Vector3(70 if i else 12, 60 * i, 0), func(c: PropKit) -> void:
			for j in 6:
				c.ring(0.05, 0.02, Vector3(0, -0.08 + 0.032 * j, 0), SPRING, {"rot": Vector3(9, 0, 9)}))
	for i in 6:
		Bits.chunk(k, Vector3(0.12, 0.06, 0.1), Vector3([-0.05, 0.12, -0.58, 0.58, 0.1, -0.2][i], 0.05, [0.45, 0.42, 0.28, -0.12, -0.02, -0.46][i]), Vector3(0, 40 * i, 0), func(c: PropKit) -> void:
			for j in 3:
				c.ball(0.045 - 0.008 * j, Vector3(0.04 * j - 0.04, 0, 0.015 * (j % 2)), FOAM, {"squash": Vector3(1, 0.7, 1), "rough": 1.0}))
