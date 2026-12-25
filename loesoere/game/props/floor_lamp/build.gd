extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"metal_tube"]
const SHADE := Color(0.97, 0.87, 0.66)
const TRIM := Color(0.5, 0.16, 0.1)
const BRASS := Color(0.78, 0.55, 0.2)
const FOOT := Color(0.13, 0.11, 0.11)
const LEAD := Color(0.06, 0.06, 0.07)
const WHITE := Color(0.95, 0.95, 0.93)
const FLOOR := -0.8
const WALL := -0.24                    ## the face of the wall it stands at
const SOCKET := Vector3(0.36, -0.48, WALL)

static func build(k: PropKit) -> void:
	k.cyl(0.165, 0.03, Vector3(0, FLOOR + 0.015, 0), FOOT, {"rough": 0.4})
	k.cyl(0.15, 0.03, Vector3(0, FLOOR + 0.045, 0), FOOT, {"top": 0.04, "rough": 0.4})
	k.cyl(0.028, 0.05, Vector3(0, FLOOR + 0.08, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.016, 1.26, Vector3(0, -0.12, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.ball(0.027, Vector3(0, 0.08, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	k.cyl(0.03, 0.06, Vector3(0, 0.44, 0), BRASS, {"metal": 0.3, "rough": 0.35})
	# the shade: a wide cone with a braid along both edges, and down through the hole on top the bulb
	k.cyl(0.24, 0.31, Vector3(0, 0.62, 0), SHADE, {"top": 0.15, "rough": 0.95, "sides": 28})
	k.ring(0.247, 0.024, Vector3(0, 0.468, 0), TRIM)
	k.ring(0.16, 0.024, Vector3(0, 0.776, 0), TRIM)
	k.cyl(0.139, 0.004, Vector3(0, 0.776, 0), Color(0.62, 0.45, 0.24))
	k.cyl(0.224, 0.004, Vector3(0, 0.464, 0), Color(0.62, 0.45, 0.24))
	k.ball(0.055, Vector3(0, 0.775, 0), Color(1.0, 0.98, 0.9), {"rough": 0.2, "squash": Vector3(1, 0.7, 1)})
	for i in 3:
		var a := TAU * i / 3.0
		k.rod(Vector3(sin(a) * 0.05, 0.782, cos(a) * 0.05), Vector3(sin(a) * 0.145, 0.782, cos(a) * 0.145), 0.01, BRASS, {"metal": 0.3, "rough": 0.35})
	for i in 10:
		var a := TAU * i / 10.0
		k.rod(Vector3(sin(a) * 0.238, 0.475, cos(a) * 0.238), Vector3(sin(a) * 0.152, 0.77, cos(a) * 0.152), 0.004, Color(0.86, 0.72, 0.48))
	k.rod(Vector3(0.1, 0.47, 0.08), Vector3(0.1, 0.36, 0.08), 0.008, BRASS)
	k.ball(0.018, Vector3(0.1, 0.35, 0.08), TRIM)
	k.wear()
	# torn cloth: dark holes that follow the slope of the shade, each with its flap hanging out
	for i in 4:
		var a := TAU * i / 4.0 + 0.5
		var out := Vector3(sin(a), 0, cos(a))
		var lean := Vector3(-16, rad_to_deg(a), 20 * (i % 2) - 10)
		k.box(Vector3(0.1, 0.13, 0.012), Vector3(0, 0.63, 0) + out * 0.19, Color(0.25, 0.15, 0.1), {"rot": lean})
		k.box(Vector3(0.09, 0.09, 0.012), Vector3(0, 0.55, 0) + out * 0.24, Color(1.0, 0.95, 0.82), {"rot": lean + Vector3(-28, 0, 14)})
	k.cyl(0.021, 0.07, Vector3(0, 0.25, 0), FOOT, {"rot": Vector3(8, 0, 10)})
	k.mount()
	_socket(k)
	k.rod(Vector3(0, FLOOR + 0.014, -0.15), Vector3(0.2, FLOOR + 0.014, -0.2), 0.012, LEAD)
	k.rod(Vector3(0.2, FLOOR + 0.014, -0.2), Vector3(0.36, FLOOR + 0.05, -0.18), 0.012, LEAD)
	k.rod(Vector3(0.36, FLOOR + 0.05, -0.18), SOCKET + Vector3(0, -0.05, 0.05), 0.012, LEAD)
	k.torn()
	_socket(k)
	k.rod(SOCKET + Vector3(0, -0.04, 0.05), SOCKET + Vector3(0.03, -0.17, 0.05), 0.012, LEAD)
	k.rod(SOCKET + Vector3(0.03, -0.17, 0.05), SOCKET + Vector3(0.09, -0.22, 0.07), 0.012, LEAD)
	k.rod(SOCKET + Vector3(0.09, -0.22, 0.07), SOCKET + Vector3(0.12, -0.2, 0.08), 0.01, Color(0.85, 0.45, 0.2))
	k.solid_cyl(0.16, 0.05, Vector3(0, FLOOR + 0.025, 0))
	k.solid_cyl(0.025, 1.25, Vector3(0, -0.13, 0))
	k.solid_cyl(0.23, 0.12, Vector3(0, 0.52, 0))
	k.solid_cyl(0.175, 0.2, Vector3(0, 0.68, 0))
	k.center_of_mass(Vector3(0, -0.1, 0))
	k.grip_a(Vector3(0, -0.22, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.5, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, -0.3, 0))

static func _socket(k: PropKit) -> void:
	k.box(Vector3(0.12, 0.12, 0.02), SOCKET + Vector3(0, 0, 0.01), WHITE)
	k.box(Vector3(0.055, 0.075, 0.045), SOCKET + Vector3(0, -0.005, 0.04), LEAD, {"rough": 0.6})

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.17, 0.24, 0.012), Vector3(sin(a) * 0.18, 0.6, cos(a) * 0.18), SHADE, {"rot": Vector3(-16, rad_to_deg(a), 7 * i - 14), "rough": 0.95})
	k.piece(Vector3(0.26, 0.022, 0.022), Vector3(0, 0.42, 0.16), TRIM, {"rot": Vector3(0, 10, 12)})
	k.piece(Vector3(0.07, 0.08, 0.07), Vector3(0, 0.5, 0), Color(1.0, 0.98, 0.9))
	k.piece(Vector3(0.03, 0.55, 0.03), Vector3(0.02, 0.05, 0), BRASS, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.27, 0.04, 0.27), Vector3(0, -0.4, 0), FOOT, {"rot": Vector3(10, 20, 0)})
