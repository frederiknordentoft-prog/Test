extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.PLASTIC
const WHITE := Color(0.96, 0.96, 0.94)
const RUBBER := Color(0.06, 0.06, 0.07)
const CONE := Color(0.2, 0.2, 0.22)
const STEEL := Color(0.72, 0.74, 0.77)
const SPRING := Color(0.95, 0.45, 0.08)
const RED := Color(0.85, 0.08, 0.05)
const WALL := -0.16                     ## the face it is set in
const FLAT := Vector3(90, 0, 0)

## The round kind that sits in a ceiling: white rim, open cone, a can behind and three
## spring clips. Its face is +Z.
static func build(k: PropKit) -> void:
	k.cyl(0.108, 0.075, Vector3(0, 0, -0.1), Color(0.62, 0.64, 0.67), {"rot": FLAT, "metal": 0.4, "rough": 0.45})
	k.cyl(0.075, 0.025, Vector3(0, 0, -0.146), RUBBER, {"rot": FLAT})
	k.ring(0.142, 0.036, Vector3(0, 0, -0.03), WHITE.darkened(0.15), {"rot": FLAT})
	k.cyl(0.118, 0.012, Vector3(0, 0, -0.06), WHITE.darkened(0.3), {"rot": FLAT})
	k.ring(0.165, 0.046, Vector3(0, 0, -0.004), WHITE, {"rot": FLAT, "rough": 0.4})
	k.ring(0.128, 0.03, Vector3(0, 0, 0.0), RUBBER, {"rot": FLAT, "rough": 0.5})
	_funnel(k, 0.104, 0.036, 0.004, -0.05, CONE)
	k.ring(0.105, 0.009, Vector3(0, 0, 0.004), STEEL.darkened(0.25), {"rot": FLAT})
	k.ball(0.042, Vector3(0, 0, -0.045), STEEL.darkened(0.1), {"squash": Vector3(1, 1, 0.75), "metal": 0.3, "rough": 0.35})
	for i in 6:      # its screws
		k.cyl(0.0105, 0.01, Vector3(0.144, 0, 0.019).rotated(Vector3.BACK, TAU * (i + 0.5) / 6.0), STEEL.darkened(0.45), {"rot": FLAT, "sides": 8})
	for i in 3:
		var a := TAU * i / 3.0
		var d := Vector3(sin(a), cos(a), 0)
		k.box(Vector3(0.036, 0.06, 0.02), d * 0.135 + Vector3(0, 0, -0.06), SPRING, {"rot": Vector3(0, 0, -rad_to_deg(a))})
		k.box(Vector3(0.036, 0.02, 0.05), d * 0.112 + Vector3(0, 0, -0.085), SPRING, {"rot": Vector3(0, 0, -rad_to_deg(a))})
	# its two wires
	for s: float in [1.0, -1.0]:
		var c := RED if s > 0.0 else RUBBER
		var way: Array[Vector3] = [Vector3(0.07, 0.04 + 0.025 * s, -0.11), Vector3(0.17, 0.03 + 0.03 * s, -0.115), Vector3(0.215, -0.03 + 0.045 * s, -0.09), Vector3(0.205 + 0.03 * s, -0.12 + 0.03 * s, -0.06)]
		for i in 3:
			k.rod(way[i], way[i + 1], 0.01, c)
			k.ball(0.01, way[i + 1], c)
		k.rod(way[3], way[3] + Vector3(0.006 * s, -0.03, 0.01), 0.007, Color(0.9, 0.55, 0.25), {"metal": 0.4})
	k.wear()
	k.box(Vector3(0.11, 0.022, 0.016), Vector3(-0.045, 0.04, -0.008), RUBBER, {"rot": Vector3(0, 0, -40)})
	k.box(Vector3(0.05, 0.028, 0.05), Vector3(0.109, 0.092, -0.002), RUBBER, {"rot": Vector3(0, 0, 48)})
	k.box(Vector3(0.05, 0.018, 0.05), Vector3(-0.133, -0.05, -0.002), RUBBER, {"rot": Vector3(0, 0, 32)})
	k.box(Vector3(0.085, 0.05, 0.006), Vector3(0.05, -0.045, 0.004), CONE.lightened(0.45), {"rot": Vector3(20, 0, 42)})
	k.box(Vector3(0.05, 0.04, 0.006), Vector3(-0.055, -0.03, 0.0), CONE.lightened(0.45), {"rot": Vector3(-20, 10, 70)})
	k.mount()
	# a square of the ceiling with the hole it sat in
	k.box(Vector3(0.42, 0.42, 0.016), Vector3(0, 0, WALL + 0.009), Color(0.98, 0.97, 0.93), {"bevel": 0.006})
	k.ring(0.136, 0.022, Vector3(0, 0, WALL + 0.018), STEEL, {"rot": FLAT, "metal": 0.5})
	k.cyl(0.12, 0.012, Vector3(0, 0, WALL + 0.014), RUBBER, {"rot": FLAT})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, 0.03, 0.05), Vector3(0.15 * s, 0.05, WALL + 0.04), SPRING)
		k.rod(Vector3(0.02 * s, -0.02, WALL + 0.02), Vector3(0.035 * s, -0.1, WALL + 0.045), 0.01, RED if s > 0.0 else RUBBER.lightened(0.5))
	k.solid_cyl(0.163, 0.04, Vector3(0, 0, -0.012), FLAT)
	k.solid_cyl(0.11, 0.125, Vector3(0, 0, -0.09), FLAT)
	k.center_of_mass(Vector3(0, 0, -0.04))
	k.grip_a(Vector3(0, -0.13, -0.04), Vector3(0, 1, 0), Vector3(1, 0, 0))

## Open to +Z: from `wide` at z0 in to `narrow` at z1.
static func _funnel(k: PropKit, wide: float, narrow: float, z0: float, z1: float, color: Color) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 24:
		var a := Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 24.0)
		var b := Vector3.RIGHT.rotated(Vector3.BACK, TAU * (i + 1) / 24.0)
		PropKit._quad(st, [a * wide + Vector3.BACK * z0, b * wide + Vector3.BACK * z0, b * narrow + Vector3.BACK * z1, a * narrow + Vector3.BACK * z1], (Vector3.BACK * (wide - narrow) - (a + b).normalized() * (z0 - z1)).normalized())
	k._put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.8})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.13, 0.036, 0.024), Vector3(sin(a) * 0.17, 0.0, cos(a) * 0.17), WHITE, {"rot": Vector3(-20, rad_to_deg(a), 6)})
	for i in 5:
		var a := TAU * i / 5.0 + 0.4
		k.piece(Vector3(0.075, 0.075, 0.01), Vector3(sin(a) * 0.075, 0.02, cos(a) * 0.075), [CONE, RUBBER][i % 2], {"rot": Vector3(-65, rad_to_deg(a), 20)})
	k.piece(Vector3(0.06, 0.03, 0.06), Vector3(0.0, 0.06, 0.02), STEEL, {"rot": Vector3(0, 20, 0), "metal": 0.7, "rough": 0.25})
	for i in 2:
		k.piece(Vector3(0.036, 0.02, 0.07), Vector3(0.24 - 0.46 * i, 0, -0.13), SPRING, {"rot": Vector3(0, 40 * i + 20, 0)})
	k.piece(Vector3(0.02, 0.02, 0.17), Vector3(0.1, 0.04, -0.2), RED, {"rot": Vector3(0, 60, 0)})
