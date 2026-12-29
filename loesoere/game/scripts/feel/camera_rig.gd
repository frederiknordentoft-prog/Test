class_name CameraRig
extends Camera3D
## Fixed direction, 52 degrees down. Looks a little ahead of the player, and takes a short knock along a blow.

const PITCH := 52.0
const DISTANCE := 14.0
const LEAD_M := 1.2
const KICK_S := 0.25
const RISES_S := 0.05                  ## of that it is this long on its way out: three frames, never one

var player: Player
var focus := Vector3.ZERO
## How far from the middle of the room the camera may look; past that it would mostly show what lies outside.
var limit := Vector2(INF, INF)
var _kick := Vector3.ZERO
var _kick_from := Vector3.ZERO         ## where the last one had it when this one came
var _kick_t := 1.0


func _ready() -> void:
	fov = 35.0
	near = 0.5
	far = 60.0
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	rotation = Vector3(deg_to_rad(-PITCH), 0.0, 0.0)
	Events.hit_landed.connect(_on_hit)
	Events.prop_torn.connect(func(p: Node3D, _by: Node3D) -> void:
		if player:
			kick((player.global_position - p.global_position).slide(Vector3.UP).normalized(), 0.05))


func jump_to(at: Vector3) -> void:
	focus = _inside(at)
	_place()


func kick(dir: Vector3, metres: float) -> void:
	_kick_from = _kicked()
	_kick = dir * metres
	_kick_t = 0.0


func _on_hit(e: HitEvent) -> void:
	if e.grinds or e.shot:              # a gun kicks him itself
		return
	if e.victim is Actor and (e.attacker == player or e.victim == player):
		kick(e.direction, clampf(remap(e.harm_ns(), 15.0, 110.0, 0.04, 0.1), 0.04, 0.1))


func _process(delta: float) -> void:
	if player:
		var lead := player.intent.aim * LEAD_M if not player.dead else Vector3.ZERO
		var want := player.get_global_transform_interpolated().origin + lead
		focus = focus.lerp(_inside(want), 1.0 - exp(-5.0 * delta))
	_kick_t += delta
	_place()


func _inside(at: Vector3) -> Vector3:
	return Vector3(clampf(at.x, -limit.x, limit.x), at.y, clampf(at.z, -limit.y, limit.y))


func _place() -> void:
	var a := deg_to_rad(PITCH)
	global_position = focus + Vector3(0.0, sin(a), cos(a)) * DISTANCE + _kicked() + Vector3.UP * 0.7


func _kicked() -> Vector3:
	var k := clampf((KICK_S - _kick_t) / (KICK_S - RISES_S), 0.0, 1.0)
	return _kick_from.lerp(_kick, smoothstep(0.0, RISES_S, _kick_t)) * k * k
