extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.METAL
const STEEL := Color(0.36, 0.38, 0.42)
const PALE := Color(0.62, 0.64, 0.68)
const HOOK := Color(0.9, 0.3, 0.04)
const O := {"metal": 0.25, "rough": 0.35}
const LINKS := 13
const PITCH := 0.078
const YAW := -50.0                 ## the way its curve and the hook lie

## Heavy links, every other one across, in a slack curve, and a painted hook in the far end.
static func build(k: PropKit) -> void:
	for i in LINKS:
		link(k, spot(i), spot(i + 0.5) - spot(i - 0.5), i % 2 == 1, STEEL if i % 2 == 0 else PALE)
	hook(k, spot(LINKS - 0.1))
	k.wear()
	for i: int in [4, 8, 10]:
		k.cyl(0.021, 0.036, spot(i) + t(Vector3(0.018, 0, 0)), Color(0.5, 0.22, 0.08), {"rot": Vector3(0, 0, 10 * (i % 3 - 1))})
	k.box(Vector3(0.012, 0.06, 0.03), spot(6) + t(Vector3(-0.03, 0.01, 0)), Color(0.5, 0.22, 0.08), {"rot": Vector3(0, YAW, 38)})
	for i: int in [1, 4, 8, 11]:
		var d := (spot(i + 0.5) - spot(i - 0.5)).rotated(Vector3.UP, deg_to_rad(-YAW))
		k.solid_box(Vector3(0.055, [0.3, 0.3, 0.32, 0.24][[1, 4, 8, 11].find(i)], 0.055), spot(i + (0.2 if i < 8 else 0.0)), Vector3(0, YAW, rad_to_deg(atan2(-d.x, d.y))))
	k.solid_box(Vector3(0.1, 0.13, 0.04), spot(LINKS) + Vector3(0.0, 0.055, 0), Vector3(0, YAW, 0))
	k.center_of_mass(Vector3(0, 0.03, 0))
	k.grip_a(spot(5), Vector3(0, 1, 0), t(Vector3(0, 0, -1)))
	k.grip_b(spot(1), Vector3(0, 1, 0), t(Vector3(0, 0, -1)))

## Where link number `i` is.
static func spot(i: float) -> Vector3:
	return t(Vector3(0.06 * sin(i * TAU / 9.0), -0.55 + PITCH * i, 0))

static func t(v: Vector3) -> Vector3:
	return v.rotated(Vector3.UP, deg_to_rad(YAW))

## One link, long the way `along`, flat to the front or across.
static func link(k: PropKit, at: Vector3, along: Vector3, across: bool, color: Color) -> void:
	var y := along.normalized()
	var x := t(Vector3.BACK) if across else y.cross(t(Vector3.BACK)).normalized()
	var ring: Array[Vector3] = []
	for p: Vector2 in [Vector2(1, 0.45), Vector2(0.6, 0.86), Vector2(0, 1), Vector2(-0.6, 0.86), Vector2(-1, 0.45), Vector2(-1, -0.45), Vector2(-0.6, -0.86), Vector2(0, -1), Vector2(0.6, -0.86), Vector2(1, -0.45)]:
		ring.append(at + x * p.x * 0.026 + y * p.y * 0.05)
	for i in ring.size():
		k.rod(ring[i], ring[(i + 1) % ring.size()], 0.0105, color, O)

static func hook(k: PropKit, at: Vector3) -> void:
	k.cyl(0.018, 0.05, at + Vector3(0, 0.01, 0), HOOK, O)
	var mid := at + t(Vector3(0.012, 0.085, 0))
	var last := at + Vector3(0, 0.03, 0)
	for i in 8:
		var a := deg_to_rad(215.0 - 38.0 * i)
		var next := mid + t(Vector3(cos(a), sin(a), 0)) * 0.048
		k.rod(last, next, 0.016 - 0.0004 * i, HOOK, O)
		k.ball(0.0155 - 0.0004 * i, next, HOOK, O)
		last = next

static func build_broken(k: PropKit) -> void:
	for i in 7:              # the sides of burst links, two and two
		var lean: float = [25.0, -40.0, 10.0, 60.0][i / 2]
		var off := Vector3(0.028 * (1.0 if i % 2 else -1.0), 0.02 * (i % 2), 0).rotated(Vector3.BACK, deg_to_rad(lean))
		k.piece(Vector3(0.022, 0.1, 0.022), Vector3(0.1 * sin(i / 2 * 2.2), -0.45 + 0.25 * (i / 2), 0) + off, STEEL if i % 4 < 2 else PALE, {"rot": Vector3(0, 0, lean)}.merged(O))
	k.piece(Vector3(0.03, 0.11, 0.03), Vector3(-0.02, 0.5, 0), HOOK, {"rot": Vector3(0, 0, 20)})
	k.piece(Vector3(0.09, 0.03, 0.03), Vector3(0.04, 0.55, 0), HOOK, {"rot": Vector3(0, 0, -15)})
