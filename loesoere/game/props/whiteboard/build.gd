extends RefCounted
const BITE := 0.6
const SHOVE := 0.8
const MAT := Defs.Mat.METAL
const Chair := preload("res://props/office_chair/build.gd")
const ALU := Color(0.68, 0.7, 0.73)
const BOARD := Color(0.95, 0.96, 0.97)
const BACK := Color(0.42, 0.45, 0.5)
const BLUE := Color(0.1, 0.25, 0.7)
const RED := Color(0.8, 0.12, 0.1)
const GREEN := Color(0.1, 0.5, 0.25)
const WALL := -0.05                    ## the face of the wall it hangs on
const W := 1.04
const H := 0.76

static func build(k: PropKit) -> void:
	k.box(Vector3(W - 0.03, H - 0.03, 0.012), Vector3(0, 0, 0.004), BOARD, {"rough": 0.25, "bevel": 0.002})
	k.box(Vector3(W - 0.03, H - 0.03, 0.01), Vector3(0, 0, -0.008), BACK, {"bevel": 0.002})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, H - 0.1, 0.008), Vector3(s * 0.28, 0, -0.016), BACK.darkened(0.25))
	_rail(k, Vector3(0.03, H, 0.034), Vector3(-(W - 0.03) * 0.5, 0, 0))
	_rail(k, Vector3(W, 0.03, 0.034), Vector3(0, -(H - 0.03) * 0.5, 0))
	k.box(Vector3(0.4, 0.012, 0.055), Vector3(0, -H * 0.5 + 0.005, 0.035), ALU, {"metal": 0.8, "rough": 0.35})
	_notes(k, Vector3(0, 0, 0.011))
	_chart(k, Vector3(0, 0, 0.011))
	k.stack(1)
	_pen(k, Vector3(-0.12, -H * 0.5 + 0.02, 0.035), BLUE)
	k.stack(2)
	_rail(k, Vector3(0.03, H, 0.034), Vector3((W - 0.03) * 0.5, 0, 0))
	_rail(k, Vector3(W, 0.03, 0.034), Vector3(0, (H - 0.03) * 0.5, 0))
	_pen(k, Vector3(0.01, -H * 0.5 + 0.02, 0.035), RED)
	_pen(k, Vector3(0.14, -H * 0.5 + 0.02, 0.035), GREEN)
	# stove in, the surface standing up in splinters round the hole, and the frame sprung off one corner
	k.wear()
	k.hole(0.095, Vector3(-0.1, -0.08, 0.0115), 5)
	for i in 6:
		var a := TAU * i / 6.0 + 0.4
		var from := Vector3(-0.1, -0.08, 0.01) + Vector3(cos(a), sin(a), 0) * 0.085
		k.leaf(from, from + Vector3(cos(a) * 0.05, sin(a) * 0.05, 0.05 + 0.02 * (i % 2)), 0.075, BOARD if i % 2 else BACK)
	_rail(k, Vector3(0.62, 0.03, 0.034), Vector3(-0.21, (H - 0.03) * 0.5, 0))
	_rail(k, Vector3(0.44, 0.03, 0.034), Vector3(0.3, H * 0.5 + 0.045, 0.02), Vector3(0, -9, 16))
	_rail(k, Vector3(0.03, 0.5, 0.034), Vector3((W - 0.03) * 0.5, -0.13, 0))
	_rail(k, Vector3(0.03, 0.28, 0.034), Vector3(W * 0.5 + 0.035, 0.24, 0.02), Vector3(8, 0, -20))
	k.mount()
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.07, 0.07, 0.022), Vector3(s * 0.4, 0.3, WALL + 0.012), ALU, {"metal": 0.8})
		k.box(Vector3(0.07, 0.07, 0.022), Vector3(s * 0.4, -0.3, WALL + 0.012), ALU, {"metal": 0.8})
	k.torn()
	for i in 4:
		k.hole(0.055 + 0.015 * (i % 2), Vector3(-0.4 if i % 2 == 0 else 0.4, 0.3 if i < 2 else -0.3, WALL + 0.002), 11 + i)
	k.box(Vector3(0.07, 0.07, 0.022), Vector3(-0.38, 0.25, WALL + 0.012), ALU, {"metal": 0.8, "rot": Vector3(0, 0, 40)})
	k.solid_box(Vector3(W, H, 0.04))
	k.grip_a(Vector3(-W * 0.5, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.02, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func _rail(k: PropKit, size: Vector3, at: Vector3, rot := Vector3.ZERO) -> void:
	k.box(size, at, ALU, {"metal": 0.8, "rough": 0.35, "bevel": 0.005, "rot": rot})

static func _pen(k: PropKit, at: Vector3, color: Color) -> void:
	k.cyl(0.009, 0.12, at, color, {"rot": Vector3(0, 0, 90)})

# what the meeting got to
static func _notes(k: PropKit, at: Vector3) -> void:
	for i in 4:
		k.box(Vector3(0.13 + 0.05 * ((i * 3) % 4), 0.013, 0.003), at + Vector3(-0.33 + 0.025 * ((i * 3) % 4), 0.25 - 0.07 * i, 0), BLUE if i > 0 else RED, {"bevel": 0.001})

static func _chart(k: PropKit, at: Vector3, from := 0, to := 5) -> void:
	for i in range(from, to):
		k.box(Vector3(0.05, 0.05 + 0.06 * ((i * 2) % 5), 0.003), at + Vector3(0.1 + 0.08 * i, -0.17 + 0.03 * ((i * 2) % 5), 0), [GREEN, BLUE, RED][i % 3], {"bevel": 0.001})
	var mid := 0.06 + 0.04 * (from + to)
	k.box(Vector3(0.088 * (to - from), 0.01, 0.003), at + Vector3(mid, -0.2, 0), BLUE, {"bevel": 0.001})
	k.box(Vector3(0.072 * (to - from), 0.013, 0.003), at + Vector3(mid, 0.1 + (mid - 0.26) * 0.4, 0.0015), RED, {"rot": Vector3(0, 0, 22), "bevel": 0.001})

## What was drawn is still on the pieces.
static func build_broken(k: PropKit) -> void:
	_shard(k, Vector2(0.42, 0.36), Vector3(-0.3, 0.17, 0.02), Vector3(-6, 0, 14), [22, -16], func(p: PropKit) -> void: _notes(p, Vector3(0.28, -0.14, 0.008)))
	_shard(k, Vector2(0.3, 0.42), Vector3(0.1, -0.02, 0.05), Vector3(-10, 0, -10), [14, -24], func(p: PropKit) -> void: _chart(p, Vector3(-0.18, 0.02, 0.008), 0, 3))
	_shard(k, Vector2(0.24, 0.46), Vector3(0.38, 0.08, -0.02), Vector3(-4, 0, 17), [-18, 12], func(p: PropKit) -> void: _chart(p, Vector3(-0.38, 0.02, 0.008), 3, 5))
	_shard(k, Vector2(0.3, 0.2), Vector3(-0.28, -0.2, 0.05), Vector3(-12, 0, -21), [30, 0], func(_p: PropKit) -> void: pass)
	_shard(k, Vector2(0.2, 0.14), Vector3(0.36, -0.3, 0.05), Vector3(0, 180, 30), [24, 0], func(_p: PropKit) -> void: pass)
	for q: Array in [[Vector3(0.03, 0.6, 0.034), Vector3(-0.6, 0.05, 0), 9], [Vector3(0.03, 0.4, 0.034), Vector3(0.62, 0.1, 0), -24], [Vector3(0.62, 0.03, 0.034), Vector3(-0.1, 0.42, 0), 5], [Vector3(0.5, 0.03, 0.034), Vector3(-0.2, -0.36, 0.06), -7]]:
		k.piece(q[0], q[1], ALU, {"rot": Vector3(0, 0, q[2]), "metal": 0.5, "rough": 0.35})
	k.piece(Vector3(0.4, 0.012, 0.055), Vector3(0.14, -0.35, 0.12), ALU, {"rot": Vector3(0, 12, 0), "metal": 0.5, "rough": 0.35})
	for i in 3:
		Chair.loose(k, Vector3(0.12, 0.02, 0.02), Vector3(-0.08 + 0.2 * i, -0.36, 0.22 - 0.03 * i), Vector3(0, 50 * i - 30, 0), func(p: PropKit) -> void: _pen(p, Vector3.ZERO, [BLUE, RED, GREEN][i]))

## A broken-off part of the board: the middle of it, crooked ends, and what `draw` puts on it.
static func _shard(k: PropKit, size: Vector2, at: Vector3, rot: Vector3, ends: Array, draw: Callable) -> void:
	Chair.loose(k, Vector3(size.x, size.y, 0.02), at, rot, func(p: PropKit) -> void:
		for face: Array in [[BOARD, 0.002], [BACK, -0.006]]:
			p.box(Vector3(size.x, size.y * 0.8, 0.008), Vector3(0, 0, face[1]), face[0], {"rough": 0.25, "bevel": 0.001})
			for i in 2:
				var s := 1.0 - 2.0 * i
				p.box(Vector3(size.x * 0.7, size.y * 0.4, 0.0078), Vector3(size.x * 0.1 * s, size.y * 0.32 * s, face[1]), face[0], {"rot": Vector3(0, 0, ends[i]), "rough": 0.25, "bevel": 0.001})
		draw.call(p))
