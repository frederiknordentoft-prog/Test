class_name InputBuffer
extends RefCounted
## A press is remembered for eight ticks, so it still counts when it came a moment early.

const TICKS := 8
var _down := {}
var _pressed := {}
var _tick := 0


func update(i: Intent) -> void:
	_tick += 1
	for a: String in ["attack", "kick", "grab", "dodge", "parry", "restart"]:
		var on: bool = i.get(a)
		if on and not _down.get(a, _tick == 1):          # what is held down already when he comes in was meant for the last one
			_pressed[a] = _tick
		_down[a] = on


func held(a: String) -> bool:
	return _down.get(a, false)


func has(a: String) -> bool:
	return _pressed.has(a) and _tick - int(_pressed[a]) <= TICKS


func take(a: String) -> bool:
	if not has(a):
		return false
	_pressed.erase(a)
	return true


## Ticks since the last press, large when long ago.
func age(a: String) -> int:
	return _tick - int(_pressed.get(a, -9999))


func clear() -> void:
	_pressed.clear()
