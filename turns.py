"""Who sings what next. Everybody gets a turn before anybody gets a second one."""
import threading
from itertools import count


class Turns:
    def __init__(self):
        self.songs, self.round, self.sung = [], 0, {}      # sung: singer -> round of their latest song
        self.tick, self.lock = count(1), threading.RLock()

    def _sort(self):
        # Songs the host put first, then round by round. Within a round, votes decide, then who came first.
        self.songs.sort(key=lambda s: (-s["first"], s["round"], -len(s["votes"]), s["added"]))

    def find(self, id):
        return next((s for s in self.songs if s["id"] == id), None)

    def add(self, id, singer, address, key=None):
        """A song that is already waiting gets another singer instead of a second place."""
        with self.lock:
            s = self.find(id)
            if s:
                if singer and singer.lower() not in [x.lower() for x in s["singers"]] and len(s["singers"]) < 6:
                    s["singers"].append(singer)
                return s
            who = singer.lower() or address
            latest = max([self.sung.get(who, -1)] + [s["round"] for s in self.songs if s["who"] == who])
            s = {"id": id, "singers": [singer] if singer else [], "who": who, "address": address, "key": key,
                 "round": max(self.round, latest + 1), "votes": set(), "added": next(self.tick), "first": 0}
            self.songs.append(s)
            self._sort()
            return s

    def vote(self, id, address):
        """One vote per phone. Voting again takes it back."""
        with self.lock:
            s = self.find(id)
            if s:
                s["votes"] ^= {address}
                self._sort()

    def put_first(self, id):
        with self.lock:
            s = self.find(id)
            if s:
                s["first"] = next(self.tick)
                self._sort()

    def drop(self, id):
        with self.lock:
            self.songs[:] = [s for s in self.songs if s["id"] != id]

    def take(self, ready):
        """The next song that can be sung right away. One that is still being prepared keeps its place."""
        with self.lock:
            s = next((s for s in self.songs if ready(s["id"])), None)
            if s:
                self.songs.remove(s)
                if not s["first"]:
                    self.round = max(self.round, s["round"])
                self.sung[s["who"]] = max(self.sung.get(s["who"], -1), s["round"])
            return s
