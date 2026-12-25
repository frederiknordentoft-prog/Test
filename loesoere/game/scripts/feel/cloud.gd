class_name Cloud
extends Node3D
## Powder in the air. Opponents cannot see through it; the player, from above, must still see what it did to them.

static var _all: Array[Cloud] = []
var radius := 1.7
var life := 5.0
var steam := false                ## out of the wet itself, so the wet does not take it
var _age := 0.0


static func puff(room: Node3D, at: Vector3, r: float, seconds: float, steam := false) -> void:
	if room == null:
		return
	var c := Cloud.new()
	c.steam = steam
	c.radius = r
	c.life = seconds
	room.add_child(c)
	c.global_position = Vector3(at.x, maxf(at.y, 0.5), at.z)
	ImpactFx.powder(c, r, seconds)
	for n in room.get_tree().get_nodes_in_group("patches"):
		var p := n as FloorPatch
		if p.near(c.global_position, r * 0.5) and Substances.meet(p.substance(), Substances.POWDER) == Substances.Effect.SETTLES:
			c.settle()


static func jet(room: Node3D, at: Vector3, dir: Vector3, reach: float) -> void:
	if room == null:
		return
	var c := Cloud.new()
	c.radius = 0.7
	c.life = 1.4
	room.add_child(c)
	c.global_position = at + dir * reach * 0.55


## Is there powder between the two?
static func hides(a: Vector3, b: Vector3) -> bool:
	if Substances.meet(Substances.POWDER, Substances.SIGHT) != Substances.Effect.HIDES:
		return false
	for c in _all:
		var p := Geometry3D.get_closest_point_to_segment(c.global_position, a + Vector3.UP * 1.2, b + Vector3.UP * 1.2)
		if p.distance_to(c.global_position) < c.radius * 0.85:
			return true
	return false


## Wet: it comes down out of the air at once.
func settle() -> void:
	if steam:
		return
	life = minf(life, _age + 0.4)


func _enter_tree() -> void:
	_all.append(self)
	add_to_group("clouds")


func _exit_tree() -> void:
	_all.erase(self)


func _physics_process(delta: float) -> void:
	_age += delta
	if _age >= life:
		queue_free()
