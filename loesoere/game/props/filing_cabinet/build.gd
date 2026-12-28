extends RefCounted
const BITE := 1.6
const MAT := Defs.Mat.METAL
const Torn := preload("res://props/desk_phone/build.gd")
const BREAKS: Array[StringName] = [&"bent_plate", &"bent_plate"]
const GREEN := Color(0.27, 0.4, 0.29)          ## the old army green of an archive
const DARK := Color(0.09, 0.11, 0.1)
const STEEL := Color(0.78, 0.8, 0.83)
const MANILA := Color(0.93, 0.76, 0.45)
const PAPER := Color(0.96, 0.96, 0.93)
const TABS: Array[Color] = [Color(0.85, 0.14, 0.1), Color(0.95, 0.95, 0.92), Color(0.2, 0.65, 0.3), Color(0.95, 0.5, 0.1)]
const FRONT := 0.15                             ## the front of the body, the drawers lie on it
const OPEN := 0.19                              ## how far the top one stands out

## Four drawers, the top one open with the files in it. It is deep, so the body lies back and the open drawer reaches as far forward.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.48, 1.24, 0.52), Vector3(0, 0.05, FRONT - 0.26), GREEN, {"bevel": 0.014, "rough": 0.5})
	k.box(Vector3(0.42, 0.012, 0.44), Vector3(0, 0.662, FRONT - 0.26), GREEN.lightened(0.1), {"bevel": 0.004, "rough": 0.5})
	k.box(Vector3(0.42, 0.1, 0.36), Vector3(0, -0.62, FRONT - 0.26), DARK)
	k.box(Vector3(0.44, 1.19, 0.012), Vector3(0, 0.05, FRONT), DARK, {"bevel": 0.002})
	for i in 4:
		face(k, -0.4 + 0.297 * i, FRONT + 0.015 + (OPEN if i == 3 else 0.0))
	# the open drawer: sides, bottom, and files that stand up over its edge
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.014, 0.2, OPEN), Vector3(0.195 * s, 0.45, FRONT + OPEN * 0.5), GREEN.darkened(0.25), {"bevel": 0.002})
	k.box(Vector3(0.39, 0.014, OPEN), Vector3(0, 0.36, FRONT + OPEN * 0.5), DARK)
	for i in 6:
		var z := FRONT + 0.03 + 0.027 * i
		k.box(Vector3(0.35, 0.23, 0.014), Vector3(0, 0.48, z), MANILA.darkened(0.12 * (i % 2)), {"rot": Vector3(5, 0, 0), "bevel": 0.002})
		k.box(Vector3(0.08, 0.035, 0.016), Vector3(-0.12 + 0.08 * ((i * 3) % 4), 0.605, z + 0.012), TABS[i % 4], {"rot": Vector3(5, 0, 0), "bevel": 0.002})
	k.box(Vector3(0.24, 0.16, 0.012), Vector3(0.03, 0.56, FRONT + 0.1), PAPER, {"rot": Vector3(5, 0, 9), "bevel": 0.002})
	k.solid_box(Vector3(0.48, 1.24, 0.52), Vector3(0, 0.05, FRONT - 0.26))
	k.solid_box(Vector3(0.42, 0.12, 0.32), Vector3(0, -0.61, FRONT - 0.26))
	k.solid_box(Vector3(0.44, 0.28, OPEN + 0.05), Vector3(0, 0.49, FRONT + OPEN * 0.5 + 0.025))
	# the full drawer is the top one: it goes over when it is pushed
	k.center_of_mass(Vector3(0, 0.15, -0.1))
	# flat palms, as far forward as the back of it is behind: it is pushed from both sides
	k.grip_a(Vector3(0.17, 0.5, 0.375), Vector3(-0.5, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.17, 0.5, 0.375), Vector3(0.5, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0.2, 0.2, 0.2))
	k.part(2, Vector3(-0.2, -0.2, 0.2))

## The front of one drawer: a raised plate, a bow handle, a card in its holder.
static func face(k: PropKit, y: float, z: float) -> void:
	k.box(Vector3(0.44, 0.279, 0.03), Vector3(0, y, z), GREEN.lightened(0.08), {"bevel": 0.008, "rough": 0.5})
	k.box(Vector3(0.18, 0.024, 0.024), Vector3(0, y - 0.01, z + 0.042), STEEL, {"metal": 0.3, "rough": 0.3, "bevel": 0.007})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.022, 0.024, 0.04), Vector3(0.08 * s, y - 0.01, z + 0.026), STEEL, {"metal": 0.3, "rough": 0.3})
	k.box(Vector3(0.14, 0.07, 0.012), Vector3(0, y + 0.075, z + 0.016), STEEL, {"metal": 0.3, "bevel": 0.003})
	k.box(Vector3(0.115, 0.045, 0.012), Vector3(0, y + 0.075, z + 0.021), PAPER, {"bevel": 0.002})

## Down in a heap: the sheets it was made of underneath, a drawer that kept its files, the other fronts and the paper over it all.
static func build_broken(k: PropKit) -> void:
	for e: Array in [[Vector3(-0.12, -0.64, -0.1), Vector3(0, 14, 2), GREEN.darkened(0.2)], [Vector3(0.18, -0.58, -0.04), Vector3(6, -24, -14), GREEN], [Vector3(0.0, -0.5, -0.26), Vector3(38, 6, 0), GREEN.lightened(0.1)]]:
		Torn.lump(k, Vector3(0.5, 0.05, 0.56), Vector3.ZERO, e[0], e[1], func(o: PropKit) -> void:
			Torn.slab(o, Transform3D(Torn.UPWARD, Vector3.ZERO), [Vector2(-0.25, -0.28), Vector2(0.1, -0.28), Vector2(0.14, -0.22), Vector2(0.25, -0.24), Vector2(0.25, 0.28), Vector2(-0.18, 0.28), Vector2(-0.25, 0.2)], 0.02, e[2], {"rough": 0.5})
			o.box(Vector3(0.02, 0.05, 0.5), Vector3(-0.24, 0.015, -0.03), (e[2] as Color).darkened(0.15), {"rough": 0.5}))      # the edge it was folded along
	Torn.lump(k, Vector3(0.44, 0.28, 0.36), Vector3(0, 0, -0.14), Vector3(-0.1, -0.42, 0.02), Vector3(-9, 22, 7), func(o: PropKit) -> void:
		face(o, 0.0, 0.0)
		for s: float in [1.0, -1.0]:
			o.box(Vector3(0.014, 0.2, 0.32), Vector3(0.195 * s, -0.01, -0.16), GREEN.darkened(0.25), {"bevel": 0.002})
		o.box(Vector3(0.39, 0.2, 0.014), Vector3(0, -0.01, -0.32), GREEN.darkened(0.25), {"bevel": 0.002})
		o.box(Vector3(0.39, 0.014, 0.32), Vector3(0, -0.1, -0.16), DARK)
		for i in 7:
			o.box(Vector3(0.35, 0.22, 0.014), Vector3(0, 0.03, -0.05 - 0.04 * i), MANILA.darkened(0.12 * (i % 2)), {"rot": Vector3(-14 + 5 * (i % 3), 0, 3 * (i % 3) - 3), "bevel": 0.002})
			o.box(Vector3(0.08, 0.035, 0.016), Vector3(-0.12 + 0.08 * ((i * 3) % 4), 0.15, -0.075 - 0.04 * i), TABS[i % 4], {"rot": Vector3(-14, 0, 0), "bevel": 0.002}))
	for e: Array in [[Vector3(0.24, -0.46, 0.2), Vector3(-58, 24, -6)], [Vector3(-0.22, -0.57, 0.32), Vector3(-72, -18, 5)], [Vector3(0.22, -0.42, -0.24), Vector3(-66, -40, 0)]]:
		Torn.lump(k, Vector3(0.44, 0.28, 0.06), Vector3(0, 0, 0.02), e[0], e[1], func(o: PropKit) -> void: face(o, 0.0, 0.0))
	for i in 5:
		Torn.lump(k, Vector3(0.34, 0.02, 0.25), Vector3.ZERO, [Vector3(0.06, -0.62, 0.42), Vector3(-0.34, -0.5, 0.1), Vector3(0.36, -0.36, 0.0), Vector3(0.0, -0.3, -0.2), Vector3(0.36, -0.6, 0.38)][i], Vector3(5 * (i % 3) - 4, 37 * i + 10, 6 - 4 * i), func(o: PropKit) -> void:
			o.box(Vector3(0.3, 0.008, 0.22), Vector3.ZERO, MANILA.darkened(0.12 * (i % 2)), {"bevel": 0.002})
			o.box(Vector3(0.21, 0.008, 0.2), Vector3(0.03, 0.008, 0.03), PAPER, {"rot": Vector3(0, 11, 0), "bevel": 0.002})
			o.box(Vector3(0.3, 0.008, 0.2), Vector3(-0.02, 0.018, -0.02), MANILA.darkened(0.12 * (i % 2)), {"rot": Vector3(4, -7, 0), "bevel": 0.002})
			o.box(Vector3(0.08, 0.01, 0.035), Vector3(-0.08 + 0.05 * (i % 3), 0.012, -0.125), TABS[i % 4], {"bevel": 0.002}))
	for i in 6:
		k.piece(Vector3(0.21, 0.01, 0.28), [Vector3(-0.1, -0.61, 0.52), Vector3(-0.42, -0.62, 0.28), Vector3(0.1, -0.33, 0.1), Vector3(0.44, -0.62, 0.12), Vector3(0.2, -0.61, 0.52), Vector3(-0.3, -0.38, -0.12)][i], PAPER.darkened(0.05 * (i % 3)), {"rot": Vector3(4 * (i % 3), 37 * i, 0)})
