class_name TestLayer
extends CanvasLayer
## For whoever tries the game out, and never shown unless he asks: where each blow landed and what it took, in words beside a dot,
## and over everybody how much he has left.

const SHOWS_S := 1.5
const MOST := 12
const TEXT := 20
const BAR := Vector2(76.0, 8.0)
const OVER_M := 0.42             ## the bar is so high over his head
const INK := Color(0.06, 0.06, 0.09)
const PAPER := Color(0.96, 0.95, 0.9)
const LEFT := Color(0.25, 0.8, 0.4)
const DOT := Color(1.0, 0.3, 0.75)

var hits: Array[Array] = []      ## [the blow, where it is seen, s left, what the bites before it took]
var _sheet := Control.new()


func _init() -> void:
	visible = false
	add_child(_sheet)
	_sheet.set_anchors_preset(Control.PRESET_FULL_RECT)
	_sheet.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sheet.draw.connect(_draw_all)


func _ready() -> void:
	Events.hit_landed.connect(_on_hit)
	Events.crashed.connect(_on_hit)


func _on_hit(e: HitEvent) -> void:
	if visible and e.victim is Actor and not e.jet:
		var before := 0.0
		if e.grinds and not hits.is_empty():        # a saw bites twelve times a second: one number that goes up
			var last := hits[-1][0] as HitEvent
			if last.grinds and last.victim == e.victim and part(last.bone) == part(e.bone):
				before = hits.pop_back()[3] + last.harm_ns()
		hits.append([e, e.seen_at(), SHOWS_S, before])
		if hits.size() > MOST:
			hits.pop_front()


## "venstre arm 48". What it took is only settled when everybody has heard of the blow, so it is read when it is shown.
static func says(e: HitEvent, before := 0.0) -> String:
	return "%s %s" % [part(e.bone), "afværget" if e.stopped else str(roundi(before + e.harm_ns()))]


static func part(bone: StringName) -> String:
	var n := String(bone)
	var side := "venstre " if n.begins_with("Left") else "højre " if n.begins_with("Right") else ""
	if side.is_empty():
		return "hoved" if n in ["Head", "Neck"] else "krop"
	return side + ("ben" if n.contains("Leg") or n.contains("Foot") or n.contains("Toe") else "arm")


static func left_of(a: Actor) -> int:
	return maxi(roundi(a.max_ns - a.taken_ns), 0)


func _process(delta: float) -> void:
	if not visible:
		hits.clear()
		return
	for h in hits:
		h[2] -= delta / Engine.time_scale
	hits = hits.filter(func(h: Array) -> bool: return h[2] > 0.0)
	_sheet.queue_redraw()


func _draw_all() -> void:
	var cam := _sheet.get_viewport().get_camera_3d()
	if cam == null:
		return
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a.dead:
			continue
		var at := cam.unproject_position(a.head().origin + Vector3.UP * OVER_M) - Vector2(BAR.x * 0.5, 0.0)
		_sheet.draw_rect(Rect2(at - Vector2.ONE * 2.0, BAR + Vector2.ONE * 4.0), INK)
		_sheet.draw_rect(Rect2(at, Vector2(BAR.x * left_of(a) / a.max_ns, BAR.y)), LEFT)
		_write("%d af %d" % [left_of(a), roundi(a.max_ns)], at + Vector2(0.0, -6.0), 15)
		if a is Opponent:
			var broken := (a as Opponent).limbs.says()
			for i in broken.size():
				_write(broken[i], at + Vector2(BAR.x + 10.0, 10.0 + 17.0 * i), 15)
	for h in hits:
		var on := cam.unproject_position(h[1])
		_sheet.draw_circle(on, 7.0, INK)
		_sheet.draw_circle(on, 5.0, DOT)
		_write(says(h[0], h[3]), on + Vector2(14.0, 6.0 - (SHOWS_S - h[2]) * 24.0), TEXT)


func _write(text: String, at: Vector2, size: int) -> void:
	var font := ThemeDB.fallback_font
	_sheet.draw_string_outline(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, 7, INK)
	_sheet.draw_string(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, PAPER)
