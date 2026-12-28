extends RefCounted
const BITE := 0.08
const SHOVE := 0.5
const MAT := Defs.Mat.FABRIC
const Bits := preload("res://props/stand_mixer/build.gd")
const CLOTH := Color(0.52, 0.22, 0.62)
const LIGHT := Color(0.58, 0.29, 0.68)
const SEAM := Color(0.24, 0.08, 0.3)
const BEANS := Color(0.97, 0.96, 0.95)         ## the brightest there is, so that is what runs out over the floor
const FLOOR := -0.33
const PANELS := 6
const ROUND_IT := 96                   ## corners of the cloth the way round, and from the button down
const DOWN_IT := 56
const HEART := Vector3(0, 0.17, 0)     ## every point of the cloth is seen from in here
const BUTTON := Vector3(0, 0.64, -0.27)

## A broad slumped bag: a low fat seat somebody has sat a deep dent in, and a rounded back that leans over behind it.
static func build(k: PropKit) -> void:
	k._put(_cloth(), Transform3D.IDENTITY, BEANS, {"rough": 1.0})
	for l: Dictionary in k._layers["Mesh"].values():      # one cloth, shaded softly from corner to corner
		(l["mat"] as StandardMaterial3D).vertex_color_use_as_albedo = true
		(l["mat"] as StandardMaterial3D).vertex_color_is_srgb = true
	for i in range(1, PANELS):             # none down the front: that whole side is the seat
		for j in range(3, 46):
			k.rod(_skin(i, j / 56.0), _skin(i, (j + 1) / 56.0), 0.008, SEAM)
	k.ball(0.07, _skin(0, 0.0) + Vector3(0, 0.0, 0), SEAM, {"squash": Vector3(1, 0.35, 1), "rot": Vector3(-25, 0, 0)})
	k.wear()
	# a seam has burst: the beans are on their way out
	k.ball(0.1, _skin(1.0, 0.4) + Vector3(-0.04, -0.05, -0.03), CLOTH.darkened(0.7), {"squash": Vector3(1.1, 0.9, 1.1)})
	for i in 16:
		k.ball(0.022 + 0.004 * (i % 3), _skin(1.0 + 0.22 * sin(i * 2.4), 0.4 + 0.045 * (i % 6)) + Vector3(0.01, 0.01, 0.0), BEANS)
	for i in 9:
		k.ball(0.024, Vector3(0.3 + 0.05 * ((i * 4) % 7), FLOOR + 0.022, 0.36 + 0.035 * (i % 4)), BEANS)
	k.solid_cyl(0.43, 0.32, Vector3(0, FLOOR + 0.16, 0.02))
	k.solid_cyl(0.27, 0.3, Vector3(0, FLOOR + 0.45, -0.2))
	k.center_of_mass(Vector3(0, FLOOR + 0.22, 0))
	# under the front of it, so the rest is up behind his head and not over his face
	k.grip_a(Vector3(-0.27, FLOOR + 0.08, 0.36), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.27, FLOOR + 0.08, 0.36), Vector3(0, 0, -1), Vector3(-1, 0, 0))

## A point of the cloth: `u` counts the seams round it from the front, `v` goes from the button (0) to under it (1).
static func _skin(u: float, v: float) -> Vector3:
	var up := (BUTTON - HEART).normalized()
	var a := TAU * u / PANELS
	var way := up.rotated(Vector3.RIGHT, PI * v).rotated(up, a)
	var near := 0.05
	while near < 0.9 and _off(HEART + way * near, u) < 0.0:
		near += 0.02
	var far := near
	near -= 0.02
	for i in 12:
		var mid := (near + far) * 0.5
		if _off(HEART + way * mid, u) < 0.0:
			near = mid
		else:
			far = mid
	return HEART + way * near + Vector3(0, FLOOR, 0)

## How near a seam it is, 0-0.5. None at the very front.
static func _seam(u: float) -> float:
	return 0.5 if u < 0.5 or u > PANELS - 0.5 else absf(u - roundf(u))

## How far a point is outside the bag, `u` seams round it.
static func _off(p: Vector3, u: float) -> float:
	var seam := _seam(u)
	var d := maxf(_full(p) + 0.022 * exp(-seam * seam / 0.006), 0.0 - p.y)
	var dent := 0.35 - p.distance_to(Vector3(0, 0.655, 0.15))
	var h := maxf(0.15 - absf(d - dent), 0.0) / 0.15
	# soft folds run out from where he sat
	var folds := 0.012 * sin(atan2(p.x, p.z - 0.14) * 8.0 + 0.9) * smoothstep(0.1, 0.26, Vector2(p.x, p.z - 0.14).length()) * exp(-dent * dent / 0.01)
	return maxf(d, dent) + h * h * 0.15 * 0.25 + folds

## The bag before anybody sat in it.
static func _full(p: Vector3) -> float:
	var seat := _egg(p - Vector3(0, 0.2, 0.03), Vector3(0.5, 0.25, 0.48))
	var back := _egg(p - Vector3(0, 0.37, -0.22), Vector3(0.36, 0.3, 0.25))
	var h := maxf(0.16 - absf(seat - back), 0.0) / 0.16
	return minf(seat, back) - h * h * 0.16 * 0.25

static func _egg(p: Vector3, r: Vector3) -> float:
	var a := (p / r).length()
	return a * (a - 1.0) / maxf((p / r / r).length(), 0.001)

static func _cloth() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in DOWN_IT + 1:
		for i in ROUND_IT + 1:
			var u := i * PANELS / float(ROUND_IT)
			var v := clampf(j / float(DOWN_IT), 0.002, 0.998)
			var at := _skin(u, v)
			var out := (_skin(u + 0.03, v) - _skin(u - 0.03, v)).cross(_skin(u, minf(v + 0.008, 0.999)) - _skin(u, maxf(v - 0.008, 0.001))).normalized()
			var p := at - Vector3(0, FLOOR, 0)
			var deep := smoothstep(0.0, 0.17, -_full(p)) if p.y > 0.1 else 0.0
			var seam := _seam(u)
			st.set_normal(-out if out.dot(p - HEART) < 0.0 else out)
			st.set_color((LIGHT if u < 1.0 or u > PANELS - 1.0 else CLOTH).darkened(0.5 * deep + 0.18 * exp(-seam * seam / 0.01)))
			st.add_vertex(at)
	for j in DOWN_IT:
		for i in ROUND_IT:
			var a := j * (ROUND_IT + 1) + i
			var c := a + ROUND_IT + 1
			for n: int in [a, a + 1, c + 1, a, c + 1, c]:
				st.add_index(n)
	return st.commit()

static func build_broken(k: PropKit) -> void:
	# the cloth in soft rags with a bit of the seam along each, and the beans in heaps and one by one
	for i in 6:
		var w := 0.19 + 0.03 * (i % 3)
		var edge := Bits.torn_edge(PackedVector2Array([Vector2(-w, -0.14), Vector2(w * 0.8, -0.17), Vector2(w, 0.1), Vector2(0.0, 0.17), Vector2(-w * 0.9, 0.12)]), 0.014, i)
		Bits.rag(k, edge, Vector3(0.28 * (i % 3 - 1), 0.03 * (i % 2) - 0.02, 0.22 * (i / 3) - 0.13), Vector3(0, 47 * i, 0), LIGHT if i % 2 else CLOTH, CLOTH.darkened(0.45), 0.09, i, func(c: PropKit, on: Callable) -> void:
			for j in 9:
				c.rod(on.call(Vector2(-w * 0.86 + 0.17 * w * j, -0.1)), on.call(Vector2(-w * 0.86 + 0.17 * w * (j + 1), -0.1)), 0.008, SEAM))
	for i in 5:
		var a := i * 2.1
		Bits.chunk(k, Vector3(0.13, 0.05, 0.13), Vector3(sin(a) * 0.09 * i, 0.05, cos(a) * 0.075 * i), Vector3(0, 33 * i, 0), func(c: PropKit) -> void:
			for j in 11:
				c.ball(0.024, Vector3(sin(j * 2.4) * 0.024 * sqrt(j), 0.03 - 0.0045 * j, cos(j * 2.4) * 0.024 * sqrt(j)), BEANS))
	for i in 14:
		var a := i * 2.4
		Bits.chunk(k, Vector3.ONE * 0.045, Vector3(sin(a) * 0.12 * sqrt(i), 0.02 * (i % 4) - 0.02, cos(a) * 0.09 * sqrt(i)), Vector3.ZERO, func(c: PropKit) -> void: c.ball(0.024, Vector3.ZERO, BEANS))
