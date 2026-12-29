class_name Intent
extends RefCounted
## What somebody wants to do this tick. A human, a bot and a test all fill in the same one.

var move := Vector3.ZERO        ## world, length 0..1
var aim := Vector3.ZERO         ## world direction, zero = where the character walks
var on: Node3D                   ## the thing the cursor is on, if there is one
var stands: Node3D               ## or what stands there for good that it is on: a row of goods, a rack, a table, a pane of glass before them,
var at := Vector3.ZERO           ## and where on it
var spot := Vector3.INF          ## the very place in the room the cursor is on; INF: nothing said about it (a controller)
var zone := 0                    ## where on the other one he aims: 1 the head, 0 the body, -1 the legs
var part := &""                  ## and at which part: one of Limbs.ALL or Limbs.BODY; "" with nothing said about it (a controller)
var who: Opponent                ## and who that is, when it is known
var attack := false             ## the buttons, held or not
var kick := false
var grab := false
var dodge := false
var parry := false
var restart := false


func clear() -> void:
	move = Vector3.ZERO
	aim = Vector3.ZERO
	on = null
	stands = null
	spot = Vector3.INF
	zone = 0
	part = &""
	who = null
	attack = false
	kick = false
	grab = false
	dodge = false
	parry = false
	restart = false


func idle() -> bool:
	return move.length() < 0.1 and not (attack or kick or grab or dodge or parry)
