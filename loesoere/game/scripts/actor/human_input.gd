class_name HumanInput
extends RefCounted
## Keyboard and mouse, or the first controller. Whatever was touched last decides how the player aims.
## With the mouse on an opponent's head or legs that is where he aims; with a controller RB is the head.

const WIDE_M := 0.45           ## so far to the side of him the cursor is still on him, m
const HEAD_M := Vector2(1.35, 2.15)   ## and from here to here up him it is on his head
const LEGS_M := Vector2(-0.35, 0.6)

var camera: Camera3D
var pad := false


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
		i.zone = 1 if Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER) else 0
	elif camera:
		var mouse := camera.get_viewport().get_mouse_position()
		var ro := camera.project_ray_origin(mouse)
		var rd := camera.project_ray_normal(mouse)
		if rd.y < -0.01:
			var at := ro + rd * ((from.y + 1.0 - ro.y) / rd.y)
			i.aim = (at - from).slide(Vector3.UP).normalized()
		i.zone = _zone(ro, rd)
	i.attack = Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or Input.is_joy_button_pressed(0, JOY_BUTTON_X)
	i.kick = Input.is_physical_key_pressed(KEY_E) or Input.is_joy_button_pressed(0, JOY_BUTTON_Y)
	i.grab = Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) or Input.is_joy_button_pressed(0, JOY_BUTTON_B)
	i.dodge = Input.is_physical_key_pressed(KEY_SPACE) or Input.is_joy_button_pressed(0, JOY_BUTTON_A)
	i.parry = Input.is_physical_key_pressed(KEY_SHIFT) or Input.is_joy_button_pressed(0, JOY_BUTTON_LEFT_SHOULDER)
	i.restart = Input.is_physical_key_pressed(KEY_R) or Input.is_joy_button_pressed(0, JOY_BUTTON_START)


## What the cursor is on, seen from the camera.
func _zone(from: Vector3, dir: Vector3) -> int:
	for n in camera.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		if o.is_down() or absf(dir.z) < 0.01:
			continue
		var at := from + dir * ((o.global_position.z - from.z) / dir.z)
		var up := at.y - o.global_position.y
		if absf(at.x - o.global_position.x) < WIDE_M:
			if up > HEAD_M.x and up < HEAD_M.y:
				return 1
			if up > LEGS_M.x and up < LEGS_M.y:
				return -1
	return 0
