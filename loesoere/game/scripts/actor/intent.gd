class_name Intent
extends RefCounted
## What somebody wants to do this tick. A human, a bot and a test all fill in the same one.

var move := Vector3.ZERO        ## world, length 0..1
var aim := Vector3.ZERO         ## world direction, zero = where the character walks
var attack := false             ## the buttons, held or not
var kick := false
var grab := false
var dodge := false
var parry := false
var restart := false


func clear() -> void:
	move = Vector3.ZERO
	aim = Vector3.ZERO
	attack = false
	kick = false
	grab = false
	dodge = false
	parry = false
	restart = false
