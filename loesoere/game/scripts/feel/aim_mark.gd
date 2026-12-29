class_name AimMark
extends Node3D
## What the player has to see to time and to place a blow: a ring on the floor that closes in on a fixed one round him
## while he holds one back, and when they meet it is as hard as it gets; a halo on the part of the other one he aims at; and
## an edge round the thing the button would take. With a gun there is a thin line to where a shot would stop, grey when something is in
## the way of what he points at.

const WIDE_M := 1.0            ## the ring when he begins
const CLOSED_M := 0.42         ## and when it is as hard as it gets
const HALO_M := {1: 0.21, -1: 0.3}
const LIMB_M := 0.17           ## round one arm or one leg
const SEEN_M := 6.0            ## he does not aim at anybody further off than this
const WAITS := Color(0.95, 0.62, 0.2, 0.25)
const BUILDS := Color(0.95, 0.62, 0.2, 0.55)
const NOW := Color(1.0, 0.36, 0.08, 0.95)
const LATE := Color(0.75, 0.5, 0.3, 0.45)

const LINE := Color(1.0, 0.3, 0.1, 0.5)
const BLOCKED := Color(0.55, 0.57, 0.6, 0.5)
const LINE_M := 0.015
const DOT_M := 0.075

const TAKE := Color(0.05, 0.9, 1.0)      ## like nothing else in the room
const EDGE_M := 0.03
const NEARER := 0.85          ## and it is drawn in front of all else (1: where it is)
const HIDES_M := 0.6          ## what is broader than this both ways he cannot hide; drawn in front it would hide him

static var _edges := {}       ## whether he can hide it -> what is laid over it
static var _near := {}        ## a material -> the same, drawn as if it were nearer. Kept: freed along with the thing the renderer still asks for it
static var _plain := {}       ## and back again
var player: Player
var _marked: Prop
var _ring := _make(0.03)
var _goal := _make(0.13)
var _halo := _make(0.09)
var _line := ImpactFx.beam(LINE, true)
var _dot := ImpactFx.beam(LINE, true)


func _init(p: Player) -> void:
	player = p
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(_ring)
	add_child(_goal)
	add_child(_halo)
	add_child(_line)
	add_child(_dot)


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


func _exit_tree() -> void:
	_mark(null)


func _mark(p: Prop) -> void:
	var was := _marked if is_instance_valid(_marked) else null
	if p == was:
		return
	_marked = p
	for q: Prop in [was, p]:
		if q:
			var hides := _hides(q)
			for m in q.find_children("*", "MeshInstance3D", true, false):
				if m.name != &"Mount":
					var mi := m as MeshInstance3D
					mi.material_overlay = _edge(hides) if q == p else null
					if hides:
						_bring_out(mi, q == p)


static func clear() -> void:
	_near.clear()
	_plain.clear()


static func _hides(p: Prop) -> bool:
	var s := p.bounds().size
	return s.x + s.y + s.z - maxf(s.x, maxf(s.y, s.z)) - minf(s.x, minf(s.y, s.z)) < HIDES_M


static func _edge(hides: bool) -> BaseMaterial3D:
	if not _edges.has(hides):
		# all its parts first mark where they are seen, and the edge is drawn only outside that
		var id := 1 if hides else 3
		var parts := over(Color(TAKE, 0.0), BaseMaterial3D.STENCIL_FLAG_WRITE, BaseMaterial3D.STENCIL_COMPARE_ALWAYS, id)
		var round := over(TAKE, BaseMaterial3D.STENCIL_FLAG_READ, BaseMaterial3D.STENCIL_COMPARE_NOT_EQUAL, id)
		round.cull_mode = BaseMaterial3D.CULL_DISABLED
		round.grow = true
		round.grow_amount = EDGE_M
		round.render_priority = 1
		parts.next_pass = round
		if hides:
			_nearer(parts)
			_nearer(round)
		_edges[hides] = parts
	return _edges[hides]


## His own back does not hide the marked thing: it is drawn as if it were nearer than all else, in the place where it stands. The
## colour is what it has on now, and it gets that back: a robot's arm is dyed as he was, and what has burnt is black.
static func _bring_out(mi: MeshInstance3D, marked: bool) -> void:
	for i in mi.get_surface_override_material_count():
		var own := plain(mi.get_active_material(i))
		if own == null:
			continue
		if marked and not _near.has(own):
			_near[own] = _nearer(own.duplicate() as BaseMaterial3D)
			_plain[_near[own]] = own
		mi.set_surface_override_material(i, _near[own] if marked else own)


## `m` as it is when nothing marks what it is on.
static func plain(m: Material) -> BaseMaterial3D:
	return _plain.get(m, m) as BaseMaterial3D


## Whoever stands before the marked thing is a thin veil over it: so one sees that it is behind him, and still what it is.
static func over_it(c: Color) -> BaseMaterial3D:
	var m := over(c, BaseMaterial3D.STENCIL_FLAG_READ, BaseMaterial3D.STENCIL_COMPARE_EQUAL, 1)
	m.render_priority = 2
	return _nearer(m)


static func _nearer(m: BaseMaterial3D) -> BaseMaterial3D:
	m.use_z_clip_scale = true
	m.z_clip_scale = NEARER
	return m


static func over(c: Color, flags: int, compare: BaseMaterial3D.StencilCompare, id: int) -> BaseMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = c
	m.stencil_mode = BaseMaterial3D.STENCIL_MODE_CUSTOM
	m.stencil_flags = flags
	m.stencil_compare = compare
	m.stencil_reference = id
	return m


func _process(_delta: float) -> void:
	var striking := player.runner.active()
	# not while he strikes: drawn in front of all else it lay over the man he struck
	_mark(player.would_take() if player.source is HumanInput and not striking else null)
	_goal.visible = player.charge > Player.CHARGE_FROM
	_ring.visible = _goal.visible and player.charged() < 1.0
	if _goal.visible:
		var under := player.get_global_transform_interpolated().origin + (player.body.bone_world("Hips").origin - player.global_position).slide(Vector3.UP) + Vector3.UP * 0.03
		_put(_ring, under, lerpf(WIDE_M, CLOSED_M, player.charged()), BUILDS)
		_put(_goal, under, CLOSED_M, NOW if player.sweet() else (LATE if player.charged() >= 1.0 else WAITS))
	_show_line()
	var at := player.zone if striking else player.intent.zone
	var part := player.part if striking else player.intent.part
	var limb := part in Limbs.ALL
	# whom he strikes at, and not whoever comes nearer meanwhile; and when it has landed one sees what it did to him
	var foe := player.target if striking else player.intent.who if player.intent.who else player.nearest_foe(SEEN_M)
	var o := foe as Opponent if foe and (limb or at != 0 and player.held) and not (striking and player.runner.tick >= player.runner.def.contact_tick()) else null
	_halo.visible = o != null
	if o and limb:
		_put(_halo, o.limbs.joint(part), LIMB_M, NOW if player.sweet() else BUILDS)
	elif o:
		_put(_halo, o.head() * Vector3(0.0, 0.12, 0.0) if at > 0 else o.global_position + Vector3.UP * 0.4, HALO_M[at], NOW if player.sweet() else BUILDS)


func _show_line() -> void:
	var gun := player.gun() if player.body.spraying else null
	_line.visible = gun != null and gun.get("up")      # or it would go through himself
	_dot.visible = gun != null
	if gun == null:
		return
	var from := player.held.nozzle.get_global_transform_interpolated().origin
	var to: Vector3 = gun.get("ends")
	var c: Color = LINE if gun.get("open") else BLOCKED
	ImpactFx.stretch(_line, from, to, LINE_M)
	_dot.global_transform = Transform3D(Basis.from_scale(Vector3.ONE * DOT_M), to)
	((_line.mesh as BoxMesh).material as StandardMaterial3D).albedo_color = c
	((_dot.mesh as BoxMesh).material as StandardMaterial3D).albedo_color = Color(c, 0.9)


func _put(mi: MeshInstance3D, at: Vector3, r: float, c: Color) -> void:
	mi.global_position = at
	mi.scale = Vector3.ONE * r
	((mi.mesh as TorusMesh).material as StandardMaterial3D).albedo_color = c
