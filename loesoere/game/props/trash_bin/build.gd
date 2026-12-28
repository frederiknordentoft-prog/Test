extends RefCounted
const BITE := 0.4
const SHOVE := 0.7
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const Chair := preload("res://props/office_chair/build.gd")
const Can := preload("res://props/fire_extinguisher/build.gd")
const SHELL := Color(0.16, 0.36, 0.33)
const LINER := Color(0.88, 0.88, 0.86)
const PAPER: Array[Color] = [Color(0.96, 0.95, 0.9), Color(0.95, 0.86, 0.45), Color(0.8, 0.87, 0.95)]
const DENTS := [[Vector3(-0.06, 0.22, 0.15), 0.21, 0.1], [Vector3(0.13, -0.05, 0.05), 0.11, 0.045]]

## Open at the top and 31 cm wide there: it goes down over a head.
static func build(k: PropKit) -> void:
	k.cyl(0.118, 0.014, Vector3(0, -0.205, 0), SHELL.darkened(0.3))
	k.ring(0.13, 0.02, Vector3(0, -0.2, 0), SHELL.darkened(0.3))
	k.stack(1)
	litter(k, false)
	k.stack(2)
	wall(k, [])
	k.ring(0.167, 0.022, Vector3(0, 0.205, 0), LINER)
	litter(k, true)
	k.box(Vector3(0.11, 0.17, 0.004), Vector3(0.05, 0.19, -0.03), PAPER[0], {"rot": Vector3(18, 30, -28), "bevel": 0.001})
	# kicked in: the rim gives with the side
	k.wear()
	wall(k, DENTS)
	for i in 24:
		var a := TAU * i / 24.0
		var b := TAU * (i + 1) / 24.0
		k.rod(Can.dented(Vector3(sin(a) * 0.156, 0.205, cos(a) * 0.156), DENTS), Can.dented(Vector3(sin(b) * 0.156, 0.205, cos(b) * 0.156), DENTS), 0.012, LINER)
	k.solid_cyl(0.155, 0.42)
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(-0.12, -0.19, 0), Vector3(0, 0, -1), Vector3(1, 0.08, 0))
	k.grip_b(Vector3(0.12, -0.19, 0), Vector3(0, 0, -1), Vector3(-1, 0.08, 0))

## Sixteen staves, every other one lighter.
static func wall(k: PropKit, dents: Array) -> void:
	for i in 16:
		Can.shell(k, [Vector2(0.12, -0.21), Vector2(0.156, 0.205)], SHELL if i % 2 == 0 else SHELL.lightened(0.1), {"from": i / 16.0, "to": (i + 1) / 16.0, "dents": dents, "inside": SHELL.darkened(0.25)})

## What is in it; `front`: only what lies where the side gives.
static func litter(k: PropKit, front: bool) -> void:
	for i in 11:
		var a := i * 2.4
		var r := 0.029 * (1 + i % 3)
		var at := Vector3(sin(a) * r, 0.1 + 0.02 * (i % 4), cos(a) * r)
		if front == (at.z - at.x > 0.045):
			k.ball(0.042 + 0.006 * (i % 3), at, PAPER[i % 3 if i % 4 == 0 else 0], {"squash": Vector3(1, 0.8, 0.9), "rough": 1.0})

static func build_broken(k: PropKit) -> void:
	var dark := SHELL.darkened(0.25)
	Chair.loose(k, Vector3(0.26, 0.2, 0.26), Vector3(-0.05, -0.1, -0.03), Vector3(5, 0, 9), func(p: PropKit) -> void:
		p.cyl(0.118, 0.014, Vector3(0, -0.105, 0), dark)
		for i in 16:
			Can.shell(p, [Vector2(0.12, -0.11), Vector2(0.137, 0.07 + 0.05 * absf(sin(i * 1.3)))], SHELL if i % 2 == 0 else SHELL.lightened(0.1), {"from": i / 16.0, "to": (i + 1) / 16.0, "inside": dark}))
	# the rim in two, each with some of the side on it
	for s: float in [1.0, -1.0]:
		Chair.loose(k, Vector3(0.3, 0.2, 0.1), Vector3(0.22, 0.02, 0.06) if s > 0.0 else Vector3(-0.2, -0.12, 0.2), Vector3(-62, 25, 0) if s > 0.0 else Vector3(-80, -35, 12), func(p: PropKit) -> void:
			var xf := Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.12))
			for i in 7:
				Can.shell(p, [Vector2(0.142, -0.09 + 0.05 * absf(sin(i * 1.7 + s))), Vector2(0.156, 0.1)], SHELL if i % 2 == 0 else SHELL.lightened(0.1), {"from": (i - 3.5) / 16.0, "to": (i - 2.5) / 16.0, "inside": dark, "xf": xf})
			for i in 12:
				var a := TAU * (i - 6) / 27.4
				var b := TAU * (i - 5) / 27.4
				p.rod(Vector3(sin(a) * 0.156, 0.1, cos(a) * 0.156 - 0.12), Vector3(sin(b) * 0.156, 0.1, cos(b) * 0.156 - 0.12), 0.012, LINER))
	for i in 3:
		k.piece(Vector3(0.05, 0.1 + 0.03 * i, 0.008), [Vector3(0.05, -0.2, 0.24), Vector3(0.3, -0.2, -0.1), Vector3(-0.2, -0.2, -0.2)][i], SHELL.lightened(0.1), {"rot": Vector3(80, 50 * i, 0)})
	for i in 9:
		var at: Vector3 = Vector3(sin(i * 2.4), 0, cos(i * 2.4)) * (0.05 + 0.028 * i) + Vector3(0, 0.05 if i < 3 else -0.18, 0.03)
		Chair.loose(k, Vector3.ONE * 0.07, at, Vector3(40 * i, 30 * i, 0), func(p: PropKit) -> void:
			p.ball(0.042, Vector3.ZERO, PAPER[i % 3], {"squash": Vector3(1, 0.8, 0.9), "rough": 1.0}))
