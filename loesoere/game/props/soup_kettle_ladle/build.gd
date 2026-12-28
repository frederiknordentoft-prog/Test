extends RefCounted
const BITE := 0.7
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Suppeske", "kg": 0.4, "greb": "ONE_HAND", "faeste": "NONE", "slag": 4, "kast_ms": 14, "traek": "FAST+STUN", "pris_kr": 79}
const STEEL := Color(0.82, 0.83, 0.85)
const BLACK := Color(0.09, 0.09, 0.1)
const SOUP := Color(0.95, 0.4, 0.05)

## Stands on the end of its handle, the bowl up and open to -X.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	ladle(k, Vector3(0, 0.13, 0), Vector3(0, -0.19, 0))
	bowl(k, Vector3(-0.03, 0.15, 0))
	k.wear()
	k.box(Vector3(0.026, 0.05, 0.026), Vector3(0, 0.03, 0), Color(0.35, 0.2, 0.1), {"rot": Vector3(0, 0, 14), "rough": 0.8})
	k.box(Vector3(0.02, 0.07, 0.024), Vector3(-0.072, 0.15, 0.02), Color(0.35, 0.2, 0.1), {"rot": Vector3(30, 0, 0), "rough": 0.8})
	k.solid_cyl(0.05, 0.08, Vector3(-0.025, 0.15, 0), Vector3(0, 0, 90))
	k.solid_cyl(0.018, 0.32, Vector3(0, -0.03, 0))
	k.grip_a(Vector3(0, -0.12, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func ladle(k: PropKit, from: Vector3, to: Vector3) -> void:
	k.rod(from, to, 0.012, STEEL, {"metal": 0.6, "rough": 0.3})
	k.rod(from.lerp(to, 0.55), to, 0.017, BLACK)
	k.ball(0.019, to, BLACK)

static func bowl(k: PropKit, at: Vector3) -> void:
	k.ball(0.055, at, STEEL, {"squash": Vector3(0.75, 1, 1), "metal": 0.6, "rough": 0.3})
	k.cyl(0.05, 0.016, at + Vector3(-0.03, 0, 0), STEEL.lightened(0.3), {"rot": Vector3(0, 0, 90), "metal": 0.4, "rough": 0.3})
	k.cyl(0.04, 0.016, at + Vector3(-0.035, 0, 0), SOUP, {"rot": Vector3(0, 0, 90), "rough": 0.35})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.08, 0.05, 0.03), Vector3(0, 0.17, 0.03), STEEL, {"metal": 0.6, "rough": 0.3})
	k.piece(Vector3(0.07, 0.04, 0.03), Vector3(0.03, 0.12, 0.03), STEEL, {"metal": 0.6, "rough": 0.3})
	k.piece(Vector3(0.024, 0.14, 0.024), Vector3(0, 0.02, 0), STEEL, {"metal": 0.6, "rough": 0.3})
	k.piece(Vector3(0.034, 0.15, 0.034), Vector3(0, -0.12, 0), BLACK)
