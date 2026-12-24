class_name Cloud
extends Node3D
## Powder in the air. Opponents cannot see through it; the player, from above, must still see what it did to them.

static var _all: Array[Cloud] = []
var radius := 1.7
var life := 5.0
var _age := 0.0


static func puff(room: Node3D, at: Vector3, r: float, seconds: float) -> void:
	if room == null:
		return
	var c := Cloud.new()
	c.radius = r
	c.life = seconds
	room.add_child(c)
	c.global_position = Vector3(at.x, maxf(at.y, 0.5), at.z)
	ImpactFx.powder(c, r, seconds)


static func jet(room: Node3D, at: Vector3, dir: Vector3, reach: float) -> void:
	if room == null:
		return
	var c := Cloud.new()
	c.radius = 0.7
	c.life = 1.4
	room.add_child(c)
	c.global_position = at + dir * reach * 0.55
	ImpactFx.jet(room, at, dir, reach)


## Is there powder between the two?
static func hides(a: Vector3, b: Vector3) -> bool:
	for c in _all:
		var p := Geometry3D.get_closest_point_to_segment(c.global_position, a + Vector3.UP * 1.2, b + Vector3.UP * 1.2)
		if p.distance_to(c.global_position) < c.radius * 0.85:
			return true
	return false


func _enter_tree() -> void:
	_all.append(self)
	add_to_group("clouds")


func _exit_tree() -> void:
	_all.erase(self)


func _physics_process(delta: float) -> void:
	_age += delta
	if _age >= life:
		queue_free()
