class_name ShopFit
## What makes a shop of the room: a glass case, a pyramid of tins, bottles on steps, piles of plates, a tower of toys, the belt up to
## the till, a window, lit signs and price tags. All of it goes to pieces the way Storeroom says; what stands on it is Goods.

const WHITE := Color(0.88, 0.88, 0.86)
const RED := Color(0.78, 0.14, 0.13)
const GLASS := Color(0.7, 0.9, 0.95)
const FRAME := Color(0.2, 0.22, 0.25)
const NIGHT := Color(0.07, 0.07, 0.11)
const OUT := Color(0.3, 0.3, 0.33)
const FOOT_M := 0.45              ## the case stands on this
const CASE_M := 0.68              ## and is so high itself
const TAG := Vector3(0.085, 0.05, 0.008)
const TAGS_M := 0.31              ## from one price to the next
const SIGN_M := 0.24
const FLAT_DEG := -38.0           ## a sign on a rack leans back towards the camera


static func build(r: Storeroom) -> void:
	_showcase(r, StockPlan.SHOWCASE)
	_pyramid(r, StockPlan.PYRAMID)
	_bottles(r, StockPlan.BOTTLES)
	var plates := StockPlan.PLATES
	r._table(plates, 0.45)
	r.goods.rows(&"tallerken", Vector3(plates.get_center().x, 0.45, plates.end.y - 0.08), 4, 6, 3, null, 0.03)
	_toys(r, StockPlan.TOYS)
	_belt(r, StockPlan.BELT)
	_plinth(r, StockPlan.FIREWORKS, 0.35, RED)
	_plinth(r, StockPlan.GARDEN, 0.35, Color(0.2, 0.5, 0.25))
	var w := StockPlan.WINDOW
	for i: int in w[1]:
		_pane(r, w[0] + Vector2(i * w[2], 0.0), w[2], w[3])


## A plinth: something to stand things on.
static func _plinth(r: Storeroom, at: Rect2, high: float, c: Color) -> void:
	var before := r.get_child_count()
	r._solid_box(at, high, r._mat(c, 0.7))
	r._mesh(Vector3(at.size.x + 0.02, 0.05, at.size.y + 0.02), Vector3(at.get_center().x, 0.025, at.get_center().y), r._mat(FRAME, 0.8))
	r._one_piece(before, at, high, Storeroom.PLINTH, c)


static func _glass() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(GLASS, 0.24)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.roughness = 0.08
	m.metallic_specular = 0.9
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m


## One piece of glass with what frames it: `size` round `at`.
static func _of_glass(r: Storeroom, kind: Array, at: Vector3, size: Vector3) -> Node3D:
	var whole := Node3D.new()
	whole.position = at
	r._is_a(whole, kind, size)
	r.add_child(whole)
	var b := _body(whole, size)
	r.is_of(b, Defs.Mat.GLASS, GLASS, whole)
	b.set_meta(&"glass", true)
	whole.set_meta(&"glass", true)
	whole.set_meta(&"color", GLASS)
	r._mesh(size, Vector3.ZERO, _glass(), whole)
	return whole


static func _body(on: Node3D, size: Vector3) -> StaticBody3D:
	var b := StaticBody3D.new()
	b.collision_layer = Layers.WORLD
	b.collision_mask = 0
	var c := CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	(c.shape as BoxShape3D).size = size
	b.add_child(c)
	on.add_child(b)
	return b


## Glasses below, and plates on a shelf of glass that comes down when the case goes.
static func _showcase(r: Storeroom, at: Rect2) -> void:
	_plinth(r, at, FOOT_M, WHITE)
	var mid := Vector3(at.get_center().x, FOOT_M + CASE_M * 0.5, at.get_center().y)
	var size := Vector3(at.size.x - 0.02, CASE_M, at.size.y - 0.02)
	var whole := _of_glass(r, Storeroom.CASE_OF_GLASS, mid, size)
	var steel := r._mat(FRAME, 0.4)
	for x: float in [-0.5, 0.5]:
		for z: float in [-0.5, 0.5]:
			r._mesh(Vector3(0.025, size.y, 0.025), Vector3(x * size.x, 0.0, z * size.z), steel, whole)
		r._mesh(Vector3(0.025, 0.025, size.z), Vector3(x * size.x, size.y * 0.5, 0.0), steel, whole)
	for z: float in [-0.5, 0.5]:
		r._mesh(Vector3(size.x, 0.025, 0.025), Vector3(0.0, size.y * 0.5, z * size.z), steel, whole)
	var shelf := FOOT_M + CASE_M * 0.5
	r._mesh(Vector3(size.x - 0.04, 0.015, size.z * 0.6), Vector3(0.0, 0.0, -size.z * 0.18), _glass(), whole)
	whole.set_meta(&"holds", AABB(Vector3(at.position.x, shelf - 0.05, at.position.y), Vector3(at.size.x, 1.0, at.size.y)))
	r.goods.rows(&"glas", Vector3(mid.x, FOOT_M, at.end.y - 0.07), 9, 1, 4, whole)
	r.goods.rows(&"tallerken", Vector3(mid.x, shelf + 0.01, at.end.y - 0.36), 4, 5, 2, whole)


## Each on four of those below.
static func _pyramid(r: Storeroom, at: Rect2) -> void:
	const FOOT := 0.2
	_plinth(r, at, FOOT, RED)
	var step: Vector3 = Goods.KINDS[&"stor_daase"][4] + Vector3(0.012, 0.0, 0.012)
	var ids: Array[int] = []
	var below := {}
	for y in 4:
		var now := {}
		for x in 6 - y:
			for z in 4 - y:
				var on := [] if y == 0 else [below[Vector2i(x, z)], below[Vector2i(x + 1, z)], below[Vector2i(x, z + 1)], below[Vector2i(x + 1, z + 1)]]
				var i := r.goods.put(&"stor_daase", Vector3(at.get_center().x + (x - (5 - y) * 0.5) * step.x, FOOT + y * step.y, at.get_center().y + (z - (3 - y) * 0.5) * step.z), on)
				now[Vector2i(x, z)] = i
				ids.append(i)
		below = now
	r.goods.stand_together(ids)


## Three steps up towards the wall, so all of them are seen.
static func _bottles(r: Storeroom, at: Rect2) -> void:
	var before := r.get_child_count()
	var deep := at.size.y / 3.0
	for i in 3:
		var high := 0.25 + 0.25 * i
		var step := Rect2(at.position.x, at.end.y - (i + 1) * deep, at.size.x, deep)
		r._solid_box(step, high, r._wood)
		r._mesh(Vector3(at.size.x, 0.05, 0.02), Vector3(step.get_center().x, high - 0.03, step.end.y + 0.005), r._beam)
		r.goods.rows(&"flaske", Vector3(step.get_center().x, high, step.end.y - 0.05), 10, 1, 2, null, 0.02)
	r._one_piece(before, at, 0.75, Storeroom.STEPS, r._wood.albedo_color)
	(r.get_child(-1) as Node3D).set_meta(&"holds", AABB(Vector3(at.position.x, 0.0, at.position.y), Vector3(at.size.x, 1.5, at.size.y)))


static func _toys(r: Storeroom, at: Rect2) -> void:
	const FOOT := 0.12
	_plinth(r, at, FOOT, Color(0.2, 0.45, 0.75))
	var size: Vector3 = Goods.KINDS[&"legetoej"][4] + Vector3(0.012, 0.0, 0.012)
	var ids: Array[int] = []
	var below := {}
	for y in 4:
		var n := 4 - y
		var now := {}
		for x in n:
			for z in n:
				var on := [] if y == 0 else [below[Vector2i(x, z)], below[Vector2i(x + 1, z)], below[Vector2i(x, z + 1)], below[Vector2i(x + 1, z + 1)]]
				var i := r.goods.put(&"legetoej", Vector3(at.get_center().x + (x - (n - 1) * 0.5) * size.x, FOOT + y * size.y, at.get_center().y + (z - (n - 1) * 0.5) * size.z), on, r._by.randf_range(-0.12, 0.12))
				now[Vector2i(x, z)] = i
				ids.append(i)
		below = now
	r.goods.stand_together(ids)


## Somebody was about to pay.
static func _belt(r: Storeroom, at: Rect2) -> void:
	const HIGH := 0.7
	var before := r.get_child_count()
	var green := Color(0.35, 0.42, 0.4)
	r._solid_box(at, HIGH, r._mat(green, 0.6))
	r._mesh(Vector3(at.size.x - 0.06, 0.012, at.size.y - 0.14), Vector3(at.get_center().x, HIGH + 0.002, at.get_center().y), r._mat(Color(0.09, 0.09, 0.1), 0.9))
	r._mesh(Vector3(at.size.x, 0.05, 0.02), Vector3(at.get_center().x, HIGH - 0.05, at.end.y + 0.005), r._mat(RED, 0.6))
	r._one_piece(before, at, HIGH, Storeroom.TILL, green)
	var x := at.position.x + 0.16
	var ids: Array[int] = []
	for kind: StringName in [&"aeske", &"daase", &"daase", &"flaske", &"boette", &"aeske", &"flaske", &"daase"]:
		var wide: float = (Goods.KINDS[kind][4] as Vector3).x
		ids.append(r.goods.put(kind, Vector3(x + wide * 0.5 - 0.05, HIGH + 0.008, at.get_center().y + r._by.randf_range(-0.12, 0.12)), [], r._by.randf_range(-0.5, 0.5)))
		x += wide + 0.055
	r.goods.stand_together(ids)


static func _pane(r: Storeroom, from: Vector2, wide: float, high: float) -> void:
	const SILL := 0.1
	const THICK := 0.03
	r.blocks.append(Rect2(from.x, from.y - 0.03, wide, 0.06))
	var whole := _of_glass(r, Storeroom.PANE, Vector3(from.x + wide * 0.5, high * 0.5, from.y), Vector3(wide - 0.03, high, THICK))
	var steel := r._mat(FRAME, 0.4)
	r._mesh(Vector3(wide, 0.03, 0.05), Vector3(0.0, high * 0.5 - 0.015, 0.0), steel, whole)
	r._mesh(Vector3(wide, SILL, 0.06), Vector3(0.0, (SILL - high) * 0.5, 0.0), steel, whole)
	for x: float in [-0.5, 0.5]:
		r._mesh(Vector3(0.04, high, 0.05), Vector3(x * (wide - 0.02), 0.0, 0.0), steel, whole)


# --- what is written ---------------------------------------------------------------------------------------------------

## Prices along the edge of every shelf.
static func tags(r: Storeroom, at: Vector2, wide: float, shelves: Array) -> void:
	var many := MultiMesh.new()
	many.transform_format = MultiMesh.TRANSFORM_3D
	many.use_colors = true
	var m := BoxMesh.new()
	m.size = TAG
	var paper := r._mat(Color.WHITE, 0.9)
	paper.vertex_color_use_as_albedo = true
	paper.vertex_color_is_srgb = true
	m.material = paper
	many.mesh = m
	var across := int((wide - 0.2) / TAGS_M)
	many.instance_count = across * shelves.size()
	for s in shelves.size():
		for i in across:
			var n := s * across + i
			many.set_instance_transform(n, Transform3D(Basis.IDENTITY, Vector3(at.x + 0.2 + (i + 0.5) * (wide - 0.4) / across, shelves[s][0] - 0.035, at.y + Storeroom.RACK_D + 0.018)))
			many.set_instance_color(n, Color(0.98, 0.85, 0.15) if (i + s) % 3 == 0 else Color(0.95, 0.95, 0.93))
	var on := MultiMeshInstance3D.new()
	on.multimesh = many
	on.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	r.add_child(on)


static func signs(r: Storeroom) -> void:
	for i in r.racks.size():
		var k := r.racks[i]
		var top: float = StockPlan.RACKS[i][2][-1][0]
		var walled := k.position.y <= StockPlan.BACK
		var wide := minf(0.2 * (StockPlan.LIT[i][0] as String).length() * (0.85 if walled else 0.62) + 0.2, k.size.x)
		var at := Vector3(k.get_center().x, 2.62, StockPlan.BACK + 0.06) if walled else Vector3(k.get_center().x, top + 0.1, k.position.y + 0.02)
		r._frames[i].set_meta(&"sign", _lit(r, StockPlan.LIT[i], at, Vector2(wide, 0.36 if walled else SIGN_M), 0.0 if walled else FLAT_DEG))
	_lit(r, StockPlan.OFFER, (StockPlan.OFFER[1] as Vector3) + Vector3.BACK * 0.05, Vector2(0.8, 0.5), 0.0)


## A dark board with its words in light, `lean` degrees back. Broken it hangs there askew, and dark.
static func _lit(r: Storeroom, what: Array, at: Vector3, size: Vector2, lean: float) -> Node3D:
	var c: Color = what[-1]
	var whole := Node3D.new()
	whole.transform = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(lean)), at)
	r._is_a(whole, Storeroom.NEON, Vector3(size.x, size.y, 0.05))
	r.add_child(whole)
	whole.set_meta(&"glass", true)
	whole.set_meta(&"color", c.lerp(Color.WHITE, 0.3))
	r.is_of(_body(whole, Vector3(size.x, size.y, 0.05)), Defs.Mat.GLASS, whole.get_meta(&"color"), whole)
	var left := Node3D.new()
	left.transform = whole.transform.rotated_local(Vector3.BACK, 0.09)
	left.visible = false
	r.add_child(left)
	whole.set_meta(&"left", left)
	for on: Node3D in [whole, left]:
		var light := r._mat(c if on == whole else OUT, 0.6)
		light.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED if on == whole else BaseMaterial3D.SHADING_MODE_PER_PIXEL
		r._mesh(Vector3(size.x, size.y, 0.05), Vector3.ZERO, r._mat(NIGHT, 0.9), on)
		for s: float in [-0.5, 0.5]:
			r._mesh(Vector3(size.x - 0.04, 0.015, 0.015), Vector3(0.0, s * (size.y - 0.04), 0.03), light, on)
			r._mesh(Vector3(0.015, size.y - 0.04, 0.015), Vector3(s * (size.x - 0.04), 0.0, 0.03), light, on)
		var l := Label3D.new()
		var words := String(what[0]).replace("ALT SKAL ", "ALT SKAL\n")
		l.text = words
		l.font_size = 96
		l.outline_size = 0
		l.line_spacing = -22.0
		l.modulate = c.lerp(Color.WHITE, 0.45) if on == whole else OUT
		var font := ThemeDB.fallback_font
		var need := font.get_multiline_string_size(words, HORIZONTAL_ALIGNMENT_CENTER, -1, 96)
		l.pixel_size = minf((size.x - 0.12) / need.x, (size.y - 0.04) / need.y)
		l.position.z = 0.032
		on.add_child(l)
	return whole
