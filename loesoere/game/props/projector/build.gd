extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"plastic_shell"]
const SHELL := Color(0.76, 0.76, 0.74)
const DARK := Color(0.07, 0.07, 0.08)
const GREY := Color(0.4, 0.42, 0.45)
const LIGHT := Color(0.75, 0.92, 1.0)
const WALL := -0.2                     ## the face of the wall it is screwed to
const EYE := Vector3(0.085, 0.0, 0.0)  ## the lens sits to one side, as they do

## The lens to +Z, and lit: that is what blinds.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.4, 0.12, 0.28), Vector3(0, 0, -0.02), SHELL, {"bevel": 0.026, "rough": 0.35})
	k.box(Vector3(0.38, 0.02, 0.26), Vector3(0, -0.062, -0.02), DARK, {"bevel": 0.006})
	var ahead := {"rot": Vector3(90, 0, 0), "rough": 0.6}
	k.box(Vector3(0.16, 0.11, 0.03), EYE + Vector3(0, 0.0, 0.118), DARK, {"bevel": 0.012})
	k.cyl(0.05, 0.05, EYE + Vector3(0, 0, 0.145), DARK, ahead.merged({"top": 0.056}))
	k.ring(0.06, 0.016, EYE + Vector3(0, 0, 0.17), GREY, ahead.merged({"metal": 0.5}))
	k.ball(0.044, EYE + Vector3(0, 0, 0.16), LIGHT, {"squash": Vector3(1, 1, 0.5), "rough": 0.05, "glow": 1.6})
	for i in 3:
		beam(k, 0.13 * (i + 1), 0.2 - 0.04 * i)
	for i in 4:
		k.box(Vector3(0.14, 0.012, 0.012), Vector3(-0.105, 0.028 - 0.022 * i, 0.119), DARK, {"bevel": 0.002})
	# on top: the wheels that make it sharp, a cross of keys, the slots the heat goes out of
	k.box(Vector3(0.1, 0.012, 0.075), Vector3(0.085, 0.058, 0.07), DARK, {"bevel": 0.004})
	for x: float in [0.06, 0.11]:
		k.cyl(0.024, 0.03, Vector3(x, 0.06, 0.07), GREY, {"rot": Vector3(0, 0, 90), "rough": 0.5})
	for d: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		k.box(Vector3(0.022, 0.012, 0.022), Vector3(-0.11, 0.061, 0.05) + d * 0.028, GREY, {"bevel": 0.003})
	k.box(Vector3(0.022, 0.012, 0.022), Vector3(-0.11, 0.061, 0.05), Color(0.9, 0.12, 0.08), {"bevel": 0.003, "glow": 0.5})
	for i in 8:
		k.box(Vector3(0.016, 0.006, 0.1), Vector3(-0.105 + 0.03 * i, 0.06, -0.085), DARK, {"bevel": 0.002})
	# a handle along the side
	k.rod(Vector3(-0.245, 0.0, -0.11), Vector3(-0.245, 0.0, 0.05), 0.016, GREY, {"rough": 0.6})
	for z: float in [-0.11, 0.05]:
		k.rod(Vector3(-0.19, 0.0, z), Vector3(-0.245, 0.0, z), 0.016, GREY, {"rough": 0.6})
	k.wear()
	k.box(Vector3(0.16, 0.012, 0.018), Vector3(-0.02, 0.063, 0.02), DARK, {"rot": Vector3(0, 40, 0)})
	k.box(Vector3(0.11, 0.012, 0.016), Vector3(0.0, 0.063, 0.04), DARK, {"rot": Vector3(0, -25, 0)})
	k.box(Vector3(0.09, 0.05, 0.08), Vector3(-0.16, 0.045, -0.13), DARK, {"rot": Vector3(10, 32, 12)})
	k.box(Vector3(0.085, 0.01, 0.008), EYE + Vector3(0, 0.0, 0.186), DARK, {"rot": Vector3(0, 0, 40)})
	k.mount()
	k.box(Vector3(0.2, 0.2, 0.02), Vector3(0, 0.1, WALL + 0.01), GREY, {"bevel": 0.006, "metal": 0.4})
	for s: float in [1.0, -1.0]:
		for y: float in [0.03, 0.17]:
			k.cyl(0.012, 0.012, Vector3(0.075 * s, y, WALL + 0.022), DARK, {"rot": Vector3(90, 0, 0), "rough": 0.6})
	k.rod(Vector3(0, 0.14, WALL + 0.01), Vector3(0, 0.14, -0.02), 0.022, GREY, {"metal": 0.4, "rough": 0.5})
	k.rod(Vector3(0, 0.15, -0.02), Vector3(0, 0.075, -0.02), 0.022, GREY, {"metal": 0.4, "rough": 0.5})
	k.box(Vector3(0.16, 0.016, 0.1), Vector3(0, 0.074, -0.02), GREY, {"bevel": 0.004, "metal": 0.4})
	k.solid_box(Vector3(0.4, 0.13, 0.28), Vector3(0, 0, -0.02))
	k.solid_cyl(0.058, 0.08, EYE + Vector3(0, 0, 0.14), Vector3(90, 0, 0))
	k.solid_box(Vector3(0.05, 0.035, 0.19), Vector3(-0.23, 0, -0.03))
	k.grip_a(Vector3(-0.245, 0.0, -0.03), Vector3(0, 0, 1), Vector3(-1, 0, 0))

## Open at both ends, so it has no lid of light: three in each other, and it thins out ahead.
static func beam(k: PropKit, long: float, alpha: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 20:
		var a := Vector3.UP.rotated(Vector3.BACK, TAU * i / 20.0)
		var b := Vector3.UP.rotated(Vector3.BACK, TAU * (i + 1) / 20.0)
		var far := 0.036 + long * 0.22
		PropKit._quad(st, [a * 0.036, b * 0.036, b * far + Vector3.BACK * long, a * far + Vector3.BACK * long], (a + b).normalized())
	k._put(st.commit(), Transform3D(Basis.IDENTITY, EYE + Vector3(0, 0, 0.175)), LIGHT, {"alpha": alpha, "glow": 0.6})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.02, 0.25), Vector3(-0.1, 0.05, -0.02), SHELL, {"rot": Vector3(6, 12, 8)})
	k.piece(Vector3(0.16, 0.02, 0.22), Vector3(0.12, 0.04, -0.03), SHELL, {"rot": Vector3(0, -15, -10)})
	k.piece(Vector3(0.18, 0.1, 0.02), Vector3(-0.09, -0.02, 0.12), SHELL, {"rot": Vector3(0, 8, 0)})
	k.piece(Vector3(0.3, 0.015, 0.2), Vector3(0, -0.05, -0.02), Color(0.08, 0.35, 0.16), {"rot": Vector3(0, 7, 0)})
	k.piece(Vector3(0.11, 0.11, 0.09), Vector3(0.1, 0.0, 0.2), DARK, {"rot": Vector3(20, 15, 0)})
	k.piece(Vector3(0.07, 0.07, 0.025), Vector3(0.1, 0.02, 0.27), LIGHT, {"rot": Vector3(-20, 0, 30), "glow": 0.8, "rough": 0.05})
	k.piece(Vector3(0.1, 0.05, 0.09), Vector3(-0.02, 0.0, -0.03), GREY, {"rot": Vector3(0, 35, 0)})
