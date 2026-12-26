class_name RoomHud
extends CanvasLayer
## What the storeroom says in words: the debt in the corner with the last things on it like a receipt, and the keys.

const LINES := 4
const LINE_S := 3.0
const KEYS_S := 12.0             ## the keys are told for so long
const AGAIN_S := 20.0            ## and once more when nothing has been done for this long
const FADE_S := 0.6
const PAID_S := 5.0
const KEYS := "WASD gå   ·   mus sigt   ·   venstre slå   ·   højre tag og kast   ·   E spark   ·   mellemrum rul   ·   Shift parér   ·   N flere modstandere   ·   T slowmotion   ·   R forfra"
const PAD := "X slå   ·   B tag og kast   ·   Y spark   ·   A rul   ·   LB parér   ·   RB hovedet   ·   op på krydset: flere modstandere   ·   ned: slowmotion   ·   Start forfra"
const PAPER := Color(0.96, 0.95, 0.9, 0.93)
const INK := Color(0.13, 0.13, 0.15)

var room: Storeroom
var debt := _label(26, INK)
var keys := _label(20, Color.WHITE)
var note := _label(54, Color.WHITE)
var slow := _label(20, Color.WHITE)
var _lines := VBoxContainer.new()
var _keys_s := KEYS_S
var _note_s := 0.0
var _still_s := 0.0


func _init(of: Storeroom) -> void:
	room = of
	var paper := StyleBoxFlat.new()
	paper.bg_color = PAPER
	paper.set_content_margin_all(12.0)
	var slip := PanelContainer.new()
	slip.add_theme_stylebox_override("panel", paper)
	var all := VBoxContainer.new()
	debt.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	all.add_child(debt)
	all.add_child(_lines)
	slip.add_child(all)
	_put(slip, Control.PRESET_TOP_RIGHT, Control.GROW_DIRECTION_BEGIN, Control.GROW_DIRECTION_END)
	_put(keys, Control.PRESET_CENTER_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)
	_put(note, Control.PRESET_CENTER_TOP, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_END)
	_put(slow, Control.PRESET_TOP_LEFT, Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_END)
	slow.text = "Slowmotion"
	room.ledger.paid.connect(_on_paid)
	room.ledger.settled.connect(func() -> void:
		note.text = "GÆLDEN ER BETALT"
		_note_s = PAID_S)


func _put(c: Control, where: Control.LayoutPreset, across: Control.GrowDirection, down: Control.GrowDirection) -> void:
	c.set_anchors_and_offsets_preset(where, Control.PRESET_MODE_MINSIZE, 20)
	c.grow_horizontal = across
	c.grow_vertical = down
	add_child(c)


static func _label(size: int, color: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if color != INK:
		l.add_theme_color_override("font_outline_color", INK)
		l.add_theme_constant_override("outline_size", 8)
	return l


## 41300 -> "41.300 kr."
static func kroner(kr: int) -> String:
	var s := str(kr)
	for i in range(s.length() - 3, 0, -3):
		s = s.insert(i, ".")
	return s + " kr."


func _on_paid(what: PropDef, _who: Actor, kr: int, twice: bool) -> void:
	var l := _label(19, INK)
	l.text = "%s  %s%s" % [what.display_name, kroner(kr / 2 if twice else kr), "  x2" if twice else ""]
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	l.set_meta(&"left", LINE_S)
	_lines.add_child(l)
	if _lines.get_child_count() > LINES:
		_lines.get_child(0).free()


func lines() -> PackedStringArray:
	return PackedStringArray(_lines.get_children().map(func(l: Label) -> String: return l.text))


func _process(delta: float) -> void:
	delta /= Engine.time_scale           # words are read at the same speed as ever
	debt.text = "GÆLD " + kroner(room.ledger.left)
	for l: Label in _lines.get_children():
		var left: float = l.get_meta(&"left") - delta
		l.set_meta(&"left", left)
		l.modulate.a = clampf(left / FADE_S, 0.0, 1.0)
		if left <= 0.0:
			l.queue_free()
	_note_s -= delta
	note.modulate.a = clampf(_note_s / FADE_S, 0.0, 1.0)
	slow.visible = Engine.time_scale < 1.0
	var h := room.player.source as HumanInput
	keys.text = PAD if h and h.pad else KEYS
	_still_s = _still_s + delta if room.player.intent.idle() else 0.0
	_keys_s = KEYS_S if _still_s >= AGAIN_S else _keys_s - delta
	keys.modulate.a = clampf(_keys_s / FADE_S, 0.0, 1.0)
