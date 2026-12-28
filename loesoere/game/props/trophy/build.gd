extends RefCounted
const BITE := 1.45
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.METAL
const GOLD := Color(0.92, 0.6, 0.1)
const DEEP := Color(0.36, 0.19, 0.03)
const RED := Color(0.78, 0.08, 0.08)
const BLACK := Color(0.07, 0.06, 0.07)
const SHINE := {"metal": 0.3, "rough": 0.25}
## One ear of the cup, from the rim and round to its bottom.
const EAR: Array[Vector2] = [Vector2(0.085, 0.165), Vector2(0.135, 0.185), Vector2(0.172, 0.155), Vector2(0.172, 0.105), Vector2(0.14, 0.06), Vector2(0.095, 0.04), Vector2(0.055, 0.045)]

static func build(k: PropKit) -> void:
	k.box(Vector3(0.17, 0.035, 0.17), Vector3(0, -0.205, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
	k.box(Vector3(0.13, 0.05, 0.13), Vector3(0, -0.165, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
	k.box(Vector3(0.09, 0.032, 0.012), Vector3(0, -0.165, 0.067), GOLD, {"bevel": 0.003, "metal": 0.3})
	k.cyl(0.055, 0.03, Vector3(0, -0.125, 0), GOLD, {"top": 0.022, "metal": 0.3, "rough": 0.25})
	k.cyl(0.017, 0.12, Vector3(0, -0.06, 0), GOLD, SHINE)
	k.ring(0.032, 0.02, Vector3(0, -0.012, 0), GOLD, SHINE)
	# the bowl, its rim, and the dark inside
	k.ball(0.074, Vector3(0, 0.06, 0), GOLD, SHINE)
	k.cyl(0.073, 0.14, Vector3(0, 0.125, 0), GOLD, {"top": 0.108, "metal": 0.3, "rough": 0.25})
	k.ring(0.118, 0.024, Vector3(0, 0.196, 0), GOLD.lightened(0.25), SHINE)
	k.cyl(0.099, 0.012, Vector3(0, 0.188, 0), GOLD.darkened(0.42), {"rough": 0.4})
	k.cyl(0.066, 0.012, Vector3(0, 0.19, 0.014), GOLD.darkened(0.72), {"rough": 0.4})
	for s: float in [1.0, -1.0]:
		for i in EAR.size() - 1:
			k.rod(Vector3(EAR[i].x * s, EAR[i].y, 0), Vector3(EAR[i + 1].x * s, EAR[i + 1].y, 0), 0.0125, GOLD, SHINE)
			k.ball(0.0125, Vector3(EAR[i + 1].x * s, EAR[i + 1].y, 0), GOLD, SHINE)
	# first prize
	badge(k)
	k.wear()
	# dents in the bowl, a piece out of the rim, a corner off the foot
	for d: Array in [[-0.085, 0.115, 0.075], [0.09, 0.09, 0.06], [0.14, 0.14, 0.055]]:      # shade in the hollow, light on its lower edge
		var hollow := func(p: Vector2) -> Vector3: return skin(p + Vector2(d[0], d[1]))
		var w: float = d[2]
		Torn.crack(k, hollow, [Vector2(-w * 0.7, 0.008), Vector2(-w * 0.3, 0.0), Vector2(0, -0.003), Vector2(w * 0.3, 0.0), Vector2(w * 0.7, 0.008)], w, GOLD.darkened(0.55), true)
		Torn.crack(k, hollow, [Vector2(-w * 0.6, -w * 0.18), Vector2(-w * 0.3, -w * 0.42), Vector2(0, -w * 0.5), Vector2(w * 0.3, -w * 0.42), Vector2(w * 0.6, -w * 0.18)], 0.014, GOLD.lightened(0.55), true)
	# split from the rim and down, and the rim gone over there
	for x: float in [-0.055, 0.1]:
		Torn.crack(k, skin, [Vector2(x, 0.196), Vector2(x + 0.012, 0.165), Vector2(x - 0.004, 0.14), Vector2(x + 0.01, 0.11), Vector2(x, 0.085)], 0.022, DEEP.darkened(0.4))
		var a := x / 0.09
		Torn.slab(k, Transform3D(Basis(Vector3.UP, a) * Torn.UPWARD, Vector3(sin(a), 0, cos(a)) * 0.106 + Vector3(0, 0.2095, 0)), [Vector2(-0.014, -0.013), Vector2(0.012, -0.013), Vector2(0.002, 0.012)], 0.002, DEEP.darkened(0.4))
	k.solid_cyl(0.11, 0.2, Vector3(0, 0.105, 0))
	k.solid_box(Vector3(0.34, 0.15, 0.03), Vector3(0, 0.11, 0))
	k.solid_box(Vector3(0.17, 0.08, 0.17), Vector3(0, -0.18, 0))
	k.solid_cyl(0.025, 0.16, Vector3(0, -0.07, 0))
	# round the stem, the number to whoever is in front of him
	k.grip_a(Vector3(0, -0.065, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func badge(k: PropKit) -> void:
	k.cyl(0.045, 0.02, Vector3(0, 0.125, 0.088), RED, {"rot": Vector3(104, 0, 0)})
	k.box(Vector3(0.02, 0.055, 0.014), Vector3(0, 0.125, 0.098), GOLD.lightened(0.5), {"rot": Vector3(14, 0, 0), "bevel": 0.002})
	k.box(Vector3(0.03, 0.016, 0.014), Vector3(-0.008, 0.144, 0.102), GOLD.lightened(0.5), {"rot": Vector3(14, 0, 32), "bevel": 0.002})

## A place on the bowl: round it from the number, and up.
static func skin(p: Vector2) -> Vector3:
	var r := lerpf(0.073, 0.108, (p.y - 0.055) / 0.14) + 0.002
	return Vector3(sin(p.x / 0.09) * r, p.y, cos(p.x / 0.09) * r)

## A piece of the bowl, from one angle to another and up from row `low`, with its rim, dark on the inside.
static func bowl(k: PropKit, from: float, to: float, low := 0) -> void:
	const SIDE: Array[Vector2] = [Vector2(0.02, -0.012), Vector2(0.055, 0.012), Vector2(0.073, 0.05), Vector2(0.09, 0.125), Vector2(0.108, 0.19)]
	for face: float in [1.0, -1.0]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for j in range(low, SIDE.size() - 1):
			for i in 10:
				var p: Array[Vector3] = []
				for e: Array in [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]:
					var ragged := (0.16 if int(e[1]) % 2 else -0.1) if e[0] in [0, 10] else 0.0
					var a := lerpf(from, to, int(e[0]) / 10.0) + ragged
					var at := SIDE[e[1]] - Vector2(0.004 if face < 0.0 else 0.0, 0.0)
					p.append(Vector3(sin(a) * at.x, at.y, cos(a) * at.x))
				var n := (p[2] - p[0]).cross(p[3] - p[1]).normalized()
				PropKit._quad(st, p, n if n.dot((p[0] + p[1]) * Vector3(1, 0, 1)) * face > 0.0 else -n)
		k._put(st.commit(), Transform3D.IDENTITY, GOLD if face > 0.0 else GOLD.darkened(0.45), SHINE if face > 0.0 else {"rough": 0.4})
	for i in 10:
		var a := lerpf(from, to, i / 10.0)
		var b := lerpf(from, to, (i + 1) / 10.0)
		k.rod(Vector3(sin(a) * 0.108, 0.196, cos(a) * 0.108), Vector3(sin(b) * 0.108, 0.196, cos(b) * 0.108), 0.012, GOLD.lightened(0.25), SHINE)
		k.ball(0.012, Vector3(sin(b) * 0.108, 0.196, cos(b) * 0.108), GOLD.lightened(0.25), SHINE)

## The bowl off its stem with a piece out of it, the ears off, the stem out of the foot.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.17, 0.08, 0.17), Vector3(0, -0.18, 0), Vector3(-0.13, -0.18, -0.07), Vector3(0, 22, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.17, 0.035, 0.17), Vector3(0, -0.205, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
		o.box(Vector3(0.13, 0.05, 0.13), Vector3(0, -0.165, 0), BLACK, {"bevel": 0.008, "rough": 0.3})
		o.box(Vector3(0.09, 0.032, 0.012), Vector3(0, -0.165, 0.067), GOLD, {"bevel": 0.003, "metal": 0.3}))
	Torn.lump(k, Vector3(0.1, 0.14, 0.1), Vector3(0, -0.07, 0), Vector3(-0.1, -0.17, 0.11), Vector3(0, 35, 98), func(o: PropKit) -> void:
		o.cyl(0.055, 0.03, Vector3(0, -0.125, 0), GOLD, {"top": 0.022, "metal": 0.3, "rough": 0.25})
		o.cyl(0.017, 0.12, Vector3(0, -0.06, 0), GOLD, SHINE)
		o.ring(0.032, 0.02, Vector3(0, -0.012, 0), GOLD, SHINE))
	Torn.lump(k, Vector3(0.2, 0.18, 0.2), Vector3(0, 0.09, 0), Vector3(0.09, -0.12, 0.0), Vector3(-10, -12, -58), func(o: PropKit) -> void:
		bowl(o, -2.4, 0.75)
		bowl(o, 0.55, 2.3)
		badge(o))
	Torn.lump(k, Vector3(0.12, 0.2, 0.05), Vector3(0, 0.1, 0.08), Vector3(0.06, -0.2, 0.17), Vector3(-78, 40, 0), func(o: PropKit) -> void: bowl(o, -0.65, 0.65, 2))
	for s: float in [1.0, -1.0]:
		Torn.lump(k, Vector3(0.12, 0.15, 0.025), Vector3(0.12, 0.11, 0), Vector3(0.05 + 0.15 * s, -0.2, 0.16 * s if s > 0.0 else 0.03), Vector3(-90, 50 * s, 0), func(o: PropKit) -> void:
			for i in EAR.size() - 1:
				o.rod(Vector3(EAR[i].x, EAR[i].y, 0), Vector3(EAR[i + 1].x, EAR[i + 1].y, 0), 0.0125, GOLD, SHINE)
				o.ball(0.0125, Vector3(EAR[i + 1].x, EAR[i + 1].y, 0), GOLD, SHINE))
