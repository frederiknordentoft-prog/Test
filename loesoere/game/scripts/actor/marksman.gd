class_name Marksman
extends RefCounted
## An opponent with a loaded gun in his hand. He stops, points, and a red line shows where it will go. It follows the other one round
## until LOCKS ticks before the shot; from then on it stays where it is, so a step to the side or a roll is enough. One of them at a time,
## and never so that it lands together with somebody's blow.

const AIMS := 66                 ## ticks from the line is there until the shot is
const LOCKS := 26                ## and so many of them it does not move: time to see it, and then to get a step or a roll away
const RESTS := 170               ## before he points again
const FROM_M := 2.3              ## closer than this he strikes with it
const TO_M := 7.0
const WAITS := 90                ## longer than this he does not stand there and wait for his turn to shoot
const TURNS := 0.14
const LINE := Color(1.0, 0.08, 0.05, 0.8)
const LOCKED := Color(1.0, 0.08, 0.05, 1.0)
const THIN := 0.03
const THICK := 0.055
const CHEST_M := 1.15

var o: Opponent
var _t := -1                     ## ticks he has pointed. -1: he does not
var _waited := 0
var _cool := 50                  ## he has only just got hold of it
var _on := 0                     ## the last tick he was himself
var _dir := Vector3.ZERO
var _line: MeshInstance3D


func _init(of: Opponent) -> void:
	o = of


func gun() -> PropTrait:
	var g := o.held.get_trait(&"GUN") if o.held and o.kind.shoots else null
	return g if g and g.points() and g.shots() > 0 else null


func aiming() -> bool:
	return _t >= 0


## Ticks until it is there. INF: he does not point.
func lands_in() -> float:
	return AIMS - _t if aiming() else INF


## Where he stands with it when he does not shoot: far enough off to do it again.
func ring() -> Vector2:
	return Vector2(FROM_M + 0.6, 4.6)


## Every tick he has it. True as long as he stands there and points.
func step() -> bool:
	_cool -= 1
	_on = o._tick
	var g := gun()
	if g == null:
		return false
	var to := (o.enemy.global_position - o.global_position).slide(Vector3.UP)
	if not aiming():
		if _cool > 0 or o.weak() or o.body.pick < 1.0 or to.length() < FROM_M or to.length() > TO_M or not o.sees_enemy() or not o.brain._clear(to) \
				or Turns.others(o).any(func(a: Opponent) -> bool: return a.brain.marks.aiming()) or not Turns.may(o, AIMS):
			return false
		_t = 0
		_waited = 0
		_line = ImpactFx.beam(LINE, true)
		_line.top_level = true
		o.add_child(_line)
		Events.heard.emit("click", o.held.global_position, 0.0, 0.8)
	var locked := _t >= AIMS - LOCKS
	if not locked:
		if not o.sees_enemy() or to.length() < FROM_M * 0.6:
			drop(RESTS / 3)
			return false
		o.face(to, TURNS)
		_dir = g.dir_to(o, o.enemy.global_position + Vector3.UP * CHEST_M)
	if _t == AIMS - LOCKS - 1 and Turns.waits(o):       # somebody's blow would come with it
		_waited += 1
		if _waited > WAITS:
			drop(RESTS / 3)
			return false
	else:
		_t += 1
	if _t == AIMS - LOCKS:
		Events.heard.emit("click", o.held.global_position, 2.0, 1.3)
	_points(g, locked)
	if _t >= AIMS:
		drop(RESTS)
		g.fires(o, _dir)
	return true


## Struck, held or on the floor he does not point any more.
func tend() -> void:
	if aiming() and _on < o._tick - 1:
		drop()


func drop(rests := RESTS / 2) -> void:
	if not aiming():
		return
	_t = -1
	_cool = rests
	if is_instance_valid(_line):
		_line.queue_free()
	_line = null
	if o.body.action == "aim_one":
		o.body.stop_action(8)
	o.body.spraying = false


func _points(g: PropTrait, locked: bool) -> void:
	var b := o.body
	if b.action != "aim_one":
		b.play("aim_one", 0.0, false, 8)
	b.action_time = minf(b.action_time + 1.0 / 60.0, 0.1)
	b.spraying = true
	var from := o.global_position + Vector3.UP * 1.25
	b.jet_at = from + _dir * 6.0
	(_line.get_active_material(0) as StandardMaterial3D).albedo_color = LOCKED if locked else LINE
	ImpactFx.stretch(_line, o.held.mouth().origin, g.ends_at(o, _dir), THICK if locked else THIN)
