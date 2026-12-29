extends PropTrait
## So sharp that nothing stops it: it goes on through everybody in the arc, and through what stands by the row for as long as it is on its
## way, also when it has landed. A band in the air behind the edge shows where it went.

const GOES_ON := 9                 ## ticks after it has landed
const NEAR_M := 0.16               ## it takes a new handful of what stands there for every so many m
const EDGE_WIDE := 0.24
const COLOR := Color(0.55, 0.9, 1.0, 0.7)
var _left := 0
var _ns := 0.0
var _was := Transform3D.IDENTITY
var _took: Array[Vector3] = []
var _trail: Trail
var _ball := PhysicsShapeQueryParameters3D.new()


func setup() -> void:
	_ball.shape = SphereShape3D.new()
	(_ball.shape as SphereShape3D).radius = 0.1
	_ball.collision_mask = Layers.GOODS


func hits_all(_heavy: bool) -> bool:
	return true


func on_swing(by: Actor, heavy: bool) -> void:
	super(by, heavy)
	if _trail == null and by.runner.swinging():
		_trail = Trail.behind(prop, room(), EDGE_WIDE)
		_trail.at = _along(0.8)
		_trail.color = COLOR


func on_hit(e: HitEvent, _victim: Actor, _thrown: bool) -> void:
	fired(e.point)


func on_contact(by: Actor, _hits: int, _heavy: bool) -> void:
	_left = GOES_ON if Goods.one else 1
	_ns = by.runner.def.impulse_ns
	_was = prop.global_transform
	_took.assign(by.sweep.goods)


func tick(_delta: float) -> void:
	if _left > 0 and prop.holder:
		_left -= 1
		_cuts(prop.holder as Actor)
	if _trail and (_left == 0 and not (prop.holder and (prop.holder as Actor).runner.swinging()) or prop.holder == null):
		_trail.done()
		_trail = null


func on_break(_at: Vector3, _v: Vector3) -> void:
	if _trail:
		_trail.done()


## So far out on it from the hand, 0..1, in its own space.
func _along(t: float) -> Vector3:
	var b := prop.bounds()
	return Vector3(b.get_center().x, lerpf(0.0, b.end.y, t), b.get_center().z)


func _cuts(by: Actor) -> void:
	var e := HitEvent.new()
	e.attacker = by
	e.prop = prop
	e.impulse_ns = _ns
	var at: Array[Vector3] = []
	for t: float in [0.95, 0.6, 0.25] if Goods.one else []:
		var on := prop.global_transform * _along(t)
		_ball.transform.origin = on
		for hit in prop.get_world_3d().direct_space_state.intersect_shape(_ball, 2):
			var near := Goods.nearest(hit["collider"], on)
			if (_took + at).all(func(p: Vector3) -> bool: return p.distance_to(near) > NEAR_M):
				at.append(near)
				e.swing = (on - _was * _along(t)) * 60.0
	_was = prop.global_transform
	if at.is_empty():
		return
	_took.append_array(at)
	e.point = at[0]
	e.direction = by.facing()
	Events.goods_struck.emit(e, at)
