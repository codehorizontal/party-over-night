import assert from "node:assert/strict";
import { test } from "node:test";
import { isVenue, rankVenues, VENUES, type VenueVote } from "../lib/venues.ts";

test("rankVenues puts venues with more votes first and breaks ties in proposal order", () => {
  const votes: VenueVote[] = [
    { memberId: "1", name: "An", venue: "panda" },
    { memberId: "2", name: "Bình", venue: "juju" },
    { memberId: "3", name: "Linh", venue: "panda" },
    { memberId: "4", name: "Trang", venue: "chu-kiet" },
  ];
  const ranking = rankVenues(votes);
  assert.deepEqual(ranking.map((entry) => [entry.venue.id, entry.votes.length]), [["panda", 2], ["chu-kiet", 1], ["juju", 1]]);
  assert.deepEqual(ranking[0].votes.map((vote) => vote.name), ["An", "Linh"]);
});

test("rankVenues shows all proposals in their original order when there are no votes", () => {
  assert.deepEqual(rankVenues([]).map((entry) => [entry.venue.id, entry.votes.length]), VENUES.map((venue) => [venue.id, 0]));
});

test("isVenue accepts only known venue IDs", () => {
  for (const venue of VENUES) assert.equal(isVenue(venue.id), true);
  for (const value of ["", "unknown", "Panda", null, 1, { id: "panda" }]) assert.equal(isVenue(value), false);
});
