extends RefCounted
const BITE := 0.95
const SHOVE := 1.0
const MAT := Defs.Mat.METAL
const RED := Color(0.8, 0.1, 0.08)
const STEEL := Color(0.66, 0.68, 0.7)
const DARK := Color(0.09, 0.08, 0.08)
const CRUST := Color(0.5, 0.25, 0.08)
const CRUMB := Color(0.88, 0.62, 0.28)
const Bits := preload("res://props/plate_stack/build.gd")
const WALL := -0.1                    ## the face of the wall it stands against

## Two slices up out of the long slots, the lever at the +X end.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.cyl(0.022, 0.03, Vector3(0.16, -0.05, -0.045), STEEL, {"rot": Vector3(0, 0, 90), "rough": 0.755})
	var push := Bits.dents([[Vector3(-0.15, 0.06, 0.075), 0.1, Vector3(0.035, -0.04, -0.022)], [Vector3(0.1, 0.045, 0.1), 0.075, Vector3(0, -0.018, -0.03)], [Vector3(0.0, -0.05, 0.095), 0.07, Vector3(0, 0, -0.022)]])
	Bits.worn(k, _shell, push, 0.02)
	k.main()
	k.box(Vector3(0.31, 0.03, 0.2), Vector3(0, -0.105, 0), DARK, {"bevel": 0.01})
	for z: float in [-0.037, 0.037]:
		k.box(Vector3(0.21, 0.006, 0.046), Vector3(0, 0.073, z), DARK, {"bevel": 0.001})
		k.box(Vector3(0.2, 0.006, 0.012), Vector3(0, 0.0745, z + 0.016), Color(1.0, 0.35, 0.05), {"bevel": 0.001, "glow": 1.2})
		toast(k, Vector3(-0.015 if z < 0.0 else 0.015, 0.105 if z < 0.0 else 0.09, z), -6.0 if z < 0.0 else 4.0)
	k.box(Vector3(0.01, 0.1, 0.03), Vector3(0.155, -0.02, 0.03), DARK, {"bevel": 0.003})
	k.box(Vector3(0.045, 0.026, 0.06), Vector3(0.172, 0.025, 0.03), DARK, {"bevel": 0.008})
	k.wear()
	for i in 3:      # soot, thinner towards its edge
		Bits.blot(k, Transform3D(Basis(Vector3.RIGHT, PI * 0.5), push.call(Vector3(-0.055 + 0.01 * i, 0.012, 0.0958 + 0.0006 * i))), Vector2(0.13, 0.08) * (1.0 - 0.25 * i), DARK, 7 + i, {"high": 0.0006, "alpha": 0.45, "rough": 1.0})
	Bits.blot(k, Transform3D(Basis.IDENTITY, Vector3(-0.075, 0.0732, 0.0)), Vector2(0.075, 0.02), DARK.lightened(0.04), 2, {"high": 0.0008, "rough": 1.0})
	Bits.crack(k, [Vector3(0.11, 0.02, 0.0965), Vector3(0.085, -0.005, 0.096), Vector3(0.09, -0.022, 0.096), Vector3(0.06, -0.034, 0.096)].map(push), Vector3.BACK, 0.013, DARK)
	k.mount()
	k.rod(Vector3(0.1, -0.04, WALL + 0.02), Vector3(0.22, -0.05, WALL + 0.02), 0.012, DARK, {"rough": 0.755})
	k.rod(Vector3(0.22, -0.05, WALL + 0.02), Vector3(0.29, -0.18, WALL + 0.04), 0.012, DARK, {"rough": 0.755})
	k.box(Vector3(0.14, 0.14, 0.014), Vector3(0.29, -0.20, WALL + 0.007), Color(0.35, 0.36, 0.38), {"bevel": 0.004})
	k.box(Vector3(0.11, 0.11, 0.024), Vector3(0.29, -0.20, WALL + 0.012), Color(0.86, 0.86, 0.84), {"bevel": 0.006})
	k.box(Vector3(0.05, 0.05, 0.05), Vector3(0.29, -0.20, WALL + 0.045), DARK, {"bevel": 0.012})
	# the shelf it stands on
	k.box(Vector3(0.42, 0.026, 0.27), Vector3(0, -0.133, WALL + 0.135), Color(0.72, 0.53, 0.32), {"bevel": 0.005})
	for x: float in [-0.14, 0.14]:
		k.box(Vector3(0.026, 0.13, 0.012), Vector3(x, -0.205, WALL + 0.006), STEEL, {"rough": 0.45})
		k.rod(Vector3(x, -0.26, WALL + 0.012), Vector3(x, -0.144, WALL + 0.2), 0.01, STEEL, {"rough": 0.755})
	k.solid_box(Vector3(0.31, 0.19, 0.2), Vector3(0, -0.025, 0))
	k.solid_box(Vector3(0.14, 0.11, 0.11), Vector3(0, 0.11, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	k.grip_a(Vector3(-0.15, -0.03, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func toast(k: PropKit, at: Vector3, lean: float) -> void:
	var b := Basis.from_euler(Vector3(0, 0, deg_to_rad(lean)))
	k.box(Vector3(0.12, 0.12, 0.026), at, CRUST, {"rot": Vector3(0, 0, lean), "bevel": 0.006})
	k.box(Vector3(0.096, 0.108, 0.032), at, CRUMB, {"rot": Vector3(0, 0, lean), "bevel": 0.006})
	for s: float in [1.0, -1.0]:
		k.cyl(0.032, 0.026, at + b * Vector3(0.033 * s, 0.046, 0), CRUST, {"rot": Vector3(90, 0, 0), "sides": 16, "rough": 0.755})
		k.cyl(0.022, 0.032, at + b * Vector3(0.03 * s, 0.045, 0), CRUMB, {"rot": Vector3(90, 0, 0), "sides": 16, "rough": 0.755})

## The red of it, the ends and the plate the slots are in.
static func _shell(k: PropKit) -> void:
	k.box(Vector3(0.3, 0.13, 0.19), Vector3(0, -0.035, 0), RED, {"bevel": 0.012, "rough": 0.3})
	k.box(Vector3(0.3, 0.04, 0.1), Vector3(0, 0.045, 0), RED, {"bevel": 0.004, "rough": 0.3})
	for z: float in [-0.05, 0.05]:
		k.cyl(0.045, 0.3, Vector3(0, 0.02, z), RED, {"rot": Vector3(0, 0, 90), "rough": 0.305, "sides": 24})
	for x: float in [-0.151, 0.151]:
		k.box(Vector3(0.012, 0.12, 0.15), Vector3(x, -0.025, 0), STEEL, {"bevel": 0.004, "rough": 0.3})
	k.box(Vector3(0.24, 0.014, 0.15), Vector3(0, 0.066, 0), STEEL, {"bevel": 0.005, "rough": 0.3})
	for z: float in [-0.095, 0.095]:
		k.box(Vector3(0.2, 0.024, 0.008), Vector3(0, -0.05, z), STEEL, {"bevel": 0.003, "rough": 0.3})

static func build_broken(k: PropKit) -> void:
	Bits.lump(k, Vector3(0.0, 0, 0.0), Vector3(-12, 14, 5), func(s: PropKit) -> void:      # the top with both slots, one side still on it
		s.box(Vector3(0.26, 0.014, 0.15), Vector3(0, 0.066, 0), STEEL, {"bevel": 0.005, "rough": 0.3})
		for z: float in [-0.037, 0.037]:
			s.box(Vector3(0.21, 0.006, 0.046), Vector3(0, 0.073, z), DARK, {"bevel": 0.001})
			s.box(Vector3(0.2, 0.006, 0.012), Vector3(0, 0.0745, z + 0.016), Color(1.0, 0.35, 0.05), {"bevel": 0.001, "glow": 1.2})
		s.cyl(0.03, 0.28, Vector3(0, 0.04, -0.075), RED, {"rot": Vector3(0, 0, 90), "rough": 0.455, "sides": 20})
		s.box(Vector3(0.28, 0.07, 0.012), Vector3(0, 0.005, -0.1), RED, {"rough": 0.45})
		Bits.bend(s, Bits.dents([[Vector3(0.13, 0.06, 0.07), 0.1, Vector3(0, -0.035, 0)]]), 0.03))
	Bits.lump(k, Vector3(0.02, 0, 0.17), Vector3(-80, -8, 0), func(s: PropKit) -> void:
		s.box(Vector3(0.28, 0.12, 0.012), Vector3.ZERO, RED, {"rough": 0.45})
		s.cyl(0.022, 0.28, Vector3(0, 0.055, -0.012), RED, {"rot": Vector3(0, 0, 90), "rough": 0.455, "sides": 16})
		s.box(Vector3(0.19, 0.024, 0.01), Vector3(0, -0.02, 0.006), STEEL, {"bevel": 0.003, "rough": 0.3})
		Bits.bend(s, Bits.dents([[Vector3(-0.09, 0.03, 0), 0.09, Vector3(0, 0, -0.03)]]), 0.03))
	Bits.lump(k, Vector3(0.24, 0, 0.0), Vector3(0, -20, 78), func(s: PropKit) -> void:      # the end with the lever
		s.box(Vector3(0.02, 0.13, 0.17), Vector3.ZERO, RED, {"rough": 0.45})
		s.box(Vector3(0.012, 0.11, 0.14), Vector3(0.008, 0, 0), STEEL, {"rough": 0.3})
		s.box(Vector3(0.01, 0.09, 0.03), Vector3(0.014, 0, 0.02), DARK, {"bevel": 0.003})
		s.box(Vector3(0.045, 0.026, 0.06), Vector3(0.03, 0.025, 0.02), DARK, {"bevel": 0.008}))
	Bits.lump(k, Vector3(-0.2, 0, 0.1), Vector3(-90, 28, 0), toast.bind(Vector3.ZERO, 0.0))
	Bits.lump(k, Vector3(0.2, 0, 0.16), Vector3(-72, -24, 0), toast.bind(Vector3.ZERO, 0.0))
	Bits.lump(k, Vector3(-0.22, 0, -0.07), Vector3(0, 60, 0), func(s: PropKit) -> void: s.box(Vector3(0.16, 0.02, 0.09), Vector3.ZERO, DARK, {"bevel": 0.006}))
	for i in 5:
		k.piece(Vector3(0.02, 0.014, 0.018), Vector3(-0.12 + 0.07 * i, 0.007, 0.26 - 0.02 * (i % 3)), CRUST if i % 2 else CRUMB, {"rot": Vector3(0, 40 * i, 0)})
