extends RefCounted
const BITE := 0.45
const SHOVE := 1.1
const MAT := Defs.Mat.PLASTIC
const Pot := preload("res://props/stock_pot/build.gd")
const SHELL := Color(0.2, 0.21, 0.24)
const DARK := Color(0.06, 0.06, 0.07)
const LABEL := Color(0.96, 0.96, 0.94)
const LASER := Color(1.0, 0.06, 0.03)
const BLUE := Color(0.05, 0.45, 0.85)
const END := Vector3(0.0, 0.0, -0.3)   ## where the coil lets go of the cord: middle of the back of the solid shapes, the trait's cord goes on from there
const STEEL := Color(0.86, 0.88, 0.9)
const RUBBER := Color(0.95, 0.4, 0.08)
const WALL := -0.31                    ## the face of the wall its shelf hangs on
# the head from behind to the nose, and the handle from the head down: where, half as wide, half as high (deep), how it leans
const HEAD := [[-0.09, 0.008, 0.008], [-0.085, 0.02, 0.02], [-0.07, 0.029, 0.031], [-0.03, 0.033, 0.035], [0.04, 0.035, 0.037], [0.066, 0.04, 0.044], [0.085, 0.049, 0.058]]
const HANDLE := [[0.075, -0.012, 0.024, 0.036], [0.035, -0.012, 0.022, 0.031], [0.0, -0.02, 0.021, 0.025], [-0.05, -0.036, 0.022, 0.024], [-0.095, -0.052, 0.025, 0.029], [-0.115, -0.058, 0.025, 0.031], [-0.122, -0.06, 0.018, 0.024]]

## Drawn upright as a pistol with its nose to +Z, and laid on its side: nose to +X, butt and cord to the wall.
static func build(k: PropKit) -> void:
	var on := _laid()
	_head(k)
	_handle(k)
	_mouth(k)
	k.stack(1)
	_box(k, Vector3(0.028, 0.06, 0.032), Vector3(0, 0.012, 0.02), LASER.darkened(0.15), {"rot": Vector3(-16, 0, 0), "bevel": 0.008})
	k.stack(2)
	var lean := Vector3(16, 0, 0)
	_sweep(k, [_ring(Vector3(0, 0.077, 0.1), lean, 0.046, 0.06), _ring(Vector3(0, 0.077, 0.116), lean, 0.044, 0.058)], LASER, {"rough": 0.2, "glow": 1.4})
	for i in 4:                                                 # the light out of it, fainter all the way
		_sweep(k, [_ring(Vector3(0, 0.077, 0.114 + 0.022 * i), lean * (1.0 - 0.25 * i), 0.0025, 0.03 + 0.011 * i), _ring(Vector3(0, 0.077, 0.136 + 0.022 * i), lean * (0.75 - 0.25 * i), 0.0025, 0.041 + 0.011 * i)], Color(1.0, 0.1, 0.06), {"alpha": [0.4, 0.24, 0.13, 0.06][i], "glow": 0.8})
	for s: float in [1.0, -1.0]:
		_label(k, s, BARS)
	k.wear()                                                    # the light is out, the window smashed and half the label off
	for c: Array in [[Vector3(-0.012, 0.115, 0.108), 5.0, 0.034], [Vector3(0.02, 0.04, 0.112), 11.0, 0.03], [Vector3(0.026, 0.1, 0.11), 23.0, 0.02]]:
		Pot.plate(k, Pot.blot(Vector2(c[2], float(c[2]) * 0.7), 5, 0.45, c[1]), 0.006, LASER.darkened(0.25), {"rough": 0.2, "xf": Transform3D(on * Basis(Vector3.RIGHT, deg_to_rad(16)), on * (c[0] as Vector3))})
	for s: float in [1.0, -1.0]:
		_label(k, s, BARS.slice(0, 3))
		for c: Array in [[Vector3(s * 0.0375, 0.092, 0.012), 0.5], [Vector3(s * 0.0375, 0.062, 0.02), -0.4]]:
			Pot.plate(k, Pot.blot(Vector2(0.021, 0.012), 6, 0.4, s + 4.0 * float(c[1])), 0.003, LABEL.darkened(0.06), {"xf": Transform3D(on * Basis(Vector3.UP, PI * 0.5 * s) * Basis(Vector3.BACK, c[1]), on * (c[0] as Vector3))})
	k.main()
	# the cord comes out of the butt in a coil
	var bend := on * Vector3(0, -0.15, -0.068)
	_collar(k, on)
	_coil(k, bend, on * Vector3(0, -0.2, -0.08), END)
	for left: bool in [false, true]:
		if left:
			k.torn()
		else:
			k.mount()
		_holder(k, left)
	k.solid_box(Vector3(0.105, 0.115, 0.19), on * Vector3(0, 0.077, 0.015), _deg(on))
	k.solid_box(Vector3(0.05, 0.17, 0.06), on * Vector3(0, -0.04, -0.035), _deg(on * Basis(Vector3.RIGHT, deg_to_rad(17))))
	k.solid_box(Vector3(0.09, 0.05, 0.12), END + Vector3(-0.03, 0, 0.06))
	k.center_of_mass(on * Vector3(0, 0.03, 0))
	k.grip_a(on * Vector3(0, -0.035, -0.031), on * Vector3(0, 1, 0.3), on * Vector3(1, 0, 0))

static func _head(k: PropKit) -> void:
	var head: Array[Transform3D] = []
	for h: Array in HEAD:
		head.append(_ring(Vector3(0, 0.075, h[0]), Vector3.ZERO, h[1], h[2]))
	_sweep(k, head, SHELL, {"rough": 0.4})

static func _handle(k: PropKit) -> void:
	var handle: Array[Transform3D] = []
	for h: Array in HANDLE:
		handle.append(_ring(Vector3(0, h[0], h[1]), Vector3(107, 0, 0), h[2], h[3]))
	_sweep(k, handle, SHELL, {"rough": 0.4})

## The wide mouth the light comes out of.
static func _mouth(k: PropKit) -> void:
	var lean := Vector3(16, 0, 0)
	_sweep(k, [_ring(Vector3(0, 0.077, 0.078), lean, 0.055, 0.066), _ring(Vector3(0, 0.077, 0.108), lean, 0.058, 0.074)], DARK, {"rough": 0.4})

const BARS := [[-0.041, 0.006], [-0.029, 0.011], [-0.014, 0.005], [-0.002, 0.012], [0.013, 0.005], [0.024, 0.005], [0.038, 0.012]]

## A bar code on one side; with fewer bars only the hind end of it.
static func _label(k: PropKit, s: float, bars: Array) -> void:
	var z1 := 0.0525 if bars.size() == BARS.size() else float(bars[-1][0]) + 0.008
	var mid := (z1 - 0.0525) * 0.5
	_box(k, Vector3(0.008, 0.056, z1 + 0.0525), Vector3(s * (0.0355 + 0.087 * mid), 0.076, mid), LABEL, {"rot": Vector3(0, s * 5, 0), "bevel": 0.001})
	for b: Array in bars:
		_box(k, Vector3(0.008, 0.044, b[1]), Vector3(s * (0.037 + 0.087 * b[0]), 0.076, b[0]), DARK, {"rot": Vector3(0, s * 5, 0), "bevel": 0.001})

## A blue shelf on the wall with two steel prongs up round the grip, a card with the bars over it, and the lead down to its socket.
static func _holder(k: PropKit, left: bool) -> void:
	k.box(Vector3(0.42, 0.022, 0.4), Vector3(0.03, -0.068, WALL + 0.2), BLUE.darkened(0.25), {"bevel": 0.005})
	k.box(Vector3(0.42, 0.034, 0.014), Vector3(0.03, -0.064, WALL + 0.402), Color.WHITE)
	k.box(Vector3(0.36, 0.12, 0.016), Vector3(0.03, -0.13, WALL + 0.008), BLUE.darkened(0.45))
	var on := _laid()
	for s: float in [1.0, -1.0]:
		var foot := on * Vector3(0, -0.055, -0.038 + s * 0.045)
		var knee := Vector3(foot.x, 0.02, foot.z)
		k.rod(Vector3(foot.x, -0.06, foot.z), knee, 0.0095, STEEL, {"metal": 0.5, "rough": 0.3})
		k.ball(0.0095, knee, STEEL, {"metal": 0.5, "rough": 0.3})
		k.rod(knee, knee + Vector3(0, 0.022, 0) + on * Vector3(0, 0, -s * 0.02), 0.0095, STEEL, {"metal": 0.5, "rough": 0.3})
		k.ball(0.013, knee + Vector3(0, 0.022, 0) + on * Vector3(0, 0, -s * 0.02), RUBBER)
	k.box(Vector3(0.28, 0.21, 0.01), Vector3(0.04, 0.2, WALL + 0.005), BLUE)
	k.box(Vector3(0.24, 0.17, 0.012), Vector3(0.04, 0.2, WALL + 0.011), Color.WHITE)
	for i in 6:
		k.box(Vector3([0.03, 0.014, 0.022][i % 3], 0.11, 0.006), Vector3(-0.048 + 0.035 * i, 0.2, WALL + 0.018), DARK, {"rough": 0.74})
	# from the socket up over the edge of the shelf to the end of the coil
	var lead: Array[Vector3] = [Vector3(-0.27, -0.2, WALL + 0.05), Vector3(-0.27, -0.28, WALL + 0.06), Vector3(-0.23, -0.31, WALL + 0.06), Vector3(-0.2, -0.26, WALL + 0.05), Vector3(-0.19, -0.14, WALL + 0.04), Vector3(-0.17, -0.05, WALL + 0.035), Vector3(-0.1, -0.02, WALL + 0.03), END]
	for i in lead.size() - (4 if left else 1):
		k.rod(lead[i], lead[i + 1], 0.011, DARK)
		k.ball(0.011, lead[i + 1], DARK)
	k.box(Vector3(0.1, 0.1, 0.025), Vector3(-0.27, -0.19, WALL + 0.012), Color.WHITE)
	k.box(Vector3(0.04, 0.045, 0.034), Vector3(-0.27, -0.19, WALL + 0.037), DARK, {"rough": 0.74})

static func _laid() -> Basis:
	return Basis(Vector3.UP, deg_to_rad(-12)) * Basis(Vector3.UP, Vector3.BACK, Vector3.RIGHT)

static func _deg(b: Basis) -> Vector3:
	return b.get_euler() * 180.0 / PI

static func _box(k: PropKit, size: Vector3, at: Vector3, color: Color, o: Dictionary) -> void:
	var on := _laid()
	o["rot"] = _deg(on * Basis.from_euler((o.get("rot", Vector3.ZERO) as Vector3) * PI / 180.0))
	o["rough"] = 0.5
	k.box(size, on * at, color, o)

static func _ring(at: Vector3, rot: Vector3, wide: float, high: float) -> Transform3D:
	return Transform3D(_laid(), Vector3.ZERO) * Transform3D(Basis.from_euler(rot * PI / 180.0) * Basis.from_scale(Vector3(wide, high, 1)), at)

## Four turns round a line that bends from `from` by `over` to `to`.
static func _coil(k: PropKit, from: Vector3, over: Vector3, to: Vector3) -> void:
	var points := PackedVector3Array()
	var out := PackedVector3Array()
	for i in 97:
		var t := i / 96.0
		var along := ((over - from) * (1.0 - t) + (to - over) * t).normalized()
		var a := t * 4.5 * TAU
		out.append(along.cross(Vector3.UP) * cos(a) + Vector3.UP * sin(a))
		points.append(from.lerp(over, t).lerp(over.lerp(to, t), t) + out[i] * 0.031 * minf(1.0, minf(t, 1.0 - t) * 9.0))
	var rings: Array[Transform3D] = []
	for i in 97:
		var way := (points[mini(i + 1, 96)] - points[maxi(i - 1, 0)]).normalized()
		var x := out[i].slide(way).normalized()
		rings.append(Transform3D(Basis(x, way.cross(x), way) * Basis.from_scale(Vector3(0.008, 0.008, 1)), points[i]))
	_sweep(k, rings, DARK.lightened(0.04), {"rough": 0.45})

## A smooth skin over rounded squares, one after the other along their +Z.
static func _sweep(k: PropKit, rings: Array[Transform3D], color: Color, o: Dictionary) -> void:
	const N := 20
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in rings.size():
		var turn := rings[i].basis.inverse().transposed()
		for j in N:
			var c := [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]
			var n := c.duplicate()
			for e in 4:
				var r := mini(i + e / 2, rings.size() - 1)
				var a: float = TAU * (j + int(e in [1, 2])) / N
				var p := Vector3(signf(cos(a)) * pow(absf(cos(a)), 0.7), signf(sin(a)) * pow(absf(sin(a)), 0.7), 0)
				c[e] = rings[r] * p
				n[e] = (rings[r].basis.inverse().transposed() * Vector3(p.x * absf(p.x), p.y * absf(p.y), 0)).normalized()
			if i < rings.size() - 1:
				for v: int in [0, 2, 1, 0, 3, 2]:
					st.set_normal(n[v])
					st.add_vertex(c[v])
			if i == 0 or i == rings.size() - 1:
				var ahead := (turn * Vector3.BACK).normalized() * (1.0 if i > 0 else -1.0)
				for p: Vector3 in ([rings[i].origin, c[1], c[0]] if i > 0 else [rings[i].origin, c[0], c[1]]):
					st.set_normal(ahead)
					st.add_vertex(p)
	k._put(st.commit(), Transform3D.IDENTITY, color, o)

static func build_broken(k: PropKit) -> void:
	# the head with its label, the grip with the coil in it, the mouth, the trigger and what was the window
	Pot.loose(k, Vector3(-0.02, 0.0, 0.06), Vector3(0, 24, 8), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, _laid() * Vector3(0, -0.075, 0)), func(q: PropKit) -> void:
			_head(q)
			_label(q, 1.0, BARS)
			_label(q, -1.0, BARS)))
	Pot.loose(k, Vector3(-0.06, 0.0, -0.06), Vector3(0, 52, 0), func(p: PropKit) -> void:
		var on := _laid()
		_handle(p)
		_collar(p, on)
		_coil(p, on * Vector3(0, -0.15, -0.068), on * Vector3(0, -0.2, -0.08), on * Vector3(0.0, -0.26, -0.03)))
	Pot.loose(k, Vector3(0.12, 0.0, 0.05), Vector3(0, -24, 70), func(p: PropKit) -> void: Pot.moved(p, Transform3D(Basis.IDENTITY, _laid() * Vector3(0, -0.077, -0.09)), _mouth))
	Pot.loose(k, Vector3(0.07, -0.01, -0.03), Vector3(0, 40, 0), func(p: PropKit) -> void: p.box(Vector3(0.06, 0.028, 0.032), Vector3.ZERO, LASER.darkened(0.15), {"bevel": 0.008}))
	for i in 5:
		Pot.loose(k, [Vector3(0.16, -0.02, 0.12), Vector3(0.21, -0.02, 0.06), Vector3(0.11, -0.02, 0.14), Vector3(0.19, -0.02, -0.01), Vector3(0.05, -0.02, 0.15)][i], Vector3(-86, 70 * i, 0), func(p: PropKit) -> void:
			Pot.plate(p, Pot.blot(Vector2(0.032, 0.02) * (1.0 - 0.08 * i), 5, 0.45, i * 4.0), 0.008, LASER, {"rough": 0.15, "glow": 0.5}))

## The stiff collar where the cord comes out of the butt.
static func _collar(k: PropKit, on: Basis) -> void:
	k.rod(on * Vector3(0, -0.118, -0.059), on * Vector3(0, -0.15, -0.068), 0.016, DARK, {"top": 0.01})
