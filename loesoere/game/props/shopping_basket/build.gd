extends RefCounted
const BITE := 0.35
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const Cone := preload("res://props/traffic_cone/build.gd")
const RED := Color(0.86, 0.08, 0.1)
const BLACK := Color(0.09, 0.09, 0.1)
const PALE := Color(1.0, 0.62, 0.6)    ## where the red plastic has broken
const PAPER := Color(0.97, 0.96, 0.92)
const TOP := Vector2(0.23, 0.16)       ## half its length and width at the rim, and at the floor
const LOW := Vector2(0.185, 0.12)
const RIM_Y := 0.05
const FLOOR_Y := -0.2

## Slotted walls that lean out, two black bails. They stand apart, so there is room for a head between them.
static func build(k: PropKit) -> void:
	k.box(Vector3(LOW.x * 2, 0.014, LOW.y * 2), Vector3(0, FLOOR_Y, 0), RED.darkened(0.35))
	k.stack(1)                         # is always there
	long_wall(k, -1.0)
	k.stack(2)                         # only until one blow is left: then the broken one of wear()
	long_wall(k, 1.0)
	k.main()
	for s: float in [1.0, -1.0]:
		short_wall(k, s)
		bail(k, s)
	milk(k)
	for i in 4:
		fruit(k, i)
	packet(k)
	k.wear()
	long_wall(k, 1.0, true)
	# deep enough to sit on a head with its floor on the crown (HOOD), the bails down on each side of the neck
	k.solid_box(Vector3(0.44, 0.275, 0.31), Vector3(0, -0.07, 0))
	k.center_of_mass(Vector3(0, -0.1, 0))
	# aslant over the bail: so it hangs level under his hand
	k.grip_a(Vector3(0, 0.175, 0.095), Vector3(1, 1.3, 0), Vector3(0, 0, -1))

static func long_wall(k: PropKit, s: float, broken := false) -> void:
	for i in 9:
		var x := (i - 4) / 4.0
		var a := Vector3(x * TOP.x * 0.97, RIM_Y, TOP.y * s)
		var b := Vector3(x * LOW.x * 0.97, FLOOR_Y, LOW.y * s)
		if broken and i in [4, 5, 6]:         # snapped: a stump below, pale where it broke
			var end := b.lerp(a, [0.42, 0.22, 0.34][i - 4]) + Vector3(0, 0, 0.012 * (i - 4) * s)
			slat(k, end, b, Vector3(0.028, 0, 0.01))
			k.box(Vector3(0.03, 0.014, 0.012), end, PALE, {"rot": Vector3(0, 0, 24 - 40 * (i % 2)), "bevel": 0.002})
			continue
		slat(k, a, b, Vector3(0.028, 0, 0.01))
	k.box(Vector3(LOW.x * 2 + 0.05, 0.045, 0.014), Vector3(0, FLOOR_Y + 0.025, (LOW.y + 0.005) * s), RED)
	if broken:                                # the rim in two, the one half bent out with a slat still on it
		k.box(Vector3(0.24, 0.034, 0.03), Vector3(-0.13, RIM_Y, TOP.y * s), RED, {"bevel": 0.01})
		k.box(Vector3(0.012, 0.03, 0.026), Vector3(-0.008, RIM_Y, TOP.y * s), PALE, {"rot": Vector3(0, 0, 14), "bevel": 0.002})
		k.box(Vector3(0.2, 0.034, 0.03), Vector3(0.175, RIM_Y - 0.035, (TOP.y + 0.045) * s), RED, {"rot": Vector3(0, 28 * s, 20), "bevel": 0.01})
		k.box(Vector3(0.012, 0.03, 0.026), Vector3(0.083, RIM_Y - 0.071, (TOP.y + 0.093) * s), PALE, {"rot": Vector3(0, 28 * s, 34), "bevel": 0.002})
		k.box(Vector3(0.17, 0.07, 0.014), Vector3(-0.07, -0.075, (TOP.y + 0.002) * s), PAPER, {"rot": Vector3(11 * s, 0, -32)})
		return
	k.box(Vector3(TOP.x * 2 + 0.045, 0.034, 0.03), Vector3(0, RIM_Y, TOP.y * s), RED, {"bevel": 0.01})
	k.box(Vector3(0.17, 0.07, 0.014), Vector3(0, -0.05, (TOP.y - 0.008) * s), PAPER, {"rot": Vector3(11 * s, 0, 0)})

static func short_wall(k: PropKit, s: float) -> void:
	for i in 6:
		var z := (i - 2.5) / 2.5
		slat(k, Vector3(TOP.x * s, RIM_Y, z * TOP.y * 0.95), Vector3(LOW.x * s, FLOOR_Y, z * LOW.y * 0.95), Vector3(0.01, 0, 0.03))
	k.box(Vector3(0.03, 0.034, TOP.y * 2 + 0.03), Vector3(TOP.x * s, RIM_Y, 0), RED, {"bevel": 0.01})
	k.box(Vector3(0.014, 0.045, LOW.y * 2 + 0.03), Vector3((LOW.x + 0.005) * s, FLOOR_Y + 0.025, 0), RED)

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

static func milk(k: PropKit) -> void:
	k.box(Vector3(0.085, 0.2, 0.085), Vector3(-0.12, -0.06, -0.05), Color(0.95, 0.96, 0.97), {"rot": Vector3(0, 14, 7)})
	k.box(Vector3(0.088, 0.05, 0.088), Vector3(-0.118, -0.05, -0.05), Color(0.15, 0.55, 0.25), {"rot": Vector3(0, 14, 7)})

static func fruit(k: PropKit, i: int) -> void:
	k.ball(0.044, Vector3([0.02, 0.1, 0.05, 0.13][i], -0.08 + 0.02 * (i % 2), [0.06, 0.05, -0.02, -0.05][i]), [Color(1.0, 0.55, 0.05), Color(0.45, 0.75, 0.15)][i % 2])

static func packet(k: PropKit) -> void:
	k.box(Vector3(0.13, 0.15, 0.05), Vector3(-0.08, -0.08, 0.06), Color(0.98, 0.8, 0.15), {"rot": Vector3(-8, 8, 0)})
	k.box(Vector3(0.07, 0.05, 0.055), Vector3(-0.08, -0.06, 0.06), Color(0.2, 0.45, 0.8), {"rot": Vector3(-8, 8, 0)})

static func build_broken(k: PropKit) -> void:
	var f := -0.207
	for s: float in [1.0, -1.0]:              # the walls laid down outwards, slats and all
		Cone.chunk(k, Vector3(0.05 * s, f, 0.27 * s), Vector3(76 * s, 7, 0), long_wall.bind(s, s > 0.0))
		Cone.chunk(k, Vector3(0.33 * s, f, -0.05 * s), Vector3(0, 12, -74 * s), short_wall.bind(s))
	Cone.chunk(k, Vector3(-0.03, f, 0.0), Vector3(0, -12, 0), func(o: PropKit) -> void: o.box(Vector3(LOW.x * 2, 0.014, LOW.y * 2), Vector3.ZERO, RED.darkened(0.35)))
	Cone.chunk(k, Vector3(0.12, f + 0.02, -0.12), Vector3(80, 30, 0), bail.bind(1.0))
	Cone.chunk(k, Vector3(-0.3, f, 0.2), Vector3(84, -50, 0), bail.bind(-1.0))
	Cone.chunk(k, Vector3(-0.08, f + 0.015, -0.03), Vector3(0, 30, 83), milk)
	Cone.chunk(k, Vector3(0.1, f + 0.015, 0.07), Vector3(-80, 20, 0), packet)
	for i in 4:
		Cone.chunk(k, [Vector3(0.05, f, 0.17), Vector3(0.24, f, 0.17), Vector3(-0.19, f, 0.1), Vector3(0.21, f, -0.02)][i], Vector3.ZERO, fruit.bind(i))
