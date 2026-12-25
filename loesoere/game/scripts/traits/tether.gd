extends PropTrait
## A thing on a cord. Torn off its place the cord takes the nearest loose thing along; thrown, it lies behind on the floor
## for people to fall over.

const NEAR_M := 1.5
const PULL_S := 0.27             ## so long what it pulls along is on its way over
const PULL_NS := 45.0            ## and no harder than this
const LIFT := 2.1                ## m/s
const MOST_M := 4.0
const LIES_S := 8.0
const CABLE := Color(0.09, 0.09, 0.1)
var _tail: Rope.Tail
var _fast := false               ## it was on its place a tick ago
var _from := Vector3.INF         ## where he stood who threw it


func setup() -> void:
	_tail = Rope.tail(prop, _color())
	if prop.def.anchor == Defs.Anchor.CABLE:
		_tail.plug(CABLE)


func _color() -> Color:
	return CABLE if prop.def.anchor == Defs.Anchor.CABLE else Rope.hue(prop)


func tick(_delta: float) -> void:
	if _fast and not prop.is_anchored():
		_pull_along()
	_fast = prop.is_anchored()


func _pull_along() -> void:
	var best: Prop = null
	var near := NEAR_M
	for n in prop.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var d := (p.global_position - prop.global_position).slide(Vector3.UP).length()
		if p != prop and p.state == Defs.PropState.LOOSE and not p.freeze and d < near:
			near = d
			best = p
	if best == null:
		return
	var to := (prop.global_position - best.global_position).slide(Vector3.UP)
	best.launch((to / PULL_S + Vector3.UP * LIFT).limit_length(PULL_NS / best.mass), prop.instigator)
	fired(best.global_position)


func on_taken(_by: Node3D) -> void:
	_from = Vector3.INF
	_tail.away = false


func launches(by: Actor, _v: Vector3, _w: Vector3) -> bool:
	_from = by.global_position
	return false


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if thrown:
		_lay(e.point)


func on_ground_hit(point: Vector3, _impulse: float) -> void:
	_lay(point)


func on_rest() -> void:
	_lay(prop.global_position)


## From where it struck, back towards the one who threw it. He knows where it lies.
func _lay(at: Vector3) -> void:
	if _from == Vector3.INF:
		return
	var end := at.slide(Vector3.UP)
	var back := (_from.slide(Vector3.UP) - end).limit_length(MOST_M)
	_from = Vector3.INF
	_tail.away = true
	FloorPatch.lay(room(), FloorPatch.Kind.CORD, end, back.length() * 0.5, {"to": end + back, "life": LIES_S, "by": prop.instigator, "prop_id": prop.def.id, "color": _color(), "spares_player": true})
	fired(at)
