class_name ScriptedInput
extends HumanInput
## A human with a script: the keys are given, and the mouse stands on whatever `cursor` is. What the cursor means is found out
## the way HumanInput does it, so the outline round what the button takes is the one a player sees. A bot can have the keys instead.

var keys := {}                   ## the fields of Intent that are held down
var cursor: Variant              ## a node, a place in the room, or null: straight ahead of him
var bot: Bot


func read(i: Intent, from: Vector3) -> void:
	i.clear()
	if bot:
		bot.read(i, from)
		return
	for k: String in keys:
		i.set(k, keys[k])
	var at := points_to(from, i.move)
	var ro := camera.global_position
	var rd := (at - ro).normalized()
	i.aim = (ro + rd * ((from.y + 1.0 - ro.y) / rd.y) - from).slide(Vector3.UP).normalized()
	i.zone = _zone(ro, rd)
	i.on = _thing(ro, rd)


## The spot in the room the cursor is on.
func points_to(from: Vector3, way := Vector3.ZERO) -> Vector3:
	if cursor is Vector3:
		return cursor
	if cursor is Opponent and is_instance_valid(cursor):
		var o := cursor as Opponent
		return o.body_at() + Vector3.UP * (0.3 if o.is_down() else 1.1)
	if cursor is Prop and is_instance_valid(cursor):
		var p := cursor as Prop
		return p.global_transform * p.center_of_mass
	if way == Vector3.ZERO:
		way = Vector3(sin(_yaw), 0.0, cos(_yaw))
	_yaw = atan2(way.x, way.z)
	return from + Vector3.UP + way.normalized() * 2.0

var _yaw := PI
