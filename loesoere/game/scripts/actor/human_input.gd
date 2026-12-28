class_name HumanInput
extends RefCounted
## Keyboard and mouse, or the first controller. Whatever was touched last decides how the player aims.
## With the mouse on an opponent's head, on one of his arms or on his legs that is where he aims; with a controller RB is the head.

const WIDE_M := 0.45           ## so far to the side of him the cursor is still on him, m
const HEAD_M := Vector2(1.35, 2.15)   ## and from here to here up him it is on his head
const LEGS_M := Vector2(-0.35, 0.6)
const SIDE_M := {0: 0.15, -1: 0.05}   ## so far to the side of the middle of him it is on that arm, or on that leg
const THING_M := 0.3           ## beside a thing by no more than this the cursor means it, m
const POINTS_M := 1.35         ## the right stick all the way over points this far from his chest on the screen: half way, a lower shelf
const CHEST_M := 0.9
const AIMS_M := 1.0            ## on the floor, or at somebody who stands, he aims at what is this far above the cursor's place on the floor

var camera: Camera3D
var pad := false
var _seen := {}                ## pressed since the last tick, and perhaps let go again


## In slow motion there is time for a whole press between two ticks.
func note(event: InputEvent) -> void:
	if event.is_pressed() and not event.is_echo():
		if event is InputEventKey:
			_seen["key%d" % (event as InputEventKey).physical_keycode] = true
		elif event is InputEventMouseButton:
			_seen["mouse%d" % (event as InputEventMouseButton).button_index] = true
		elif event is InputEventJoypadButton:
			_seen["pad%d" % (event as InputEventJoypadButton).button_index] = true


func _key(k: Key) -> bool:
	return Input.is_physical_key_pressed(k) or _seen.has("key%d" % k)


func _mouse(b: MouseButton) -> bool:
	return Input.is_mouse_button_pressed(b) or _seen.has("mouse%d" % b)


func _button(b: JoyButton) -> bool:
	return Input.is_joy_button_pressed(0, b) or _seen.has("pad%d" % b)


func read(i: Intent, from: Vector3) -> void:
	i.clear()
	var stick := Vector2(Input.get_joy_axis(0, JOY_AXIS_LEFT_X), Input.get_joy_axis(0, JOY_AXIS_LEFT_Y))
	var look := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y))
	var keys := Vector2(
		float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)),
		float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W)))
	if stick.length() > 0.25 or look.length() > 0.3 or Input.is_joy_button_pressed(0, JOY_BUTTON_X):
		pad = true
	elif keys != Vector2.ZERO or Input.get_last_mouse_velocity().length() > 40.0 or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
		pad = false
	var m := stick * clampf(inverse_lerp(0.2, 0.95, stick.length()), 0.0, 1.0) if stick.length() > 0.2 else keys
	m = m.limit_length(1.0)
	i.move = Vector3(m.x, 0.0, m.y)
	if pad:
		if look.length() > 0.3:
			i.aim = Vector3(look.x, 0.0, look.y).normalized()
			i.on = points_at(from, look)
		i.zone = 1 if Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER) else 0
	elif camera:
		var mouse := camera.get_viewport().get_mouse_position()
		var ro := camera.project_ray_origin(mouse)
		var rd := camera.project_ray_normal(mouse)
		_point(i, from, ro, rd)
	i.attack = _mouse(MOUSE_BUTTON_LEFT) or _button(JOY_BUTTON_X)
	i.kick = _key(KEY_E) or _button(JOY_BUTTON_Y)
	i.grab = _mouse(MOUSE_BUTTON_RIGHT) or _button(JOY_BUTTON_B)
	i.dodge = _key(KEY_SPACE) or _button(JOY_BUTTON_A)
	i.parry = _key(KEY_SHIFT) or _button(JOY_BUTTON_LEFT_SHOULDER)
	i.restart = _key(KEY_R) or _button(JOY_BUTTON_START)
	_seen.clear()


## What it means that the cursor is there.
func _point(i: Intent, from: Vector3, ro: Vector3, rd: Vector3) -> void:
	var on := _on_him(ro, rd)
	i.zone = int(on.x)
	i.side = int(on.y)
	i.on = _thing(ro, rd)
	if rd.y < -0.01:
		i.aim = (_place(from, ro, rd, i.on) - from).slide(Vector3.UP).normalized()


## The place he goes for: where the cursor is on a thing, on somebody lying down or on what stands there for good. Taken a metre up
## it was behind his back when the thing was low and near him.
func _place(from: Vector3, ro: Vector3, rd: Vector3, on: Prop) -> Vector3:
	var man := _somebody(ro, rd)
	if man == null:
		var space := camera.get_world_3d().direct_space_state
		var into := ro
		for wall in camera.get_tree().get_nodes_in_group(&"unseen"):
			into = ro + rd * maxf((float(wall.get_meta(&"inside")) - ro.z) / minf(rd.z, -0.01), 0.0)
		for mask: int in [Layers.PROPS | Layers.RAGDOLL | Layers.GOODS, Layers.WORLD]:
			var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(into, into + rd * 40.0, mask))
			if not hit.is_empty() and (mask != Layers.WORLD or (hit["collider"] as Node).has_meta(&"stuff") or _beside(hit["position"])):
				return hit["position"]
			if on:
				return ro + rd * (((on.global_transform * on.center_of_mass).y - ro.y) / rd.y)
	return ro + rd * ((from.y + AIMS_M - ro.y) / rd.y)


## The floor just beside something that stands there and can be smashed.
func _beside(at: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = SphereShape3D.new()
	(q.shape as SphereShape3D).radius = THING_M
	q.transform.origin = at
	q.collision_mask = Layers.WORLD
	return camera.get_world_3d().direct_space_state.intersect_shape(q, 8).any(func(hit: Dictionary) -> bool:
		return (hit["collider"] as Node).has_meta(&"whole"))


## Who stands under the cursor.
func _somebody(ro: Vector3, rd: Vector3) -> Opponent:
	for n in camera.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var near := Geometry3D.get_closest_points_between_segments(ro, ro + rd * 40.0, o.global_position, o.global_position + Vector3.UP * HEAD_M.y)
		if not o.is_down() and near[0].distance_to(near[1]) < WIDE_M:
			return o
	return null


## What the right stick points at, seen on the screen.
func points_at(from: Vector3, look: Vector2) -> Prop:
	if camera == null:
		return null
	var eye := camera.global_position
	var at := from + Vector3.UP * CHEST_M + (camera.global_basis.x * look.x - camera.global_basis.y * look.y) * POINTS_M
	return _thing(eye, (at - eye).normalized())


## The thing the cursor is on, or the one just beside it.
func _thing(from: Vector3, dir: Vector3) -> Prop:
	var hit := camera.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + dir * 40.0, Layers.PROPS))
	if not hit.is_empty() and (hit["collider"] as Prop).can_grab():
		return hit["collider"]
	var best: Prop = null
	var near := THING_M
	for n in camera.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var off := (p.global_transform * p.center_of_mass - from).cross(dir).length()
		if off < near and p.can_grab():
			near = off
			best = p
	return best


## Where on an opponent it is, seen from the camera: the zone, and the side of him.
func _on_him(from: Vector3, dir: Vector3) -> Vector2i:
	for n in camera.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		if o.is_down() or absf(dir.z) < 0.01:
			continue
		var at := from + dir * ((o.global_position.z - from.z) / dir.z)
		var up := at.y - o.global_position.y
		var off := at.x - o.global_position.x
		if absf(off) < WIDE_M:
			if up > HEAD_M.x and up < HEAD_M.y:
				return Vector2i(1, 0)
			if up > LEGS_M.x and up <= HEAD_M.x:
				var zone := -1 if up < LEGS_M.y else 0
				return Vector2i(zone, int(signf(off)) if absf(off) > float(SIDE_M[zone]) else 0)
	return Vector2i.ZERO
