class_name Turns
## The token the opponents in a room share. At most two are at it at a time, from the windup until it is over, throws too,
## and no two blows land so close together that the first dodge or parry does not leave time for the next.

const MOST := 2
const APART := 12                ## ticks
const ANSWERS := 11              ## and so long he has, from he has himself again; a flight is judged a tick or two wrong
const FROM_HANDS_M := 0.95       ## and so much less than from man to man it has to go
const TOUCHES_M := 0.3           ## what is thrown is there so far from the middle of him
const WIDE_M := 0.35             ## what fills his arms sticks out so much further, and is held so much further out


static func sticks_out(p: Prop) -> float:
	return WIDE_M if p.def.grip == Defs.Grip.WIDE else 0.0


static func others(o: Opponent) -> Array[Opponent]:
	var out: Array[Opponent] = []
	for n in o.get_tree().get_nodes_in_group("opponents"):
		if n != o and not (n as Opponent).is_down():
			out.append(n)
	return out


## May he begin something that lands in so many ticks?
static func may(o: Opponent, lands_in: int) -> bool:
	var at_it := 0
	for a in others(o):
		at_it += int(a.runner.active() or a.sent_ticks > 0 or a.brain.marks.aiming())
		if a.lands_in() < INF and absf(a.lands_in() - lands_in) < APART:
			return false
	return at_it < MOST


## Held up by a blow he took himself, somebody else's can come to land with his: the later one waits with his arm back, and the
## earlier one when the other's is past stopping. So it is too when the second would come while the first still has him reeling.
static func waits(o: Opponent) -> bool:
	var mine := o.lands_in()
	if o.enemy is Player and mine < (o.enemy as Player).helpless() + ANSWERS:
		return true
	for a in others(o):
		var his := a.lands_in()
		var loose := a.sent_ticks > 0 or a.runner.active() and a.runner.tick >= a.runner.def.windup
		var close := absf(mine - his) < maxi(APART, (a if mine > his else o).stuns + ANSWERS)
		if close and (loose or mine > his or mine == his and o.get_instance_id() > a.get_instance_id()):
			return true
	return false
