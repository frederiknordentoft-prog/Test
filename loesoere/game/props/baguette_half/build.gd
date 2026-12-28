extends RefCounted
const BITE := 0.1
const SHOVE := 0.8
const MAT := Defs.Mat.PAPER
const DATA := {"navn": "Halv baguette", "kg": 0.2, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 14.0, "traek": "FAST+BAIT", "pris_kr": 12}
const CRUST := Color(0.78, 0.42, 0.12)
const BAKED := Color(0.45, 0.2, 0.06)         ## the burnt lips of the cuts
const CRUMB := Color(1.0, 0.9, 0.66)
const INSIDE := Color(0.96, 0.74, 0.4)        ## what a cut opens on

## The round end to -X, torn off at +X.
static func build(k: PropKit) -> void:
	loaf(k, -0.18, 0.4, 0.12)
	for x: float in [-0.1, -0.01, 0.08]:
		cut(k, x, -0.18, 0.4)
	k.ball(0.036, Vector3(0.112, 0, 0), CRUMB, {"squash": Vector3(0.7, 0.86, 1.02), "rough": 1.0})
	k.ball(0.021, Vector3(0.136, 0.006, 0.012), CRUMB, {"rough": 1.0})
	k.ball(0.017, Vector3(0.132, -0.004, -0.018), CRUMB, {"rough": 1.0})
	k.wear()
	k.box(Vector3(0.05, 0.04, 0.05), Vector3(0.04, 0.018, 0.02), CRUMB, {"rot": Vector3(24, 24, 10)})
	k.solid_cyl(0.038, 0.32, Vector3(-0.02, 0, 0), Vector3(0, 0, 90))
	k.grip_a(Vector3(-0.09, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1))

## The bread from its end at x0 as far as `to`; whole it would end at x1. A little flat, thick, blunt at the ends.
static func loaf(k: PropKit, x0: float, x1: float, to: float) -> void:
	sheet(k, func(u: float, v: float) -> Vector3: return at(lerpf(x0, minf(to, x1), smoothstep(0.0, 1.0, u)), v * TAU, 0.0, x0, x1), 34, 20, CRUST)

## On the crust at x and round it by `a` from the top, `h` above it.
static func at(x: float, a: float, h: float, x0: float, x1: float) -> Vector3:
	var s := absf(x - (x0 + x1) * 0.5) / ((x1 - x0) * 0.5)
	var f := maxf(pow(maxf(1.0 - pow(s, 5.0), 0.0), 0.55), 0.02)
	return Vector3(x, cos(a) * (0.037 * f + h), sin(a) * (0.045 * f + h))

## One of the baker's cuts, slanting over the top and under the bottom alike: dark lips that stand up, and the pale inside lower down between them.
static func cut(k: PropKit, x: float, x0: float, x1: float) -> void:
	for under: float in [0.0, PI]:
		for band: Array in [[-1.0, -0.5, BAKED], [-0.55, 0.62, INSIDE], [0.58, 1.0, BAKED]]:
			sheet(k, func(u: float, v: float) -> Vector3:
				var w := lerpf(band[0], band[1], v)
				var along := lerpf(-1.0, 1.0, u)
				var high := 0.0052 * (1.0 - absf(absf(w) - 0.78) / 0.24) if absf(w) > 0.54 else 0.0012
				return at(x + along * 0.044 + w * 0.0165 * sqrt(1.0 - along * along * 0.98), under + along * -0.95, high * (1.0 - pow(absf(along), 6.0)) + 0.0004, x0, x1), 12, 4, band[2])

## A skin over the points `where` gives for u and v from 0 to 1, seen from outside the X axis (or `inside`). Creased: every facet flat.
static func sheet(k: PropKit, where: Callable, nu: int, nv: int, color: Color, creased := false, inside := false, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1 if creased else 0)
	for i in nu:
		for j in nv:
			var p: Array[Vector3] = []
			for c: Vector2i in [Vector2i(i, j), Vector2i(i + 1, j), Vector2i(i + 1, j + 1), Vector2i(i, j + 1)]:
				p.append(where.call(float(c.x) / nu, float(c.y) / nv))
			var n := (p[2] - p[0]).cross(p[3] - p[1])
			var out := (p[0] + p[2]) * Vector3(0, 0.5, 0.5)
			n *= (1.0 if n.dot(out) > 0.0 else -1.0) * (-1.0 if inside else 1.0)
			PropKit._tri(st, p[0], p[1], p[2], n)
			PropKit._tri(st, p[0], p[2], p[3], n)
	st.generate_normals()
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

static func build_broken(k: PropKit) -> void:
	for i in 7:
		k.piece(Vector3(0.05, 0.03, 0.045), Vector3(0.04 * (i - 3), 0.02 * (i % 2), 0.02 * (i % 3)), CRUST if i % 2 == 0 else CRUMB, {"rot": Vector3(20 * i, 30 * i, 0)})
