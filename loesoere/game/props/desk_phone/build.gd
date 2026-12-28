extends RefCounted
const BITE := 0.6
const SHOVE := 1.0
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"desk_phone_handset"]
const RED := Color(0.72, 0.06, 0.05)
const DARK := Color(0.05, 0.05, 0.06)
const CREAM := Color(0.93, 0.9, 0.8)
const TILT := Vector3(16, 0, 0)            ## the keys slope towards whoever dials
const SPLIT := Color(0.1, 0.01, 0.01)
const UPWARD := Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)      ## a plane that lies face up
const WALL := -0.14                        ## the face of the wall its socket sits on

static func build(k: PropKit) -> void:
	k.box(Vector3(0.25, 0.035, 0.24), Vector3(0, -0.05, 0), RED.darkened(0.25), {"bevel": 0.012})
	k.box(Vector3(0.23, 0.075, 0.2), Vector3(0, -0.012, 0.004), RED, {"rot": TILT, "bevel": 0.022, "rough": 0.35})
	var face := Transform3D(Basis.from_euler(TILT * PI / 180.0), Vector3(0, -0.012, 0.004))
	k.box(Vector3(0.15, 0.014, 0.135), face * Vector3(0, 0.038, 0.027), DARK, {"rot": TILT, "bevel": 0.004})
	for i in 12:
		k.box(Vector3(0.034, 0.018, 0.024), face * Vector3(0.045 * (i % 3 - 1), 0.049, -0.02 + 0.031 * (i / 3)), CREAM, {"rot": TILT, "bevel": 0.005, "rough": 0.5})
	# the cradle: a horn at each end, and the handset across it
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.035, 0.06, 0.06), Vector3(0.062 * s, 0.03, -0.075), RED, {"bevel": 0.012, "rough": 0.35})
	handset(k, Vector3(0, 0.066, -0.075), RED)
	cord(k, Vector3(-0.135, 0.02, -0.07), Vector3(-0.15, -0.055, 0.0), Vector3(-0.11, -0.05, 0.1))
	k.wear()
	# keys knocked out, the shell split from its corner to the cradle, the handset cracked across
	for i: int in [5, 7, 8]:
		k.box(Vector3(0.037, 0.02, 0.027), face * Vector3(0.045 * (i % 3 - 1), 0.0495, -0.02 + 0.031 * (i / 3)), DARK, {"rot": TILT, "bevel": 0.002})
	k.box(Vector3(0.034, 0.018, 0.024), face * Vector3(0.062, 0.062, 0.05), CREAM, {"rot": Vector3(30, 40, 12), "bevel": 0.005, "rough": 0.5})
	var top := flat(face * Transform3D(UPWARD, Vector3(0, 0.039, 0)))
	crack(k, top, [Vector2(0.105, -0.09), Vector2(0.085, -0.05), Vector2(0.1, -0.02), Vector2(0.08, 0.015), Vector2(0.092, 0.04), Vector2(0.03, 0.055), Vector2(0.01, 0.045)], 0.02, SPLIT)
	crack(k, top, [Vector2(-0.105, -0.06), Vector2(-0.082, -0.03), Vector2(-0.1, 0.0), Vector2(-0.085, 0.03)], 0.016, SPLIT)
	var ear := flat(Transform3D(UPWARD, Vector3(0, 0.1055, -0.075)))
	crack(k, ear, [Vector2(0.05, -0.02), Vector2(0.035, -0.004), Vector2(0.055, 0.004), Vector2(0.04, 0.022)], 0.018, SPLIT)
	crack(k, ear, [Vector2(0.04, 0.0), Vector2(0.01, 0.008), Vector2(-0.02, -0.004), Vector2(-0.05, 0.006)], 0.01, SPLIT)
	k.mount()
	socket(k, Vector3(0.24, -0.1, WALL))
	k.rod(Vector3(0.24, -0.1, WALL + 0.05), Vector3(0.17, -0.13, WALL + 0.045), 0.011, DARK, {"rough": 0.6})
	k.rod(Vector3(0.17, -0.13, WALL + 0.045), Vector3(0.09, -0.055, WALL + 0.02), 0.011, DARK, {"rough": 0.6})
	k.solid_box(Vector3(0.25, 0.1, 0.24), Vector3(0, -0.02, 0))
	k.solid_box(Vector3(0.3, 0.06, 0.07), Vector3(0, 0.06, -0.075))
	k.grip_a(Vector3(-0.1, -0.035, 0.03), Vector3(1, 0, 0), Vector3(0, -1, 0))
	k.part(1, Vector3(0, 0.07, -0.075), Vector3(0, 0, 90))

static func handset(k: PropKit, at: Vector3, c: Color) -> void:
	k.box(Vector3(0.19, 0.032, 0.042), at + Vector3(0, 0.022, 0), c, {"bevel": 0.012, "rough": 0.3})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.075, 0.034, 0.046), at + Vector3(0.108 * s, 0.013, 0), c, {"rot": Vector3(0, 0, -20 * s), "bevel": 0.013, "rough": 0.3})
		k.cyl(0.036, 0.035, at + Vector3(0.122 * s, -0.012, 0), DARK, {"top": 0.028, "rough": 0.6})

static func socket(k: PropKit, at: Vector3) -> void:
	k.box(Vector3(0.11, 0.11, 0.016), at + Vector3(0, 0, 0.008), CREAM, {"bevel": 0.006})
	k.box(Vector3(0.05, 0.05, 0.045), at + Vector3(0, 0, 0.035), DARK, {"bevel": 0.01})

## Curled: thick and thin by turns along a bow of three points.
static func cord(k: PropKit, a: Vector3, b: Vector3, c: Vector3) -> void:
	var was := a
	for i in range(1, 15):
		var t := i / 14.0
		var p := a.lerp(b, t).lerp(b.lerp(c, t), t)
		k.rod(was, p, 0.016 if i % 2 else 0.009, DARK, {"rough": 0.6})
		was = p

## The handset is a leftover of its own: here is only what it lay on.
static func build_broken(k: PropKit) -> void:
	lump(k, Vector3(0.23, 0.06, 0.14), Vector3.ZERO, Vector3(0.02, -0.03, 0.07), Vector3(10, 12, 0), func(o: PropKit) -> void:
		slab(o, Transform3D(UPWARD, Vector3.ZERO), [Vector2(-0.115, -0.07), Vector2(0.115, -0.07), Vector2(0.115, 0.04), Vector2(0.07, 0.07), Vector2(0.03, 0.045), Vector2(-0.02, 0.075), Vector2(-0.06, 0.05), Vector2(-0.115, 0.065)], 0.045, RED, {"rough": 0.35})
		slab(o, Transform3D(UPWARD, Vector3(0, 0.024, 0)), [Vector2(-0.075, -0.062), Vector2(0.075, -0.062), Vector2(0.075, 0.04), Vector2(0.03, 0.035), Vector2(-0.02, 0.055), Vector2(-0.075, 0.045)], 0.012, DARK)
		for i: int in [0, 1, 3, 4, 5, 8]:
			o.box(Vector3(0.034, 0.018, 0.024), Vector3(0.045 * (i % 3 - 1), 0.035, -0.018 + 0.031 * (i / 3)), CREAM, {"bevel": 0.005, "rough": 0.5}))
	lump(k, Vector3(0.22, 0.09, 0.1), Vector3.ZERO, Vector3(-0.03, -0.02, -0.08), Vector3(-8, -14, 7), func(o: PropKit) -> void:
		slab(o, Transform3D(UPWARD, Vector3.ZERO), [Vector2(-0.11, -0.03), Vector2(-0.05, -0.05), Vector2(-0.01, -0.02), Vector2(0.04, -0.05), Vector2(0.09, -0.02), Vector2(0.11, 0.05), Vector2(-0.11, 0.05)], 0.05, RED, {"rough": 0.35})
		for s: float in [1.0, -1.0]:
			o.box(Vector3(0.035, 0.06, 0.06), Vector3(0.062 * s, 0.045, 0.01), RED, {"bevel": 0.012, "rough": 0.35}))
	lump(k, Vector3(0.24, 0.03, 0.2), Vector3.ZERO, Vector3(0.05, -0.06, -0.02), Vector3(0, 34, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.24, 0.018, 0.2), Vector3.ZERO, RED.darkened(0.35), {"bevel": 0.006})
		o.box(Vector3(0.15, 0.012, 0.09), Vector3(0.03, 0.013, -0.05), Color(0.08, 0.35, 0.16), {"bevel": 0.002})
		for x: float in [-0.02, 0.05]:
			o.cyl(0.02, 0.03, Vector3(x, 0.02, -0.05), CREAM.darkened(0.45)))
	lump(k, Vector3(0.26, 0.03, 0.12), Vector3.ZERO, Vector3(-0.02, -0.055, 0.21), Vector3(0, -6, 0), func(o: PropKit) -> void:
		cord(o, Vector3(-0.14, 0, -0.05), Vector3(-0.12, 0, 0.08), Vector3(0.0, 0, 0.02))
		cord(o, Vector3(0.0, 0, 0.02), Vector3(0.11, 0, -0.03), Vector3(0.15, 0, 0.05)))
	lump(k, Vector3(0.07, 0.02, 0.07), Vector3.ZERO, Vector3(0.15, -0.06, 0.12), Vector3(0, 0, 0), func(o: PropKit) -> void:
		slab(o, Transform3D(UPWARD, Vector3.ZERO), [Vector2(-0.035, -0.03), Vector2(0.03, -0.035), Vector2(0.005, 0.04)], 0.016, RED, {"rough": 0.35}))
	for i in 4:
		k.piece(Vector3(0.034, 0.02, 0.026), [Vector3(-0.13, -0.06, 0.06), Vector3(0.13, -0.05, 0.03), Vector3(0.09, -0.06, 0.18), Vector3(-0.13, -0.06, -0.03)][i], CREAM, {"rot": Vector3(0, 31 * i, 0)})


# --- what the things next to it break into as well: this belongs in PropKit

## A loose piece of many shapes. `made` builds them where they sit on something whole; `size` and `middle` are the box round them there.
static func lump(k: PropKit, size: Vector3, middle: Vector3, at: Vector3, rot: Vector3, made: Callable) -> void:
	k.piece(size, at, DARK, {"rot": rot})
	var body := k.root.get_child(-1)
	body.get_node("Mesh").free()
	var own := PropKit.new(body)
	made.call(own)
	own.bake()
	var mesh := body.get_node("Mesh") as Node3D
	mesh.owner = k.root
	mesh.position = -middle

## A plate with any outline, `pts` across and up in the plane of `xf`: a shard, a torn sheet.
static func slab(k: PropKit, xf: Transform3D, pts: PackedVector2Array, thick: float, c: Color, o := {}) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tris := Geometry2D.triangulate_polygon(pts)
	var area := 0.0
	for i in pts.size():
		area += pts[i].cross(pts[(i + 1) % pts.size()])
	for s: float in [0.5, -0.5]:
		for i in range(0, tris.size(), 3):
			var p: Array[Vector3] = []
			for j in 3:
				p.append(xf * Vector3(pts[tris[i + j]].x, pts[tris[i + j]].y, thick * s))
			PropKit._tri(st, p[0], p[1], p[2], xf.basis.z.normalized() * signf(s))
	for i in pts.size():
		var a := pts[i]
		var b := pts[(i + 1) % pts.size()]
		var out := Vector2(b.y - a.y, a.x - b.x).normalized() * signf(area)
		PropKit._quad(st, [xf * Vector3(a.x, a.y, thick * 0.5), xf * Vector3(b.x, b.y, thick * 0.5), xf * Vector3(b.x, b.y, -thick * 0.5), xf * Vector3(a.x, a.y, -thick * 0.5)], (xf.basis * Vector3(out.x, out.y, 0)).normalized())
	k._put(st.commit(), Transform3D.IDENTITY, c, o)

## A crack along `pts` in a surface: `on` makes a place on it of across and up. Widest where it starts and nothing where it
## ends, or with `leaf` pointed at both ends.
static func crack(k: PropKit, on: Callable, pts: PackedVector2Array, wide: float, c: Color, leaf := false) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var n := pts.size() - 1
	var edge: Array = []
	for i in n + 1:
		var t := i / float(n)
		var side := (pts[mini(i + 1, n)] - pts[maxi(i - 1, 0)]).orthogonal().normalized() * wide * 0.5 * (4.0 * t * (1.0 - t) if leaf else 1.0 - t)
		edge.append([pts[i] - side, pts[i] + side])
	for i in n:
		var mid := (pts[i] + pts[i + 1]) * 0.5
		var at: Vector3 = on.call(mid)
		var out := ((on.call(mid + Vector2(0.001, 0)) as Vector3) - at).cross((on.call(mid + Vector2(0, 0.001)) as Vector3) - at).normalized()
		PropKit._quad(st, [on.call(edge[i][0]), on.call(edge[i + 1][0]), on.call(edge[i + 1][1]), on.call(edge[i][1])], out)
	k._put(st.commit(), Transform3D.IDENTITY, c, {"rough": 0.95})

static func flat(xf: Transform3D) -> Callable:
	return func(p: Vector2) -> Vector3: return xf * Vector3(p.x, p.y, 0)
