extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const Bits := preload("res://props/paint_bucket/build.gd")
const Shovel := preload("res://props/shovel/build.gd")
const STEEL := Color(0.76, 0.78, 0.81)
const EDGE := Color(0.3, 0.32, 0.36)
const GRIP := Color(0.88, 0.25, 0.02)
const DARK := Color(0.07, 0.07, 0.08)
const BRASS := Color(0.85, 0.6, 0.15)
const TURN := -50.0                     ## flat side up when it lies down
const LEAN := -20.0                     ## of the head
const THICK := 0.036
## Seen from the front, anticlockwise. The neck, the round back and the solid jaw are one piece, with the floor of the mouth out to the right.
const SOLID: Array[Vector2] = [Vector2(-0.022, -0.085), Vector2(0.022, -0.08), Vector2(0.05, -0.052), Vector2(0.074, -0.012), Vector2(0.078, 0.026),
	Vector2(-0.03, 0.026), Vector2(-0.03, 0.114), Vector2(-0.046, 0.114), Vector2(-0.072, 0.086), Vector2(-0.084, 0.042), Vector2(-0.078, 0.0), Vector2(-0.056, -0.045)]
## The one that slides: its flat face looks straight at the other one's.
const SLIDER: Array[Vector2] = [Vector2(0.03, 0.033), Vector2(0.09, 0.033), Vector2(0.086, 0.066), Vector2(0.066, 0.096), Vector2(0.046, 0.114), Vector2(0.03, 0.114)]

const BITTEN: Array[Vector2] = [Vector2(0.03, 0.033), Vector2(0.09, 0.033), Vector2(0.086, 0.06), Vector2(0.072, 0.056), Vector2(0.066, 0.076), Vector2(0.046, 0.074), Vector2(0.04, 0.09), Vector2(0.03, 0.084)]

## An adjustable one, 46 cm: the mouth is square and opens upwards, the screw that moves the one jaw sits under it.
static func build(k: PropKit) -> void:
	k.stack(1)
	handle(k)
	k.stack(2)
	plate(k, SLIDER, THICK + 0.004)
	k.main()
	k.box(Vector3(0.04, 0.16, 0.026), at(0, 0.02), STEEL, {"rot": rot(), "rough": 0.35})
	k.box(Vector3(0.016, 0.09, 0.03), at(0, 0.0), EDGE, {"rot": rot()})
	jaw(k)
	screw(k)
	k.wear()            # the point is off the jaw that slides, the rubber is torn to the steel, and rust has got hold
	plate(k, BITTEN, THICK + 0.004)
	var turn := Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), Vector3.ZERO)
	for s: float in [1.0, -1.0]:
		var face := turn * Transform3D(Basis(Vector3.UP, 0.0 if s > 0.0 else PI), Vector3.ZERO)
		Bits.slab(k, [Vector2(-0.0225, -0.09), Vector2(-0.006, -0.1), Vector2(-0.012, -0.115), Vector2(0.01, -0.128), Vector2(0.002, -0.143), Vector2(0.0225, -0.155), Vector2(0.0225, -0.118), Vector2(0.012, -0.104), Vector2(0.0225, -0.088), Vector2(0.004, -0.078)], 0.001, STEEL.darkened(0.12), {"rough": 0.5}, face * Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.0133)))
		Bits.slab(k, [Vector2(-0.0225, -0.185), Vector2(0.0, -0.175), Vector2(0.012, -0.19), Vector2(-0.004, -0.2), Vector2(-0.0225, -0.212)], 0.001, STEEL.darkened(0.12), {"rough": 0.5}, face * Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.0133)))
		var mid := Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)) * Basis(Vector3.BACK, deg_to_rad(LEAN)), head(Vector2.ZERO)) * Transform3D(Basis(Vector3.UP, 0.0 if s > 0.0 else PI), Vector3.ZERO)
		Shovel.rust(k, mid * Transform3D(Basis.IDENTITY, Vector3(-0.052 * s, 0.05, 0.0183)), 0.021, 0.0)
		Shovel.rust(k, mid * Transform3D(Basis.IDENTITY, Vector3(-0.028 * s, -0.045, 0.0183)), 0.019, 2.0)
	k.solid_box(Vector3(0.045, 0.34, 0.035), at(0, -0.09), rot())
	k.solid_box(Vector3(0.16, 0.18, 0.04), head(Vector2(0, 0.024)), rot(0, 0, LEAN))
	k.center_of_mass(at(0, 0.03))
	k.grip_a(at(0, -0.16), Vector3(0, 1, 0), at(1, 0))

## The rubber with the eye it hangs by.
static func handle(k: PropKit) -> void:
	k.box(Vector3(0.046, 0.2, 0.026), at(0, -0.14), GRIP, {"rot": rot(), "bevel": 0.008, "rough": 0.9})
	k.ring(0.032, 0.018, at(0, -0.245), GRIP, {"rot": rot(90)})

## The solid jaw, the slot the other one runs in, and the window for the screw.
static func jaw(k: PropKit) -> void:
	plate(k, SOLID, THICK)
	k.box(Vector3(0.106, 0.012, THICK - 0.008), head(Vector2(0.024, 0.029)), DARK, {"rot": rot(0, 0, LEAN)})
	k.box(Vector3(0.066, 0.034, THICK + 0.004), head(Vector2(0.025, -0.006)), DARK, {"rot": rot(0, 0, LEAN)})

static func screw(k: PropKit) -> void:
	for i in 3:
		k.rod(head(Vector2(0.0 + 0.018 * i, -0.006)), head(Vector2(0.013 + 0.018 * i, -0.006)), 0.024, BRASS)

## A flat piece of the head cut to a shape: bright faces, dark all the way round, so the shape shows on any floor.
static func plate(k: PropKit, shape: Array[Vector2], thick: float) -> void:
	var n := shape.size()
	var inner := PackedVector2Array()
	for i in n:
		var a := (shape[i] - shape[posmod(i - 1, n)]).normalized().orthogonal()
		var b := (shape[(i + 1) % n] - shape[i]).normalized().orthogonal()
		inner.append(shape[i] - (a + b) / (1.0 + a.dot(b)) * 0.005)
	var face := SurfaceTool.new()
	var edge := SurfaceTool.new()
	face.begin(Mesh.PRIMITIVE_TRIANGLES)
	edge.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tris := Geometry2D.triangulate_polygon(inner)
	for s: float in [1.0, -1.0]:
		var top := Vector3.BACK * thick * 0.5 * s
		var low := Vector3.BACK * (thick * 0.5 - 0.005) * s
		for i in range(0, tris.size(), 3):
			PropKit._tri(face, flat(inner[tris[i]]) + top, flat(inner[tris[i + 1]]) + top, flat(inner[tris[i + 2]]) + top, Vector3.BACK * s)
		for i in n:
			var j := (i + 1) % n
			var out := flat((shape[j] - shape[i]).normalized().orthogonal())
			PropKit._quad(edge, [flat(inner[i]) + top, flat(inner[j]) + top, flat(shape[j]) + low, flat(shape[i]) + low], (out + Vector3.BACK * s).normalized())
			PropKit._quad(edge, [flat(shape[i]) + low, flat(shape[j]) + low, flat(shape[j]), flat(shape[i])], out)
	var xf := Transform3D(Basis.from_euler(rot(0, 0, LEAN) * PI / 180.0), head(Vector2.ZERO))
	k._put(face.commit(), xf, STEEL, {"rough": 0.35})
	k._put(edge.commit(), xf, EDGE, {"rough": 0.4})

static func flat(p: Vector2) -> Vector3:
	return Vector3(p.x, p.y, 0)

static func at(x: float, y: float, z := 0.0) -> Vector3:
	return Vector3(x, y, z).rotated(Vector3.UP, deg_to_rad(TURN))

static func head(p: Vector2) -> Vector3:
	p = p.rotated(deg_to_rad(LEAN)) + Vector2(0.008, 0.125)
	return at(p.x, p.y)

static func rot(x := 0.0, y := 0.0, z := 0.0) -> Vector3:
	return Vector3(x, TURN + y, z)

static func build_broken(k: PropKit) -> void:      # lying flat, as they would
	var flat := Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), Vector3.ZERO)
	Bits.loose(k, Vector3(-0.08, -0.12, -0.1), Shovel.lying(25.0), jaw)
	Bits.loose(k, Vector3(0.05, -0.12, -0.12), Shovel.lying(-40.0), func(o: PropKit) -> void: plate(o, SLIDER, THICK + 0.004))
	Bits.loose(k, Vector3(0.12, -0.1, -0.02), Vector3(10, 70, 0), func(o: PropKit) -> void:
		screw(o)
		o.rod(head(Vector2(-0.008, -0.006)), head(Vector2(0.06, -0.006)), 0.008, EDGE))
	Bits.loose(k, Vector3(-0.03, 0.16, 0.13), Shovel.lying(-65.0), func(o: PropKit) -> void:
		handle(o)
		Bits.slab(o, [Vector2(-0.02, -0.06), Vector2(0.02, -0.06), Vector2(0.02, 0.01), Vector2(0.008, -0.008), Vector2(-0.004, 0.02), Vector2(-0.02, -0.004)], 0.026, STEEL, {"rough": 0.35}, flat))
	Bits.loose(k, Vector3(0.05, 0.0, 0.04), Shovel.lying(-100.0), func(o: PropKit) -> void:
		Bits.slab(o, [Vector2(-0.02, 0.0), Vector2(-0.004, 0.024), Vector2(0.008, -0.004), Vector2(0.02, 0.014), Vector2(0.02, 0.06), Vector2(0.004, 0.045), Vector2(-0.008, 0.065), Vector2(-0.02, 0.05)], 0.026, STEEL, {"rough": 0.35}, flat))
