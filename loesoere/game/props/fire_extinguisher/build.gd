extends RefCounted
const BITE := 1.4
const MAT := Defs.Mat.METAL
const HOLD_S := 0.45
const ATTACKS := ["heave_light", "long_heavy"]
const Chair := preload("res://props/office_chair/build.gd")
const RED := Color(0.78, 0.08, 0.06)
const DARK := Color(0.08, 0.08, 0.09)
const WHITE := Color(0.93, 0.92, 0.88)
const BRASS := Color(0.75, 0.68, 0.35)
const STEEL := Color(0.62, 0.63, 0.65)
const R := 0.085
const DOME: Array[Vector2] = [Vector2(R, 0.15), Vector2(0.079, 0.172), Vector2(0.06, 0.191), Vector2(0.03, 0.2), Vector2(0.0, 0.202)]

static func build(k: PropKit) -> void:
	k.cyl(0.088, 0.03, Vector3(0, -0.27, 0), DARK)
	k.cyl(0.026, 0.07, Vector3(0, 0.22, 0), BRASS, {"metal": 0.8, "rough": 0.35})
	lever(k, Vector3.ZERO)
	k.hose(Vector3(0.02, 0.22, 0), Vector3(0.12, 0.1, 0.03), Vector3.DOWN, Vector3(0, 0.258, 0.06))
	k.stack(1)
	bottle(k, 0.12, DOME, [])
	k.stack(2)
	bottle(k, -0.26, [Vector2(R, 0.12)], [])
	# stove in on the side and at the front, the paint gone round it
	k.wear()
	var dents := [[Vector3(-0.075, 0.0, 0.04), 0.12, 0.05], [Vector3(0.03, -0.17, 0.08), 0.09, 0.035]]
	bottle(k, -0.26, [Vector2(R, 0.12)], dents)
	shell(k, [Vector2(R + 0.0015, 0.01), Vector2(R + 0.0015, 0.09)], STEEL, {"dents": dents, "from": 0.74, "to": 0.9, "torn": 0.012, "metal": 0.4, "rough": 0.4})
	shell(k, [Vector2(R + 0.0015, -0.21), Vector2(R + 0.0015, -0.15)], STEEL, {"dents": dents, "from": 0.0, "to": 0.13, "torn": 0.012, "metal": 0.4, "rough": 0.4})
	k.mount()
	k.box(Vector3(0.12, 0.34, 0.015), Vector3(0, 0.0, -0.105), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.2, 0.03, 0.03), Vector3(0, 0.08, -0.09), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.2, 0.03, 0.05), Vector3(0, -0.2, -0.08), Color(0.55, 0.56, 0.58), {"metal": 0.7, "rough": 0.4})
	k.solid_cyl(0.095, 0.5, Vector3(0, -0.03, 0))
	k.solid_box(Vector3(0.05, 0.1, 0.16), Vector3(0, 0.25, 0.04))
	k.center_of_mass(Vector3(0, -0.06, 0))
	k.grip_a(Vector3(0, 0.2, 0.0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, 0.27, 0.07), Vector3(0, -1, 0.2), Vector3(0, 0, -1))

## The steel from `foot` up, with the white band where it comes by.
static func bottle(k: PropKit, foot: float, up: Array[Vector2], dents: Array) -> void:
	if foot < 0.0:
		shell(k, [Vector2(R, foot), Vector2(R, -0.115)], RED, {"dents": dents, "rough": 0.35})
		shell(k, [Vector2(R, -0.115), Vector2(R, 0.015)], WHITE, {"dents": dents})
	shell(k, ([Vector2(R, maxf(foot, 0.015))] as Array[Vector2]) + up, RED, {"dents": dents, "rough": 0.35})

static func lever(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(0.03, 0.018, 0.16), at + Vector3(0, 0.27, 0.04), DARK, {"rot": Vector3(-14, 0, 0)})
	k.box(Vector3(0.03, 0.018, 0.15), at + Vector3(0, 0.245, 0.04), DARK)

const STEP := 0.025

## A thin wall round the Y axis. `line` is its outline from the foot up (radius, height). In `o`, beside colour and gloss:
## from and to (which part of the way round, 0-1, 0 at +Z), dents ([where, how far round it, how deep]), torn (how ragged
## its open ends are, m), inside (a colour: it is seen from there too), and xf (where it stands).
static func shell(k: PropKit, line: Array[Vector2], color: Color, o := {}) -> void:
	var from := float(o.get("from", 0.0)) * TAU
	var to := float(o.get("to", 1.0)) * TAU
	var torn := float(o.get("torn", 0.0))
	var whole := to - from > TAU - 0.01
	var rows: Array[Vector2] = [line[0]]
	for i in line.size() - 1:
		var n := maxi(1, ceili(line[i].distance_to(line[i + 1]) / STEP))
		for j in n:
			rows.append(line[i].lerp(line[i + 1], (j + 1.0) / n))
	var sides := maxi(3, roundi(28.0 * (to - from) / TAU))
	var net: Array[PackedVector3Array] = []
	for r in rows.size():
		var row := PackedVector3Array()
		for s in sides + 1:
			var a := lerpf(from, to, s / float(sides))
			var h := rows[r].y
			var rag := torn * (sin((s % sides if whole else s) * 1.9 + r) + 0.2 * (-1.0 if s % 2 else 1.0))
			if r == 0 or r == rows.size() - 1:
				h += rag
			if not whole and (s == 0 or s == sides):
				a += torn * 0.7 * sin(r * 1.7) / maxf(rows[r].x, 0.01)
			row.append(dented(Vector3(sin(a) * rows[r].x, h, cos(a) * rows[r].x), o.get("dents", [])))
		net.append(row)
	for out: bool in [true, false] if o.has("inside") else [true]:
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for r in rows.size() - 1:
			for s in sides:
				var q := [net[r][s], net[r + 1][s], net[r + 1][s + 1], net[r][s + 1]]
				for i: int in [0, 1, 2, 0, 2, 3] if out else [0, 2, 1, 0, 3, 2]:
					st.add_vertex(q[i])
		st.generate_normals()
		k._put(st.commit(), o.get("xf", Transform3D.IDENTITY), color if out else o["inside"], o)

static func dented(p: Vector3, dents: Array) -> Vector3:
	var out := p
	for d: Array in dents:
		var near := 1.0 - (p.distance_to(d[0]) / float(d[1]))
		if near > 0.0:
			out -= p.slide(Vector3.UP).normalized() * float(d[2]) * smoothstep(0.0, 0.8, near)
	return out

static func build_broken(k: PropKit) -> void:
	var inside := Color(0.3, 0.3, 0.32)
	Chair.loose(k, Vector3(0.17, 0.26, 0.17), Vector3(-0.09, -0.14, 0), Vector3(12, 20, 16), func(p: PropKit) -> void:
		p.cyl(0.088, 0.03, Vector3(0, -0.13, 0), DARK)
		shell(p, [Vector2(R, -0.13), Vector2(R, 0.02)], RED, {"rough": 0.35, "inside": inside})
		shell(p, [Vector2(R, 0.02), Vector2(R, 0.11)], WHITE, {"torn": 0.028, "inside": inside}))
	Chair.loose(k, Vector3(0.17, 0.2, 0.17), Vector3(0.12, 0.02, 0.05), Vector3(28, 0, -62), func(p: PropKit) -> void:
		shell(p, [Vector2(R, -0.08), Vector2(R, 0.0), Vector2(0.079, 0.022), Vector2(0.06, 0.041), Vector2(0.03, 0.05), Vector2(0, 0.052)] as Array[Vector2], RED, {"rough": 0.35, "torn": 0.025, "inside": inside})
		p.cyl(0.026, 0.07, Vector3(0, 0.07, 0), BRASS, {"metal": 0.8, "rough": 0.35}))
	Chair.loose(k, Vector3(0.04, 0.04, 0.18), Vector3(0.27, 0.03, -0.06), Vector3(0, 50, 0), func(p: PropKit) -> void: lever(p, Vector3(0, -0.257, -0.04)))
	Chair.loose(k, Vector3(0.1, 0.04, 0.3), Vector3(-0.02, -0.18, 0.2), Vector3(0, 70, 0), func(p: PropKit) -> void:
		var way := [Vector3(0.05, 0, -0.17), Vector3(-0.02, 0.01, -0.12), Vector3(-0.045, 0, -0.05), Vector3(-0.02, 0, 0.02), Vector3(0, 0, 0.07)]
		for i in 4:
			p.rod(way[i], way[i + 1], 0.013, DARK)
			p.ball(0.013, way[i + 1], DARK)
		p.rod(way[4], Vector3(0.01, 0, 0.19), 0.018, DARK, {"top": 0.048}))
	for i in 3:
		Chair.loose(k, Vector3(0.12, 0.13, 0.03), [Vector3(-0.26, -0.18, 0.1), Vector3(0.02, -0.2, -0.17), Vector3(0.27, -0.18, 0.16)][i], Vector3(-75, 60 * i, 10), func(p: PropKit) -> void:
			shell(p, [Vector2(R, -0.06), Vector2(R, 0.06)], WHITE if i == 1 else RED, {"from": -0.13, "to": 0.13, "torn": 0.02, "rough": 0.35, "inside": inside, "xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -R))}))
