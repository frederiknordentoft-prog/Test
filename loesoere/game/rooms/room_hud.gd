class_name RoomHud
extends CanvasLayer
## What the storeroom says in words: the debt in the corner with the last things on it like a receipt, and the keys. Each on its
## own slip of paper, so it is read whatever lies on the floor behind it; a slip comes and goes over the edge and never turns pale.

const LINES := 4
const LINE_S := 3.0
const KEYS_S := 12.0             ## the keys are told for so long
const AGAIN_S := 20.0            ## and once more when nothing has been done for this long
const FADE_S := 0.6
const EDGE := 20.0               ## from a slip to the edge of the picture
const PAID_S := 5.0
const KEYS := "WASD gå   ·   mus sigt   ·   venstre slå   ·   højre tag og kast   ·   E spark   ·   mellemrum rul   ·   Shift parér   ·   N flere modstandere   ·   T slowmotion   ·   R nyt rum, samme gæld"
const PAD := "X slå   ·   B tag og kast   ·   Y spark   ·   A rul   ·   LB parér   ·   RB hovedet   ·   op på krydset: flere modstandere   ·   ned: slowmotion   ·   Start nyt rum, samme gæld"
const TESTS := "Til at prøve:   P fjenderne holder pause   ·   M dukke   ·   F1 vis træf og helbred"
const PAD_TESTS := "Til at prøve, på krydset:   venstre: fjenderne holder pause   ·   højre: dukke   ·   Back: vis træf og helbred"
const TESTS_UP := 66.0           ## their own small slip, just above the other
const RUNS_UP := 108.0           ## and above that what is held down, while the keys are out
const COMBO_WIDE := 150.0         ## the stripe that runs out while he has time for the next one, px
const RECEIPT_S := 0.8            ## it slides in from the side in so long
const RED := Color(0.72, 0.1, 0.08)
const PAPER := Color(0.96, 0.95, 0.9, 0.93)
const INK := Color(0.13, 0.13, 0.15)

var room: Storeroom
var debt := _label(26, INK)
var smashed := _label(17, INK)   ## how much of the shop has gone
var combo := _label(20, RED)
var receipt := _label(22, INK)   ## when all is paid; it lies there until there is a new shop
var _runs_out := ColorRect.new()
var _paid_s := -1.0
var keys := _label(20, INK)
var tests := _label(16, INK)     ## the keys for trying things out
var runs := _label(20, INK)      ## how the thing in his hands is made to run, and for how long
var note := _label(54, INK)
var slow := _label(20, Color.WHITE)
var paused := _label(20, INK)
var _lines := VBoxContainer.new()
var _keys_s := KEYS_S
var _note_s := 0.0
var _still_s := 0.0


func _init(of: Storeroom) -> void:
	room = of
	var all := VBoxContainer.new()
	debt.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	all.add_child(debt)
	all.add_theme_constant_override("separation", 1)
	var under := HBoxContainer.new()
	under.custom_minimum_size.y = 24.0
	smashed.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	under.add_child(smashed)
	under.add_child(combo)
	all.add_child(under)
	_runs_out.color = RED
	_runs_out.custom_minimum_size = Vector2(0.0, 4.0)
	_runs_out.size_flags_horizontal = Control.SIZE_SHRINK_END
	all.add_child(_runs_out)
	all.add_child(_lines)
	_put(_slip(all, 12.0), Control.PRESET_TOP_RIGHT, Control.GROW_DIRECTION_BEGIN, Control.GROW_DIRECTION_END)
	_put(_slip(keys, 7.0), Control.PRESET_CENTER_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)
	_put(_slip(tests, 4.0), Control.PRESET_CENTER_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)
	_put(_slip(runs, 5.0), Control.PRESET_CENTER_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)
	_put(_slip(note, 12.0), Control.PRESET_CENTER_TOP, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_END)
	_put(slow, Control.PRESET_TOP_LEFT, Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_END)
	slow.text = "Slowmotion"
	_put(_slip(paused, 4.0), Control.PRESET_TOP_LEFT, Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_END)
	(paused.get_parent() as Control).offset_top += 34.0        # there is room for the other one over it
	receipt.custom_minimum_size.x = 340.0
	_put(_slip(receipt, 18.0), Control.PRESET_CENTER_LEFT, Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_BOTH)
	(receipt.get_parent() as Control).visible = false
	room.ledger.paid.connect(_on_paid)
	room.ledger.goods_paid.connect(_on_goods)
	room.ledger.opened.connect(func() -> void: _paid_s = -1.0)
	room.ledger.settled.connect(func() -> void:
		note.text = "GÆLDEN ER BETALT"
		receipt.text = said(room.ledger)
		_paid_s = 0.0
		_note_s = PAID_S)


static func _slip(what: Control, margin: float) -> PanelContainer:
	var paper := StyleBoxFlat.new()
	paper.bg_color = PAPER
	paper.set_content_margin_all(margin)
	paper.content_margin_left = 12.0
	paper.content_margin_right = 12.0
	var slip := PanelContainer.new()
	slip.add_theme_stylebox_override("panel", paper)
	slip.add_child(what)
	return slip


## `left` s before it is gone the slip `what` is on begins to go out over the edge, the lower one or the upper.
func _slide(what: Label, left: float, down: bool, edge := EDGE) -> void:
	var slip := what.get_parent() as Control
	slip.visible = left > 0.0
	var out := (slip.size.y + edge) * (1.0 - smoothstep(0.0, FADE_S, left))
	slip.offset_top = out - edge if down else edge - out
	slip.offset_bottom = slip.offset_top


func _put(c: Control, where: Control.LayoutPreset, across: Control.GrowDirection, down: Control.GrowDirection) -> void:
	c.set_anchors_and_offsets_preset(where, Control.PRESET_MODE_MINSIZE, int(EDGE))
	c.grow_horizontal = across
	c.grow_vertical = down
	add_child(c)


static func _label(size: int, color: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	if color == Color.WHITE:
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
	_line(what.display_name, 0, kr / 2 if twice else kr, room.ledger.bonus, twice)


## Tins from one blow, and those that came down after it, are one line.
func _on_goods(what: String, many: int, kr: int) -> void:
	var last: Label = _lines.get_child(-1) if _lines.get_child_count() > 0 else null
	var bonus := room.ledger.bonus
	if last and last.get_meta(&"what") == what and int(last.get_meta(&"many")) > 0:
		many += int(last.get_meta(&"many"))
		kr += int(last.get_meta(&"kr"))
		bonus += int(last.get_meta(&"bonus"))
		_lines.remove_child(last)
		last.queue_free()
	_line(what, many, kr, bonus, false)


## `bonus`: what the combo put on top.
func _line(what: String, many: int, kr: int, bonus: int, twice: bool) -> void:
	var l := _label(19, INK)
	l.text = "%s%s  %s%s%s" % ["%d " % many if many > 1 else "", what, kroner(kr), "  + %s" % kroner(bonus) if bonus > 0 else "", "  x2" if twice else ""]
	for m: Array in [[&"what", what], [&"many", many], [&"kr", kr], [&"bonus", bonus]]:
		l.set_meta(m[0], m[1])
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	l.set_meta(&"left", LINE_S)
	_lines.add_child(l)
	if _lines.get_child_count() > LINES:
		_lines.get_child(0).free()


## What the receipt says.
static func said(l: Ledger) -> String:
	var s := l.ticks / Storeroom.TICKS
	return "\n".join(["KVITTERING", "", "Gæld betalt   %s" % kroner(l.owed), "Tid   %d.%02d" % [s / 60, s % 60], "Butikken smadret   %d %%" % l.percent(true),
		"Bedste kombo   x%d, %d ting i træk" % [l.best_times, l.best], "Dyreste slag   %s" % kroner(l.dearest), "", "R: ny butik"])


func lines() -> PackedStringArray:
	return PackedStringArray(_lines.get_children().map(func(l: Label) -> String: return l.text))


func _process(delta: float) -> void:
	delta /= Engine.time_scale           # words are read at the same speed as ever
	debt.text = "GÆLD " + kroner(room.ledger.left)
	smashed.text = "%d %% smadret" % room.ledger.percent()
	var going := room.ledger.combo()
	combo.text = "KOMBO x%d" % going if going > 1 else ""
	_runs_out.custom_minimum_size.x = COMBO_WIDE * room.ledger.combo_left() if going > 1 else 0.0
	var bill := receipt.get_parent() as Control
	bill.visible = _paid_s >= 0.0
	if bill.visible:
		_paid_s += delta
		bill.offset_left = EDGE - (bill.size.x + EDGE) * (1.0 - smoothstep(0.0, RECEIPT_S, _paid_s))
		bill.offset_right = bill.offset_left + bill.size.x
	for l: Label in _lines.get_children():
		var left: float = l.get_meta(&"left") - delta
		l.set_meta(&"left", left)
		l.modulate.a = clampf(left / FADE_S, 0.0, 1.0)
		if left <= 0.0:
			l.queue_free()
	_note_s -= delta
	_slide(note, _note_s, false)
	slow.visible = Engine.time_scale < 1.0
	(paused.get_parent() as Control).visible = room.foes_paused
	paused.text = "Fjenderne holder pause (P)" + ("   ·   %d venter ved døren" % room.waiting() if room.waiting() else "")
	if room.foes_paused:
		for o: Opponent in get_tree().get_nodes_in_group("opponents"):
			if not o.dead and not o.limbs.broken.is_empty():
				paused.text += "\n%s: %s" % [o.kind.display_name, ", ".join(o.limbs.says())]
	var h := room.player.source as HumanInput
	keys.text = PAD if h and h.pad else KEYS
	if room.ledger.left == 0:
		keys.text = keys.text.replace("nyt rum, samme gæld", "ny butik")
	tests.text = PAD_TESTS if h and h.pad else TESTS
	_still_s = _still_s + delta if room.player.intent.idle() else 0.0
	_keys_s = KEYS_S if _still_s >= AGAIN_S else _keys_s - delta
	_slide(keys, _keys_s, true)
	_slide(tests, _keys_s, true, TESTS_UP)
	_tell_runs(h != null and h.pad)


## What is held down says so for as long as he has it: a press only strikes with it, and nobody would find out.
func _tell_runs(pad: bool) -> void:
	var p := room.player.held
	var left := -1.0
	var shots := -1
	for t: PropTrait in p.traits if p else []:
		left = maxf(left, t.runs_s())
		shots = maxi(shots, t.shots())
	left = maxf(left, shots)
	_slide(runs, 0.0 if left < 0.0 else INF, true, RUNS_UP if _keys_s > 0.0 else EDGE)
	if shots > 0:
		runs.text = "%s: %s skyder   ·   %d skud tilbage" % [p.def.display_name, "X" if pad else "venstre", shots]
	elif left > 0.0:
		runs.text = "%s: hold %s nede   ·   %d s tilbage" % [p.def.display_name, "X" if pad else "venstre", ceili(left)]
	elif left == 0.0:
		runs.text = "%s: tom, og nu kun til at slå med" % p.def.display_name
