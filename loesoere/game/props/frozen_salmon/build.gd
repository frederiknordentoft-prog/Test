extends RefCounted
const BITE := 1.0
const SHOVE := 1.05
const TOUGH := 350.0               ## frozen through: more like wood than like the ice that flies off it
const MAT := Defs.Mat.GLASS            ## it is ice that flies off it
const Cone := preload("res://props/traffic_cone/build.gd")
const SILVER := Color(0.7, 0.76, 0.79)
const BACK := Color(0.2, 0.29, 0.29)
const BELLY := Color(0.96, 0.95, 0.94)
const PINK := Color(0.95, 0.5, 0.4)
const FIN := Color(0.3, 0.37, 0.36)
const ICE := Color(0.42, 0.8, 1.0)
const FROST := Color(0.93, 0.98, 1.0)
## Along the fish: x, half its height (it lies on its side: Z), half its thickness (Y).
const SHAPE: Array[Vector3] = [Vector3(-0.4, 0.034, 0.012), Vector3(-0.34, 0.032, 0.02), Vector3(-0.27, 0.043, 0.029), Vector3(-0.14, 0.076, 0.045), Vector3(0.0, 0.102, 0.058), Vector3(0.12, 0.108, 0.062), Vector3(0.24, 0.099, 0.058), Vector3(0.33, 0.08, 0.05), Vector3(0.4, 0.053, 0.037), Vector3(0.445, 0.027, 0.022), Vector3(0.458, 0.004, 0.004)]
## From the back (0) to the belly (1), how far each colour goes.
const BANDS: Array[float] = [0.0, 0.39, 0.44, 0.49, 0.53, 0.61, 0.65, 0.76, 1.0]

## Lies on its side, its head to +X and its back away from the camera (-Z). Frozen fast in a lump of clear ice.
static func build(k: PropKit) -> void:
	body(k, -0.4, 0.3)
	head(k)
	k.stack(1)                                                  # is always there
	Cone.plate(k, [Vector2(-0.36, -0.03), Vector2(-0.42, -0.062), Vector2(-0.462, 0.0), Vector2(-0.42, 0.062), Vector2(-0.36, 0.03)], 0.016, FIN)
	k.stack(2)                                                  # only until one blow is left: then as broken in wear()
	tail(k)
	ice(k, 0.0)
	k.main()
	Cone.plate(k, [Vector2(0.1, -0.095), Vector2(0.05, -0.165), Vector2(0.02, -0.158), Vector2(-0.035, -0.085)], 0.014, FIN)           # back, fat, belly and anal fin
	Cone.plate(k, [Vector2(-0.2, -0.05), Vector2(-0.245, -0.083), Vector2(-0.262, -0.075), Vector2(-0.24, -0.04)], 0.012, FIN)
	Cone.plate(k, [Vector2(-0.06, 0.085), Vector2(-0.12, 0.128), Vector2(-0.14, 0.12), Vector2(-0.12, 0.075)], 0.012, FIN)
	Cone.plate(k, [Vector2(-0.18, 0.055), Vector2(-0.235, 0.108), Vector2(-0.258, 0.1), Vector2(-0.255, 0.04)], 0.012, FIN)
	k.wear()                                                    # a corner off the ice, cracked through from there, and half its tail gone
	ice(k, 1.0)
	var top := func(p: Vector2) -> Vector3: return Vector3(p.x, 0.0885, p.y)
	for c: Array in [[Vector2(0.12, -0.075), Vector2(0.09, -0.03), Vector2(0.1, 0.02), Vector2(0.06, 0.08)], [Vector2(0.095, -0.03), Vector2(0.05, -0.02), Vector2(0.01, -0.05)], [Vector2(0.1, 0.02), Vector2(0.14, 0.04), Vector2(0.15, 0.08)]]:
		Cone.crack(k, top, Array(c, TYPE_VECTOR2, &"", null), 0.013, Color.WHITE)
	Cone.plate(k, [Vector2(-0.36, -0.03), Vector2(-0.42, -0.062), Vector2(-0.515, -0.14), Vector2(-0.5, -0.075), Vector2(-0.462, 0.0), Vector2(-0.448, 0.022), Vector2(-0.43, 0.018), Vector2(-0.425, 0.045), Vector2(-0.4, 0.04), Vector2(-0.36, 0.03)], 0.0165, FIN)
	Cone.spot(k, func(p: Vector2) -> Vector3: return on(p.x, p.y, 1.0, 0.002), Vector2(-0.2, 0.42), Vector2(0.1, 0.34), 0, PINK.darkened(0.12))
	Cone.spot(k, func(p: Vector2) -> Vector3: return on(p.x, p.y, 1.0, 0.003), Vector2(-0.2, 0.42), Vector2(0.06, 0.18), 0, PINK.lightened(0.4))
	k.solid_box(Vector3(0.28, 0.15, 0.27), Vector3(0.125, 0.008, 0))
	k.solid_box(Vector3(0.18, 0.09, 0.13), Vector3(0.35, 0, 0))
	k.solid_box(Vector3(0.36, 0.07, 0.1), Vector3(-0.19, 0, 0))
	k.solid_box(Vector3(0.14, 0.03, 0.24), Vector3(-0.44, 0, 0))
	k.center_of_mass(Vector3(0.1, 0, 0))
	# from the one side: the other, with the eye and the stripe, is up, and its back is
	k.grip_a(Vector3(-0.08, 0, 0.03), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.grip_b(Vector3(-0.33, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## Its skin from x to x, both sides.
static func body(k: PropKit, from: float, to: float) -> void:
	var colors: Array[Color] = [BACK, BACK.lerp(SILVER, 0.5), SILVER, SILVER.lerp(PINK, 0.5), PINK, SILVER.lerp(PINK, 0.5), SILVER, BELLY]
	for s: float in [1.0, -1.0]:
		for b in 8:
			skin(k, s, b, func(_v: float) -> float: return from, to, 0.0, colors[b])
		for i in 9:                                            # black spots down the back
			var x := 0.24 - 0.052 * i
			if x > from + 0.01 and x < to:
				k.ball(0.0125, on(x, 0.23 + 0.09 * (i % 2), s, 0.0), Color(0.03, 0.04, 0.04), {"squash": Vector3(1, 0.5, 1)})

static func head(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		for b in 8:
			skin(k, s, b, func(v: float) -> float: return 0.262 - 0.045 * sin(v * PI), 0.32, 0.0015, BACK.darkened(0.3))      # the gill
			skin(k, s, b, func(v: float) -> float: return 0.275 - 0.045 * sin(v * PI), 0.458, 0.004, BACK if b < 2 else BELLY if b > 6 else SILVER.darkened(0.08))
		k.ball(0.02, Vector3(0.385, 0.036 * s, -0.018), Color(0.98, 0.86, 0.35), {"squash": Vector3(1, 0.6, 1)})
		k.ball(0.0125, Vector3(0.387, 0.045 * s, -0.018), Color(0.03, 0.03, 0.03))
		k.box(Vector3(0.075, 0.008, 0.009), Vector3(0.415, 0.026 * s, 0.022), BACK.darkened(0.5), {"rot": Vector3(0, 24, -20 * s)})   # the mouth

## One tail, forked, pale with frost along its edge.
static func tail(k: PropKit) -> void:
	var fork: Array[Vector2] = [Vector2(-0.36, -0.03), Vector2(-0.42, -0.062), Vector2(-0.515, -0.14), Vector2(-0.5, -0.075), Vector2(-0.462, 0.0), Vector2(-0.5, 0.075), Vector2(-0.515, 0.14), Vector2(-0.42, 0.062), Vector2(-0.36, 0.03)]
	Cone.plate(k, fork, 0.0165, FIN)
	Cone.plate(k, [fork[2], Vector2(-0.485, -0.128), Vector2(-0.476, -0.074), Vector2(-0.438, 0.0), Vector2(-0.476, 0.074), Vector2(-0.485, 0.128), fork[6], fork[5], fork[4], fork[3]], 0.02, FIN.lerp(FROST, 0.65))

## Where it is broken through at x: red flesh, the backbone in it.
static func cut(k: PropKit, x: float) -> void:
	for r: Array in [[1.0, PINK], [0.24, BELLY]]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var way := 0.0006 if r[0] < 1.0 else 0.0
		for i in 24:
			var p: Array[Vector3] = []
			for j in 2:
				var v := (i + j) / 12.0
				p.append(on(x, v if v <= 1.0 else 2.0 - v, 1.0 if v <= 1.0 else -1.0, 0.0) * Vector3(1, r[0], r[0]))
			for s: float in [1.0, -1.0]:
				PropKit._tri(st, Vector3(x + way * s, 0, 0), p[0] + Vector3(way * s, 0, 0), p[1] + Vector3(way * s, 0, 0), Vector3.RIGHT * s)
		k._put(st.commit(), Transform3D.IDENTITY, r[1], {"rough": 0.6})

## On its skin at x, `v` from the back (0) to the belly (1), on the upper or the lower side, `h` above it.
static func on(x: float, v: float, side: float, h: float) -> Vector3:
	var i := 0
	while i < SHAPE.size() - 2 and x > SHAPE[i + 1].x:
		i += 1
	var s := SHAPE[i].cubic_interpolate(SHAPE[i + 1], SHAPE[maxi(i - 1, 0)], SHAPE[mini(i + 2, SHAPE.size() - 1)], clampf((x - SHAPE[i].x) / (SHAPE[i + 1].x - SHAPE[i].x), 0.0, 1.0))
	return Vector3(x, sin(v * PI) * (s.z + h) * side, -cos(v * PI) * (s.y + h))

## One band of colour along the fish, from the x that `from` gives for each v.
static func skin(k: PropKit, side: float, band: int, from: Callable, to: float, h: float, color: Color) -> void:
	sheet(k, func(u: float, v: float) -> Vector3:
		var w := lerpf(BANDS[band], BANDS[band + 1], v)
		return on(lerpf(from.call(w), to, u), w, side, h), 18 if h == 0.0 else 10, 3, color, false, {"rough": 0.35})

## The ice: a hewn block one sees the fish through, white with rime where it is broken off, and a glint on top. `off` is how much is knocked off its end.
static func ice(k: PropKit, off: float) -> void:
	var o := {"alpha": 0.42, "rough": 0.08}
	sheet(k, func(u: float, v: float) -> Vector3: return lump(roundi(u * 3), roundi(v * 8), 0.0, off), 3, 8, ICE, true, o)
	for end: int in [0, 3]:
		sheet(k, func(u: float, v: float) -> Vector3: return lump(end, roundi(v * 8), 0.0, off) * Vector3(1, 1.0 - 0.4 * u, 1.0 - 0.4 * u) + Vector3(0.02 * u * signf(end - 1.0), 0, 0), 1, 8, ICE, true, o)
		sheet(k, func(u: float, v: float) -> Vector3:
			var n := roundi(v * 24) % 24
			var here := lump(end, n / 3, 0.004, off).lerp(lump(end, n / 3 + 1, 0.004, off), (n % 3) / 3.0)
			var on_ := lump(absi(end - 1), n / 3, 0.004, off).lerp(lump(absi(end - 1), n / 3 + 1, 0.004, off), (n % 3) / 3.0)
			return here.lerp(on_, u * (0.04 if n % 2 == 0 else 0.25 + 0.75 * absf(sin(n * 5.3)))), 1, 24, FROST, true, {"rough": 0.9, "alpha": 0.8})
	if off > 0.0:
		return
	for g: Array in [[0.055, 0.024], [0.098, 0.011]]:
		var x: float = g[0]
		var w: float = g[1]
		Cone.plate(k, [Vector2(x, 0.055), Vector2(x + w, 0.055), Vector2(x + w + 0.07, -0.055), Vector2(x + 0.07, -0.055)], 0.006, Color.WHITE, 0.088)

## A corner of the block, `h` outside it: a box with its long edges cut off, never quite straight.
static func lump(fold: int, side: int, h: float, off: float) -> Vector3:
	var c: Vector2 = [Vector2(1, -0.62), Vector2(1, 0.62), Vector2(0.5, 1), Vector2(-0.5, 1), Vector2(-1, 0.66), Vector2(-1, -0.66), Vector2(-0.5, -1), Vector2(0.5, -1)][side % 8]
	var odd := sin(fold * 12.9 + (side % 8) * 78.2) * 0.5
	var gone: float = off * [0.0, 0.0, 0.05, 0.1][fold] * [1.0, 0.0, 0.1, 0.4, 1.0, 1.5, 1.5, 1.4][side % 8]
	return Vector3([-0.02, 0.07, 0.17, 0.25][fold] + odd * 0.03 - gone, 0.008 + c.x * (0.076 + h), c.y * (0.14 + h + odd * 0.022))

## A skin over the points `where` gives for u and v from 0 to 1, seen from outside the X axis. Creased: every facet flat.
static func sheet(k: PropKit, where: Callable, nu: int, nv: int, color: Color, creased: bool, o: Dictionary) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1 if creased else 0)
	for i in nu:
		for j in nv:
			var p: Array[Vector3] = []
			for c: Vector2i in [Vector2i(i, j), Vector2i(i + 1, j), Vector2i(i + 1, j + 1), Vector2i(i, j + 1)]:
				p.append(where.call(float(c.x) / nu, float(c.y) / nv))
			var n := (p[2] - p[0]).cross(p[3] - p[1])
			n *= 1.0 if n.dot((p[0] + p[2]) * Vector3(0, 0.5, 0.5)) > 0.0 else -1.0
			PropKit._tri(st, p[0], p[1], p[2], n)
			PropKit._tri(st, p[0], p[2], p[3], n)
	st.generate_normals()
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

static func build_broken(k: PropKit) -> void:
	var f := -0.075
	Cone.chunk(k, Vector3(0.34, f, -0.05), Vector3(0, 22, 0), func(o: PropKit) -> void:
		body(o, 0.2, 0.31)
		head(o)
		cut(o, 0.2))
	Cone.chunk(k, Vector3(0.12, f, 0.07), Vector3(0, -50, 6), func(o: PropKit) -> void:
		body(o, 0.07, 0.16)
		cut(o, 0.07)
		cut(o, 0.16))
	Cone.chunk(k, Vector3(-0.06, f, -0.05), Vector3(-6, 28, 0), func(o: PropKit) -> void:
		body(o, -0.1, 0.04)
		cut(o, -0.1)
		cut(o, 0.04)
		Cone.plate(o, [Vector2(0.03, -0.09), Vector2(0.0, -0.15), Vector2(-0.03, -0.145), Vector2(-0.07, -0.075)], 0.014, FIN))
	Cone.chunk(k, Vector3(-0.33, f, 0.05), Vector3(0, -14, 0), func(o: PropKit) -> void:
		body(o, -0.4, -0.18)
		cut(o, -0.18)
		tail(o)
		Cone.plate(o, [Vector2(-0.2, -0.05), Vector2(-0.245, -0.083), Vector2(-0.262, -0.075), Vector2(-0.24, -0.04)], 0.012, FIN))
	for p: Array in [[Vector3(0.23, f, 0.17), 0.075, 0.1], [Vector3(0.18, f, -0.15), 0.06, 0.12], [Vector3(-0.05, f, 0.13), 0.05, 0.08], [Vector3(0.02, f, -0.2), 0.04, 0.07], [Vector3(0.37, f, 0.12), 0.035, 0.06]]:        # the ice, in lumps
		Cone.chunk(k, p[0], Vector3(80, 900.0 * p[1] + 400.0 * p[2], 20), func(o: PropKit) -> void:
			o.cyl(p[1], p[2], Vector3.ZERO, ICE, {"sides": 5, "top": float(p[1]) * 0.55, "rough": 0.1, "alpha": 0.62})
			o.cyl(float(p[1]) * 0.98, 0.006, Vector3(0, -float(p[2]) * 0.5 - 0.002, 0), FROST, {"sides": 5, "rough": 0.9}))
