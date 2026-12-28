extends RefCounted
const BITE := 0.08
const SHOVE := 0.6
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const SKIN := Color(0.8, 0.1, 0.36)
const RIB := Color(0.93, 0.3, 0.52)
const PLUG := Color(0.97, 0.97, 0.97)
const R := 0.275
const Bits := preload("res://props/plate_stack/build.gd")

## Fifty-five centimetres of rubber to sit on, with the ribs that keep it from slipping, and a white plug.
static func build(k: PropKit) -> void:
	k.stack(1)
	for i in 3:
		_rib(k, -52.0 + 14.5 * i)
	# half the air is out of it: big hollows round its shoulders, and it has sunk
	var hollows := []
	for p: Array in [[8.0, 40.0, 0.2, 0.1], [130.0, 34.0, 0.19, 0.085], [245.0, 42.0, 0.19, 0.09]]:
		hollows.append([at(p[0], p[1], R), p[2], at(p[0], p[1], -p[3])])
	var dents := Bits.dents(hollows)
	Bits.worn(k, _skin, func(p: Vector3) -> Vector3:
		var q: Vector3 = dents.call(p)
		q.y -= maxf(p.y + 0.05, 0.0) * 0.16
		return q, 0.035)
	for p: Array in [[8.0, 40.0], [130.0, 34.0], [245.0, 42.0]]:
		for j in 4:      # creases out of the middle of each
			var a := deg_to_rad(80.0 * j + 25.0 + p[0])
			var way := []
			for n in 5:
				var q := at(p[0] + rad_to_deg(sin(a)) * 0.13 * n + 2.0 * (n % 2), p[1] + rad_to_deg(cos(a)) * 0.1 * n, R + 0.002)
				q = dents.call(q)
				q.y -= maxf(q.y + 0.05, 0.0) * 0.16
				way.append(q)
			Bits.crack(k, way, at(p[0], p[1], 1.0), 0.02, SKIN.darkened(0.6), {"rough": 0.6})
	k.solid_ball(R)
	# from below, so he has his face free under it
	k.grip_a(Vector3(-0.14, -0.235, 0.1), Vector3(0, 0, -1), Vector3(0.45, 0.9, 0))
	k.grip_b(Vector3(0.14, -0.235, 0.1), Vector3(0, 0, -1), Vector3(-0.45, 0.9, 0))

static func _rib(k: PropKit, up: float) -> void:
	var lat := deg_to_rad(up)
	k.ring(R * cos(lat) + 0.009, 0.024, Vector3(0, R * sin(lat), 0), RIB, {"rough": 0.35})

static func _skin(k: PropKit) -> void:
	k.ball(R, Vector3.ZERO, SKIN, {"rough": 0.3})
	for i in range(3, 9):
		_rib(k, -52.0 + 14.5 * i)
	k.cyl(0.03, 0.02, at(0.0, 84.0, R), PLUG)

## On the ball: degrees round from +Z, and up.
static func at(round: float, up: float, r: float) -> Vector3:
	return Vector3(0, 0, r).rotated(Vector3.LEFT, deg_to_rad(up)).rotated(Vector3.UP, deg_to_rad(round))

## A limp piece of the skin with its ribs, `wide` degrees round and from `low` to `high`, its outside to +X.
static func _rag(k: PropKit, wide: float, low: float, high: float, limp: float) -> void:
	for half: Array in [[SKIN, 0.0], [RIB, 0.005]]:
		var up := low
		while up < high:
			var to := minf(up + (10.5 if half[1] == 0.0 else 4.0), high)
			var line := []
			for n in 3:
				var lat := deg_to_rad(lerpf(up, to, n / 2.0))
				line.append([(R + half[1]) * cos(lat), (R + half[1]) * sin(lat)])
			Bits.sweep(k, Transform3D.IDENTITY, line, -wide * 0.5, wide * 0.5, half[0], {"inside": SKIN.darkened(0.35), "thick": 0.006 + half[1], "jag": 9.0, "wave": 0.14, "rough": 0.4})
			up += 10.5 if half[1] == 0.0 else 14.5
	Bits.bend(k, func(p: Vector3) -> Vector3: return Vector3(R + (p.x - R) * (1.0 - limp) + 0.016 * sin(p.y * 24.0 + p.z * 13.0) + 0.012 * sin(p.z * 31.0), p.y, p.z), 0.04)

static func build_broken(k: PropKit) -> void:
	for p: Array in [[150.0, -35.0, 60.0, 0.75, Vector3(-0.08, 0, -0.12), Vector3(0, 20, 90)], [75.0, -30.0, 35.0, 0.6, Vector3(0.24, 0.0, 0.12), Vector3(0, 70, 90)], [62.0, -20.0, 45.0, 0.3, Vector3(-0.26, 0.0, 0.18), Vector3(0, -40, -90)],
			[50.0, -25.0, 25.0, 0.4, Vector3(0.0, 0.0, 0.27), Vector3(0, 130, 90)], [40.0, -30.0, 40.0, 0.5, Vector3(0.33, 0.0, -0.17), Vector3(0, -15, 90)], [30.0, -40.0, 10.0, 0.5, Vector3(-0.46, 0, -0.04), Vector3(0, 60, 90)]]:
		Bits.lump(k, p[4], p[5], _rag.bind(p[0], p[1], p[2], p[3]))
	k.piece(Vector3(0.045, 0.03, 0.045), Vector3(0.47, 0.015, 0.05), PLUG)
