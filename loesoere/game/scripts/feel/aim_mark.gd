class_name AimMark
extends Node3D
## What the player has to see to time and to place a blow: a ring on the floor that closes in on a fixed one round him
## while he holds one back, and when they meet it is as hard as it gets; and a halo on the part of the other one he aims at.

const WIDE_M := 1.0            ## the ring when he begins
const CLOSED_M := 0.42         ## and when it is as hard as it gets
const HALO_M := {1: 0.21, -1: 0.3}
const SEEN_M := 6.0            ## he does not aim at anybody further off than this
const WAITS := Color(0.95, 0.62, 0.2, 0.25)
const BUILDS := Color(0.95, 0.62, 0.2, 0.55)
const NOW := Color(1.0, 0.36, 0.08, 0.95)
const LATE := Color(0.75, 0.5, 0.3, 0.45)

var player: Player
var _ring := _make(0.03)
var _goal := _make(0.13)
var _halo := _make(0.09)


func _init(p: Player) -> void:
	player = p
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_ring)
	add_child(_goal)
	add_child(_halo)


static func _make(thick: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 1.0 - thick
	t.outer_radius = 1.0 + thick
	t.rings = 48
	t.ring_segments = 6
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	t.material = m
	mi.mesh = t
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	return mi


func _process(_delta: float) -> void:
	_goal.visible = player.charge > Player.CHARGE_FROM
	_ring.visible = _goal.visible and player.charged() < 1.0
	if _goal.visible:
		var under := player.get_global_transform_interpolated().origin + (player.body.bone_world("Hips").origin - player.global_position).slide(Vector3.UP) + Vector3.UP * 0.03
		_put(_ring, under, lerpf(WIDE_M, CLOSED_M, player.charged()), BUILDS)
		_put(_goal, under, CLOSED_M, NOW if player.sweet() else (LATE if player.charged() >= 1.0 else WAITS))
	var at := player.zone if player.charge > 0 else player.intent.zone
	var o := player.nearest_foe(SEEN_M) as Opponent if at != 0 and player.held else null
	_halo.visible = o != null
	if o:
		_put(_halo, o.head() * Vector3(0.0, 0.12, 0.0) if at > 0 else o.global_position + Vector3.UP * 0.4, HALO_M[at], NOW if player.sweet() else BUILDS)


func _put(mi: MeshInstance3D, at: Vector3, r: float, c: Color) -> void:
	mi.global_position = at
	mi.scale = Vector3.ONE * r
	((mi.mesh as TorusMesh).material as StandardMaterial3D).albedo_color = c
