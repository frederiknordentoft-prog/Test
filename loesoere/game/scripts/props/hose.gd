class_name Hose
extends Node3D
## A horn on a hose, as on a fire extinguisher. Hung up along the thing it is only looks. To spray, the other hand takes the
## horn and brings it out in front of him, and the first one shifts to the lever and lets the thing hang from it.
## Made by PropKit.hose as markers: Valve, where the hose leaves the thing; Horn, where the horn hangs, mouth along +Y;
## Lever, how the thing hangs from a hand.

const TAKE := 0.25               ## a tick: 4 ticks for the hand to get to the horn and 4 to bring it out
const HANG_UP := 0.12
const MOUTH := 0.15              ## from the hand to the mouth of the horn, m
const SPEED := 14.0              ## of the powder at the mouth, m/s; it stops by itself after the `reach` of the jet
const RINGS := 14
const SIDES := 7
const DARK := Color(0.08, 0.08, 0.09)

var out := 0.0                   ## 0 hung up, 1 the hand is on the horn, 2 out in front of him
var _valve: Vector3
var _hung: Transform3D
var _lever: Transform3D
var _horn := Node3D.new()        ## as it is now (space of the thing)
var _tube := ImmediateMesh.new()
var _jet: CPUParticles3D
var _dry := 0                    ## ticks since powder last came


static func on(p: Prop) -> Hose:
	if not p.has_node("Horn"):
		return null
	var h := Hose.new()
	h._valve = (p.get_node("Valve") as Node3D).position
	h._hung = (p.get_node("Horn") as Node3D).transform
	h._lever = (p.get_node("Lever") as Node3D).transform
	p.add_child(h)
	return h


func _ready() -> void:
	var m := StandardMaterial3D.new()
	m.albedo_color = DARK
	m.roughness = 0.6
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	add_child(_horn)
	_part(0.015, 0.02, -0.05, 0.05, m)
	_part(0.02, 0.05, 0.05, MOUTH, m)
	var mi := MeshInstance3D.new()
	mi.mesh = _tube
	mi.material_override = m
	add_child(mi)
	_jet = ImpactFx.jet(_horn, MOUTH)
	_horn.transform = _hung
	_draw_tube()


func _part(from_r: float, to_r: float, from: float, to: float, m: Material) -> void:
	var c := CylinderMesh.new()
	c.bottom_radius = from_r
	c.top_radius = to_r
	c.height = to - from
	c.cap_top = false
	c.radial_segments = 14
	c.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = c
	mi.position.y = (from + to) * 0.5
	_horn.add_child(mi)


func _physics_process(_delta: float) -> void:
	_dry += 1
	if _jet and (_dry > 5 or not is_out()):            # longer than any blow drags, in which it goes on
		_jet.emitting = false
	if (get_parent() as Prop).holder == null and out > 0.0:
		step(false)
		place(Transform3D.IDENTITY, Transform3D.IDENTITY)


## Once a tick by the body that holds it, before the hands are placed.
func step(wanted: bool) -> void:
	out = move_toward(out, 2.0 if wanted else 0.0, TAKE if wanted else HANG_UP)


func is_out() -> bool:
	return out >= 2.0


## The horn where the thing is `held` and the horn pointed as in `aim` (both world), as far as it has got out.
func place(held: Transform3D, aim: Transform3D) -> void:
	var at := _hung.interpolate_with(held.affine_inverse() * aim, smoothstep(1.0, 2.0, out)) if out > 1.0 else _hung
	if at != _horn.transform:
		_horn.transform = at
		_draw_tube()


func main_grip(plain: Transform3D, left: bool) -> Transform3D:
	var lever := _lever * Transform3D(Basis(Vector3.UP, PI if left else 0.0), Vector3.ZERO)
	return plain.interpolate_with(lever, smoothstep(0.0, 2.0, out))


func other_grip(plain: Transform3D) -> Transform3D:
	return plain.interpolate_with(_horn.transform, clampf(out, 0.0, 1.0))


## The mouth of the horn, +Y the way it points (world).
func mouth() -> Transform3D:
	return (get_parent() as Node3D).global_transform * _horn.transform * Transform3D(Basis.IDENTITY, Vector3.UP * MOUTH)


## Powder comes this tick, and stops `reach` m from the mouth.
func blow(reach: float) -> void:
	_dry = 0
	if _jet:
		_jet.damping_min = SPEED * SPEED / (2.0 * reach) * 0.95
		_jet.damping_max = _jet.damping_min * 1.15
		_jet.emitting = true


## How far from the mouth the first of the powder is after `t` seconds, m.
static func front(t: float, reach: float) -> float:
	var x := minf(t * SPEED / (2.0 * reach), 1.0)
	return reach * x * (2.0 - x)


func _draw_tube() -> void:
	var to := _horn.transform * Vector3(0.0, -0.04, 0.0)
	var slack := 0.05 + _valve.distance_to(to) * 0.4
	var a := _valve + Vector3(slack, 0.0, 0.0)
	var b := to - _horn.basis.y * slack
	_tube.clear_surfaces()
	_tube.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	var ring: Array[Vector3] = []
	var side := Vector3.BACK
	for i in RINGS + 1:
		var t := i / float(RINGS)
		var at := _valve.bezier_interpolate(a, b, to, t)
		var along := _valve.bezier_derivative(a, b, to, t).normalized()
		side = side.slide(along).normalized()
		var now: Array[Vector3] = []
		for k in SIDES:
			now.append(side.rotated(along, TAU * k / SIDES))
		for k in SIDES if i > 0 else 0:
			var n := (k + 1) % SIDES
			for v: Array in [[ring, k], [now, k], [now, n], [ring, k], [now, n], [ring, n]]:
				var r: Vector3 = v[0][v[1]]
				_tube.surface_set_normal(r)
				_tube.surface_add_vertex((_last if v[0] == ring else at) + r * 0.012)
		ring = now
		_last = at
	_tube.surface_end()

var _last := Vector3.ZERO
