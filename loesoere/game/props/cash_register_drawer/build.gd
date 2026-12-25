extends RefCounted
const BITE := 1.0
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Pengeskuffe", "kg": 3, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 11.6, "traek": "BAIT+SPILL", "pris_kr": 1500}
const DARK := Color(0.13, 0.13, 0.15)
const GOLD := Color(1.0, 0.74, 0.05)
const SILVER := Color(0.8, 0.82, 0.85)
const NOTES: Array[Color] = [Color(0.25, 0.6, 0.35), Color(0.85, 0.45, 0.15), Color(0.55, 0.3, 0.6)]
const W := 0.36

static func build(k: PropKit) -> void:
	money(k, Vector3.ZERO, 0.2)
	k.wear()
	k.box(Vector3(0.2, 0.05, 0.03), Vector3(0.06, 0.01, 0.12), DARK.lightened(0.45), {"rot": Vector3(18, 16, 5)})
	k.box(Vector3(0.024, 0.05, 0.13), Vector3(-0.178, 0.004, 0.02), DARK.lightened(0.45), {"rot": Vector3(0, 12, 8)})
	k.solid_box(Vector3(W + 0.03, 0.09, 0.24), Vector3(0, 0, 0.005))
	k.grip_a(Vector3(-W * 0.5, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

## Notes in front of coins, in a drawer `deep` from back to front with its front at +Z.
static func money(k: PropKit, at: Vector3, deep: float) -> void:
	k.box(Vector3(W, 0.02, deep), at + Vector3(0, -0.035, 0), DARK.lightened(0.12), {"bevel": 0.004})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.014, 0.07, deep), at + Vector3(s * W * 0.5, -0.01, 0), DARK, {"bevel": 0.004})
	k.box(Vector3(W, 0.07, 0.014), at + Vector3(0, -0.01, -deep * 0.5), DARK, {"bevel": 0.004})
	k.box(Vector3(W + 0.04, 0.09, 0.022), at + Vector3(0, 0, deep * 0.5 + 0.01), DARK, {"bevel": 0.006})
	k.box(Vector3(0.1, 0.022, 0.018), at + Vector3(0, 0.0, deep * 0.5 + 0.024), SILVER, {"metal": 0.7, "rough": 0.3})
	for i in 3:
		k.box(Vector3(0.012, 0.05, deep), at + Vector3(-0.085 + 0.09 * i, -0.012, 0), DARK, {"bevel": 0.003})
	var mid := deep * 0.02
	for i in 3:
		var x := -0.13 + 0.09 * i + (0.0 if i else -0.002)
		k.box(Vector3(0.07, 0.03 + 0.008 * (i % 2), deep * 0.86), at + Vector3(x, -0.008, 0), NOTES[i], {"rot": Vector3(0, 2 - 2 * i, 0), "bevel": 0.003})
		k.box(Vector3(0.036, 0.004, deep * 0.4), at + Vector3(x, 0.01 + 0.004 * (i % 2), 0), NOTES[i].lightened(0.55), {"bevel": 0.001})
	for j in 3:
		for i in 2:
			k.cyl(0.018, 0.03 + 0.01 * ((i + j) % 3), at + Vector3(0.117 + 0.036 * i, -0.004, mid + (j - 1) * deep * 0.3), GOLD if (i + j) % 3 else SILVER, {"metal": 0.35, "rough": 0.35, "sides": 14})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(W, 0.016, 0.16), Vector3(0, -0.035, 0), DARK, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(W, 0.08, 0.02), Vector3(0.02, -0.02, 0.14), DARK.lightened(0.12), {"rot": Vector3(30, -8, 0)})
	for i in 3:
		k.piece(Vector3(0.07, 0.012, 0.13), Vector3(-0.12 + 0.1 * i, 0.0, 0.03 * i - 0.02), NOTES[i], {"rot": Vector3(0, 35 * i - 20, 6)})
	for i in 5:
		k.piece(Vector3(0.032, 0.014, 0.032), Vector3(-0.1 + 0.055 * i, 0.03, 0.05 - 0.05 * (i % 3)), GOLD, {"metal": 0.35, "rough": 0.35, "rot": Vector3(0, 25 * i, 0)})
