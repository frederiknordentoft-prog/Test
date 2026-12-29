class_name Ledger
extends Node
## What he owes the firm. Everything that goes to pieces is taken off, and half as much each time another of the same kind goes;
## what is sold by the row has its fixed price. What goes to pieces on somebody counts twice, and one thing after the other without
## a break is worth more on top, up to five times for what is cheap. One in every room; it finds the prices in the definitions.

const ROUND_TO := 100
const ON_HIM := 30                 ## ticks after the blow it still counts as gone to pieces on him
const COMBO := 180                 ## ticks he has for the next one
const COMBO_MOST := 5
const COMBO_KR := 30               ## of the price of one thing a combo multiplies no more than this: it is for going on, not for the one dear thing
const BLOW := 24                   ## what goes within so many ticks went by the same blow

signal paid(what: PropDef, who: Actor, kr: int, twice: bool)
signal goods_paid(what: String, many: int, kr: int)
signal opened                      ## a new shop and a new debt
signal settled                     ## nothing left to pay

var owed := 0
var left := 0
var worth_all := 0                 ## the whole shop, kr.
var smashed := 0                   ## and so much of it has gone, every place counted once
var most_smashed := 0              ## the most of it that was gone at one time since the debt began: with R it stands there again, but he has done it
var bonus := 0                     ## what the combo put on top of the last one
var best := 0                      ## most pieces without a break,
var best_times := 1
var dearest := 0                   ## and most kr. by one blow
var ticks := 0                     ## since it was opened
var _pieces := 0
var _blows := 0
var _last := -COMBO
var _blow_at := -COMBO
var _blow_kr := 0
var _settles := false              ## with this one it is paid
var _gone := {}                    ## id -> how many of them have gone to pieces
var _hit := {}                     ## instance id of a thing -> whom it struck last, and when
var _stock := {}                   ## id -> how many of them belong to the shop


func _ready() -> void:
	add_to_group("ledger")
	Events.prop_broken.connect(_on_broken)
	Events.hit_landed.connect(_on_hit)


func _physics_process(_delta: float) -> void:
	if left > 0:
		ticks += 1


## `ids`: everything that stands in the room, one entry each. `more`: what the shop itself and all it sells by the row is worth.
func open(ids: Array, more := 0) -> void:
	owed = debt_for(ids, more)
	left = owed
	worth_all = most(ids) + more
	_stock.clear()
	for id: StringName in ids:
		_stock[id] = int(_stock.get(id, 0)) + 1
	best = 0
	best_times = 1
	dearest = 0
	ticks = 0
	again()
	most_smashed = 0
	opened.emit()


## Everything stands there again, but what he has paid is paid: the next one of each kind is the first.
func again() -> void:
	_gone.clear()
	_hit.clear()
	most_smashed = maxi(most_smashed, smashed)
	smashed = 0
	_last = -COMBO
	_blow_at = -COMBO


## What the next one of its kind is worth when `gone` of them have gone already.
static func worth(price: int, gone: int, twice: bool) -> int:
	return roundi(price * pow(0.5, gone)) * (2 if twice else 1)


## All of it smashed, nobody hit.
static func most(ids: Array) -> int:
	var seen := {}
	var sum := 0
	for id: StringName in ids:
		sum += worth(PropRegistry.get_def(id).price_kr, int(seen.get(id, 0)), false)
		seen[id] = int(seen.get(id, 0)) + 1
	return sum


## What the whole shop can give without counting anything twice, down to a whole hundred. With a combo now and then two thirds of it will do.
static func debt_for(ids: Array, more := 0) -> int:
	return floori((most(ids) + more) / float(ROUND_TO)) * ROUND_TO


## How much of the shop is smashed, 0..100. All of it is only all of it. `in_all`: at the most, also before he asked for a whole one again.
func percent(in_all := false) -> int:
	return mini(int((maxi(smashed, most_smashed) if in_all else smashed) * 100.0 / maxi(worth_all, 1)), 100)


## What the next blow counts for, 1: nothing is under way.
func combo() -> int:
	return clampi(_blows, 1, COMBO_MOST) if combo_left() > 0.0 else 1


## 1: just now, 0: too late.
func combo_left() -> float:
	return clampf(1.0 - (Engine.get_physics_frames() - _last) / float(COMBO), 0.0, 1.0)


func _on_hit(e: HitEvent) -> void:
	if e.prop and e.victim is Opponent and not (e.victim as Opponent).kind.dummy and not e.jet and not e.shot:
		_hit[e.prop.get_instance_id()] = [e.victim, Engine.get_physics_frames()]


## Part of the shop itself has gone: that is what he is there for, too. `what`: its name and price, and an id of its own, so it pays
## half as much when it has been put up again and goes once more.
func fell(what: PropDef) -> void:
	_stock[what.id] = 1
	_pays(what, null, false)


## So many of what is sold by the row, at `price` each: the tenth tin is worth what the first one was. `by_itself`: they came down
## after the others, and that is no new blow.
func goods(what: String, many: int, price: int, by_itself := false) -> void:
	var kr := many * price
	smashed += kr
	_counts(kr, many, mini(price, COMBO_KR) * many, by_itself)
	goods_paid.emit(what, many, kr)
	_settle()


func _on_broken(p: Node3D, _by: Node3D) -> void:
	if p is LooseLimb:
		return                          # nobody owes the shop for the robots
	var last: Array = _hit.get(p.get_instance_id(), [null, -1000])
	var who: Variant = last[0]
	_hit.erase(p.get_instance_id())
	_pays((p as Prop).def, who as Actor if is_instance_valid(who) else null, Engine.get_physics_frames() - int(last[1]) <= ON_HIM)


func _pays(d: PropDef, who: Actor, twice: bool) -> void:
	var gone := int(_gone.get(d.id, 0))
	var kr := worth(d.price_kr, gone, twice)
	_gone[d.id] = gone + 1
	if gone < int(_stock.get(d.id, 0)):
		smashed += worth(d.price_kr, gone, false)
	_counts(kr, 1, mini(kr, COMBO_KR))
	paid.emit(d, who, kr, twice)
	_settle()


## Off the debt, and `more` on top for every step of the combo.
func _counts(kr: int, many: int, more: int, by_itself := false) -> void:
	var now := Engine.get_physics_frames()
	if now - _last > COMBO:
		_blows = 0
		_pieces = 0
	if now - _blow_at > BLOW and not by_itself or _blows == 0:
		_blows += 1
		_blow_at = now
		_blow_kr = 0
	_last = now
	_pieces += many
	bonus = more * (combo() - 1)
	kr += bonus
	_blow_kr += kr
	if left > 0:
		best_times = maxi(best_times, combo())
		best = maxi(best, _pieces)
		dearest = maxi(dearest, _blow_kr)
	_settles = left > 0 and left <= kr
	left = maxi(left - kr, 0)


func _settle() -> void:
	if _settles:
		_settles = false
		settled.emit()
