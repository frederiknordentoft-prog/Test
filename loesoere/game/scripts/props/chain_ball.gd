class_name ChainBall
extends Node3D
## A ball on a chain at the end of a shaft. It is seen to hang, to trail behind and to fly on; what it strikes with is always the
## ball on a chain that is stretched straight out, as it is when the blow lands and when it is thrown. Made by PropKit.chain.

const LINKS := 8
const G := 9.8
const LOSES := 0.02                ## of its speed in a tick
const STRAIGHT := 9                ## ticks before it lands it begins to be flung out,
const AFTER := 7.0                 ## and so many after it has, it hangs by itself again
const HIM_M := 0.3                 ## so far from the middle of him it stays, and the ball outside that
const LIES := 0.12                 ## and let go of it is stretched out again, so much of the way in a tick

var _from: Vector3                 ## where the chain leaves the shaft, and where the ball is at the end of it (space of the thing)
var _rest: Vector3
var _r := 0.1
var _ball: Node3D
var _links: Array[MeshInstance3D] = []
var _at := Vector3.INF             ## and is now (world)
var _was := Vector3.ZERO
var _tick := -1
var _flung := 0.0


static func on(p: Prop) -> ChainBall:
	if not p.has_node("Chain"):
		return null
	var c := ChainBall.new()
	var ends := p.get_node("Chain") as Node3D
	c._from = ends.position
	c._rest = ends.position + ends.basis.y * float(ends.get_meta(&"long"))
	c._r = ends.get_meta(&"r")
	c._ball = p.get_node("Ball") as Node3D
	p.add_child(c)
	return c


func _ready() -> void:
	var ring := TorusMesh.new()
	ring.outer_radius = 0.034
	ring.inner_radius = 0.015
	ring.rings = 10
	ring.ring_segments = 6
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.7, 0.72, 0.77)
	m.roughness = 0.4
	ring.material = m
	for i in LINKS:
		var mi := MeshInstance3D.new()
		mi.mesh = ring
		_links.append(mi)
		add_child(mi)
	_draw(_rest)


func _physics_process(_delta: float) -> void:
	var p := get_parent() as Prop
	if p.holder != null or not _at.is_finite():
		return
	# out of his hands it stretches itself, and lies there
	var now := (p.global_transform.affine_inverse() * _at).lerp(_rest, LIES)
	_at = p.global_transform * now
	if now.distance_to(_rest) < 0.01:
		_at = Vector3.INF
		now = _rest
	_draw(now)


## Once a tick, when the hands have put the shaft where it is.
func step(xf: Transform3D, by: Actor) -> void:
	var tip := xf * _from
	var out := xf * _rest
	var long := _from.distance_to(_rest)
	if not _at.is_finite():
		_at = out
		_was = out
	var now := Engine.get_physics_frames()
	if now != _tick:
		_tick = now
		var v := (_at - _was) * (1.0 - LOSES)
		_was = _at
		_at += v + Vector3.DOWN * G / 3600.0
		_flung = _how_far(by)
	_at.y = maxf(_at.y, _r)
	if by:
		var off := (_at - by.global_position).slide(Vector3.UP)
		if off.length() < HIM_M + _r:
			_at += (off.normalized() if off.length() > 0.01 else by.facing()) * (HIM_M + _r - off.length())
	var way := _at - tip
	if _flung > 0.0:
		way = way.normalized().slerp((out - tip).normalized(), _flung) * lerpf(way.length(), long, _flung)
	_at = tip + way.limit_length(long)
	_draw(xf.affine_inverse() * _at)


## How much of the swing is in it: 1 when it lands.
func _how_far(by: Actor) -> float:
	var r := by.runner if by else null
	if r == null or not r.active() or r.def.impulse_ns <= 0.0 or r.def.id == &"kick":
		return 0.0
	var to := r.def.contact_tick() - r.tick
	return smoothstep(0.0, 1.0, 1.0 - to / float(STRAIGHT)) if to >= 0 else maxf(1.0 + to / AFTER, 0.0)


func _draw(at: Vector3) -> void:
	_ball.position = at - _rest
	var way := at - _from
	# slack it hangs in a bow, and every other link stands on its edge
	var slack := sqrt(maxf(_from.distance_squared_to(_rest) - way.length_squared(), 0.0)) * 0.4
	var down := (get_parent() as Node3D).global_basis.inverse() * Vector3.DOWN if is_inside_tree() else Vector3.DOWN
	var end := at - way.normalized() * _r
	var last := _from
	var side := way.cross(Vector3(0.31, 0.2, 0.9)).normalized()
	for i in LINKS:
		var t := (i + 1.0) / LINKS
		var next := _from.lerp(end, t) + down * slack * 4.0 * t * (1.0 - t)
		var y := (next - last).normalized()
		side = side.slide(y).normalized()
		var n := side if i % 2 else side.cross(y)
		_links[i].transform = Transform3D(Basis(y.cross(n), n, y).scaled_local(Vector3(0.75, 1.0, maxf(next.distance_to(last) / 0.05, 0.6))), (last + next) * 0.5)
		last = next
