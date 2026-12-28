extends RefCounted
const BITE := 1.3
const WINDS := true
const MAT := Defs.Mat.METAL
const STEEL := Color(0.36, 0.38, 0.42)
const PALE := Color(0.62, 0.64, 0.68)
const HOOK := Color(0.9, 0.3, 0.04)
const O := {"metal": 0.25, "rough": 0.35}
const Bits := preload("res://props/paint_bucket/build.gd")
const RUST := Color(0.5, 0.22, 0.08)
const LINKS := 14
const PITCH := 0.078
const BEND := 9.0                  ## degrees more for each link beyond his hands: held out it hangs over, for it bends towards -Z

## Heavy links, every other one across, lying on the floor in a bow, and a painted hook in the far end. What bends away
## from the straight end is what hangs when he holds that.
static func build(k: PropKit) -> void:
	k.no_tail()
	for i in LINKS:
		k.stack(2 if i in [7, 10] else 1)
		if i == 0:
			k.main()
		link(k, spot(i), spot(i + 0.5) - spot(i - 0.5), i % 2 == 1, STEEL if i % 2 == 0 else PALE)
	k.main()
	hook(k, spot(LINKS - 0.1), (spot(LINKS) - spot(LINKS - 1)).normalized())
	k.wear()             # two links have opened and hang by one side, and rust has got into the ones next to them
	for i: int in [7, 10]:
		link(k, spot(i), spot(i + 0.5) - spot(i - 0.5), i % 2 == 1, RUST, 2)
	for i: int in [3, 6, 8, 11]:
		link(k, spot(i), spot(i + 0.5) - spot(i - 0.5), i % 2 == 1, RUST.lightened(0.1), 6, 0.0118)
	for i: int in [1, 4, 8, 11]:
		var d := spot(i + 1.5) - spot(i - 1.5)
		k.solid_box(Vector3(0.31, 0.06, 0.06), spot(i), Vector3(0, rad_to_deg(atan2(-d.z, d.x)), 0))
	k.solid_box(Vector3(0.12, 0.04, 0.16), spot(LINKS + 0.6))
	k.center_of_mass(spot(6.5))
	k.grip_a(spot(5), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.grip_b(spot(1), Vector3(1, 0, 0), Vector3(0, -1, 0))

## Where link number `i` is: straight as far as his hands go, then in a bow.
static func spot(i: float) -> Vector3:
	var p := Vector3(-0.4, 0, -0.16)
	var j := 0.0
	while j < i:
		p += Vector3.RIGHT.rotated(Vector3.UP, -deg_to_rad(BEND * maxf(j - 5.0, 0.0))) * PITCH * minf(i - j, 0.5)
		j += 0.5
	return p if i >= 0.0 else p + Vector3.RIGHT * PITCH * i

## One link, long the way `along`, lying flat or standing on its edge; `sides` of its ten are there.
static func link(k: PropKit, at: Vector3, along: Vector3, across: bool, color: Color, gap := 0, thick := 0.0105) -> void:
	var y := along.normalized()
	var x := Vector3.UP if across else y.cross(Vector3.UP).normalized()
	var ring: Array[Vector3] = []
	for p: Vector2 in [Vector2(1, 0.45), Vector2(0.6, 0.86), Vector2(0, 1), Vector2(-0.6, 0.86), Vector2(-1, 0.45), Vector2(-1, -0.45), Vector2(-0.6, -0.86), Vector2(0, -1), Vector2(0.6, -0.86), Vector2(1, -0.45)]:
		ring.append(at + x * p.x * 0.026 + y * p.y * 0.05)
	for i in ring.size():
		if gap == 2 and i == 9:        # burst open: the side stands out from it
			k.rod(ring[9], ring[9] + (x * 0.8 + y * 0.6) * 0.045, thick, color, O)
		elif gap != 6 or i % 5 != 2:
			k.rod(ring[i], ring[(i + 1) % ring.size()], thick, color, O)

static func hook(k: PropKit, at: Vector3, along: Vector3) -> void:
	var side := along.cross(Vector3.UP)
	k.rod(at - along * 0.015, at + along * 0.035, 0.018, HOOK, O)
	var mid := at + side * 0.012 + along * 0.085
	var last := at + along * 0.03
	for i in 8:
		var a := deg_to_rad(215.0 - 38.0 * i)
		var next := mid + (side * cos(a) + along * sin(a)) * 0.048
		k.rod(last, next, 0.016 - 0.0004 * i, HOOK, O)
		k.ball(0.0155 - 0.0004 * i, next, HOOK, O)
		last = next

static func build_broken(k: PropKit) -> void:      # three ends of it, links that have sprung open, and the hook
	for d: Array in [[0, 3, Vector3(0.1, 0, 0.1), 20.0], [4, 3, Vector3(0.0, 0, -0.03), -25.0], [8, 3, Vector3(0.0, 0, -0.1), 30.0]]:
		Bits.loose(k, d[2], Vector3(0, d[3], 0), func(o: PropKit) -> void:
			for i in range(int(d[0]), int(d[0]) + int(d[1])):
				link(o, spot(i), spot(i + 0.5) - spot(i - 0.5), i % 2 == 1, STEEL if i % 2 == 0 else PALE))
	for i in 4:
		Bits.loose(k, Vector3([-0.2, 0.0, 0.18, 0.1][i], 0.0, [0.12, 0.16, -0.17, 0.02][i]), Vector3(0, 65 * i, 0), func(o: PropKit) -> void: link(o, Vector3.ZERO, Vector3.RIGHT, false, PALE if i % 2 else STEEL, 2))
	Bits.loose(k, Vector3(-0.05, 0, 0.03), Vector3(0, -35, 0), func(o: PropKit) -> void:
		hook(o, spot(LINKS - 0.1), (spot(LINKS) - spot(LINKS - 1)).normalized())
		link(o, spot(LINKS - 1), spot(LINKS - 0.5) - spot(LINKS - 1.5), false, STEEL, 2))
