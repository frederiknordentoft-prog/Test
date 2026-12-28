extends RefCounted
const BITE := 0.8
const SHOVE := 1.1
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.PLASTIC
const ALU := Color(0.6, 0.62, 0.65)
const DARK := Color(0.05, 0.05, 0.06)
const KEY := Color(0.3, 0.31, 0.34)
const SCREEN := Color(0.05, 0.42, 0.5)
const PAPER := Color(0.8, 0.84, 0.86)
const W := 0.4
const D := 0.27
const LEAN := Vector3(-18, 0, 0)

## Open, the screen to +Z.
static func build(k: PropKit) -> void:
	var y := -0.125
	k.box(Vector3(W, 0.022, D), Vector3(0, y, 0), ALU, {"bevel": 0.007, "metal": 0.3, "rough": 0.4})
	k.box(Vector3(W - 0.04, 0.006, 0.135), Vector3(0, y + 0.01, -0.045), DARK, {"bevel": 0.002})
	for i in 40:
		k.box(Vector3(0.028, 0.01, 0.026), Vector3(0.0345 * (i % 10 - 4.5), y + 0.014, -0.094 + 0.032 * (i / 10)), KEY, {"bevel": 0.003})
	k.box(Vector3(0.11, 0.004, 0.068), Vector3(0, y + 0.011, 0.077), ALU.darkened(0.35), {"bevel": 0.001})
	k.cyl(0.013, W - 0.08, Vector3(0, y + 0.012, -D * 0.5), DARK, {"rot": Vector3(0, 0, 90), "rough": 0.6})
	var lid := Transform3D(Basis.from_euler(LEAN * PI / 180.0), Vector3(0, y + 0.012, -D * 0.5))
	k.box(Vector3(W, 0.25, 0.014), lid * Vector3(0, 0.127, -0.004), ALU, {"rot": LEAN, "bevel": 0.006, "metal": 0.3, "rough": 0.4})
	k.box(Vector3(W - 0.012, 0.238, 0.006), lid * Vector3(0, 0.127, 0.003), DARK, {"rot": LEAN, "bevel": 0.002})
	k.box(Vector3(W - 0.045, 0.2, 0.004), lid * Vector3(0, 0.13, 0.006), SCREEN, {"rot": LEAN, "bevel": 0.001, "glow": 0.6})
	# what he was working on
	k.box(Vector3(0.2, 0.14, 0.004), lid * Vector3(-0.055, 0.135, 0.008), PAPER, {"rot": LEAN, "bevel": 0.001, "glow": 0.5})
	k.box(Vector3(0.2, 0.022, 0.004), lid * Vector3(-0.055, 0.195, 0.01), Color(0.95, 0.5, 0.1), {"rot": LEAN, "bevel": 0.001, "glow": 0.4})
	for i in 4:
		k.box(Vector3(0.026, 0.03 + 0.02 * ((i * 3) % 4), 0.004), lid * Vector3(-0.115 + 0.04 * i, 0.085 + 0.01 * ((i * 3) % 4), 0.01), SCREEN.darkened(0.3), {"rot": LEAN, "bevel": 0.001})
	for i in 3:
		k.box(Vector3(0.05, 0.03, 0.004), lid * Vector3(0.115, 0.19 - 0.045 * i, 0.008), [Color(0.95, 0.8, 0.2), Color(0.85, 0.2, 0.2), Color(0.3, 0.75, 0.35)][i], {"rot": LEAN, "bevel": 0.001, "glow": 0.4})
	k.cyl(0.03, 0.004, lid * Vector3(0, 0.127, -0.012), PAPER, {"rot": LEAN + Vector3(90, 0, 0), "rough": 0.5})
	k.wear()
	for c: Array in [[Vector3(0.05, 0.13, 0.013), 0.24, 38.0], [Vector3(0.02, 0.16, 0.013), 0.17, -32.0], [Vector3(0.1, 0.09, 0.013), 0.13, 80.0]]:
		k.box(Vector3(c[1], 0.012, 0.004), lid * (c[0] as Vector3), DARK, {"rot": LEAN + Vector3(0, 0, c[2]), "bevel": 0.001})
	for i in 3:
		k.box(Vector3(0.028, 0.01, 0.026), Vector3(0.1 + 0.03 * i, y + 0.028, 0.05 + 0.025 * (i % 2)), KEY, {"rot": Vector3(15, 40 * i, 10)})
	k.solid_box(Vector3(W, 0.03, D), Vector3(0, y, 0))
	k.solid_box(Vector3(W, 0.25, 0.03), lid * Vector3(0, 0.127, 0), LEAN)
	k.grip_a(Vector3(0, y, D * 0.5 - 0.035), Vector3(0, 0, -1), Vector3(0, 1, 0))

## Lid and keyboard, each snapped in two.
static func build_broken(k: PropKit) -> void:
	var tear: Array[Vector2] = [Vector2(0.0, -0.125), Vector2(0.03, -0.06), Vector2(-0.01, -0.01), Vector2(0.035, 0.05), Vector2(0.01, 0.125)]
	for s: float in [-1.0, 1.0]:
		var back: Array[Vector2] = [Vector2(0.2 * s, 0.125), Vector2(0.2 * s, -0.125)]
		var glass: Array[Vector2] = [Vector2(0.178 * s, 0.103), Vector2(0.178 * s, -0.097)]
		for p in tear:
			back.append(p + Vector2(0.012 * s, 0))
			glass.append(Vector2(p.x + 0.022 * s, clampf(p.y, -0.097, 0.103)))
		var mid := Vector3(0.1 * s, 0, 0)
		Torn.lump(k, Vector3(0.2, 0.25, 0.02), mid, Vector3(0.115 * s, -0.03, -0.15 + 0.02 * s), Vector3(-52 - 8 * s, -11 * s, 5 * s), func(o: PropKit) -> void:
			Torn.slab(o, Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.004)), back, 0.014, ALU, {"metal": 0.3, "rough": 0.4})
			Torn.slab(o, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.004)), back, 0.006, DARK)
			Torn.slab(o, Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.008)), glass, 0.004, SCREEN)
			if s < 0.0:
				o.box(Vector3(0.12, 0.13, 0.004), Vector3(-0.1, 0.005, 0.011), PAPER, {"bevel": 0.001})
				o.box(Vector3(0.12, 0.022, 0.004), Vector3(-0.1, 0.07, 0.013), Color(0.95, 0.5, 0.1), {"bevel": 0.001})
				for i in 3:
					o.box(Vector3(0.026, 0.03 + 0.02 * ((i * 3) % 4), 0.004), Vector3(-0.138 + 0.038 * i, -0.04 + 0.01 * ((i * 3) % 4), 0.013), SCREEN.darkened(0.3), {"bevel": 0.001})
			else:
				for i in 3:
					o.box(Vector3(0.05, 0.03, 0.004), Vector3(0.12, 0.063 - 0.045 * i, 0.011), [Color(0.95, 0.8, 0.2), Color(0.85, 0.2, 0.2), Color(0.3, 0.75, 0.35)][i], {"bevel": 0.001})
			for c: Array in [[Vector2(0.06, 0.04), Vector2(0.09, 0.05), Vector2(0.12, 0.02), Vector2(0.17, 0.04)], [Vector2(0.05, 0.0), Vector2(0.08, -0.03), Vector2(0.1, -0.02), Vector2(0.14, -0.09)]]:
				var line := PackedVector2Array(c)
				for i in line.size():
					line[i].x *= s
				Torn.crack(o, Torn.flat(Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.0165))), line, 0.012, DARK))
		Torn.lump(k, Vector3(0.2, 0.025, 0.25), mid, Vector3(0.12 * s, -0.12 + 0.01 * s, 0.045), Vector3(0, -12 * s, 3 * s), func(o: PropKit) -> void:
			var up := Transform3D(Torn.UPWARD, Vector3.ZERO)
			Torn.slab(o, up, back, 0.02, ALU, {"metal": 0.3, "rough": 0.4})
			o.box(Vector3(0.155, 0.006, 0.135), Vector3(0.105 * s, 0.01, -0.04), DARK, {"bevel": 0.002})
			for i in 20:
				if i % 7 != 3:
					o.box(Vector3(0.027, 0.01, 0.026), Vector3((0.042 + 0.032 * (i % 5)) * s, 0.014, -0.088 + 0.032 * (i / 5)), KEY, {"bevel": 0.003})
			o.box(Vector3(0.055, 0.004, 0.06), Vector3(0.05 * s, 0.011, 0.078), ALU.darkened(0.35), {"bevel": 0.001}))
	for i in 4:
		k.piece(Vector3(0.028, 0.012, 0.028), [Vector3(-0.02, -0.1, 0.16), Vector3(0.05, -0.11, 0.18), Vector3(0.01, -0.09, 0.02), Vector3(-0.09, -0.11, 0.19)][i], KEY, {"rot": Vector3(0, 27 * i, 0)})
