class_name HumanInput
extends RefCounted
## Keyboard and mouse, or the first controller. Whatever was touched last decides how the player aims.
## With the mouse on an opponent's head, on one of his arms or on his legs that is where he aims; with a controller RB is the head.

const WIDE_M := 0.45           ## so far to the side of him the cursor is still on him: on the part of him it is nearest, m
const HIGH_M := 2.0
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
	i.on = _thing(ro, rd)
	if on:
		i.who = on["who"]
		i.zone = 1 if on["bone"] == "Head" else 0
		i.part = Limbs.part_of(on["bone"]) if i.zone == 0 else &""
		if i.zone == 0 and i.part == &"":
			i.part = Limbs.BODY
		elif i.part in [Limbs.LEG_L, Limbs.LEG_R]:
			i.zone = -1
	if on or rd.y < -0.01:
		i.spot = on["at"] if on else _place(i, from, ro, rd)
		i.aim = (i.spot - from).slide(Vector3.UP).normalized()


## The place he goes for: where the cursor is on a thing, on somebody lying down or on what stands there for good. Taken a metre up
## it was behind his back when the thing was low and near him.
func _place(i: Intent, from: Vector3, ro: Vector3, rd: Vector3) -> Vector3:
	var space := camera.get_world_3d().direct_space_state
	var into := ro
	for wall in camera.get_tree().get_nodes_in_group(&"unseen"):
		into = ro + rd * maxf((float(wall.get_meta(&"inside")) - ro.z) / minf(rd.z, -0.01), 0.0)
	for mask: int in [Layers.PROPS | Layers.RAGDOLL | Layers.GOODS, Layers.WORLD]:
		var hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(into, into + rd * 40.0, mask))
		if hit:
			_stands(i, hit, into)
		if not hit.is_empty() and (mask != Layers.WORLD or (hit["collider"] as Node).has_meta(&"stuff") or _beside(hit["position"])):
			return hit["position"]
		if i.on:
			return ro + rd * (((i.on.global_transform * i.on.center_of_mass).y - ro.y) / rd.y)
	return ro + rd * ((from.y + AIMS_M - ro.y) / rd.y)


## On goods it is these he means, and not a thing near by; through glass it is the glass, for that has to go first.
func _stands(i: Intent, hit: Dictionary, from: Vector3) -> void:
	var it := hit["collider"] as CollisionObject3D
	if it.collision_layer == Layers.GOODS:
		var before := camera.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, hit["position"], Layers.WORLD))
		if before and (before["collider"] as Node).has_meta(&"glass"):
			hit = before
	elif i.on or not it.has_meta(&"whole"):
		return
	i.stands = hit["collider"]
	i.at = hit["position"]


## The floor just beside something that stands there and can be smashed.
func _beside(at: Vector3) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.shape = SphereShape3D.new()
	(q.shape as SphereShape3D).radius = THING_M
	q.transform.origin = at
	q.collision_mask = Layers.WORLD
	return camera.get_world_3d().direct_space_state.intersect_shape(q, 8).any(func(hit: Dictionary) -> bool:
		return (hit["collider"] as Node).has_meta(&"whole"))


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


## Who of those on their feet it is on, on which bone of his, and where: the first the eye meets there, as he stands this tick with his
## arms up or down. Beside all of him it is the bone it is nearest to. Empty: on nobody.
func _on_him(from: Vector3, dir: Vector3) -> Dictionary:
	var hit := camera.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + dir * 40.0, Layers.RAGDOLL))
	if hit:
		var o := (hit["collider"] as Node).get_meta(&"actor") as Opponent
		if o and not o.is_down():
			return {"who": o, "bone": (hit["collider"] as PhysicalBone3D).bone_name, "at": hit["position"]}
	var best := {}
	var least := INF
	for n in camera.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var foot := o.global_position
		var by := Geometry3D.get_closest_points_between_segments(from, from + dir * 40.0, foot, foot + Vector3.UP * HIGH_M)
		if o.is_down() or by[0].distance_to(by[1]) > WIDE_M:
			continue
		for bone: String in o.ragdoll.bones:
			if o.limbs.lacks(bone):
				continue
			var c := o.ragdoll._capsule(o.ragdoll.bones[bone])
			var near := Geometry3D.get_closest_points_between_segments(from, from + dir * 40.0, c[0], c[1])
			var off := near[0].distance_to(near[1]) - float(c[2])
			if off < least:
				least = off
				best = {"who": o, "bone": bone, "at": near[0]}
	return best
