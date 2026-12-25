extends Node
## Pictures of things from the game's camera angle.
##   tools/vis <mappe> id ...       everything about them, for whoever builds them: beside a man, close, worn, in pieces, carried, on its place
##   tools/vis --genkend <mappe> id ...   twelve to a sheet, shuffled and numbered, without a name; the answers go into <mappe>/facit.json

const CELL := Vector2i(400, 330)
const REAL := 122.0             ## picture points to a metre in the game at 1080 lines
const TURN := 28.0
const SEEN := ["ved siden af en mand (2x)", "taet paa", "slidt", "i stykker", "baaret (2x)", "paa sin plads"]
var _room: TestRoom
var _cam: Camera3D
var _at := Vector3(0.0, 0.0, 1.0)


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	var out := args[args.find("--ud") + 1]
	var blind := args.has("--genkend")
	var ids := Array(args[args.find("--ids") + 1].split(","))
	DirAccess.make_dir_recursive_absolute(out)
	get_window().size = CELL
	_room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	_room.human = false
	_room.with_opponent = false
	add_child(_room)
	await _ticks(2)
	for n in get_tree().get_nodes_in_group("props"):
		n.remove_from_group("props")
		n.queue_free()
	_cam = Camera3D.new()
	_cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_cam)
	_cam.make_current()
	if blind:
		seed(hash(",".join(PackedStringArray(ids))))
		ids.shuffle()
	var views := 2 if blind else SEEN.size()
	var across := 2 if blind else 1
	var each := 12 if blind else 4
	var answers := {}
	for from in range(0, ids.size(), each):
		var some := ids.slice(from, from + each)
		var rows := ceili(some.size() / float(across))
		var wide := CELL.x * views + 8
		var sheet := Image.create_empty(wide * across, rows * (CELL.y + 24), false, Image.FORMAT_RGB8)
		sheet.fill(Color(0.09, 0.09, 0.1))
		for i in some.size():
			var id := StringName(str(some[i]))
			var at := Vector2i((i % across) * wide, (i / across) * (CELL.y + 24))
			TinyFont.write(sheet, str(i + 1) if blind else "%s  -  %s" % [id, ", ".join(SEEN)], at + Vector2i(6, 5))
			if not PropRegistry.has_def(id):
				printerr("ukendt ting: ", id)
				continue
			for v in views:
				var img := await _shot(id, v)
				if img:
					sheet.blit_rect(img, Rect2i(Vector2i.ZERO, CELL), at + Vector2i(v * CELL.x, 24))
		var name_ := "ark_%d.png" % (from / each + 1)
		sheet.save_png(out.path_join(name_))
		answers[name_] = some
		print("ARK ", out.path_join(name_), "" if blind else " " + ",".join(PackedStringArray(some)))
	if blind:
		var f := FileAccess.open(out.path_join("facit.json"), FileAccess.WRITE)
		f.store_string(JSON.stringify(answers))
	get_tree().quit()


func _ticks(n: int) -> void:
	for i in n:
		await get_tree().physics_frame


func _shot(id: StringName, view: int) -> Image:
	var p := PropRegistry.spawn(id)
	var man := _room.player
	man.global_position = Vector3(0, 0, 40)
	var mid := _at
	var dense := 0.0
	var shown: Node3D = p
	if view == 5 and p.def.anchor == Defs.Anchor.NONE or view == 2 and p.def.durability_hits < 2:
		p.free()
		return null
	if view == 3:
		p.free()
		if not ResourceLoader.exists(PropRegistry.BROKEN % [id, id]):
			return null
		shown = (load(PropRegistry.BROKEN % [id, id]) as PackedScene).instantiate() as Node3D
	_room.add_child(shown)
	if view == 3:
		for b in shown.find_children("*", "RigidBody3D", true, false):
			(b as RigidBody3D).freeze = true
		var whole := PropRegistry.spawn(id)              # what is left as things lies there with them
		for i in whole.def.breaks_into.size():
			var part := PropRegistry.spawn(whole.def.breaks_into[i])
			part.freeze = true
			shown.add_child(part)
			var spot := whole.get_node_or_null("Part%d" % (i + 1)) as Node3D
			part.position = Vector3.UP * 0.1 * i
			if spot:
				part.transform = (whole.global_transform.affine_inverse() * spot.global_transform if whole.is_inside_tree() else spot.transform).orthonormalized()
			if part.is_anchored():
				part.anchor.mount = null
		whole.free()
		shown.global_position = _at
		shown.global_position.y = 0.02 - _box(shown).position.y
	else:
		if view != 5:
			if p.anchor and p.anchor.mount:
				p.anchor.mount.free()
				p.anchor.mount = null
			if p.is_anchored():
				p.come_loose()
		var b := p.bounds()
		p.freeze = true
		if view == 0:
			p.global_transform = Transform3D(Basis(Vector3.UP, deg_to_rad(TURN)), _at + Vector3(0.0, -b.position.y, 0.0))
			man.global_position = _at + Vector3(-minf(b.size.x * 0.5 + 0.55, 1.2), 0, 0)
			dense = REAL * 2.0
		elif view == 1 or view == 2:
			var turn := Basis(Vector3.UP, deg_to_rad(TURN))
			if b.size.y > 1.8 * maxf(b.size.x, b.size.z):           # what is long lies down
				turn = Basis(Vector3.UP, deg_to_rad(18.0)) * Basis(Vector3.BACK, -PI * 0.5) * Basis(Vector3.UP, deg_to_rad(20.0))
			var laid := Transform3D(turn, Vector3.ZERO) * b
			p.global_transform = Transform3D(turn, _at + Vector3.UP * -laid.position.y)
			if view == 2:
				p.hp = 1
				p._show_wear()
		elif view == 4:
			man.global_position = _at
			man.yaw = deg_to_rad(35.0)
			man.rotation.y = man.yaw
			man.intent.aim = man.facing()
			man._hold(p) if p.def.grip != Defs.Grip.PUSH else null
			dense = REAL * 2.0
			if p.def.grip == Defs.Grip.PUSH:
				p.queue_free()
				return null
		elif view == 5:
			var back := minf(b.position.z, (p.anchor.mount.get_aabb().position.z if p.anchor.mount is MeshInstance3D else 0.0))
			p.global_position = Vector3(0.0, (b.size.y * 0.5 if p.def.grip == Defs.Grip.PUSH or b.size.y > 1.5 else 1.3) - b.get_center().y, -5.0 - back)
			p.anchor.rest = p.global_transform
	if view < 2:
		man.yaw = 0.35
		man.rotation.y = 0.35
		man.intent.aim = man.facing()
	man.body.snap()
	await _ticks(30 if view == 4 else 20 if view < 2 and shown.has_node("Tail") else 3)
	var box := _box(shown)
	mid = box.get_center()
	if view == 0:
		box = box.merge(AABB(man.global_position + Vector3(-0.3, 0, -0.25), Vector3(0.6, 1.8, 0.5)))
		mid = box.get_center()
	elif view == 4:
		box = box.merge(AABB(_at + Vector3(-0.35, 0, -0.35), Vector3(0.7, 1.85, 0.7)))
		mid = box.get_center()
	elif view == 5:
		box = box.grow(0.35)
	_cam.rotation = Vector3(deg_to_rad(-CameraRig.PITCH), 0, 0)
	_cam.global_position = mid + _cam.global_basis.z * CameraRig.DISTANCE
	var low := Vector2(INF, INF)
	var high := -low
	for i in 8:
		var q := _cam.global_basis.inverse() * (box.get_endpoint(i) - mid)
		low = low.min(Vector2(q.x, q.y))
		high = high.max(Vector2(q.x, q.y))
	var span := (high - low) * 1.08
	var fit := minf(CELL.x / span.x, CELL.y / span.y)
	dense = minf(dense, fit) if dense > 0.0 else minf(fit, REAL * 8.0)
	_cam.global_position += _cam.global_basis * Vector3((low.x + high.x) * 0.5, (low.y + high.y) * 0.5, 0)
	_cam.fov = rad_to_deg(2.0 * atan(CELL.y / dense * 0.5 / CameraRig.DISTANCE))
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img := get_window().get_texture().get_image()
	img.convert(Image.FORMAT_RGB8)
	if man.held:
		man.held = null
		man.body.prop = null
	if is_instance_valid(shown):
		shown.queue_free()
	for m in get_tree().get_nodes_in_group("torn"):
		m.queue_free()
	await _ticks(2)
	return img


## What is seen of it, in the world.
static func _box(n: Node3D) -> AABB:
	var out := AABB()
	for c in n.find_children("*", "MeshInstance3D", true, false):
		var mi := c as MeshInstance3D
		if mi.mesh and mi.is_visible_in_tree() and not mi is Rope.Tail:
			var b := mi.global_transform * mi.get_aabb()
			out = b if out.size == Vector3.ZERO else out.merge(b)
	return out
