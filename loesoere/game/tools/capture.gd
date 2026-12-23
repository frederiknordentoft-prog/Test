extends Node
## Plays fixed scenarios with a fixed seed in a real window and saves one PNG sheet for each: 12 pictures from the
## game's camera and 12 from the side.
##   tools/g vindue res://tools/capture.tscn -- --scenario alle|navn,navn --ud loop/kandidat
## Also writes maal.json: how far planted feet slide, how level the swing is, and jumps in the pose.

const CELL := Vector2i(480, 270)
const COLS := 6
const LABEL_H := 22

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
	RenderingServer.render_loop_enabled = false
	var all := Scenarios.all()
	var names: Array = all.keys() if which == "alle" else Array(which.split(","))
	for n: String in names:
		if not all.has(n):
			printerr("ukendt scenarie: ", n)
			continue
		await _record(n, all[n], out)
	var f := FileAccess.open(out.path_join("maal_%s.json" % names[0]), FileAccess.WRITE)
	f.store_string(JSON.stringify(_measure, "  "))
	f.close()
	get_tree().quit(0)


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
				RenderingServer.render_loop_enabled = true
				await RenderingServer.frame_post_draw
				RenderingServer.render_loop_enabled = false
				var img := root.get_texture().get_image()
				img.convert(Image.FORMAT_RGB8)
				img.resize(CELL.x, CELL.y, Image.INTERPOLATE_LANCZOS)
				var at := Vector2i((shot % COLS) * CELL.x, 30 + (shot / COLS + view * 2) * (CELL.y + LABEL_H) + LABEL_H)
				sheet.blit_rect(img, Rect2i(Vector2i.ZERO, CELL), at)
				_label(sheet, "%d  t%d" % [shot + 1 + view * 12, tick], at - Vector2i(-6, LABEL_H - 4))
			shot += 1
			get_tree().paused = false
			await get_tree().physics_frame      # the tick that was held back
		tick += 1
	_label(sheet, "%s  -  1-12 spillets kamera, 13-24 fra siden  -  t er ticks" % n.to_upper(), Vector2i(8, 8))
	if not _blind:
		sheet.save_png(out.path_join(n + ".png"))
	_measure[n] = probe.result()
	print("OPTAGET ", n, " ", JSON.stringify(_measure[n]))
	_side_cam.queue_free()
	_room.queue_free()
	DebrisBudget.clear()
	await get_tree().process_frame
	await get_tree().process_frame


static var _font: Dictionary = {}

## A tiny drawn font (5x7) so sheets need no text rendering.
func _label(img: Image, text: String, at: Vector2i) -> void:
	var x := at.x
	for ch in text.to_upper():
		var g: Array = TinyFont.GLYPH.get(ch, [])
		for r in g.size():
			for c in 5:
				if (int(g[r]) >> (4 - c)) & 1:
					img.fill_rect(Rect2i(x + c * 2, at.y + r * 2, 2, 2), Color(0.95, 0.9, 0.6))
		x += 12
