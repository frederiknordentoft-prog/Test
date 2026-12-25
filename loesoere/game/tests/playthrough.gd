extends Node
## The whole thing with real keys and a real mouse, in a real window:  tools/g vindue res://tests/playthrough.tscn -- --ud <folder>
## Hits, kicks the chair, picks it up, swings, throws, tears the extinguisher loose, topples the bookcase, knocks the
## opponent out and presses restart. Exit code 0 when every step happened.

const STEPS := ["slå", "spark stol", "saml op", "sving", "kast", "riv løs", "vælt reol", "slået ud", "genstart"]
var room: TestRoom
var out := ""
var done: Array[String] = []
var _shots := 0


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	out = args[args.find("--ud") + 1] if args.has("--ud") else ""
	room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	add_child(room)
	Events.hit_landed.connect(func(e: HitEvent) -> void:
		if e.attacker is Player and e.victim is Opponent and e.prop == null: _did("slå")
		if e.attacker is Player and e.victim is Opponent and e.prop and (e.prop as Prop).state == Defs.PropState.HELD: _did("sving"))
	Events.prop_thrown.connect(func(_p: Node3D, _b: Node3D) -> void: _did("kast"))
	Events.prop_torn.connect(func(p: Node3D, _b: Node3D) -> void:
		if (p as Prop).def.id == &"fire_extinguisher": _did("riv løs"))
	Events.trait_fired.connect(func(_p: Node3D, id: StringName, _at: Vector3) -> void:
		if id == &"TOPPLE": _did("vælt reol"))
	Events.prop_state_changed.connect(func(_p: Node3D, _a: Defs.PropState, b: Defs.PropState) -> void:
		if b == Defs.PropState.HELD: _did("saml op"))
	await _ticks(30)
	if out != "":
		RenderingServer.render_loop_enabled = false       # only the pictures that are kept are drawn
	await _fight(func() -> bool: return "slå" in done, "attack", 600)
	await _kick_chair()
	for i in 3:
		if not "sving" in done:
			await _fetch(&"office_chair")
			await _fight(func() -> bool: return "sving" in done or room.player.held == null, "attack", 500)
	if room.player.held == null:
		await _fetch(&"office_chair")
	await _tap("grab")
	await _ticks(60)
	for i in 3:
		if not "riv løs" in done:
			await _fetch(&"fire_extinguisher")
	await _tap("grab")
	await _ticks(50)
	for i in 3:
		if not "vælt reol" in done:
			await _fetch(&"bookshelf")
	await _ticks(60)
	for i in 5:
		if room.total_out == 0:
			await _fight(func() -> bool: return room.total_out > 0, "attack", 900)
	if room.total_out > 0:
		_did("slået ud")
	await _ticks(40)
	var before := room.player
	await _tap("restart")
	await _ticks(20)
	if is_instance_valid(room.player) and room.player != before and room.player.held == null:
		_did("genstart")
	var missing := STEPS.filter(func(s: String) -> bool: return not s in done)
	await _ticks(10)
	remove_child(room)
	room.free()
	print("GENNEMSPILNING: ", "ALT VIRKER, %d af %d trin" % [done.size(), STEPS.size()] if missing.is_empty() else "MANGLER %s" % ", ".join(missing))
	for i in 3:                        # cut-off sounds let go on their own thread
		await get_tree().process_frame
		OS.delay_msec(60)
	get_tree().quit(0 if missing.is_empty() else 1)


func _did(s: String) -> void:
	if s in done:
		return
	done.append(s)
	print("  %s (tick %d)" % [s, Engine.get_physics_frames()])
	if out != "":
		_shot.call_deferred(s)


func _shot(s: String) -> void:
	RenderingServer.render_loop_enabled = true
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	RenderingServer.render_loop_enabled = false
	_shots += 1
	get_viewport().get_texture().get_image().save_png("%s/%d_%s.png" % [out, _shots, s.replace(" ", "_").replace("å", "aa").replace("ø", "oe").replace("æ", "ae")])


func _ticks(n: int) -> void:
	for i in n:
		await get_tree().physics_frame


const KEYS := {"kick": KEY_E, "restart": KEY_R, "dodge": KEY_SPACE, "parry": KEY_SHIFT, "move_right": KEY_D, "move_left": KEY_A,
	"move_down": KEY_S, "move_up": KEY_W}
const BUTTONS := {"attack": MOUSE_BUTTON_LEFT, "grab": MOUSE_BUTTON_RIGHT}
var _held := {}
var _mouse := Vector2.ZERO


func _key(action: String, down: bool) -> void:
	if _held.get(action, false) == down:
		return
	_held[action] = down
	if action in KEYS:
		var k := InputEventKey.new()
		k.physical_keycode = KEYS[action]
		k.keycode = KEYS[action]
		k.pressed = down
		Input.parse_input_event(k)
	else:
		var m := InputEventMouseButton.new()
		m.button_index = BUTTONS[action]
		m.pressed = down
		m.position = _mouse
		m.global_position = _mouse
		Input.parse_input_event(m)


func _tap(action: String, ticks := 4) -> void:
	_key(action, true)
	await _ticks(ticks)
	_key(action, false)
	await _ticks(2)


## The mouse on that spot, and the keys that lead there.
func _towards(at: Vector3, near: float) -> bool:
	_mouse = room.camera.unproject_position(at + Vector3.UP * 0.8)
	_mouse *= Vector2(get_window().size) / get_viewport().get_visible_rect().size
	Input.warp_mouse(_mouse)
	var to := (at - room.player.global_position).slide(Vector3.UP)
	var go := to.length() > near
	_key("move_right", go and to.x > 0.12)
	_key("move_left", go and to.x < -0.12)
	_key("move_down", go and to.z > 0.12)
	_key("move_up", go and to.z < -0.12)
	return not go


func _stop() -> void:
	for a: String in ["move_right", "move_left", "move_down", "move_up"]:
		_key(a, false)


func _fight(until: Callable, action: String, most: int) -> void:
	for i in most:
		if until.call():
			break
		if is_instance_valid(room.opponent) and not room.opponent.dead:
			var close := _towards(room.opponent.body_at(), 1.4)
			if close and i % 12 == 0:
				_key(action, true)
			elif i % 12 == 4:
				_key(action, false)
		await _ticks(1)
	_key(action, false)
	_stop()
	await _ticks(20)


func _nearest(id: StringName) -> Prop:
	var best: Prop = null
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p.def.id == id and p.can_grab() and (best == null or p.global_position.distance_to(room.player.global_position) < best.global_position.distance_to(room.player.global_position)):
			best = p
	return best


func _fetch(id: StringName) -> void:
	for i in 3:                        # empty hands first: a blow can stop the throw before it leaves them
		if room.player.held:
			await _tap("grab")
			await _ticks(50)
	var p := _nearest(id)
	for i in 400:
		if not is_instance_valid(p) or _towards(p.global_position, 0.95):
			break
		await _ticks(1)
	_stop()
	await _tap("grab", 75)
	await _ticks(20)


func _kick_chair() -> void:
	var p := _nearest(&"office_chair")
	for i in 400:
		if _towards(p.global_position, 0.95):
			break
		await _ticks(1)
	_stop()
	await _ticks(6)
	var from := p.global_position
	await _tap("kick")
	await _ticks(50)
	if is_instance_valid(p) and p.global_position.distance_to(from) > 1.0:
		_did("spark stol")
