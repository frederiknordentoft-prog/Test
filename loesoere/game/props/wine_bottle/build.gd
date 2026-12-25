extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.GLASS
const BREAKS: Array[StringName] = [&"glass_neck"]
const ROUND := true
const GLASS := Color(0.16, 0.4, 0.24)        ## the glass_neck's
const WINE := Color(0.05, 0.17, 0.09)
const FOIL := Color(0.55, 0.05, 0.12)
const CORK := Color(0.82, 0.62, 0.38)
const LABEL := Color(0.95, 0.92, 0.82)
const GOLD := Color(0.8, 0.6, 0.2)

## Round, dark and high-shouldered, with a wine-red foil and the cork half out. Held by the neck.
static func build(k: PropKit) -> void:
	k.cyl(0.0415, 0.2, Vector3(0, -0.065, 0), WINE, {"rough": 0.08})
	k.cyl(0.036, 0.012, Vector3(0, -0.171, 0), WINE, {"top": 0.0415, "rough": 0.08})
	k.cyl(0.0415, 0.022, Vector3(0, 0.046, 0), GLASS.darkened(0.3), {"top": 0.034, "rough": 0.08})
	k.cyl(0.034, 0.022, Vector3(0, 0.068, 0), GLASS.darkened(0.1), {"top": 0.0175, "rough": 0.08})
	k.cyl(0.0175, 0.03, Vector3(0, 0.094, 0), GLASS, {"rough": 0.08})
	k.cyl(0.0195, 0.052, Vector3(0, 0.132, 0), FOIL, {"top": 0.0185, "metal": 0.3, "rough": 0.35})
	k.ring(0.0245, 0.012, Vector3(0, 0.152, 0), FOIL.lightened(0.12), {"metal": 0.3, "rough": 0.35})
	k.cyl(0.0125, 0.026, Vector3(0, 0.17, 0), CORK, {"top": 0.0145, "rough": 1.0})
	k.cyl(0.0425, 0.108, Vector3(0, -0.07, 0), LABEL)
	k.cyl(0.0432, 0.03, Vector3(0, -0.098, 0), FOIL)
	k.cyl(0.0431, 0.007, Vector3(0, -0.024, 0), GOLD, {"metal": 0.4, "rough": 0.4})
	k.cyl(0.0431, 0.007, Vector3(0, -0.077, 0), GOLD, {"metal": 0.4, "rough": 0.4})
	# a bunch of grapes, front and back
	for s: float in [1.0, -1.0]:
		for g: Vector2 in [Vector2(-0.013, -0.042), Vector2(0, -0.041), Vector2(0.013, -0.042), Vector2(-0.007, -0.053), Vector2(0.007, -0.053), Vector2(0, -0.064)]:
			k.ball(0.0078, Vector3(g.x * s, g.y, 0.041 * s), Color(0.34, 0.08, 0.3), {"rough": 0.4})
	k.wear()
	for i in 4:
		var a := TAU * i / 4.0 + 0.5
		var last := Vector3(sin(a) * 0.0425, 0.036, cos(a) * 0.0425)
		for j in 5:
			var b := a + (0.42 if j % 2 == 0 else -0.12)
			var to := Vector3(sin(b) * 0.0432, 0.036 - 0.034 * (j + 1), cos(b) * 0.0432)
			k.rod(last, to, 0.0042, Color(0.86, 0.96, 0.9))
			last = to
	k.ball(0.02, Vector3(0.02, 0.022, 0.03), Color(0.86, 0.96, 0.9), {"squash": Vector3(1, 1, 0.8)})
	k.solid_cyl(0.043, 0.23, Vector3(0, -0.06, 0))
	k.solid_cyl(0.024, 0.12, Vector3(0, 0.115, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(0, 0.112, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.045, 0), Vector3(180, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		var a := TAU * i / 7.0
		k.piece(Vector3(0.045, 0.06 + 0.02 * (i % 3), 0.01), Vector3(sin(a) * 0.045, -0.13 + 0.045 * (i % 4), cos(a) * 0.045), [WINE, GLASS, WINE.lightened(0.15)][i % 3], {"rot": Vector3(12 * (i % 3), rad_to_deg(a), 18), "rough": 0.1})
	k.piece(Vector3(0.075, 0.09, 0.008), Vector3(0.01, -0.06, 0.07), LABEL, {"rot": Vector3(-14, 10, 12)})
	k.piece(Vector3(0.075, 0.03, 0.011), Vector3(0.005, -0.09, 0.071), FOIL, {"rot": Vector3(-14, 10, 12)})
