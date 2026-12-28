extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.METAL
const WHITE := Color(0.95, 0.93, 0.87)
const GAP := Color(0.2, 0.19, 0.18)
const BRASS := Color(0.8, 0.58, 0.28)
const RED := Color(0.85, 0.1, 0.06)
const RUST := Color(0.55, 0.26, 0.11)
const COPPER := Color(0.78, 0.4, 0.22)
const Bits := preload("res://props/plate_stack/build.gd")
const WALL := -0.1                      ## the face of the wall it hangs on
const N := 9                            ## ribs
const STEP := 0.07
const H := 0.7

## An old one with ribs, the thermostat at the top of its right side.
static func build(k: PropKit) -> void:
	k.stack(1)
	for i: int in [0, 1, 7, 8]:
		rib(k, Vector3(STEP * (i - (N - 1) * 0.5), 0, 0))
	# struck in the middle: the ribs there are bent in and one has come out of line
	Bits.worn(k, func(s: PropKit) -> void:
		for i in range(2, 7):
			rib(s, Vector3(STEP * (i - (N - 1) * 0.5), 0, 0))
		s.box(Vector3(0.56, 0.54, 0.02), Vector3(0, 0, 0), GAP), Bits.dents([[Vector3(0.04, 0.1, 0.04), 0.3, Vector3(0.03, -0.015, -0.09)], [Vector3(-0.1, 0.33, 0.03), 0.15, Vector3(0.015, -0.055, 0.0)]]), 0.05)
	k.main()
	for y: float in [0.26, -0.26]:
		k.rod(Vector3(-0.305, y, 0), Vector3(0.305, y, 0), 0.026, WHITE.darkened(0.25))
		k.cyl(0.03, 0.02, Vector3(-0.32, y, 0), BRASS, {"rot": Vector3(0, 0, 90), "metal": 0.5, "rough": 0.35})
	# valve and thermostat
	k.rod(Vector3(0.3, 0.26, 0), Vector3(0.36, 0.26, 0), 0.02, BRASS, {"metal": 0.5, "rough": 0.35})
	k.ball(0.027, Vector3(0.365, 0.26, 0), BRASS, {"metal": 0.5, "rough": 0.35})
	_thermostat(k, Vector3(0.365, 0.305, 0))
	k.wear()
	for c: Array in [[-4, -0.12, 0.2, -80, 60], [-4, 0.2, 0.07, -50, 30], [-3, -0.2, 0.11, -40, 75], [3, 0.1, 0.24, -75, 50], [3, -0.19, 0.08, -30, 60], [4, 0.0, 0.1, -60, 40]]:      # the enamel is off in flakes
		var line := []
		for i in 9:
			line.append([0.0268, c[1] + c[2] * (i / 8.0 - 0.5)])
		var ends := func(p: Vector2) -> Vector2:
			var t: float = sin(PI * clampf((p.y - c[1]) / c[2] + 0.5, 0.0, 1.0))
			return Vector2(-90.0 + c[3] * (0.15 + t * (0.7 + 0.3 * sin(p.y * 190.0))), -90.0 + c[4] * (0.15 + t * (0.7 + 0.3 * sin(p.y * 230.0 + 2.0))))
		Bits.sweep(k, Transform3D(Basis.IDENTITY, Vector3(STEP * c[0], 0, 0.042)), line, 0, 0, RUST, {"ends": ends, "rough": 1.0})
	for x: float in [-3.0, 3.0, 4.0]:
		Bits.blot(k, Transform3D(Basis.IDENTITY, Vector3(STEP * x, 0.3262, 0.012 * absf(x - 2.0))), Vector2(0.03, 0.055), RUST, int(x) + 4, {"ragged": 0.12, "rough": 1.0})
	k.mount()
	var steel := Color(0.4, 0.41, 0.43)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.06, 0.12, 0.014), Vector3(0.21 * s, 0.2, WALL + 0.008), steel, {"metal": 0.5})
		k.box(Vector3(0.03, 0.03, 0.1), Vector3(0.21 * s, 0.17, WALL + 0.05), steel, {"metal": 0.5})
		k.box(Vector3(0.06, 0.12, 0.014), Vector3(0.21 * s, -0.17, WALL + 0.008), steel, {"metal": 0.5})
	var way: Array[Vector3] = [Vector3(0.41, 0.26, 0), Vector3(0.44, 0.26, -0.03), Vector3(0.44, 0.24, -0.07), Vector3(0.44, -0.46, -0.07)]
	for i in 3:
		k.rod(way[i], way[i + 1], 0.013, COPPER, {"metal": 0.5, "rough": 0.35})
	k.cyl(0.024, 0.03, Vector3(0.405, 0.26, 0), BRASS, {"rot": Vector3(0, 0, 90), "metal": 0.5})
	for y: float in [0.0, -0.3]:
		k.box(Vector3(0.05, 0.026, 0.04), Vector3(0.44, y, WALL + 0.018), steel, {"metal": 0.5})
	k.solid_box(Vector3(0.63, H - 0.02, 0.14))
	k.solid_cyl(0.04, 0.13, Vector3(0.365, 0.31, 0))
	k.grip_a(Vector3(-0.32, 0.06, 0), Vector3(0, 0.6, 0.8), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.32, 0.06, 0), Vector3(0, 0.6, 0.8), Vector3(-1, 0, 0))

static func rib(k: PropKit, at: Vector3) -> void:
	for s: float in [1.0, -1.0]:
		k.cyl(0.026, H - 0.12, at + Vector3(0, 0, 0.042 * s), WHITE, {"rough": 0.4, "sides": 10})
		k.rod(at + Vector3(0, s * 0.295, -0.042), at + Vector3(0, s * 0.295, 0.042), 0.032, WHITE, {"rough": 0.4})
		for t: float in [1.0, -1.0]:
			k.ball(0.032, at + Vector3(0, 0.295 * t, 0.042 * s), WHITE, {"rough": 0.4})

static func _thermostat(k: PropKit, at: Vector3) -> void:
	k.cyl(0.035, 0.05, at, Color(0.98, 0.98, 0.97), {"top": 0.04})
	k.cyl(0.042, 0.022, at + Vector3(0, 0.033, 0), RED)
	k.cyl(0.036, 0.024, at + Vector3(0, 0.053, 0), Color(0.98, 0.98, 0.97), {"top": 0.03})

static func build_broken(k: PropKit) -> void:
	for p: Array in [[3, Vector3(-0.2, 0, 0.0), Vector3(-90, 12, 0)], [2, Vector3(0.05, 0, -0.03), Vector3(-90, -10, 0)], [1, Vector3(0.21, 0, 0.02), Vector3(-90, -26, 0)], [1, Vector3(0.36, 0, 0.0), Vector3(-90, 9, 90)], [1, Vector3(-0.02, 0.07, 0.12), Vector3(-90, 68, 6)]]:
		Bits.lump(k, p[1], p[2], func(s: PropKit) -> void:
			for i: int in p[0]:
				rib(s, Vector3(STEP * i, 0, 0))
			if p[0] > 1:
				for y: float in [0.26, -0.26]:
					s.rod(Vector3(-0.045, y, 0), Vector3(STEP * p[0] - 0.02, y, 0), 0.026, WHITE.darkened(0.25))
			else:
				Bits.bend(s, Bits.dents([[Vector3(0, 0.05, 0), 0.25, Vector3(0.0, 0, -0.05)]]), 0.08))
	Bits.lump(k, Vector3(0.42, 0, 0.31), Vector3(0, 25, 82), func(s: PropKit) -> void:
		_thermostat(s, Vector3(0, 0.045, 0))
		s.ball(0.027, Vector3.ZERO, BRASS, {"metal": 0.5, "rough": 0.35})
		s.rod(Vector3.ZERO, Vector3(-0.07, 0, 0), 0.02, BRASS, {"metal": 0.5, "rough": 0.35}))
	Bits.lump(k, Vector3(-0.45, 0, 0.1), Vector3(0, 10, 0), func(s: PropKit) -> void:
		Bits.cord(s, [Vector3(0, 0, 0.2), Vector3(0.01, 0, 0.0), Vector3(-0.01, 0, -0.16), Vector3(0.05, 0, -0.21)], 0.014, COPPER, {"metal": 0.5, "rough": 0.35}))
	for i in 4:
		Bits.lump(k, [Vector3(-0.34, 0, 0.33), Vector3(0.12, 0, 0.36), Vector3(0.28, 0, 0.35), Vector3(-0.08, 0, -0.38)][i], Vector3(0, 50 * i, 0), func(s: PropKit) -> void: Bits.blot(s, Transform3D.IDENTITY, Vector2(0.06, 0.04), RUST if i % 2 else WHITE, i, {"high": 0.006}))
