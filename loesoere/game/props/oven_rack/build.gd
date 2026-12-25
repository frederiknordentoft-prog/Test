extends RefCounted
const BITE := 0.95
const MAT := Defs.Mat.METAL
const IRON := Color(0.13, 0.13, 0.15)
const HEAT := [IRON, Color(0.42, 0.03, 0.02), Color(0.95, 0.2, 0.02), Color(1.0, 0.62, 0.12)]   ## from cold to hottest
const CLOTH := Color(0.05, 0.5, 0.42)
const HEM := Color(0.96, 0.93, 0.86)
const W := 0.64
const D := 0.44
const STEEL := {"metal": 0.3, "rough": 0.4}
const ASH := Color(0.62, 0.58, 0.52)
const STEPS := 14

## A black wire rack straight from the oven, still glowing in the middle, with a folded cloth round each side to hold it by.
## It lies as it does in the oven, its far edge turned up; before him he holds it on edge, that edge uppermost and what is
## up here away from him.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(-W * 0.5 + 0.03, 0, s * D * 0.5), Vector3(W * 0.5 - 0.03, 0, s * D * 0.5), 0.014, IRON, STEEL)
		k.rod(Vector3(s * W * 0.5, 0, -D * 0.5 + 0.03), Vector3(s * W * 0.5, 0, D * 0.5 - 0.03), 0.014, IRON, STEEL)
		for t: float in [1.0, -1.0]:
			k.rod(Vector3(s * (W * 0.5 - 0.032), 0, t * D * 0.5), Vector3(s * W * 0.5, 0, t * (D * 0.5 - 0.032)), 0.014, IRON, STEEL)
		k.rod(Vector3(s * 0.27, 0, -D * 0.5), Vector3(s * 0.27, 0.045, -D * 0.5 - 0.01), 0.013, IRON, STEEL)
		wire(k, Vector3(-W * 0.5, -0.016, s * 0.11), Vector3(W * 0.5, -0.016, s * 0.11), 0.011)
		cloth(k, s)
	k.rod(Vector3(-0.27, 0.045, -D * 0.5 - 0.01), Vector3(0.27, 0.045, -D * 0.5 - 0.01), 0.014, IRON, STEEL)
	for i in 13:
		var x := -0.264 + 0.044 * i
		wire(k, Vector3(x, 0, -D * 0.5), Vector3(x, 0, D * 0.5), 0.0095)
	k.wear()
	for d: Array in [[-0.1, -0.06, 24.0], [0.06, 0.1, -18.0], [0.13, -0.09, 40.0]]:
		k.box(Vector3(0.028, 0.028, 0.17), Vector3(d[0], 0.006, d[1]), ASH, {"rot": Vector3(0, d[2], 0), "rough": 0.8})
	k.box(Vector3(0.13, 0.03, 0.06), Vector3(-0.07, 0.004, 0.13), ASH, {"rot": Vector3(0, 12, 0), "rough": 0.8})
	k.solid_box(Vector3(W, 0.04, D))
	k.grip_a(Vector3(-W * 0.5, 0, 0.02), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, 0, 0.02), Vector3(0, 0, -1), Vector3(-1, 0, 0))

## A wire that fades from black at the edge of the rack to glowing in its middle.
static func wire(k: PropKit, a: Vector3, b: Vector3, r: float) -> void:
	var from := 0
	for i in range(1, 49):
		if i < 48 and heat(a.lerp(b, (i + 0.5) / 48.0)) == heat(a.lerp(b, (from + 0.5) / 48.0)):
			continue
		var h := heat(a.lerp(b, (from + 0.5) / 48.0)) / float(STEPS)
		var n := mini(int(h * 3.0), 2)
		var c: Color = (HEAT[n] as Color).lerp(HEAT[n + 1], h * 3.0 - n)
		k.rod(a.lerp(b, from / 48.0), a.lerp(b, i / 48.0), r, c, {"glow": h * 0.8, "rough": 0.45} if h > 0.0 else STEEL)
		from = i

static func heat(p: Vector3) -> int:
	return roundi(clampf(1.25 * (1.0 - Vector2(p.x / 0.27, p.z / 0.19).length()), 0.0, 1.0) * STEPS)

## A cloth folded round the side, where the hand goes.
static func cloth(k: PropKit, s: float) -> void:
	k.box(Vector3(0.07, 0.05, 0.13), Vector3(s * (W * 0.5 - 0.004), 0, 0.02), CLOTH, {"bevel": 0.018, "rough": 0.98})
	for z: float in [-0.052, 0.052]:
		k.box(Vector3(0.076, 0.056, 0.02), Vector3(s * (W * 0.5 - 0.004), 0, 0.02 + z), HEM, {"bevel": 0.018, "rough": 0.98})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.022, 0.022, 0.34 - 0.04 * (i % 3)), Vector3(-0.22 + 0.085 * i, 0.01 * i, 0.03 * (i % 2)), [IRON, HEAT[2], HEAT[3]][i % 3], {"rot": Vector3(0, 17 * (i % 4) - 25, 0), "rough": 0.4, "glow": [0.0, 0.5, 0.7][i % 3]})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.42, 0.028, 0.028), Vector3(s * 0.08, 0, s * 0.24), IRON, {"rot": Vector3(0, 9 * s, 0), "rough": 0.4})
		k.piece(Vector3(0.09, 0.04, 0.13), Vector3(s * 0.34, 0.02, 0.03), CLOTH, {"rot": Vector3(0, 24 * s, 0), "rough": 1.0})
