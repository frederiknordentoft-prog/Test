class_name Intent
extends RefCounted
## What somebody wants to do this tick. A human, a bot and a test all fill in the same one.

var move := Vector3.ZERO        ## world, length 0..1
var aim := Vector3.ZERO         ## world direction, zero = where the character walks
var on: Node3D                   ## the thing the cursor is on, if there is one
var zone := 0                    ## where on the other one he aims: 1 the head, 0 the body, -1 the legs
var side := 0                    ## and at which arm or leg of his: the one on the left (-1) or the right (1) of the screen, 0 neither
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
	zone = 0
	side = 0
	attack = false
	kick = false
	grab = false
	dodge = false
	parry = false
	restart = false


func idle() -> bool:
	return move.length() < 0.1 and not (attack or kick or grab or dodge or parry)
