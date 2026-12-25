extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.PAPER
const KRAFT := Color(0.74, 0.54, 0.34)
const FLOUR := Color(0.98, 0.97, 0.94)
const RED := Color(0.72, 0.13, 0.1)
const GOLD := Color(0.86, 0.58, 0.12)
const EDGE := Color(0.83, 0.65, 0.45)
const W := 0.18
const D := 0.125

## Two kilos in brown paper, torn open and rolled down so that the flour stands up out of it.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.17, D), Vector3(0, -0.045, 0), KRAFT, {"bevel": 0.03, "rough": 1.0})
	k.box(Vector3(W * 0.95, 0.08, D * 0.93), Vector3(0, 0.05, 0), KRAFT, {"bevel": 0.014, "rough": 1.0})
	k.box(Vector3(W * 0.9, 0.03, D * 0.86), Vector3(0, -0.127, 0), KRAFT.darkened(0.12), {"bevel": 0.012, "rough": 1.0})
	k.box(Vector3(W * 0.93, 0.024, D * 0.95), Vector3(0, 0.082, 0), FLOUR, {"bevel": 0.008, "rough": 0.99})
	k.box(Vector3(W - 0.055, 0.068, D + 0.004), Vector3(0, -0.065, 0), RED, {"bevel": 0.001})
	k.box(Vector3(W + 0.004, 0.068, D - 0.055), Vector3(0, -0.065, 0), RED, {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		for t: float in [1.0, -1.0]:
			k.box(Vector3(0.044, 0.068, 0.012), Vector3(s * (W * 0.5 - 0.0175), -0.065, t * (D * 0.5 - 0.0175)), RED, {"rot": Vector3(0, 45 * s * t, 0), "bevel": 0.001})
	# the paper is rolled down anyhow: no two corners at the same height
	var rim: Array[Vector3] = [Vector3(-0.09, 0.094, 0.058), Vector3(-0.02, 0.084, 0.068), Vector3(0.045, 0.089, 0.064), Vector3(0.091, 0.078, 0.055), Vector3(0.094, 0.09, 0.0),
		Vector3(0.088, 0.1, -0.056), Vector3(0.02, 0.092, -0.065), Vector3(-0.05, 0.098, -0.062), Vector3(-0.09, 0.09, -0.055), Vector3(-0.095, 0.082, 0.0)]
	for i in rim.size():
		k.rod(rim[i], rim[(i + 1) % rim.size()], 0.0105, EDGE, {"rough": 1.0})
		k.ball(0.0112, rim[i], EDGE, {"rough": 1.0})
	k.ball(0.09, Vector3(0, 0.078, 0), FLOUR, {"squash": Vector3(0.96, 0.52, 0.66), "rough": 1.0})
	k.ball(0.055, Vector3(0.018, 0.1, -0.006), FLOUR, {"squash": Vector3(1.05, 0.62, 0.8), "rough": 1.0})
	# some has run over the edge
	k.ball(0.022, Vector3(0.064, 0.087, 0.062), FLOUR, {"squash": Vector3(1.2, 0.8, 0.9), "rough": 1.0})
	k.ball(0.02, Vector3(0.066, 0.058, 0.063), FLOUR, {"squash": Vector3(0.9, 1.6, 0.35), "rough": 1.0})
	k.ball(0.018, Vector3(-0.096, 0.07, 0.02), FLOUR, {"squash": Vector3(0.35, 1.5, 1.1), "rough": 1.0})
	for s: float in [1.0, -1.0]:
		_word(k, s * (D * 0.5 + 0.004), s)
		# an ear of wheat over the word, lying down as on the bags in the shop
		var z := s * (D * 0.5 + 0.002)
		k.rod(Vector3(-0.07 * s, 0.0, z), Vector3(0.034 * s, 0.03, z), 0.0045, GOLD.darkened(0.25))
		for i in 4:
			for t: float in [1.0, -1.0]:
				k.ball(0.0155, Vector3(s * (-0.026 + 0.018 * i - t * 0.004), 0.013 + 0.0055 * i + t * 0.011, z), GOLD, {"squash": Vector3(1.25, 0.55, 0.45), "rot": Vector3(0, 0, s * (17.0 + t * 26))})
		k.ball(0.0155, Vector3(0.046 * s, 0.034, z), GOLD, {"squash": Vector3(1.25, 0.55, 0.45), "rot": Vector3(0, 0, s * 17)})
	k.solid_box(Vector3(W + 0.01, 0.22, D + 0.01), Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.13, 0.05, 0.08), Vector3(0, 0.105, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	k.grip_a(Vector3(-W * 0.5, -0.03, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## MEL, on the red band.
static func _word(k: PropKit, z: float, s: float) -> void:
	const T := 0.0115
	for b: Array in [[-0.072, 0, T, 0.052, 0], [-0.03, 0, T, 0.052, 0], [-0.0605, 0.007, T, 0.036, 28], [-0.0415, 0.007, T, 0.036, -28],
			[-0.005, 0, T, 0.052, 0], [0.01, 0.02, 0.034, T, 0], [0.008, 0, 0.028, T, 0], [0.01, -0.02, 0.034, T, 0],
			[0.043, 0, T, 0.052, 0], [0.058, -0.02, 0.034, T, 0]]:
		k.box(Vector3(b[2], b[3], 0.006), Vector3(s * float(b[0]), -0.065 + float(b[1]), z), FLOUR, {"rot": Vector3(0, 0, s * float(b[4])), "bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(W, 0.12, 0.008), Vector3(0, -0.06, 0.09), KRAFT, {"rot": Vector3(-28, 6, 5), "rough": 1.0})
	k.piece(Vector3(W * 0.9, 0.05, 0.01), Vector3(0.0, -0.03, 0.1), RED, {"rot": Vector3(-28, 6, 5)})
	k.piece(Vector3(0.1, 0.02, 0.014), Vector3(0.0, 0.004, 0.09), GOLD, {"rot": Vector3(-28, 6, 20)})
	k.piece(Vector3(0.13, 0.16, 0.008), Vector3(-0.1, -0.03, -0.04), KRAFT, {"rot": Vector3(20, 60, 14), "rough": 1.0})
	k.piece(Vector3(0.12, 0.1, 0.008), Vector3(0.11, -0.05, -0.05), KRAFT.lightened(0.18), {"rot": Vector3(-30, -50, 20), "rough": 1.0})
	for i in 5:
		k.piece(Vector3(0.075, 0.05, 0.065), Vector3(0.045 * (i - 2), -0.09 + 0.04 * (i % 2), 0.035 * (i % 3) - 0.03), FLOUR, {"rot": Vector3(0, 30 * i, 0), "rough": 1.0})
