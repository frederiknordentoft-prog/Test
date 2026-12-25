class_name TestCase
extends RefCounted
## What every test shares: a clean room, ticks, presses, and an observer that looks at each tick when everybody is done.

const START := Vector3(0.0, 0.0, 1.0)
var tree: SceneTree
var host: Node
var room: TestRoom
var fails := PackedStringArray()
var facts := PackedStringArray()     ## numbers worth reading in the log
var part := Vector2i(0, 1)           ## a long test can be split: part x of y
var _watch: Observer


class Observer extends Node:
	var look: Callable

	func _physics_process(_delta: float) -> void:
		if look.is_valid():
			look.call()


func run() -> void: pass


func mine(i: int) -> bool:
	return i % part.y == part.x


func ok(good: bool, text: String) -> bool:
	if not good and fails.size() < 12:
		fails.append(text)
	return good


func fact(text: String) -> void:
	facts.append(text)


func frame(n := 1) -> void:
	for i in n:
		await tree.physics_frame


## Calls `look` at the end of every tick, after all bodies and things have done theirs.
func watch(look: Callable) -> void:
	if _watch == null:
		_watch = Observer.new()
		_watch.process_physics_priority = 1000
		host.add_child(_watch)
	_watch.look = look


func unwatch() -> void:
	if _watch:
		_watch.look = Callable()


## An empty room with the player at START looking towards -Z. `foe`: where, seen from START; INF for nobody.
func fresh(foe := Vector3.INF, keep_things := false) -> void:
	await close()
	room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.with_opponent = false
	host.add_child(room)
	await frame()
	if not keep_things:
		for n in tree.get_nodes_in_group("props"):
			n.remove_from_group("props")
			n.queue_free()
	var p := room.player
	p.global_position = START
	p.yaw = PI
	p.rotation.y = PI
	p.intent.aim = Vector3.FORWARD
	p.body.snap()
	if foe != Vector3.INF:
		add_foe(foe)
	await frame(12)


func add_foe(at: Vector3) -> Opponent:
	var o := room.spawn_opponent(START + at)
	o.passive = true
	return o


func close() -> void:
	unwatch()
	if room and is_instance_valid(room):
		room.queue_free()
		room = null
		DebrisBudget.clear()
		await frame(2)


## Presses a button and lets go again.
func tap(button: String, ticks := 3) -> void:
	room.player.intent.set(button, true)
	await frame(ticks)
	room.player.intent.set(button, false)


## A hard blow that is not held back: lets go as soon as it has become one. What cannot strike hard is held down `most` ticks.
func hard(most := 40) -> void:
	room.player.intent.attack = true
	for i in most:
		await frame()
		if room.player.runner.heavy:
			room.player.intent.attack = false
	room.player.intent.attack = false


## Puts a thing in the player's hands without the picking up.
func give(id: StringName) -> Prop:
	var h := room.put(id, START + Vector3(0, 1.0, -0.6))
	await frame()
	h.come_loose()
	room.player._hold(h)
	await frame(14)
	return h


func hit(victim: Actor, by: Actor, ns: float, dir: Vector3, bone := &"UpperChest", stop := 4) -> void:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = victim
	e.bone = bone
	var o := victim as Opponent
	e.point = (o.ragdoll.bones[String(bone)] as Node3D).global_position if o and o.is_physical() else victim.global_position + Vector3.UP * 1.3
	e.direction = dir.normalized()
	e.impulse_ns = ns
	e.hitstop = stop
	Events.hit_landed.emit(e)


static func now() -> int:
	return Engine.get_physics_frames()
