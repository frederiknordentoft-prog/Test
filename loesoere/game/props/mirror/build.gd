extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.GLASS
const BREAKS: Array[StringName] = [&"mirror_shard"]
const GOLD := Color(0.86, 0.6, 0.2)
const SHADE := Color(0.42, 0.24, 0.08)
const GLASS := Color(0.68, 0.81, 0.86)
const SHINE := Color(0.95, 0.99, 1.0)
const CLIP := Color(0.25, 0.25, 0.28)
const CORD := Color(0.5, 0.12, 0.12)
const WALL := -0.045                   ## the face of the wall it hangs on
const A := 0.28                        ## half its width and height, to the middle of the frame
const B := 0.44

## An old oval one in a carved frame.
static func build(k: PropKit) -> void:
	oval(k, A + 0.01, B + 0.01, 0.014, -0.022, SHADE)
	oval(k, A, B, 0.014, -0.006, GLASS)
	# light across the glass, the way a mirror is drawn
	for s: Array in [[Vector3(-0.05, 0.07, 0.002), 0.5, 0.075], [Vector3(0.05, 0.0, 0.002), 0.52, 0.028]]:
		k.box(Vector3(s[2], s[1], 0.004), s[0], SHINE, {"rot": Vector3(0, 0, -32), "rough": 0.2, "bevel": 0.001})
	for i in 32:
		k.rod(rim(i / 32.0, 0.012), rim((i + 1.15) / 32.0, 0.012), 0.017, SHADE)
		k.rod(rim(i / 32.0, 0.0, 0.025), rim((i + 1.15) / 32.0, 0.0, 0.025), 0.026, GOLD, {"metal": 0.2, "rough": 0.4})
	for i in 16:
		k.ball(0.021, rim((i + 0.5) / 16.0, 0.02, 0.034), GOLD.lightened(0.3), {"metal": 0.2, "rough": 0.35})
	# a shell on the top, a smaller one below
	for i in 5:
		var a := (i - 2) * 0.5
		k.rod(Vector3(sin(a) * 0.02, B + 0.02, 0.012), Vector3(sin(a) * 0.115, B + 0.035 + cos(a) * 0.075, 0.012), 0.014, GOLD.lightened(0.12 * (i % 2)), {"top": 0.024, "metal": 0.2, "rough": 0.4})
		k.ball(0.025, Vector3(sin(a) * 0.115, B + 0.035 + cos(a) * 0.075, 0.012), GOLD.lightened(0.12 * (i % 2)), {"metal": 0.2, "rough": 0.4})
		k.rod(Vector3(sin(a) * 0.02, -B - 0.02, 0.012), Vector3(sin(a) * 0.075, -B - 0.03 - cos(a) * 0.035, 0.012), 0.012, GOLD.lightened(0.12 * (i % 2)), {"top": 0.02, "metal": 0.2, "rough": 0.4})
	k.ball(0.034, Vector3(0, B + 0.03, 0.024), GOLD.lightened(0.3), {"metal": 0.2, "rough": 0.35})
	k.mount()
	var nail := Vector3(0, B + 0.27, WALL + 0.03)
	k.cyl(0.026, 0.05, nail + Vector3(0, 0, -0.005), GOLD.lightened(0.2), {"rot": Vector3(90, 0, 0), "metal": 0.2})
	for s: float in [1.0, -1.0]:
		k.rod(nail, Vector3(s * 0.19, B - 0.09, WALL + 0.02), 0.009, CORD)
		k.box(Vector3(0.055, 0.06, 0.09), Vector3(s * 0.245, -B + 0.075, WALL + 0.045), CLIP, {"rot": Vector3(0, 0, s * 40)})
	k.torn()
	k.cyl(0.026, 0.05, nail + Vector3(0, -0.01, 0), GOLD.lightened(0.2), {"rot": Vector3(125, 0, 0), "metal": 0.2})
	k.hole(0.05, nail + Vector3(0, 0, -0.028), 5)
	k.rod(nail, nail + Vector3(0.03, -0.3, -0.01), 0.009, CORD)
	k.rod(nail, nail + Vector3(-0.05, -0.17, -0.01), 0.009, CORD)
	for s: float in [1.0, -1.0]:
		k.hole(0.075, Vector3(s * 0.225, -B + 0.09, WALL + 0.002), 21 + int(s))
	k.box(Vector3(0.05, 0.05, 0.05), Vector3(0.235, -B + 0.06, WALL + 0.025), CLIP, {"rot": Vector3(20, 0, 75)})
	k.solid_box(Vector3(0.6, 0.5, 0.05))
	k.solid_box(Vector3(0.42, 0.94, 0.05))
	k.grip_a(Vector3(-A - 0.03, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(A + 0.03, -0.02, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.part(1, Vector3(A - 0.03, 0, 0.02))

## A point on the frame: `t` round from the top, `out` from the middle of it.
static func rim(t: float, z: float, out := 0.0) -> Vector3:
	return Vector3(sin(t * TAU) * (A + out), cos(t * TAU) * (B + out), z)

static func oval(k: PropKit, a: float, b: float, deep: float, z: float, color: Color) -> void:
	var m := CylinderMesh.new()
	m.bottom_radius = a
	m.top_radius = a
	m.height = deep
	m.radial_segments = 36
	k._put(m, Transform3D(Basis(Vector3.RIGHT, PI * 0.5).scaled_local(Vector3(1, 1, b / a)), Vector3(0, 0, z)), color, {"rough": 0.15})

static func build_broken(k: PropKit) -> void:
	for i in 10:
		var a := rim((i + 0.1) / 10.0, 0.0, 0.02)
		var b := rim((i + 0.9) / 10.0, 0.0, 0.02)
		k.piece(Vector3(a.distance_to(b), 0.055, 0.05), (a + b) * 0.5, GOLD.lightened(0.1 * (i % 2)), {"rot": Vector3(0, 0, rad_to_deg((b - a).angle_to(Vector3.RIGHT)) * signf((b - a).y)), "metal": 0.2, "rough": 0.4})
	for i in 9:
		k.piece(Vector3(0.09 + 0.03 * (i % 3), 0.15 + 0.04 * (i % 2), 0.008), Vector3(0.13 * (i % 3 - 1), 0.21 * (i / 3 - 1), 0.02 * (i % 2)), [GLASS, SHINE, GLASS.darkened(0.15)][i % 3], {"rot": Vector3(0, 0, 41 * i), "rough": 0.15})
