extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"stand_mixer_bowl"]
const BOWL := preload("res://props/stand_mixer_bowl/build.gd")
const RED := Color(0.78, 0.09, 0.08)
const STEEL := Color(0.82, 0.83, 0.85)
const DARK := Color(0.1, 0.1, 0.11)
const PLUG := Color(0.93, 0.93, 0.9)
const WALL := -0.13                    ## the face of the wall it stands against

## Seen from the side: the column at -X, the head out over the bowl to +X.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	k.cyl(0.115, 0.036, Vector3(0.08, -0.17, 0), RED, {"rough": 0.3})
	k.box(Vector3(0.24, 0.036, 0.15), Vector3(-0.05, -0.17, 0), RED, {"bevel": 0.012, "rough": 0.32})
	k.cyl(0.085, 0.036, Vector3(-0.13, -0.17, 0), RED, {"rough": 0.3})
	k.cyl(0.078, 0.08, Vector3(-0.13, -0.115, 0), RED, {"top": 0.055, "rough": 0.3})
	k.box(Vector3(0.1, 0.2, 0.1), Vector3(-0.13, -0.01, 0), RED, {"bevel": 0.03, "rough": 0.32, "rot": Vector3(0, 0, -4)})
	# the head
	k.ball(0.066, Vector3(-0.15, 0.115, 0), RED, {"rough": 0.3})
	k.rod(Vector3(-0.15, 0.115, 0), Vector3(0.13, 0.115, 0), 0.066, RED, {"top": 0.072, "rough": 0.3})
	k.ball(0.072, Vector3(0.13, 0.115, 0), RED, {"rough": 0.3})
	k.rod(Vector3(0.105, 0.115, 0), Vector3(0.14, 0.115, 0), 0.079, STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.03, 0.03, Vector3(0.2, 0.115, 0), STEEL, {"rot": Vector3(0, 0, 90), "metal": 0.5, "rough": 0.3})
	k.box(Vector3(0.2, 0.022, 0.02), Vector3(-0.03, 0.115, 0.067), STEEL, {"metal": 0.5, "rough": 0.32})
	k.ball(0.02, Vector3(-0.13, 0.09, 0.066), DARK)
	k.box(Vector3(0.05, 0.02, 0.05), Vector3(-0.1, 0.183, 0), DARK, {"bevel": 0.006, "rough": 0.8})
	# what turns, and the bowl of dough it turns in
	k.cyl(0.028, 0.03, Vector3(0.08, 0.04, 0), STEEL, {"metal": 0.5, "rough": 0.3})
	k.cyl(0.012, 0.06, Vector3(0.08, 0.01, 0), STEEL)
	BOWL.bowl(k, Vector3(0.08, -0.08, 0))
	BOWL.dough(k, Vector3(0.08, -0.08, 0))
	k.wear()
	k.box(Vector3(0.15, 0.014, 0.03), Vector3(0.0, 0.184, 0.0), DARK, {"rot": Vector3(0, 32, 0), "rough": 0.8})
	k.box(Vector3(0.03, 0.09, 0.02), Vector3(0.03, 0.13, 0.066), DARK, {"rot": Vector3(-8, 0, 32), "rough": 0.8})
	k.box(Vector3(0.07, 0.07, 0.02), Vector3(0.13, -0.07, 0.1), Color(0.4, 0.41, 0.44), {"rot": Vector3(18, 28, 20), "rough": 0.8})
	k.box(Vector3(0.09, 0.03, 0.05), Vector3(-0.02, 0.17, 0.03), BOWL.DOUGH, {"rot": Vector3(30, -20, 0), "rough": 0.8})
	k.mount()
	k.box(Vector3(0.1, 0.14, 0.016), Vector3(-0.32, -0.02, WALL + 0.008), PLUG, {"rough": 0.8})
	k.box(Vector3(0.06, 0.06, 0.04), Vector3(-0.32, 0.01, WALL + 0.03), DARK, {"rough": 0.8})
	k.rod(Vector3(-0.32, 0.0, WALL + 0.045), Vector3(-0.31, -0.13, WALL + 0.05), 0.011, DARK)
	k.rod(Vector3(-0.31, -0.13, WALL + 0.05), Vector3(-0.25, -0.17, -0.07), 0.011, DARK)
	k.rod(Vector3(-0.25, -0.17, -0.07), Vector3(-0.19, -0.14, 0), 0.011, DARK)
	k.solid_box(Vector3(0.36, 0.14, 0.14), Vector3(0, 0.115, 0))
	k.solid_box(Vector3(0.12, 0.2, 0.12), Vector3(-0.13, -0.05, 0))
	k.solid_cyl(0.12, 0.17, Vector3(0.08, -0.1, 0))
	k.solid_box(Vector3(0.22, 0.04, 0.16), Vector3(-0.1, -0.17, 0))
	k.grip_a(Vector3(-0.185, -0.04, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.19, -0.04, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))
	k.part(1, Vector3(0.08, -0.08, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.19, 0.12, 0.12), Vector3(-0.09, 0.14, 0), RED, {"rot": Vector3(0, 14, 16), "rough": 0.3})
	k.piece(Vector3(0.14, 0.12, 0.13), Vector3(0.12, 0.12, -0.04), RED, {"rot": Vector3(0, -24, -10), "rough": 0.3})
	k.piece(Vector3(0.04, 0.13, 0.13), Vector3(0.24, 0.1, 0.03), STEEL, {"rot": Vector3(0, 30, 0), "metal": 0.5, "rough": 0.3})
	k.piece(Vector3(0.1, 0.2, 0.1), Vector3(-0.2, -0.04, 0.03), RED, {"rot": Vector3(0, 20, 30), "rough": 0.3})
	k.piece(Vector3(0.34, 0.034, 0.18), Vector3(0.02, -0.17, 0), RED, {"rot": Vector3(0, -8, 0), "rough": 0.3})
	k.piece(Vector3(0.13, 0.06, 0.12), Vector3(0.09, -0.08, 0.16), BOWL.DOUGH, {"rot": Vector3(0, 30, 0)})
	k.piece(Vector3(0.05, 0.05, 0.05), Vector3(-0.05, -0.1, 0.16), DARK)
