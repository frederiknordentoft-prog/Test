extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.PLASTIC
const RED := Color(0.86, 0.08, 0.1)
const BLACK := Color(0.09, 0.09, 0.1)
const TOP := Vector2(0.23, 0.16)       ## half its length and width at the rim, and at the floor
const LOW := Vector2(0.185, 0.12)
const RIM_Y := 0.05
const FLOOR_Y := -0.2

## Slotted walls that lean out, two black bails. They stand apart, so there is room for a head between them.
static func build(k: PropKit) -> void:
	k.box(Vector3(LOW.x * 2, 0.014, LOW.y * 2), Vector3(0, FLOOR_Y, 0), RED.darkened(0.35))
	for s: float in [1.0, -1.0]:
		for i in 9:
			var x := (i - 4) / 4.0
			slat(k, Vector3(x * TOP.x * 0.97, RIM_Y, TOP.y * s), Vector3(x * LOW.x * 0.97, FLOOR_Y, LOW.y * s), Vector3(0.028, 0, 0.01))
		for i in 6:
			var z := (i - 2.5) / 2.5
			slat(k, Vector3(TOP.x * s, RIM_Y, z * TOP.y * 0.95), Vector3(LOW.x * s, FLOOR_Y, z * LOW.y * 0.95), Vector3(0.01, 0, 0.03))
		k.box(Vector3(TOP.x * 2 + 0.045, 0.034, 0.03), Vector3(0, RIM_Y, TOP.y * s), RED, {"bevel": 0.01})
		k.box(Vector3(0.03, 0.034, TOP.y * 2 + 0.03), Vector3(TOP.x * s, RIM_Y, 0), RED, {"bevel": 0.01})
		k.box(Vector3(LOW.x * 2 + 0.05, 0.045, 0.014), Vector3(0, FLOOR_Y + 0.025, (LOW.y + 0.005) * s), RED)
		k.box(Vector3(0.014, 0.045, LOW.y * 2 + 0.03), Vector3((LOW.x + 0.005) * s, FLOOR_Y + 0.025, 0), RED)
		k.box(Vector3(0.17, 0.07, 0.014), Vector3(0, -0.05, (TOP.y - 0.008) * s), Color(0.97, 0.96, 0.92), {"rot": Vector3(11 * s, 0, 0)})
		bail(k, s)
	goods(k)
	k.wear()
	k.box(Vector3(0.05, 0.12, 0.016), Vector3(0.13, -0.05, 0.15), Color(0.2, 0.03, 0.03), {"rot": Vector3(11, 0, 24)})
	k.box(Vector3(0.035, 0.04, 0.036), Vector3(-0.12, RIM_Y, 0.16), Color(0.3, 0.03, 0.04), {"rot": Vector3(0, 12, 14)})
	k.box(Vector3(0.036, 0.04, 0.035), Vector3(-0.23, RIM_Y, -0.06), Color(0.3, 0.03, 0.04), {"rot": Vector3(12, 14, 0)})
	k.box(Vector3(0.15, 0.02, 0.02), Vector3(-0.175, RIM_Y + 0.022, 0.165), RED.lightened(0.2), {"rot": Vector3(0, -8, 12)})      # the rim, sprung up
	k.box(Vector3(0.03, 0.16, 0.014), Vector3(0.05, -0.05, 0.157), Color(0.3, 0.03, 0.04), {"rot": Vector3(11, 0, -20)})
	# deep enough to sit on a head with its floor on the crown (HOOD), the bails down on each side of the neck
	k.solid_box(Vector3(0.44, 0.275, 0.31), Vector3(0, -0.07, 0))
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(Vector3(0, 0.175, 0.095), Vector3(1, 0, 0), Vector3(0, 0, -1))

static func slat(k: PropKit, a: Vector3, b: Vector3, thick: Vector3) -> void:
	var lean := Vector3(rad_to_deg(atan2(a.z - b.z, a.y - b.y)), 0, -rad_to_deg(atan2(a.x - b.x, a.y - b.y)))
	k.box(Vector3(thick.x, a.distance_to(b), thick.z), (a + b) * 0.5, RED.darkened(0.08), {"rot": lean, "bevel": 0.002})

static func bail(k: PropKit, s: float) -> void:
	var foot := Vector3(0.235, RIM_Y, 0.03 * s)
	var knee := Vector3(0.17, 0.165, 0.09 * s)
	var top := Vector3(0.1, 0.175, 0.095 * s)
	for m: Vector3 in [Vector3.ONE, Vector3(-1, 1, 1)]:
		k.rod(foot * m, knee * m, 0.011, BLACK)
		k.ball(0.012, knee * m, BLACK)
		k.rod(knee * m, top * m, 0.011, BLACK)
	k.rod(top, top * Vector3(-1, 1, 1), 0.018, BLACK)

static func goods(k: PropKit) -> void:
	k.box(Vector3(0.085, 0.2, 0.085), Vector3(-0.12, -0.06, -0.05), Color(0.95, 0.96, 0.97), {"rot": Vector3(0, 14, 7)})            # milk
	k.box(Vector3(0.088, 0.05, 0.088), Vector3(-0.118, -0.05, -0.05), Color(0.15, 0.55, 0.25), {"rot": Vector3(0, 14, 7)})
	for i in 4:
		k.ball(0.044, Vector3([0.02, 0.1, 0.05, 0.13][i], -0.08 + 0.02 * (i % 2), [0.06, 0.05, -0.02, -0.05][i]), [Color(1.0, 0.55, 0.05), Color(0.45, 0.75, 0.15)][i % 2])
	k.box(Vector3(0.13, 0.15, 0.05), Vector3(-0.08, -0.08, 0.06), Color(0.98, 0.8, 0.15), {"rot": Vector3(-8, 8, 0)})                  # a packet
	k.box(Vector3(0.07, 0.05, 0.055), Vector3(-0.08, -0.06, 0.06), Color(0.2, 0.45, 0.8), {"rot": Vector3(-8, 8, 0)})

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.44, 0.09, 0.014), Vector3(0, -0.02, 0.17 * s), RED, {"rot": Vector3(20 * s, 6, 10)})
		k.piece(Vector3(0.014, 0.18, 0.28), Vector3(0.25 * s, -0.08, 0), RED, {"rot": Vector3(0, 10, -22 * s)})
		k.piece(Vector3(0.3, 0.024, 0.024), Vector3(0.03 * s, 0.17, 0.09 * s), BLACK, {"rot": Vector3(0, 14 * s, 0)})
	k.piece(Vector3(0.36, 0.014, 0.23), Vector3(0, -0.18, 0), RED.darkened(0.35))
	k.piece(Vector3(0.085, 0.2, 0.085), Vector3(-0.12, -0.03, -0.03), Color(0.95, 0.96, 0.97), {"rot": Vector3(0, 14, 70)})
	k.piece(Vector3(0.08, 0.08, 0.08), Vector3(0.05, -0.05, 0.05), Color(1.0, 0.55, 0.05), {"rot": Vector3(30, 30, 0)})
	k.piece(Vector3(0.08, 0.08, 0.08), Vector3(0.13, -0.05, -0.04), Color(0.45, 0.75, 0.15), {"rot": Vector3(10, 50, 0)})
