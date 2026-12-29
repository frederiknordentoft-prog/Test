class_name TestRoom
extends Node3D
## The grey room of phase 0: 14 x 10 m, one opponent at a time, five kinds of things.

const SIZE := Vector2(14.0, 10.0)
const DOOR_X := 4.0
const NEXT_S := 0.6               ## the next one is on his way while the last one is still falling
const REFILL_S := 12.0
const WAVE := 4                   ## no more than so many at once
const BETWEEN_S := 0.8            ## from one through the door to the next
const DOOR_UP := 0.05             ## what is still seen of the shutter when it is rolled up, of all of it
const DOOR_ROLLS := 0.08          ## a tick
const DOORWAY_M := 0.9            ## nobody comes in while the one before him stands so near
const ASKS := 15                  ## ticks somebody waits for the player to get out of the doorway; then he is shoved out of it
const WAITS := 120                ## and ticks until he comes in all the same, beside whoever it is that stands there
const ROOM_M := 0.6               ## with so much room from the middle of the one to the middle of the other
const BESIDE_M: Array[float] = [0.0, 0.7, 1.4]     ## and so far from the middle of the doorway he looks for it
const SHOVED_MS := 4.0
const SHOVED_TICKS := 14
const OUT_M := 3.0                ## floor and walls go on so far on the outside: what is pressed into them comes back in, not out behind them
const UP_M := 12.0                ## and the walls so far up: a thing thrown off somebody's head from close by went over them
const DOOR_S := 0.25              ## it is opened so long before he comes, and stays open for STAYS_S
const STAYS_S := 1.1
const CALLS := 2                  ## help comes no more than so many times
const HELPERS: Array[StringName] = [&"kontormand", &"vagt", &"lagermand"]
const DOOR := Vector3(DOOR_X, 0.0, -4.4)
const KERB_M := 1.0               ## how high the wall towards the camera is seen
const DUMMY_M: Array[float] = [1.8, 1.4, 2.4, 3.2]     ## so far from the player there may be room for the dummy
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

var foes_paused := false:        ## for trying things out: nobody thinks, and nobody new comes in. Kept until it is let go of, in the next room too
	set(on):
		foes_paused = on
		for n in get_tree().get_nodes_in_group("opponents"):
			(n as Opponent).paused = on and not (n as Opponent).kind.dummy
var dummy: Opponent              ## and somebody who only stands there to be struck

var _dummy_at := Vector3.INF     ## his place, for as long as he is wanted
var _next := -1.0
var _refill: Array[Array] = []
var _bodies: Array[Opponent] = []
var _spawned := 0
var _coming: Array[StringName] = []     ## on their way in, the first one first
var _door_s := 0.0
var _door: Node3D
var _asked := 0
var _ajar := 0.0                 ## it stands open so much longer, s
var _calls := 0
var _in_waves := false           ## several at once, and they take what stands about. Else it is phase 0: one man with his fists


func _ready() -> void:
	add_to_group("room")
	_build_shell()
	add_child(DebrisBudget.new())
	add_child(ImpactAudio.new())
	add_child(RoomFeel.new())
	add_child(PixelBlood.new())
	camera = CameraRig.new()
	if human:
		camera.limit = Vector2(maxf(extent().x * 0.5 - 5.5, 0.0), maxf(extent().y * 0.5 - 3.5, 0.0))
	add_child(camera)
	if human and get_tree().current_scene == self:      # not in a test or a tool
		add_child(Telemetry.new())
	Events.prop_broken.connect(_on_broken)
	Events.prop_lost.connect(_on_broken.bind(null))
	_fill()


func extent() -> Vector2: return SIZE
func door() -> Vector3: return DOOR
func kerb() -> float: return KERB_M
func refill_s() -> float: return REFILL_S
func joints() -> int: return 1        ## m between the lines on the floor


func _build_shell() -> void:
	var size := extent()
	var grey := _mat(Color(0.52, 0.53, 0.54), 0.95)
	var wall := _mat(Color(0.66, 0.66, 0.65), 0.95)
	_mesh(Vector3(size.x, 0.4, size.y), Vector3(0, -0.2, 0), grey)
	for w: Array in [[Vector3(size.x + 0.4, 3.0, 0.2), Vector3(0, 1.5, -size.y * 0.5 - 0.1)], [Vector3(0.2, 3.0, size.y), Vector3(-size.x * 0.5 - 0.1, 1.5, 0)],
			[Vector3(0.2, 3.0, size.y), Vector3(size.x * 0.5 + 0.1, 1.5, 0)]]:
		_mesh(w[0], w[1], wall)
		# the light only grazes them: they came out striped from their own shadow, and it falls on nothing else that is seen
		(get_child(-1) as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_mesh(Vector3(size.x + 0.4, kerb(), 0.2), Vector3(0, kerb() * 0.5, size.y * 0.5 + 0.1), wall)
	var all := size + Vector2.ONE * OUT_M * 2.0
	_block(Vector3(all.x, OUT_M, all.y), Vector3(0, -OUT_M * 0.5, 0), null)
	for s: float in [-1.0, 1.0]:
		# the low wall towards the camera, too, stops bodies and things all the way up
		var across := _block(Vector3(all.x, UP_M, OUT_M), Vector3(0, UP_M * 0.5, s * (size.y + OUT_M) * 0.5), null)
		is_of(across, Defs.Mat.SOIL, wall.albedo_color)
		if s > 0:
			across.add_to_group(&"unseen")       # the camera looks in through this one, and so does the cursor
			across.set_meta(&"inside", size.y * 0.5 - 0.01)
		is_of(_block(Vector3(OUT_M, UP_M, size.y), Vector3(s * (size.x + OUT_M) * 0.5, UP_M * 0.5, 0), null), Defs.Mat.SOIL, wall.albedo_color)
	# a grid on the floor shows how fast and how far things move
	var line := _mat(Color(0.44, 0.45, 0.46), 0.95)
	for i in range(-int(size.x * 0.5) + 1, int(size.x * 0.5), joints()):
		_mesh(Vector3(0.015, 0.004, size.y), Vector3(i, 0.001, 0), line)
	for i in range(-int(size.y * 0.5 - 0.1), int(size.y * 0.5 - 0.1) + 1, joints()):
		_mesh(Vector3(size.x, 0.004, 0.015), Vector3(0, 0.001, i), line)
	_mesh(Vector3(1.1, 2.1, 0.02), Vector3(door().x, 1.05, -size.y * 0.5), _mat(Color(0.07, 0.08, 0.1), 1.0))
	# a shutter that rolls up: a leaf that swings in would go through whoever stands behind it
	_door = Node3D.new()
	_door.position = Vector3(door().x, 2.1, -size.y * 0.5 + 0.03)
	add_child(_door)
	var steel := _mat(Color(0.26, 0.31, 0.35), 0.6)
	_mesh(Vector3(1.1, 2.1, 0.03), Vector3(0.0, -1.05, 0.0), _mat(Color(0.42, 0.49, 0.54), 0.6), _door)
	for i in range(1, 11):
		_mesh(Vector3(1.1, 0.025 if i < 10 else 0.07, 0.05), Vector3(0.0, -0.206 * i, 0.0), steel, _door)
	_mesh(Vector3(1.26, 0.24, 0.2), Vector3(door().x, 2.2, -size.y * 0.5 + 0.1), steel)
	for x: float in [-0.59, 0.59]:
		_mesh(Vector3(0.08, 2.1, 0.08), Vector3(door().x + x, 1.05, -size.y * 0.5 + 0.04), steel)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(deg_to_rad(-58), deg_to_rad(-32), 0)
	sun.light_energy = 1.25
	sun.light_color = Color(1.0, 0.96, 0.9)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 30.0
	sun.shadow_normal_bias = 1.6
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


## What stands there for good answers a blow with this: what it is made of, for the sound, and the colour of what flies off it.
## `whole`: what goes to pieces when it has had enough; without one it stands for ever.
static func is_of(b: Node3D, mat: Defs.Mat, color: Color, whole: Node3D = null) -> void:
	b.set_meta(&"stuff", [mat, color])
	if whole:
		b.set_meta(&"whole", whole)


func _block(size: Vector3, at: Vector3, m: Material) -> StaticBody3D:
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
	return b


func _mesh(size: Vector3, at: Vector3, m: Material, on: Node3D = self) -> void:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	bm.material = m
	mi.mesh = bm
	mi.position = at
	on.add_child(mi)


# --- filling and emptying --------------------------------------------------------------------------------------------

func things() -> Array:
	return THINGS


func _fill() -> void:
	knocked_out = 0
	_spawned = 0
	_next = -1.0
	_coming.clear()
	_door_s = 0.0
	_calls = 0
	_in_waves = false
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
		again())
	camera.player = player
	camera.jump_to(player.position)
	if human:
		var h := HumanInput.new()
		h.camera = camera
		player.source = h
	if with_opponent:
		spawn_opponent(Vector3(0.6, 0, -2.6))
	if _dummy_at.is_finite():
		_put_dummy()


func put(id: StringName, at: Vector3, rot := Vector3.ZERO) -> Prop:
	var p := PropRegistry.spawn(id)
	p.position = at
	p.rotation = rot * PI / 180.0
	p.set_meta(&"home", [id, at, rot])
	add_child(p)
	for n in get_tree().get_nodes_in_group("torn"):
		if n is Node3D and (n as Node3D).global_position.distance_to(at) < 0.1:
			n.queue_free()              # mended where it hangs again
	return p


func spawn_opponent(at: Vector3, kind := OpponentKind.OFFICE) -> Opponent:
	_asked = 0
	opponent = Opponent.new()
	opponent.kind = OpponentKind.of(kind)
	opponent.takes_things = _in_waves or kind != OpponentKind.OFFICE
	opponent.position = at
	opponent.enemy = player
	opponent.rng.seed = rng_seed * 1000 + _spawned
	_spawned += 1
	add_child(opponent)
	opponent.paused = foes_paused and not opponent.kind.dummy
	opponent.gone.connect(_on_out.bind(opponent))
	return opponent


## In through the door one after the other.
func wave(kinds: Array[StringName]) -> void:
	_in_waves = true
	_next = -1.0
	_coming.append_array(kinds.slice(0, maxi(WAVE - standing() - _coming.size(), 0)))


## How many there are left to fight.
func standing() -> int:
	return get_tree().get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return not o.dead and not o.kind.dummy).size()


## And how many are on their way in.
func waiting() -> int:
	return _coming.size()


## A dummy in front of the player, or away with the one there is.
func toggle_dummy() -> void:
	if _dummy_at.is_finite():
		_dummy_at = Vector3.INF
		if dummy.carrier:
			dummy.carrier.drop_item()
		for g: String in ["actors", "opponents"]:
			dummy.remove_from_group(g)
		dummy.queue_free()
		return
	_dummy_at = _room_for_dummy()
	_put_dummy()


func _put_dummy() -> void:
	var was := opponent
	dummy = spawn_opponent(_dummy_at, &"dukke")
	opponent = was
	dummy.face(player.global_position - _dummy_at)
	dummy.reset_physics_interpolation()
	(dummy.brain as DummyBrain).way = dummy.facing()


## The first place round the player with room for a man, straight ahead of him if it can be.
func _room_for_dummy() -> Vector3:
	var q := PhysicsShapeQueryParameters3D.new()
	var man := CylinderShape3D.new()
	man.radius = 0.35
	man.height = 1.5
	q.shape = man
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.ACTOR | Layers.RAGDOLL | Layers.RACK
	var at := player.global_position
	for m: float in DUMMY_M:
		for i in 13:
			var there := at + player.facing().rotated(Vector3.UP, ceili(i * 0.5) * PI / 6.0 * (1.0 if i % 2 else -1.0)) * m
			q.transform.origin = there + Vector3.UP * 0.95
			if get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty() \
					and get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at + Vector3.UP * 0.5, there + Vector3.UP * 0.5, Layers.WORLD | Layers.RACK)).is_empty():
				return there
	return at


func can_send() -> bool:
	return _calls < CALLS and standing() + _coming.size() < WAVE


## Somebody has called for help.
func send() -> void:
	if can_send():
		_calls += 1
		_coming.append(HELPERS[(_calls + rng_seed) % HELPERS.size()])


func _on_out(o: Opponent) -> void:
	knocked_out += 1
	total_out += 1
	_bodies.append(o)
	if _bodies.size() > KEEP_OUT:
		var old := _bodies[0]
		_bodies.remove_at(0)
		if is_instance_valid(old):
			old.queue_free()
	if with_opponent and not _in_waves and standing() == 0 and _next <= 0.0:
		_next = NEXT_S


func _on_broken(p: Node3D, _by: Node3D) -> void:
	if p.has_meta(&"home"):
		_refill.append([refill_s(), p.get_meta(&"home")])


## He was knocked out, or would rather begin again.
func again() -> void:
	restart()


## Clears the room and starts again at once. No menu.
func restart() -> void:
	_start_again.call_deferred()        # what the things still do this very tick goes with them


func _start_again() -> void:
	for g: String in ["props", "actors", "patches", "clouds", "blasts", "fires", "torn"]:
		for n in get_tree().get_nodes_in_group(g):
			n.remove_from_group(g)
			n.queue_free()
	DebrisBudget.clear()
	PixelBlood.of(self).clear()
	_fill()


func _physics_process(delta: float) -> void:
	if player and player.buffer.take("restart"):
		again()
		return
	if _next > 0.0 and not foes_paused:
		_next -= delta
		if _next <= DOOR_S:
			_ajar = STAYS_S
		if _next <= 0.0:
			if _doorway_free():
				_send_next()
			else:
				_next = delta
	_door_s -= delta
	if not _coming.is_empty() and not foes_paused:
		_ajar = STAYS_S
		if _door_s <= 0.0 and is_equal_approx(_door.scale.y, DOOR_UP) and _doorway_free():
			_door_s = BETWEEN_S
			spawn_opponent(_way_in(), _coming.pop_front() as StringName)
	_ajar -= delta
	_door.scale.y = move_toward(_door.scale.y, DOOR_UP if _ajar > 0.0 else 1.0, DOOR_ROLLS)
	for r: Array in _refill.duplicate():
		r[0] = float(r[0]) - delta
		if r[0] <= 0.0 and _free_for(r[1]):
			_refill.erase(r)
			put(r[1][0], r[1][1], r[1][2])


func _send_next() -> void:
	spawn_opponent(_way_in())


## Asked every tick that somebody stands out there and wants in. The player he waits for only so long, and shoves him straight
## in from the door: there nothing stands that he could be held against.
func _doorway_free() -> bool:
	if _way_in().is_finite():
		return true
	_asked += 1
	if _asked % ASKS == 0 and (player.global_position - door()).slide(Vector3.UP).length() <= DOORWAY_M:
		player.shoved_out(Vector3.BACK * SHOVED_MS, SHOVED_TICKS)
	return false


## Where the next one comes in: in the middle of the doorway when nobody stands near it. INF: not yet.
func _way_in() -> Vector3:
	var standing_there := get_tree().get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return not o.is_down() or o.doing == Opponent.Do.RISING)
	standing_there.append(player)
	# nobody waits for a dummy: it does not go away by itself
	var late := _asked >= WAITS or is_instance_valid(dummy) and dummy in standing_there and (dummy.global_position - door()).slide(Vector3.UP).length() <= DOORWAY_M
	for r in BESIDE_M if late else [0.0]:
		for i in 5:
			var at := door() + Vector3.RIGHT.rotated(Vector3.DOWN, PI * i / 4.0) * r
			if standing_there.all(func(a: Actor) -> bool: return (a.global_position - at).slide(Vector3.UP).length() > (ROOM_M if late else DOORWAY_M)):
				return at
	return Vector3.INF


func _free_for(home: Array) -> bool:
	var at: Vector3 = home[1]
	for g: String in ["props", "actors"]:
		for n in get_tree().get_nodes_in_group(g):
			if ((n as Node3D).global_position - at).slide(Vector3.UP).length() < 1.0:
				return false
	return true


## Which way to walk to get there.
func way(from: Vector3, to: Vector3) -> Vector3:
	return (to - from).slide(Vector3.UP).normalized()


## Where he stands to take what is there, `near` it, INF when he cannot get to it.
func beside(from: Vector3, at: Vector3, near := Brain.PICK_M) -> Vector3:
	return at + (from - at).slide(Vector3.UP).limit_length(near)
