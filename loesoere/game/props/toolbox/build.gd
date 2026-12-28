extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
const Cone := preload("res://props/traffic_cone/build.gd")
const RED := Color(0.78, 0.13, 0.1)
const DARK := Color(0.13, 0.13, 0.14)
const STEEL := Color(0.8, 0.82, 0.85)
const HANDLE := Color(1.0, 0.8, 0.03)       ## of the screwdrivers: what lies about when it has been spilled
const WOOD := Color(0.8, 0.56, 0.3)
const L := 0.48
const B := -0.165                            ## the floor under it

## An open steel box with a bar over it, full of tools.
static func build(k: PropKit) -> void:
	k.box(Vector3(L - 0.02, 0.02, 0.21), Vector3(0, B + 0.015, 0), RED.darkened(0.35))
	k.box(Vector3(L - 0.02, 0.05, 0.19), Vector3(0, B + 0.06, 0), DARK)
	k.stack(1)                       # is always there
	side(k, -1.0)
	k.stack(2)                       # only until one blow is left: then the dented front of wear()
	side(k, 1.0)
	k.box(Vector3(0.05, 0.155, 0.02), Vector3(L * 0.5 - 0.022, B + 0.08, 0.116), DARK, {"rot": Vector3(5, 0, 0)})
	k.main()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.016, 0.15, 0.225), Vector3(s * (L * 0.5 - 0.008), B + 0.08, 0), RED, {"bevel": 0.005, "rough": 0.4})
		# the ends go up to the bar like gables
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.018, 0.19, 0.045), Vector3(s * (L * 0.5 - 0.008), B + 0.225, t * 0.05), RED, {"rot": Vector3(-t * 28, 0, 0), "bevel": 0.004, "rough": 0.4})
			if s < 0.0 or t < 0.0:
				k.box(Vector3(0.05, 0.155, 0.02), Vector3(s * (L * 0.5 - 0.022), B + 0.08, t * 0.116), DARK, {"rot": Vector3(t * 5, 0, 0)})
		k.cyl(0.027, 0.024, Vector3(s * (L * 0.5 - 0.008), B + 0.31, 0), STEEL, {"rot": Vector3(0, 0, 90), "metal": 0.6, "rough": 0.35})
	k.rod(Vector3(-L * 0.5, B + 0.31, 0), Vector3(L * 0.5, B + 0.31, 0), 0.013, STEEL, {"metal": 0.6, "rough": 0.35})
	k.rod(Vector3(-0.075, B + 0.31, 0), Vector3(0.075, B + 0.31, 0), 0.02, DARK, {"rough": 0.8})
	# hammer
	k.rod(Vector3(-0.17, B + 0.1, 0.045), Vector3(0.13, B + 0.185, 0.07), 0.015, WOOD)
	k.box(Vector3(0.034, 0.036, 0.13), Vector3(0.145, B + 0.19, 0.072), STEEL, {"rot": Vector3(0, 4, 16), "metal": 0.5, "rough": 0.35})
	k.cyl(0.022, 0.03, Vector3(0.15, B + 0.19, 0.142), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.5, "rough": 0.4})
	# open-ended spanner
	k.box(Vector3(0.22, 0.014, 0.028), Vector3(-0.06, B + 0.15, -0.045), STEEL, {"rot": Vector3(0, 9, -12), "metal": 0.5, "rough": 0.35})
	for t: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.016, 0.02), Vector3(-0.185, B + 0.179, -0.028 + t * 0.02), STEEL, {"rot": Vector3(0, 9 - t * 16, -12), "metal": 0.5, "rough": 0.35})
	k.box(Vector3(0.024, 0.016, 0.05), Vector3(-0.162, B + 0.174, -0.028), STEEL, {"rot": Vector3(0, 9, -12), "metal": 0.5, "rough": 0.35})
	# screwdrivers, their handles up over the edge
	for d: Array in [[Vector3(0.08, 0.1, -0.03), Vector3(0.185, 0.2, -0.075)], [Vector3(-0.06, 0.1, 0.05), Vector3(-0.17, 0.19, 0.085)], [Vector3(0.0, 0.1, -0.06), Vector3(0.09, 0.185, -0.1)]]:
		var from: Vector3 = d[0] + Vector3(0, B, 0)
		var to: Vector3 = d[1] + Vector3(0, B, 0)
		var way := (to - from).normalized()
		k.rod(from - way * 0.02, to, 0.011, STEEL)
		k.rod(to - way * 0.05, to + way * 0.04, 0.018, HANDLE, {"rough": 0.4})
		k.rod(to - way * 0.065, to - way * 0.045, 0.02, DARK, {"rough": 0.8})
	k.wear()
	var front := []
	var rim := []
	for i in 25:
		var x := lerpf(-L * 0.5, L * 0.5, i / 24.0)
		front.append(PackedVector3Array([on(Vector2(x, 0), 0), on(Vector2(x, 0.35), 0), on(Vector2(x, 0.7), 0), on(Vector2(x, 1), 0), on(Vector2(x, 1), -0.014), on(Vector2(x, 0.7), -0.014), on(Vector2(x, 0.35), -0.014), on(Vector2(x, 0), -0.014)]))
		var at := on(Vector2(x, 1), -0.007)
		rim.append(PackedVector3Array([at + Vector3(0, -0.011, 0.014), at + Vector3(0, 0.011, 0.014), at + Vector3(0, 0.011, -0.014), at + Vector3(0, -0.011, -0.014)]))
	Cone.skin(k, front, RED, {"rough": 0.4})
	Cone.skin(k, rim, RED.lightened(0.12), {"rough": 0.4})
	var bare := {"metal": 0.4, "rough": 0.5}
	Cone.spot(k, on.bind(0.002), Vector2(0.05, 0.62), Vector2(0.11, 0.4), 0, STEEL.darkened(0.1), bare)          # the paint off where it was hit
	Cone.spot(k, on.bind(0.002), Vector2(-0.15, 0.6), Vector2(0.05, 0.4), 10, STEEL.darkened(0.1), bare)
	Cone.spot(k, on.bind(0.002), Vector2(L * 0.5 - 0.022, 0.5), Vector2(0.03, 0.8), 0, STEEL.darkened(0.35), bare)        # and where the corner sat
	Cone.crack(k, on.bind(0.003), [Vector2(0.14, 0.75), Vector2(0.18, 0.35)] as Array[Vector2], 0.012, STEEL, bare)
	k.solid_box(Vector3(L, 0.17, 0.24), Vector3(0, B + 0.085, 0))
	k.solid_box(Vector3(L, 0.15, 0.04), Vector3(0, B + 0.245, 0))
	k.center_of_mass(Vector3(0, -0.06, 0))
	# aslant over the bar, and behind the middle: so it hangs level under his hand and out from his knees
	k.grip_a(Vector3(-0.055, B + 0.31, 0), Vector3(1, 1.3, 0), Vector3(0.35, 0, -1))
	k.part(1, Vector3(0, 0, 0.05), Vector3(0, 0, 80))

static func side(k: PropKit, s: float) -> void:
	k.box(Vector3(L, 0.15, 0.016), Vector3(0, B + 0.08, s * 0.112), RED, {"rot": Vector3(s * 5, 0, 0), "bevel": 0.005, "rough": 0.4})
	k.box(Vector3(L + 0.01, 0.022, 0.026), Vector3(0, B + 0.155, s * 0.118), RED.lightened(0.12), {"rough": 0.4})

## On the front when it has been knocked in: x, and how far up (0 to 1), `off` its outer face.
static func on(p: Vector2, off: float) -> Vector3:
	var d := exp(-pow((p.x - 0.05) / 0.085, 2.0)) * p.y * p.y + 0.45 * exp(-pow((p.x + 0.15) / 0.045, 2.0)) * p.y
	return Vector3(p.x, B + 0.005 + 0.15 * p.y - 0.05 * d, 0.113 + 0.013 * p.y - 0.075 * d + off)

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(L * 0.95, 0.14, 0.016), Vector3(0, -0.08, s * 0.13), RED, {"rot": Vector3(s * 18, s * 4, s * 5)})
		k.piece(Vector3(0.016, 0.2, 0.2), Vector3(s * 0.27, -0.04, 0), RED, {"rot": Vector3(0, 0, -s * 16)})
	k.piece(Vector3(L, 0.03, 0.03), Vector3(0, 0.14, 0.02), STEEL, {"rot": Vector3(0, 10, 6), "metal": 0.6})
	k.piece(Vector3(0.3, 0.028, 0.028), Vector3(-0.02, 0.0, 0.05), WOOD, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.036, 0.036, 0.13), Vector3(0.16, 0.0, 0.03), STEEL, {"metal": 0.5})
	k.piece(Vector3(0.24, 0.02, 0.035), Vector3(-0.05, -0.02, -0.05), STEEL, {"rot": Vector3(0, -14, 0), "metal": 0.5})
	for i in 3:
		k.piece(Vector3(0.1, 0.035, 0.035), Vector3(-0.13 + 0.13 * i, 0.06, -0.05 + 0.04 * (i % 2)), HANDLE, {"rot": Vector3(0, 40 * i, 0)})
