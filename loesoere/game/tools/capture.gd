extends Node
## Plays fixed scenarios with a fixed seed in a real window and saves one PNG sheet for each: 12 pictures from the
## game's camera and 12 from the side. Those of RoomScenarios are played in the storeroom and laid out by _record_in_room.
##   tools/g vindue res://tools/capture.tscn -- --scenario alle|navn,navn --ud loop/kandidat
## Also writes maal.json: how far planted feet slide, how level the swing is, and jumps in the pose.

const CELL := Vector2i(480, 270)
const COLS := 6
const LABEL_H := 22
const WIDE := 1920               ## a sheet from the storeroom

var _room: TestRoom
var _view: SubViewport
var _side: SubViewport
var _game_cam: Camera3D
var _side_cam: Camera3D
var _measure := {}
var _blind := DisplayServer.get_name() == "headless"   ## measures only, no pictures


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var args := OS.get_cmdline_user_args()
	var which := args[args.find("--scenario") + 1] if args.has("--scenario") else "alle"
	var out := args[args.find("--ud") + 1] if args.has("--ud") else "loop/kandidat"
	if out.is_relative_path():
		out = ProjectSettings.globalize_path("res://").path_join("..").path_join(out).simplify_path()
	DirAccess.make_dir_recursive_absolute(out)
	_draws(false)
	var all := Scenarios.all()
	var names: Array = all.keys() if which == "alle" else Array(which.split(","))
	var in_room := RoomScenarios.all()
	for n: String in names:
		if in_room.has(n):
			await _record_in_room(n, in_room[n], out)
			continue
		if not all.has(n):
			printerr("ukendt scenarie: ", n)
			continue
		await _record(n, all[n], out)
	var f := FileAccess.open(out.path_join("maal_%s.json" % names[0]), FileAccess.WRITE)
	f.store_string(JSON.stringify(_measure, "  "))
	f.close()
	for i in 3:                        # cut-off sounds let go on their own thread
		await get_tree().process_frame
		OS.delay_msec(60)
	get_tree().quit(0)


## Only the pictures that are kept are drawn. With the loop off the engine still draws while something new is on its way to the
## graphics card, and that is most of the time in a room full of things; not when the window has nothing to show.
func _draws(on: bool) -> void:
	RenderingServer.render_loop_enabled = on
	RenderingServer.viewport_set_active(get_tree().root.get_viewport_rid(), on)


func _record(n: String, s: Dictionary, out: String) -> void:
	_room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	_room.human = false
	_room.with_opponent = false
	_room.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(_room)
	await get_tree().physics_frame
	var run := ScenarioRun.new(_room, s)
	await run.prepare(get_tree())
	_side_cam = Camera3D.new()
	_side_cam.fov = float(s.get("side_fov", 30.0))
	_side_cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_side_cam)
	var sheet := Image.create_empty(CELL.x * COLS, (CELL.y + LABEL_H) * 4 + 30, false, Image.FORMAT_RGB8)
	sheet.fill(Color(0.09, 0.09, 0.1))
	var ticks: Array = s["billeder"]
	var last: int = ticks[-1]
	var shot := 0
	var probe := MotionProbe.new(_room.player)
	var tick := 0
	var root := get_tree().root
	while tick <= last:
		run.step(tick)
		await get_tree().physics_frame
		probe.sample(tick)
		while not _blind and shot < ticks.size() and int(ticks[shot]) == tick:
			# the game stands still while both pictures are taken
			get_tree().paused = true
			# the thing is drawn where it is this tick, so the body must be too (it stops one tick behind)
			_room.player.body.show_tick()
			var mid: Vector3 = run.look_at()
			_room.camera.jump_to(_room.camera.focus)
			for view in 2:
				if view == 0:
					_room.camera.make_current()
					_room.camera.fov = float(s.get("fov", 12.0))
					_room.camera.global_position = mid + Vector3(0, sin(deg_to_rad(52.0)), cos(deg_to_rad(52.0))) * 14.0
				else:
					_side_cam.make_current()
					var dir: Vector3 = s.get("side", Vector3(1, 0.12, 0))
					_side_cam.global_position = mid + dir.normalized() * float(s.get("side_m", 6.0))
					_side_cam.look_at(mid)
				_draws(true)
				await RenderingServer.frame_post_draw
				_draws(false)
				var img := root.get_texture().get_image()
				img.convert(Image.FORMAT_RGB8)
				img.resize(CELL.x, CELL.y, Image.INTERPOLATE_LANCZOS)
				var at := Vector2i((shot % COLS) * CELL.x, 30 + (shot / COLS + view * 2) * (CELL.y + LABEL_H) + LABEL_H)
				sheet.blit_rect(img, Rect2i(Vector2i.ZERO, CELL), at)
				TinyFont.write(sheet, "%d  t%d" % [shot + 1 + view * 12, tick], at - Vector2i(-6, LABEL_H - 4))
			shot += 1
			get_tree().paused = false
			await get_tree().physics_frame      # the tick that was held back
		tick += 1
	TinyFont.write(sheet, "%s  -  1-12 spillets kamera, 13-24 fra siden  -  t er ticks" % n.to_upper(), Vector2i(8, 8))
	if not _blind:
		sheet.save_png(out.path_join(n + ".png"))
	_measure[n] = probe.result()
	print("OPTAGET ", n, " ", JSON.stringify(_measure[n]))
	_side_cam.queue_free()
	_room.queue_free()
	DebrisBudget.clear()
	await get_tree().process_frame
	await get_tree().process_frame


## Above, large: what the player sees, the whole screen. Below: the same moments and those between them, close by.
func _record_in_room(n: String, s: Dictionary, out: String) -> void:
	var from := Time.get_ticks_msec()
	_room = (load("res://rooms/storeroom.tscn") as PackedScene).instantiate() as TestRoom
	_room.with_opponent = false
	_room.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(_room)
	await get_tree().physics_frame
	var run := RoomRun.new(_room, s)
	await run.prepare(get_tree())
	_side_cam = Camera3D.new()
	_side_cam.near = 0.5
	_side_cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_side_cam)
	var hud := (_room as Storeroom).hud
	var cols: int = s.get("i_bredden", 3)
	var small_cols: int = s.get("smaa", 4)
	var large: Array[Image] = []
	var small: Array[Image] = []
	var probe := MotionProbe.new(_room.player)
	while not run.over:
		var take := run.play()
		await get_tree().physics_frame
		probe.sample(run.tick)
		if _blind or not (take[0] or take[1]):
			continue
		get_tree().paused = true
		_room.player.body.show_tick()
		if take[1]:
			_room.camera.make_current()
			var img := await _picture(WIDE / cols, large.size() + 1, run.tick)
			if run.mouse.bot == null:
				_cursor(img, _room.camera.unproject_position(run.mouse.points_to(_room.player.global_position)) / get_viewport().get_visible_rect().size)
			large.append(img)
		if take[0]:
			hud.visible = false
			_side_cam.make_current()
			run.place(_side_cam)
			small.append(await _picture(WIDE / small_cols, small.size() + 1, run.tick))
			hud.visible = true
		get_tree().paused = false
		await get_tree().physics_frame      # the tick that was held back
	if not _blind:
		var rows := [_rows(large, cols), _rows(small, small_cols)]
		var sheet := Image.create_empty(WIDE, 30 + rows[0].get_height() + 30 + rows[1].get_height(), false, Image.FORMAT_RGB8)
		sheet.fill(Color(0.09, 0.09, 0.1))
		TinyFont.write(sheet, "%s  -  spillets kamera  -  t er ticks" % n.to_upper(), Vector2i(8, 8))
		sheet.blit_rect(rows[0], Rect2i(Vector2i.ZERO, rows[0].get_size()), Vector2i(0, 30))
		TinyFont.write(sheet, s.get("under", "taet paa"), Vector2i(8, 38 + rows[0].get_height()))
		sheet.blit_rect(rows[1], Rect2i(Vector2i.ZERO, rows[1].get_size()), Vector2i(0, 60 + rows[0].get_height()))
		sheet.save_png(out.path_join(n + ".png"))
	_measure[n] = probe.result()
	print("OPTAGET ", n, " ", run.tick, " ticks, ", (Time.get_ticks_msec() - from) / 1000, " s ", JSON.stringify(_measure[n]))
	run.finish()
	_side_cam.queue_free()
	_room.queue_free()
	DebrisBudget.clear()
	await get_tree().process_frame
	await get_tree().process_frame


## What the current camera sees, with a number over it.
func _picture(wide: int, number: int, tick: int) -> Image:
	_draws(true)
	await RenderingServer.frame_post_draw
	_draws(false)
	var img := get_tree().root.get_texture().get_image()
	img.convert(Image.FORMAT_RGB8)
	img.resize(wide - 4, (wide - 4) * 9 / 16, Image.INTERPOLATE_LANCZOS)
	var cell := Image.create_empty(wide, img.get_height() + LABEL_H + 2, false, Image.FORMAT_RGB8)
	cell.fill(Color(0.09, 0.09, 0.1))
	cell.blit_rect(img, Rect2i(Vector2i.ZERO, img.get_size()), Vector2i(2, LABEL_H))
	TinyFont.write(cell, "%d  t%d" % [number, tick], Vector2i(6, 4))
	return cell


func _rows(of: Array[Image], cols: int) -> Image:
	if of.is_empty():
		return Image.create_empty(1, 1, false, Image.FORMAT_RGB8)
	var cell := of[0].get_size()
	var img := Image.create_empty(WIDE, ceili(of.size() / float(cols)) * cell.y, false, Image.FORMAT_RGB8)
	img.fill(Color(0.09, 0.09, 0.1))
	for i in of.size():
		img.blit_rect(of[i], Rect2i(Vector2i.ZERO, cell), Vector2i(i % cols, i / cols) * cell)
	return img


## The arrow of the mouse, which the system draws over the game and the picture therefore lacks. `at`: 0..1 over the screen.
func _cursor(cell: Image, at: Vector2) -> void:
	var tip := Vector2i(2, LABEL_H) + Vector2i(at * Vector2(cell.get_width() - 4, cell.get_height() - LABEL_H - 2))
	for y in 15:
		var w := y * 2 / 3 + 1 if y < 11 else 15 - y
		for x in w:
			var q := tip + Vector2i(x, y)
			if Rect2i(0, LABEL_H, cell.get_width(), cell.get_height() - LABEL_H).has_point(q):
				cell.set_pixelv(q, Color.BLACK if x == 0 or x == w - 1 or y == 14 else Color.WHITE)
