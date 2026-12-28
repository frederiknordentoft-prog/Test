extends RefCounted
const BITE := 0.35
const SHOVE := 0.7
const MAT := Defs.Mat.FABRIC
const HIDE := Color(0.42, 0.25, 0.14)       ## brown leather: in red and white and black it was taken for a big fire extinguisher
const DARK := Color(0.12, 0.12, 0.13)
const STEEL := Color(0.72, 0.73, 0.76)
const TAPE := Color(0.72, 0.73, 0.72)
const STUFF := Color(0.9, 0.84, 0.68)
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const R := 0.18
const LOW := -0.86                    ## the bottom of the bag
const TOP := 0.4                      ## and where the chains begin
const EYE := 0.82                     ## the ring they meet in
const WALL := -0.2                    ## the face of the wall it hangs on

static func build(k: PropKit) -> void:
	k.cyl(R, TOP - LOW - 0.06, Vector3(0, (TOP + LOW) * 0.5, 0), HIDE, {"rough": 0.45})
	k.cyl(R - 0.03, 0.03, Vector3(0, LOW + 0.015, 0), DARK, {"top": R})
	k.cyl(R + 0.004, 0.13, Vector3(0, LOW + 0.095, 0), DARK, {"rough": 0.6})
	k.cyl(R + 0.004, 0.13, Vector3(0, TOP - 0.095, 0), DARK, {"rough": 0.6})
	k.cyl(R, 0.03, Vector3(0, TOP - 0.015, 0), HIDE.darkened(0.15), {"top": R - 0.035, "rough": 0.45})
	k.ring(R - 0.02, 0.022, Vector3(0, TOP, 0), DARK)
	for y: float in [-0.44, -0.02]:
		k.cyl(R + 0.003, 0.022, Vector3(0, y, 0), HIDE.darkened(0.45))
	# a white field where one aims
	k.cyl(R + 0.0025, 0.13, Vector3(0, -0.23, 0), Color(0.95, 0.93, 0.89))
	for i in 4:
		var out := Vector3.RIGHT.rotated(Vector3.UP, TAU * (i + 0.5) / 4.0)
		var from := out * (R - 0.02) + Vector3.UP * (TOP - 0.02)
		var to := out * 0.022 + Vector3.UP * (EYE - 0.05)
		k.box(Vector3(0.05, 0.1, 0.02), out * (R + 0.006) + Vector3.UP * (TOP - 0.07), STEEL, {"rot": Vector3(0, rad_to_deg(atan2(out.x, out.z)), 0), "metal": 0.7, "rough": 0.35})
		var on := (to - from) / 7.0
		for j in 7:
			var size := Vector3(0.036, on.length() * 1.15, 0.015) if j % 2 == 0 else Vector3(0.015, on.length() * 1.15, 0.036)
			var tilt := Basis(Vector3.UP, atan2(out.x, out.z)) * Basis(Vector3.RIGHT, -atan2(Vector2(on.x, on.z).length(), on.y))
			k.box(size, from + on * (j + 0.5), STEEL if j % 2 == 0 else STEEL.darkened(0.45), {"rot": tilt.get_euler() * 180.0 / PI, "metal": 0.7, "rough": 0.35})
	k.cyl(0.035, 0.03, Vector3(0, EYE - 0.045, 0), STEEL, {"metal": 0.7})
	k.ring(0.045, 0.02, Vector3(0, EYE, 0), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.7})
	k.wear()
	# wound with tape where it gave, and out it comes further down
	k.cyl(R + 0.013, 0.07, Vector3(0, 0.1, 0), TAPE, {"rot": Vector3(9, 0, 7)})
	k.cyl(R + 0.014, 0.07, Vector3(0, 0.08, 0), TAPE.darkened(0.1), {"rot": Vector3(-8, 0, -10)})
	for s: float in [-30.0, 95.0, 200.0]:
		var b := Basis(Vector3.UP, deg_to_rad(s))
		k.box(Vector3(0.1, 0.3, 0.03), b * Vector3(0, -0.4, R - 0.012), DARK.darkened(0.5), {"rot": Vector3(0, s, 12)})
		for j in 4:
			k.ball(0.044, b * Vector3(0.02 * (1 - 2 * (j % 2)) - 0.012 * (j - 1.5), -0.32 - 0.052 * j, R - 0.002 - 0.008 * (j % 2)), STUFF if j % 2 == 0 else STUFF.darkened(0.12), {"rot": Vector3(0, s, 30 * j), "squash": Vector3(0.75, 1.1, 0.6), "rough": 1.0})
	k.mount()
	k.box(Vector3(0.24, 0.34, 0.04), Vector3(0, EYE + 0.02, WALL + 0.02), DARK.lightened(0.1), {"metal": 0.5, "rough": 0.6})
	k.box(Vector3(0.06, 0.06, 0.36), Vector3(0, EYE + 0.09, WALL + 0.18), DARK.lightened(0.1), {"metal": 0.5, "rough": 0.6})
	k.rod(Vector3(0, EYE - 0.12, WALL + 0.02), Vector3(0, EYE + 0.07, WALL + 0.15), 0.018, DARK.lightened(0.1), {"metal": 0.5})
	k.rod(Vector3(0, EYE + 0.07, 0), Vector3(0, EYE + 0.01, 0), 0.014, STEEL, {"metal": 0.7})
	k.box(Vector3(0.07, 0.07, 0.03), Vector3(0, EYE + 0.09, WALL + 0.36), Color(0.9, 0.45, 0.08))
	for x: float in [0.085, -0.085]:
		for y: float in [0.14, -0.1]:
			k.cyl(0.02, 0.02, Vector3(x, EYE + y, WALL + 0.045), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.8, "sides": 6})
	k.solid_cyl(R + 0.005, TOP - LOW, Vector3(0, (TOP + LOW) * 0.5, 0))
	k.solid_cyl(0.07, EYE + 0.04 - TOP, Vector3(0, (EYE + 0.04 + TOP) * 0.5, 0))
	k.center_of_mass(Vector3(0, -0.3, 0))
	k.grip_a(Vector3(0.14, 0.3, 0.12), Vector3(-0.6, 1, 0), Vector3(-0.35, 0, -1))
	k.grip_b(Vector3(-0.14, 0.3, 0.12), Vector3(0.6, 1, 0), Vector3(0.35, 0, -1))

## Burst: the bottom of it, curved sheets of the leather with the bands on, the ring of the top with two of its chains, and the stuffing.
static func build_broken(k: PropKit) -> void:
	var colors := [HIDE, Color(0.95, 0.93, 0.89), DARK, HIDE.darkened(0.45)]
	var low := [[0.0, LOW, 2], [R - 0.03, LOW, 2], [R, LOW + 0.03, 2], [R, LOW + 0.16, 0], [R, LOW + 0.24, 0], [R, LOW + 0.32, 0]]
	var mid := [[R, -0.62, 0], [R, -0.55, 0], [R, -0.45, 3], [R, -0.43, 0], [R, -0.295, 1], [R, -0.165, 0], [R, -0.1, 0], [R, -0.03, 0]]
	var top := [[R, 0.0, 0], [R, 0.08, 0], [R, 0.16, 0], [R, 0.24, 2], [R, 0.37, 0], [R - 0.035, TOP, 0]]
	var o := {"rough": 0.45, "thick": 0.014}
	var hide := STUFF.darkened(0.45)
	Round.shard(k, low, TAU, Vector3(-0.2, -0.65, 0.12), Vector3(74, 60, 0), colors, hide, 1, Callable(), o)
	Round.shard(k, mid, 2.3, Vector3(0.18, -0.75, 0.2), Vector3(-90, 65, 0), colors, hide, 2, Callable(), o)
	Round.shard(k, mid.slice(2), 1.9, Vector3(-0.06, -0.76, -0.24), Vector3(-90, -70, 0), colors, hide, 3, Callable(), o)
	Round.shard(k, top, 1.8, Vector3(0.36, -0.77, -0.12), Vector3(-88, 20, 0), colors, hide, 4, Callable(), o)
	Round.shard(k, top, 1.5, Vector3(-0.42, -0.77, -0.12), Vector3(90, 20, 0), colors, hide, 5, Callable(), o)
	for i in 7:
		Round.tuft(k, 0.055 + 0.02 * (i % 3), Vector3([0.0, 0.1, -0.1, 0.05, -0.27, 0.22, -0.02][i], -0.76, [0.05, -0.05, 0.3, 0.38, 0.33, -0.27, 0.16][i]), STUFF if i % 2 == 0 else STUFF.darkened(0.12), i)
	for i in 2:       # what it hung in
		Round.chunk(k, Vector3(0.44, 0.04, 0.07), Vector3.ZERO, [Vector3(0.12, -0.78, 0.52), Vector3(0.4, -0.72, 0.3)][i], Vector3(0, [8, -62][i], 0), func(own: PropKit) -> void:
			for j in 7:
				var at := Vector3(0.062 * (j - 3), 0, 0.012 * sin(j * 1.3))
				if j % 2 == 0:
					own.ring(0.038, 0.017, at, STEEL, {"metal": 0.5, "rough": 0.35, "rot": Vector3(0, 0, 0)})
				else:
					own.box(Vector3(0.07, 0.034, 0.015), at, STEEL.darkened(0.4), {"metal": 0.5, "rough": 0.35})
			own.ring(0.05, 0.02, Vector3(0.235, 0, 0), STEEL, {"metal": 0.5, "rough": 0.35}))
