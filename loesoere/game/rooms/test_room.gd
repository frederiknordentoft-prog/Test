class_name TestRoom
extends Node3D
## The grey room of phase 0: 14 x 10 m, one opponent at a time, five kinds of things.

const SIZE := Vector2(14.0, 10.0)
const DOOR_X := 4.0
const NEXT_S := 1.0               ## the next one is on his way while the last one is still falling
const REFILL_S := 12.0
const KEEP_OUT := 4               ## knocked-out opponents left lying about
## id, place, rotation in degrees. Things on the wall hang with their back (-Z) to it.
## Of two alike on the wall, the last is the one the recordings use; it hangs on the far wall.
const THINGS := [
	[&"office_chair", Vector3(1.6, 0.52, 0.6), Vector3(0, 200, 0)],
	[&"office_chair", Vector3(-1.9, 0.52, 2.2), Vector3(0, 70, 0)],
	[&"potted_plant", Vector3(-2.2, 0.31, -1.2), Vector3(0, 0, 0)],
	[&"potted_plant", Vector3(3.6, 0.31, -0.8), Vector3(0, 40, 0)],
	[&"potted_plant", Vector3(0.4, 0.31, 3.4), Vector3(0, 80, 0)],
	[&"metal_rod", Vector3(6.86, 1.4, -1.2), Vector3(0, -90, 0)],
	[&"metal_rod", Vector3(-1.6, 1.4, -4.86), Vector3(0, 0, 0)],
	[&"fire_extinguisher", Vector3(5.1, 1.15, -4.86), Vector3(0, 0, 0)],
	[&"bookshelf", Vector3(2.8, 0.95, -4.48), Vector3(0, -90, 0)],
]

@export var with_opponent := true
@export var human := true
var player: Player
var opponent: Opponent
var camera: CameraRig
var rng_seed := 1
var knocked_out := 0
var total_out := 0             ## since the room was opened, over all attempts
var total_lost := 0

var _next := -1.0
var _refill: Array[Array] = []
var _bodies: Array[Opponent] = []
var _spawned := 0


func _ready() -> void:
	add_to_group("room")
	_build_shell()
	add_child(DebrisBudget.new())
	add_child(ImpactAudio.new())
	add_child(RoomFeel.new())
	camera = CameraRig.new()
	if human:
		camera.limit = Vector2(maxf(SIZE.x * 0.5 - 5.5, 0.0), maxf(SIZE.y * 0.5 - 3.5, 0.0))
	add_child(camera)
	Events.prop_broken.connect(_on_broken)
	_fill()


func _build_shell() -> void:
	var grey := _mat(Color(0.52, 0.53, 0.54), 0.95)
	var wall := _mat(Color(0.66, 0.66, 0.65), 0.95)
	_block(Vector3(SIZE.x, 0.4, SIZE.y), Vector3(0, -0.2, 0), grey)
	_block(Vector3(SIZE.x + 0.4, 3.0, 0.2), Vector3(0, 1.5, -SIZE.y * 0.5 - 0.1), wall)
	_block(Vector3(0.2, 3.0, SIZE.y), Vector3(-SIZE.x * 0.5 - 0.1, 1.5, 0), wall)
	_block(Vector3(0.2, 3.0, SIZE.y), Vector3(SIZE.x * 0.5 + 0.1, 1.5, 0), wall)
	_block(Vector3(SIZE.x + 0.4, 1.0, 0.2), Vector3(0, 0.5, SIZE.y * 0.5 + 0.1), wall)
	# the low wall towards the camera stops bodies and things all the way up
	_block(Vector3(SIZE.x + 0.4, 2.0, 0.2), Vector3(0, 2.0, SIZE.y * 0.5 + 0.1), null)
	# a grid on the floor shows how fast and how far things move
	var line := _mat(Color(0.44, 0.45, 0.46), 0.95)
	for i in range(-6, 7):
		_mesh(Vector3(0.015, 0.004, SIZE.y), Vector3(i, 0.001, 0), line)
	for i in range(-4, 5):
		_mesh(Vector3(SIZE.x, 0.004, 0.015), Vector3(0, 0.001, i), line)
	_mesh(Vector3(1.1, 2.1, 0.06), Vector3(DOOR_X, 1.05, -SIZE.y * 0.5 + 0.02), _mat(Color(0.36, 0.42, 0.46), 0.7))
	_mesh(Vector3(0.12, 0.03, 0.08), Vector3(DOOR_X - 0.42, 1.05, -SIZE.y * 0.5 + 0.09), _mat(Color(0.75, 0.75, 0.75), 0.3))
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(deg_to_rad(-58), deg_to_rad(-32), 0)
	sun.light_energy = 1.25
	sun.light_color = Color(1.0, 0.96, 0.9)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 30.0
	sun.shadow_normal_bias = 0.5
	sun.shadow_bias = 0.02
	sun.directional_shadow_fade_start = 1.0
	add_child(sun)
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.16, 0.17, 0.19)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.75, 0.8, 0.9)
	e.ambient_light_energy = 0.55
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	e.ssao_enabled = true
	e.ssao_radius = 0.6
	env.environment = e
	add_child(env)


static func _mat(c: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


func _block(size: Vector3, at: Vector3, m: Material) -> void:
	var b := StaticBody3D.new()
	b.collision_layer = Layers.WORLD
	b.collision_mask = 0
	var c := CollisionShape3D.new()
	var s := BoxShape3D.new()
	s.size = size
	c.shape = s
	b.add_child(c)
	b.position = at
	add_child(b)
	if m:
		_mesh(size, at, m)


func _mesh(size: Vector3, at: Vector3, m: Material) -> void:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	bm.material = m
	mi.mesh = bm
	mi.position = at
	add_child(mi)


# --- filling and emptying --------------------------------------------------------------------------------------------

func things() -> Array:
	return THINGS


func _fill() -> void:
	knocked_out = 0
	_spawned = 0
	_next = -1.0
	_refill.clear()
	_bodies.clear()
	for t: Array in things():
		put(t[0], t[1], t[2])
	player = Player.new()
	player.position = Vector3(-0.4, 0.0, 1.2)
	player.rotation.y = PI
	add_child(player)
	player.died.connect(func() -> void:
		total_lost += 1
		restart())
	camera.player = player
	camera.jump_to(player.position)
	if human:
		var h := HumanInput.new()
		h.camera = camera
		player.source = h
	if with_opponent:
		spawn_opponent(Vector3(0.6, 0, -2.6))


func put(id: StringName, at: Vector3, rot := Vector3.ZERO) -> Prop:
	var p := PropRegistry.spawn(id)
	p.position = at
	p.rotation = rot * PI / 180.0
	p.set_meta(&"home", [id, at, rot])
	add_child(p)
	for n in get_tree().get_nodes_in_group("torn"):
		if (n as Node3D).global_position.distance_to(at) < 0.1:
			n.queue_free()              # mended where it hangs again
	return p


func spawn_opponent(at: Vector3) -> Opponent:
	opponent = Opponent.new()
	opponent.position = at
	opponent.enemy = player
	opponent.rng.seed = rng_seed * 1000 + _spawned
	_spawned += 1
	add_child(opponent)
	opponent.gone.connect(_on_out.bind(opponent))
	return opponent


func _on_out(o: Opponent) -> void:
	knocked_out += 1
	total_out += 1
	_bodies.append(o)
	if _bodies.size() > KEEP_OUT:
		var old := _bodies[0]
		_bodies.remove_at(0)
		if is_instance_valid(old):
			old.queue_free()
	if with_opponent:
		_next = NEXT_S


func _on_broken(p: Node3D, _by: Node3D) -> void:
	if p.has_meta(&"home"):
		_refill.append([REFILL_S, p.get_meta(&"home")])


## Clears the room and starts again at once. No menu.
func restart() -> void:
	_start_again.call_deferred()        # what the things still do this very tick goes with them


func _start_again() -> void:
	for g: String in ["props", "actors", "patches", "clouds", "torn"]:
		for n in get_tree().get_nodes_in_group(g):
			n.remove_from_group(g)
			n.queue_free()
	DebrisBudget.clear()
	_fill()


func _physics_process(delta: float) -> void:
	if player and player.buffer.take("restart"):
		restart()
		return
	if _next > 0.0:
		_next -= delta
		if _next <= 0.0:
			spawn_opponent(Vector3(DOOR_X, 0, -4.4))
	for r: Array in _refill.duplicate():
		r[0] = float(r[0]) - delta
		if r[0] <= 0.0 and _free_at(r[1][1]):
			_refill.erase(r)
			put(r[1][0], r[1][1], r[1][2])


func _free_at(at: Vector3) -> bool:
	for g: String in ["props", "actors"]:
		for n in get_tree().get_nodes_in_group(g):
			if ((n as Node3D).global_position - at).slide(Vector3.UP).length() < 1.0:
				return false
	return true
