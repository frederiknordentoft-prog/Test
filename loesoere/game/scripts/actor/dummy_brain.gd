class_name DummyBrain
extends Brain
## Wants nothing but to stand where he was put. Knocked away from there he walks back and turns the way he stood.

const NEAR_M := 0.12             ## so near his place is there
const FAR_M := 0.5               ## and so far off he goes back to it
const HEALS := 180               ## ticks since he was struck last until he is as good as new

var home: Vector3
var way: Vector3                 ## that he faces there
var _back := false
var _had := 0.0
var _rests := 0


func _init(of: Opponent) -> void:
	super(of)
	home = o.global_position
	way = o.facing()


func decide() -> Vector3:
	_rests = _rests + 1 if o.taken_ns == _had else 0
	_had = o.taken_ns
	if _rests >= HEALS:
		o.taken_ns = 0.0
		o.limbs.mend()
	var off := (home - o.global_position).slide(Vector3.UP).length()
	_back = off > (NEAR_M if _back else FAR_M)
	if not _back:
		o.face(way, 0.1)
		return Vector3.ZERO
	var to := o._way(home)
	o.face(to, 0.15)
	return _gets_loose(to * Opponent.PACE)


func hears(_at: Vector3) -> bool: return true      # and does not care
